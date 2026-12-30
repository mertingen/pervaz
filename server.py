#!/usr/bin/env python3
"""Pervaz: oda dosyaları ve hesaba bağlı arşiv."""

import sys
import base64
import hashlib
import hmac
import json
import os
import posixpath
import re
import secrets
import smtplib
import ssl
import threading
import time
from collections import deque
from email.message import EmailMessage
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote, unquote, urlparse

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from pymongo import MongoClient, ReturnDocument
from pymongo.errors import DuplicateKeyError

ROOT = os.path.dirname(os.path.abspath(__file__))


def load_env_file(path):
    try:
        handle = open(path, encoding='utf-8')
    except FileNotFoundError:
        return
    with handle:
        for line in handle:
            text = line.strip()
            if not text or text.startswith('#') or '=' not in text:
                continue
            key, value = text.split('=', 1)
            key = key.strip()
            if not key or key in os.environ:
                continue
            os.environ[key] = value.strip().strip('"').strip("'")


load_env_file(os.path.join(ROOT, 'data', 'smtp.env'))
load_env_file(os.path.join(ROOT, 'data', 'mongo.env'))
MONGO_URL = os.environ.get('ODA_MONGO_URL', '').strip()
MONGO_DB_NAME = os.environ.get('ODA_MONGO_DB', 'pervaz').strip() or 'pervaz'
PEPPER_PATH = os.environ.get('ODA_RECOVERY_KEY', os.path.join(ROOT, 'data', 'recovery.key'))
CLIENT = None
DB = None
def bind_host():
    raw = os.environ.get('ODA_HOST', '127.0.0.1').strip().lower()
    if raw in ('127.0.0.1', '::1', '0.0.0.0'):
        return raw
    return '127.0.0.1'


HOST = bind_host()
try:
    PORT = int(os.environ.get('PORT', '8765'))
except ValueError:
    PORT = 8765
if PORT < 1 or PORT > 65535:
    PORT = 8765
PUBLIC_URL = os.environ.get('ODA_PUBLIC_URL', 'http://127.0.0.1:%s' % PORT).rstrip('/')
SESSION_SECONDS = 30 * 24 * 60 * 60
RESET_SECONDS = 60 * 60
PBKDF2_ROUNDS = 200_000
FORGOT_NOTE = 'Bu adres kayıtlıysa e-posta yola çıkar.'


def err(code, error):
    return {'error': error, 'code': code}
PEPPER = None
MISSING = os.path.join(ROOT, '.__yok__')


class RateGate:
    def __init__(self):
        self.lock = threading.Lock()
        self.hits = {}

    def allow(self, key, limit, window):
        now = time.monotonic()
        with self.lock:
            bucket = self.hits.get(key)
            if bucket is None:
                bucket = deque()
                self.hits[key] = bucket
            cutoff = now - window
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(self.hits) > 4000:
                stale = [name for name, queued in self.hits.items() if name != key and (not queued or queued[-1] < now - 3600)]
                for name in stale:
                    self.hits.pop(name, None)
            if len(self.hits) > 4000:
                ranked = sorted(self.hits, key=lambda name: self.hits[name][-1] if self.hits[name] else 0)
                for name in ranked[:len(self.hits) - 2000]:
                    if name != key:
                        self.hits.pop(name, None)
            if len(bucket) >= limit:
                return False
            bucket.append(now)
            return True


GATE = RateGate()


def as_bytes(value):
    if not value:
        return b''
    if isinstance(value, bytes):
        return value
    return bytes(value)


def user_row(doc):
    if not doc:
        return None
    return {
        'id': doc['_id'],
        'name': doc.get('name') or '',
        'name_hash': doc.get('name_hash') or '',
        'salt': as_bytes(doc.get('salt')),
        'password_hash': as_bytes(doc.get('password_hash')),
        'kdf_salt': as_bytes(doc.get('kdf_salt')),
        'email': doc.get('email') or '',
        'pass_wrap': doc.get('pass_wrap') or '',
        'recovery_wrap': doc.get('recovery_wrap') or '',
        'created': doc.get('created') or 0,
    }


def next_id(name):
    doc = DB.counters.find_one_and_update(
        {'_id': name},
        {'$inc': {'n': 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return int(doc['n'])


def open_mongo(url):
    parsed = urlparse(url)
    host = (parsed.hostname or '').lower()
    local = host in ('127.0.0.1', 'localhost', '::1')
    options = {'serverSelectionTimeoutMS': 8000, 'appname': 'pervaz'}
    if parsed.scheme == 'mongodb' and not local:
        options['tls'] = True
    return MongoClient(url, **options)


def init_db():
    global CLIENT, DB
    if not MONGO_URL:
        raise SystemExit('ODA_MONGO_URL yok')
    CLIENT = open_mongo(MONGO_URL)
    CLIENT.admin.command('ping')
    DB = CLIENT[MONGO_DB_NAME]
    DB.users.create_index('name_hash', unique=True)
    DB.users.create_index(
        'email',
        unique=True,
        partialFilterExpression={'email': {'$type': 'string'}},
    )
    DB.sessions.create_index('user_id')
    DB.resets.create_index('user_id')


def clean_name(value):
    if not isinstance(value, str):
        return None
    name = ' '.join(value.split())
    if not name or len(name) > 40:
        return None
    return name


def clean_password(value):
    if not isinstance(value, str) or len(value) < 8 or len(value) > 200:
        return None
    return value


def hash_password(password, salt=None):
    if salt is None:
        salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, PBKDF2_ROUNDS)
    return salt, digest


def clean_hash(value):
    if not isinstance(value, str) or not re.fullmatch(r'[0-9a-f]{64}', value):
        return None
    return value


def b64_bytes(value, size):
    if not isinstance(value, str) or len(value) > 80:
        return None
    try:
        raw = base64.b64decode(value, validate=True)
    except (ValueError, TypeError):
        return None
    if len(raw) != size:
        return None
    return raw


def clean_vault(value):
    if not isinstance(value, dict):
        return None
    iv = value.get('iv')
    ct = value.get('ct')
    if not isinstance(iv, str) or not isinstance(ct, str):
        return None
    if len(iv) > 40 or len(ct) < 16 or len(ct) > 1_800_000:
        return None
    try:
        raw_iv = base64.b64decode(iv, validate=True)
        base64.b64decode(ct, validate=True)
    except (ValueError, TypeError):
        return None
    if len(raw_iv) != 12:
        return None
    return {'iv': iv, 'ct': ct}


def clean_email(value):
    if not isinstance(value, str):
        return None
    mail = value.strip().lower()
    if not mail or len(mail) > 120:
        return None
    if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', mail):
        return None
    return mail


def store_wrap(wrap):
    return json.dumps(wrap, separators=(',', ':'))


def wrap_blob(value):
    if not value:
        return None
    try:
        data = json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return None
    return clean_vault(data)


def load_pepper():
    global PEPPER
    if PEPPER:
        return PEPPER
    raw_env = os.environ.get('ODA_PEPPER', '').strip()
    if raw_env:
        try:
            key = base64.b64decode(raw_env, validate=True)
        except (ValueError, TypeError):
            raise SystemExit('ODA_PEPPER bozuk')
        if len(key) != 32:
            raise SystemExit('ODA_PEPPER bozuk')
        PEPPER = key
        return PEPPER
    try:
        with open(PEPPER_PATH, 'rb') as handle:
            raw = handle.read()
        if len(raw) == 32:
            PEPPER = raw
            return PEPPER
        if raw:
            raise SystemExit('Kurtarma anahtarı bozuk: %s' % PEPPER_PATH)
    except FileNotFoundError:
        raw = None
    os.makedirs(os.path.dirname(PEPPER_PATH), exist_ok=True)
    fresh = secrets.token_bytes(32)
    try:
        fd = os.open(PEPPER_PATH, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError:
        with open(PEPPER_PATH, 'rb') as handle:
            raw = handle.read()
        if len(raw) != 32:
            raise SystemExit('Kurtarma anahtarı bozuk: %s' % PEPPER_PATH)
        PEPPER = raw
        return PEPPER
    try:
        os.write(fd, fresh)
    finally:
        os.close(fd)
    try:
        os.chmod(PEPPER_PATH, 0o600)
    except OSError:
        pass
    PEPPER = fresh
    return PEPPER


def seal_recovery(data_key):
    iv = secrets.token_bytes(12)
    ct = AESGCM(load_pepper()).encrypt(iv, data_key, None)
    return store_wrap({
        'iv': base64.b64encode(iv).decode('ascii'),
        'ct': base64.b64encode(ct).decode('ascii'),
    })


def open_recovery(blob):
    wrap = wrap_blob(blob)
    if not wrap:
        return None
    try:
        iv = base64.b64decode(wrap['iv'], validate=True)
        ct = base64.b64decode(wrap['ct'], validate=True)
        key = AESGCM(load_pepper()).decrypt(iv, ct, None)
    except Exception:
        return None
    if len(key) != 32:
        return None
    return key


def token_hash(token):
    if not isinstance(token, str) or not token or len(token) > 200:
        return None
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


def same_bytes(left, right):
    if not isinstance(left, (bytes, bytearray)) or not isinstance(right, (bytes, bytearray)):
        return False
    if not left or len(left) != len(right):
        return False
    return secrets.compare_digest(bytes(left), bytes(right))


def cover_salt(name_hash):
    return hmac.new(load_pepper(), name_hash.encode('ascii'), hashlib.sha256).digest()[:16]


def mail_text(value):
    if not isinstance(value, str):
        return ''
    text = value.strip()
    if not text or any(char in text for char in '\r\n\x00'):
        return ''
    return text


def smtp_ready():
    host = mail_text(os.environ.get('ODA_SMTP_HOST', ''))
    sender = mail_text(os.environ.get('ODA_SMTP_FROM', ''))
    raw_user = os.environ.get('ODA_SMTP_USER', '')
    user = mail_text(raw_user)
    if raw_user.strip() and not user:
        return None
    if not host or not sender:
        return None
    try:
        port = int(os.environ.get('ODA_SMTP_PORT', '587'))
    except ValueError:
        return None
    if port < 1 or port > 65535:
        return None
    local = host.lower() in ('localhost', '127.0.0.1', '::1')
    tls = os.environ.get('ODA_SMTP_TLS', '1') != '0'
    if not tls and not local:
        return None
    return {
        'host': host,
        'port': port,
        'user': user,
        'password': os.environ.get('ODA_SMTP_PASSWORD', ''),
        'sender': sender,
        'tls': tls,
    }


def send_reset_mail(email, token, lang='tr'):
    cfg = smtp_ready()
    if not cfg:
        return False
    link = PUBLIC_URL + '/#reset=' + quote(token, safe='')
    english = lang == 'en'
    msg = EmailMessage()
    msg['Subject'] = 'Reset your password' if english else 'Parolayı yenile'
    msg['From'] = cfg['sender']
    msg['To'] = email
    if english:
        body = (
            'Pervaz\n\n'
            'Open this address to set a new password:\n\n'
            + link + '\n\n'
            'This address stops working after one hour. If you did not ask for this, you can ignore the email.\n'
        )
    else:
        body = (
            'Pervaz\n\n'
            'Parolanı yenilemek için bu adresi aç:\n\n'
            + link + '\n\n'
            'Bağlantı bir saat sonra kapanır. Bunu sen istemediysen bu e-maili yok sayabilirsin.\n'
        )
    msg.set_content(body, charset='utf-8')
    context = ssl.create_default_context()
    try:
        if cfg['port'] == 465:
            client = smtplib.SMTP_SSL(cfg['host'], cfg['port'], timeout=15, context=context)
        else:
            client = smtplib.SMTP(cfg['host'], cfg['port'], timeout=15)
        with client:
            client.ehlo()
            if cfg['tls'] and cfg['port'] != 465:
                client.starttls(context=context)
                client.ehlo()
            if cfg['user']:
                client.login(cfg['user'], cfg['password'])
            client.send_message(msg)
    except (OSError, smtplib.SMTPException):
        return False
    return True


def as_int(value, default=0):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return default
    number = int(value)
    if number > 10 ** 15 or number < -(10 ** 15):
        return default
    return number


def room_json(user_id):
    settings = DB.rooms.find_one({'_id': user_id}, {'vault': 1, 'saved_at': 1})
    if not settings:
        return {'empty': True}
    vault = settings.get('vault')
    if isinstance(vault, str):
        try:
            vault = json.loads(vault)
        except json.JSONDecodeError:
            vault = None
    if isinstance(vault, dict) and clean_vault(vault):
        DB.rooms.update_one(
            {'_id': user_id, 'docs': {'$exists': True}},
            {'$unset': {
                'docs': '',
                'folders': '',
                'active_id': '',
                'layout': '',
                'volumes': '',
                'script': '',
            }},
        )
        return {
            'version': 3,
            'vault': {'iv': vault['iv'], 'ct': vault['ct']},
            'savedAt': settings.get('saved_at') or 0,
        }
    return {'empty': True}


def save_vault(user_id, vault, saved_at):
    stamp = saved_at or int(time.time() * 1000)
    DB.rooms.replace_one(
        {'_id': user_id},
        {'_id': user_id, 'saved_at': stamp, 'vault': vault, 'quiet': 0, 'today_words': 0},
        upsert=True,
    )


def user_from_token(token):
    digest = token_hash(token)
    if not digest:
        return None
    session = DB.sessions.find_one({'_id': digest})
    if not session:
        return None
    if int(time.time()) - int(session.get('created') or 0) > SESSION_SECONDS:
        DB.sessions.delete_one({'_id': digest})
        return None
    return user_row(DB.users.find_one({'_id': session.get('user_id')}))


def open_session(user_id):
    token = secrets.token_urlsafe(32)
    DB.sessions.insert_one({'_id': token_hash(token), 'user_id': user_id, 'created': int(time.time())})
    stale = list(DB.sessions.find({'user_id': user_id}, {'_id': 1}).sort('created', -1))
    extra = [row['_id'] for row in stale[8:]]
    if extra:
        DB.sessions.delete_many({'_id': {'$in': extra}})
    return token


def drop_sessions(user_id):
    DB.sessions.delete_many({'user_id': user_id})


class Handler(SimpleHTTPRequestHandler):
    server_version = 'Pervaz'
    sys_version = ''

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def setup(self):
        super().setup()
        self.request.settimeout(20)

    def log_message(self, fmt, *args):
        if not args:
            return
        line = str(args[0])
        if '?' in line:
            head, _, tail = line.partition('?')
            space = tail.rfind(' ')
            line = head + (tail[space:] if space >= 0 else '')
        if line.startswith(('GET /api', 'POST ', 'PUT ')):
            super().log_message(fmt, line, *args[1:])

    def handle_error(self):
        exc = sys.exc_info()[0]
        name = exc.__name__ if exc else 'error'
        print('İstek tamamlanamadı: %s' % name, flush=True)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Content-Security-Policy', "; ".join((
            "default-src 'self'",
            "script-src 'self'",
            "style-src 'self' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data:",
            "connect-src 'self'",
            "object-src 'none'",
            "frame-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
        )))
        self.send_header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('X-Permitted-Cross-Domain-Policies', 'none')
        if PUBLIC_URL.startswith('https://'):
            self.send_header('Strict-Transport-Security', 'max-age=15552000')
        super().end_headers()

    def session_cookie(self, value, clear=False):
        parts = [
            'oda=' + ('' if clear else value),
            'HttpOnly',
            'SameSite=Strict',
            'Path=/',
            'Max-Age=' + ('0' if clear else str(SESSION_SECONDS)),
        ]
        if PUBLIC_URL.startswith('https://'):
            parts.append('Secure')
        return '; '.join(parts)

    def origin_ok(self):
        origin = self.headers.get('Origin', '').strip()
        if not origin:
            referer = self.headers.get('Referer', '').strip()
            parsed_ref = urlparse(referer)
            if parsed_ref.scheme and parsed_ref.netloc:
                origin = parsed_ref.scheme + '://' + parsed_ref.netloc
        parsed = urlparse(origin)
        if parsed.scheme not in ('http', 'https') or not parsed.netloc:
            return False
        host = self.headers.get('Host', '').strip()
        if parsed.netloc == host:
            return True
        public = urlparse(PUBLIC_URL)
        return public.scheme == parsed.scheme and public.netloc == parsed.netloc

    def end_json(self, code, payload, cookie=None, clear_cookie=False, extra=None):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        if extra:
            for key, value in extra:
                self.send_header(key, value)
        if cookie:
            self.send_header('Set-Cookie', self.session_cookie(cookie))
        if clear_cookie:
            self.send_header('Set-Cookie', self.session_cookie('', clear=True))
        self.end_headers()
        self.wfile.write(body)

    def client_ip(self):
        return self.client_address[0]

    def limited(self, bucket, limit, window):
        if GATE.allow(bucket, limit, window):
            return False
        self.end_json(429, err('wait', 'Biraz bekle'), extra=[('Retry-After', str(int(window)))])
        return True

    def translate_path(self, path):
        raw = unquote(urlparse(path).path).replace('\\', '/')
        if '\x00' in raw:
            return MISSING
        normalized = posixpath.normpath(raw)
        if not normalized.startswith('/'):
            normalized = '/' + normalized
        parts = [part for part in normalized.split('/') if part and part not in ('.', '..')]
        if any(part.startswith('.') for part in parts):
            return MISSING
        root = os.path.realpath(ROOT)
        candidate = os.path.realpath(os.path.join(root, *parts)) if parts else root
        if candidate != root and not candidate.startswith(root + os.sep):
            return MISSING
        data_root = os.path.realpath(os.path.join(root, 'data'))
        if candidate == data_root or candidate.startswith(data_root + os.sep):
            return MISSING
        name = os.path.basename(candidate)
        blocked = ('.py', '.pyc', '.pyo', '.key', '.env', '.pem', '.sqlite', '.db', '.log', '.bak')
        if name.startswith('.') or name.endswith(blocked) or '__pycache__' in parts:
            return MISSING
        return candidate

    def list_directory(self, path):
        self.send_error(404)
        return None

    def read_json(self):
        try:
            length = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            length = 0
        if length < 0 or length > 2_000_000:
            return None
        try:
            return json.loads(self.rfile.read(length).decode('utf-8'))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None

    def token(self):
        header = self.headers.get('Cookie', '')
        for part in header.split(';'):
            part = part.strip()
            if part.startswith('oda='):
                return part[4:]
        return ''

    def do_GET(self):
        path = urlparse(self.path).path
        if path.startswith('/api/'):
            self.route('GET', path)
            return
        if path == '/data' or path.startswith('/data/'):
            self.send_error(404)
            return
        super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if path.startswith('/api/'):
            self.route('POST', path)
            return
        self.send_error(404)

    def do_PUT(self):
        path = urlparse(self.path).path
        if path.startswith('/api/'):
            self.route('PUT', path)
            return
        self.send_error(404)

    def route(self, method, path):
        if method in ('POST', 'PUT') and not self.origin_ok():
            self.read_json()
            self.end_json(403, err('origin', 'İstek kabul edilmedi'))
            return
        if path == '/api/register' and method == 'POST':
            self.register()
        elif path == '/api/salt' and method == 'POST':
            self.account_salt()
        elif path == '/api/login' and method == 'POST':
            self.login()
        elif path == '/api/logout' and method == 'POST':
            self.logout()
        elif path == '/api/forgot' and method == 'POST':
            self.forgot()
        elif path == '/api/reset/verify' and method == 'POST':
            self.reset_verify()
        elif path == '/api/reset' and method == 'POST':
            self.reset_password()
        elif path == '/api/email' and method == 'POST':
            self.set_email()
        elif path == '/api/wrap' and method == 'POST':
            self.store_missing_wrap()
        elif path == '/api/me' and method == 'GET':
            self.me()
        elif path == '/api/room' and method == 'GET':
            self.read_room()
        elif path == '/api/room' and method == 'PUT':
            self.write_room()
        else:
            self.end_json(404, err('missing', 'Bulunamadı'))

    def register(self):
        payload = self.read_json()
        if self.limited('reg:' + self.client_ip(), 8, 3600):
            return
        if not isinstance(payload, dict):
            self.end_json(400, err('bad', 'İstek okunamadı'))
            return
        name_hash = clean_hash(payload.get('nameHash'))
        kdf_salt = b64_bytes(payload.get('kdfSalt'), 16)
        verifier = b64_bytes(payload.get('verifier'), 32)
        raw_mail = payload.get('email')
        email = None
        if raw_mail not in (None, ''):
            email = clean_email(raw_mail)
            if not email:
                self.end_json(400, err('mailBad', 'E-posta adresi geçersiz'))
                return
        pass_wrap = clean_vault(payload.get('passWrap'))
        data_key = b64_bytes(payload.get('dataKey'), 32)
        if not name_hash:
            self.end_json(400, err('name', 'Rumuzunu yaz'))
            return
        if not kdf_salt or not verifier or not pass_wrap or not data_key:
            self.end_json(400, err('passShort', 'Parola en az 8 karakter olmalı'))
            return
        try:
            recovery = seal_recovery(data_key)
        except Exception:
            self.end_json(500, err('lock', 'Şifre hazırlanamadı'))
            return
        digest = hashlib.sha256(verifier).digest()
        now = int(time.time())
        if DB.users.find_one({'name_hash': name_hash}):
            self.end_json(409, err('nameTaken', 'Bu rumuz kullanılıyor'))
            return
        if email and DB.users.find_one({'email': email}):
            self.end_json(409, err('mailTaken', 'Bu e-posta kullanılıyor'))
            return
        user_id = next_id('users')
        user_doc = {
            '_id': user_id,
            'name': name_hash,
            'name_hash': name_hash,
            'salt': kdf_salt,
            'password_hash': digest,
            'created': now,
            'kdf_salt': kdf_salt,
            'pass_wrap': store_wrap(pass_wrap),
            'recovery_wrap': recovery,
        }
        if email:
            user_doc['email'] = email
        try:
            DB.users.insert_one(user_doc)
        except DuplicateKeyError as err:
            if 'email' in str(err).lower():
                self.end_json(409, err('mailTaken', 'Bu e-posta kullanılıyor'))
            else:
                self.end_json(409, err('nameTaken', 'Bu rumuz kullanılıyor'))
            return
        body = {'ok': True}
        if not email:
            body['needsEmail'] = True
        self.end_json(200, body, cookie=open_session(user_id))

    def account_salt(self):
        payload = self.read_json()
        if self.limited('salt:' + self.client_ip(), 30, 900):
            return
        name_hash = clean_hash(payload.get('nameHash')) if isinstance(payload, dict) else None
        if not name_hash:
            self.end_json(400, err('name', 'Rumuzunu yaz'))
            return
        row = user_row(DB.users.find_one({'name_hash': name_hash}))
        if row and row['kdf_salt']:
            self.end_json(200, {'salt': base64.b64encode(row['kdf_salt']).decode('ascii')})
            return
        if row:
            self.end_json(200, {'legacy': True})
            return
        self.end_json(200, {'salt': base64.b64encode(cover_salt(name_hash)).decode('ascii')})

    def login(self):
        payload = self.read_json()
        if self.limited('login-ip:' + self.client_ip(), 12, 900):
            return
        if not isinstance(payload, dict):
            self.end_json(400, err('bad', 'İstek okunamadı'))
            return
        name_hash = clean_hash(payload.get('nameHash'))
        if name_hash and self.limited('login-name:' + name_hash, 12, 900):
            return
        verifier = b64_bytes(payload.get('verifier'), 32)
        row = user_row(DB.users.find_one({'name_hash': name_hash or ''}))
        if not row:
            digest = hashlib.sha256(verifier or (b'\x00' * 32)).digest()
            same_bytes(digest, hashlib.sha256(b'\x00' * 32).digest())
            self.end_json(401, err('auth', 'Ad veya parola yanlış'))
            return
        if row['kdf_salt']:
            if not verifier:
                self.end_json(401, err('auth', 'Ad veya parola yanlış'))
                return
            digest = hashlib.sha256(verifier).digest()
            if not same_bytes(digest, row['password_hash']):
                self.end_json(401, err('auth', 'Ad veya parola yanlış'))
                return
        else:
            password = payload.get('password') if isinstance(payload.get('password'), str) else ''
            if not clean_password(password):
                self.end_json(401, err('auth', 'Ad veya parola yanlış'))
                return
            _, digest = hash_password(password, row['salt'])
            if not same_bytes(digest, row['password_hash']):
                self.end_json(401, err('auth', 'Ad veya parola yanlış'))
                return
            kdf_salt = b64_bytes(payload.get('kdfSalt'), 16)
            if not verifier or not kdf_salt:
                self.end_json(401, err('auth', 'Ad veya parola yanlış'))
                return
            pass_wrap = clean_vault(payload.get('passWrap'))
            data_key = b64_bytes(payload.get('dataKey'), 32)
            fields = {
                'kdf_salt': kdf_salt,
                'salt': kdf_salt,
                'password_hash': hashlib.sha256(verifier).digest(),
            }
            if pass_wrap and data_key:
                try:
                    fields['recovery_wrap'] = seal_recovery(data_key)
                except Exception:
                    self.end_json(500, err('lock', 'Şifre hazırlanamadı'))
                    return
                fields['pass_wrap'] = store_wrap(pass_wrap)
            DB.users.update_one({'_id': row['id']}, {'$set': fields})
        body, token = self.login_body(row['id'], payload)
        self.end_json(200, body, cookie=token)

    def login_body(self, user_id, payload):
        row = user_row(DB.users.find_one({'_id': user_id}))
        email_error = None
        if row and not row['email']:
            mail = clean_email(payload.get('email'))
            if mail:
                taken = DB.users.find_one({'email': mail})
                if taken and taken['_id'] != user_id:
                    email_error = 'mailTaken'
                else:
                    DB.users.update_one({'_id': user_id}, {'$set': {'email': mail}})
        fresh = user_row(DB.users.find_one({'_id': user_id}))
        body = {'ok': True}
        wrap = wrap_blob(fresh['pass_wrap']) if fresh else None
        if wrap:
            body['passWrap'] = wrap
        if fresh and fresh['email']:
            body['email'] = fresh['email']
        if email_error:
            body['emailError'] = 'Bu e-posta kullanılıyor'
            body['emailErrorCode'] = email_error
        return body, open_session(user_id)

    def forgot(self):
        started = time.monotonic()
        payload = self.read_json()
        if self.limited('forgot-ip:' + self.client_ip(), 5, 3600):
            return
        email = clean_email(payload.get('email')) if isinstance(payload, dict) else None
        mail_lang = 'en' if isinstance(payload, dict) and payload.get('lang') == 'en' else 'tr'
        if not email:
            self.end_json(400, err('mail', 'E-posta adresini yaz'))
            return
        if self.limited('forgot-mail:' + email, 3, 3600):
            return
        if not smtp_ready():
            self.end_json(503, err('mailDown', 'E-mail şu an gönderilemiyor'))
            return
        raw = None
        DB.resets.delete_many({'expires': {'$lt': int(time.time())}})
        row = user_row(DB.users.find_one({'email': email}))
        if row and wrap_blob(row['recovery_wrap']):
            raw = secrets.token_urlsafe(32)
            digest = token_hash(raw)
            DB.resets.delete_many({'user_id': row['id']})
            DB.resets.insert_one({
                '_id': digest,
                'user_id': row['id'],
                'expires': int(time.time()) + RESET_SECONDS,
            })
        if raw and not send_reset_mail(email, raw, mail_lang):
            DB.resets.delete_one({'_id': token_hash(raw)})
            self.end_json(503, err('mailFail', 'E-mail gönderilemedi'))
            return
        if not raw:
            remain = 1.0 - (time.monotonic() - started)
            if remain > 0:
                time.sleep(remain)
        self.end_json(200, {'ok': True, 'note': FORGOT_NOTE})

    def reset_row(self, digest):
        if not digest:
            return None
        token = DB.resets.find_one({'_id': digest})
        if not token:
            return None
        if int(token.get('expires') or 0) < int(time.time()):
            DB.resets.delete_one({'_id': digest})
            return None
        user = user_row(DB.users.find_one({'_id': token.get('user_id')}))
        if not user:
            return None
        return {
            'expires': token['expires'],
            'user_id': user['id'],
            'name_hash': user['name_hash'],
            'recovery_wrap': user['recovery_wrap'],
        }

    def reset_verify(self):
        payload = self.read_json()
        if self.limited('reset-verify:' + self.client_ip(), 20, 3600):
            return
        digest = token_hash(payload.get('token')) if isinstance(payload, dict) else None
        row = self.reset_row(digest)
        key = open_recovery(row['recovery_wrap']) if row else None
        if not key:
            self.end_json(400, err('resetBad', 'Bağlantının süresi dolmuş veya bağlantı geçersiz'))
            return
        self.end_json(200, {'ok': True, 'dataKey': base64.b64encode(key).decode('ascii')})

    def reset_password(self):
        payload = self.read_json()
        if self.limited('reset:' + self.client_ip(), 8, 3600):
            return
        if not isinstance(payload, dict):
            self.end_json(400, err('bad', 'İstek okunamadı'))
            return
        digest = token_hash(payload.get('token'))
        name_hash = clean_hash(payload.get('nameHash'))
        verifier = b64_bytes(payload.get('verifier'), 32)
        kdf_salt = b64_bytes(payload.get('kdfSalt'), 16)
        pass_wrap = clean_vault(payload.get('passWrap'))
        if not digest or not name_hash or not verifier or not kdf_salt or not pass_wrap:
            self.end_json(400, err('resetBad', 'Bağlantının süresi dolmuş veya bağlantı geçersiz'))
            return
        row = self.reset_row(digest)
        if not row:
            self.end_json(400, err('resetBad', 'Bağlantının süresi dolmuş veya bağlantı geçersiz'))
            return
        if not same_bytes(row['name_hash'].encode('ascii'), name_hash.encode('ascii')):
            self.end_json(400, err('nameMismatch', 'Bu rumuz, bağlantıdaki hesapla eşleşmiyor'))
            return
        DB.users.update_one({'_id': row['user_id']}, {'$set': {
            'kdf_salt': kdf_salt,
            'salt': kdf_salt,
            'password_hash': hashlib.sha256(verifier).digest(),
            'pass_wrap': store_wrap(pass_wrap),
        }})
        DB.resets.delete_many({'user_id': row['user_id']})
        drop_sessions(row['user_id'])
        self.end_json(200, {'ok': True}, cookie=open_session(row['user_id']))

    def set_email(self):
        user = self.current_user()
        if not user:
            if self.limited('mail-anon:' + self.client_ip(), 10, 3600):
                return
            self.end_json(401, err('noSession', 'Oturum açık değil'))
            return
        payload = self.read_json()
        if self.limited('mail:' + str(user['id']), 8, 3600):
            return
        email = clean_email(payload.get('email')) if isinstance(payload, dict) else None
        if not email:
            self.end_json(400, err('mail', 'E-posta adresini yaz'))
            return
        taken = DB.users.find_one({'email': email})
        if taken and taken['_id'] != user['id']:
            self.end_json(409, err('mailTaken', 'Bu e-posta kullanılıyor'))
            return
        try:
            DB.users.update_one({'_id': user['id']}, {'$set': {'email': email}})
        except DuplicateKeyError:
            self.end_json(409, err('mailTaken', 'Bu e-posta kullanılıyor'))
            return
        self.end_json(200, {'ok': True})

    def store_missing_wrap(self):
        user = self.current_user()
        if not user:
            if self.limited('wrap-anon:' + self.client_ip(), 10, 3600):
                return
            self.end_json(401, err('noSession', 'Oturum açık değil'))
            return
        payload = self.read_json()
        if self.limited('wrap:' + str(user['id']), 8, 3600):
            return
        if not isinstance(payload, dict):
            self.end_json(400, err('bad', 'İstek okunamadı'))
            return
        pass_wrap = clean_vault(payload.get('passWrap'))
        data_key = b64_bytes(payload.get('dataKey'), 32)
        if not pass_wrap or not data_key:
            self.end_json(400, err('bad', 'İstek okunamadı'))
            return
        try:
            recovery = seal_recovery(data_key)
        except Exception:
            self.end_json(500, err('lock', 'Şifre hazırlanamadı'))
            return
        row = user_row(DB.users.find_one({'_id': user['id']}))
        if not row:
            self.end_json(401, err('noSession', 'Oturum açık değil'))
            return
        empty = {'$in': [None, '']}
        missing = lambda field: {'$or': [{field: empty}, {field: {'$exists': False}}]}
        if not row['pass_wrap']:
            DB.users.update_one(
                {'_id': user['id'], **missing('pass_wrap')},
                {'$set': {'pass_wrap': store_wrap(pass_wrap)}},
            )
        if not row['recovery_wrap']:
            DB.users.update_one(
                {'_id': user['id'], **missing('recovery_wrap')},
                {'$set': {'recovery_wrap': recovery}},
            )
        self.end_json(200, {'ok': True})

    def logout(self):
        if self.limited('out:' + self.client_ip(), 30, 60):
            return
        digest = token_hash(self.token())
        if digest:
            DB.sessions.delete_one({'_id': digest})
        self.end_json(200, {'ok': True}, clear_cookie=True)

    def current_user(self):
        row = user_from_token(self.token())
        if not row:
            return None
        return {'id': row['id'], 'name': row['name']}

    def me(self):
        if self.limited('me:' + self.client_ip(), 90, 60):
            return
        row = user_from_token(self.token())
        if not row:
            self.end_json(401, err('noSession', 'Oturum açık değil'))
            return
        self.end_json(200, {'ok': True, 'email': row.get('email') or ''})

    def read_room(self):
        if self.limited('room-read:' + self.client_ip(), 90, 60):
            return
        user = self.current_user()
        if not user:
            self.end_json(401, err('noSession', 'Oturum açık değil'))
            return
        self.end_json(200, room_json(user['id']))

    def write_room(self):
        user = self.current_user()
        if not user:
            if self.limited('room-anon:' + self.client_ip(), 20, 60):
                return
            self.end_json(401, err('noSession', 'Oturum açık değil'))
            return
        payload = self.read_json()
        if self.limited('room:' + str(user['id']), 60, 60):
            return
        if not isinstance(payload, dict) or payload.get('version') != 3:
            self.end_json(409, err('refresh', 'Sayfayı yenile'))
            return
        vault = clean_vault(payload.get('vault'))
        if not vault:
            self.end_json(400, err('room', 'Oda verisi okunamadı'))
            return
        saved_at = as_int(payload.get('savedAt'))
        save_vault(user['id'], vault, saved_at)
        self.end_json(200, {'ok': True})


def main():
    load_pepper()
    try:
        init_db()
    except SystemExit:
        raise
    except Exception:
        raise SystemExit('Veritabanına bağlanılamadı')
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print('Hesaplar MongoDB', flush=True)
    if smtp_ready():
        print('E-mail yolu açık', flush=True)
    host, port = server.server_address[:2]
    if ':' in str(host):
        host = '[%s]' % host
    print('Çalışıyor: http://%s:%s' % (host, port), flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
