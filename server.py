#!/usr/bin/env python3
"""Pervaz: oda dosyaları ve hesaba bağlı arşiv."""

import base64
import hashlib
import json
import os
import posixpath
import re
import secrets
import smtplib
import sqlite3
import threading
import time
from collections import deque
from email.message import EmailMessage
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse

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
PORT = int(os.environ.get('PORT', '8765'))
PUBLIC_URL = os.environ.get('ODA_PUBLIC_URL', 'http://127.0.0.1:%s' % PORT).rstrip('/')
SESSION_SECONDS = 30 * 24 * 60 * 60
RESET_SECONDS = 60 * 60
PBKDF2_ROUNDS = 200_000
FORGOT_NOTE = 'Bu adres kayıtlıysa e-mail yola çıkar.'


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
            if len(self.hits) > 2000:
                stale = [name for name, queued in self.hits.items() if name != key and (not queued or queued[-1] < now - 3600)]
                for name in stale:
                    self.hits.pop(name, None)
            if len(bucket) >= limit:
                return False
            bucket.append(now)
            return True


GATE = RateGate()
ID_RE = re.compile(r'^[A-Za-z0-9_-]{1,40}$')
TIMES = ('sabah', 'gun', 'aksam', 'gece')
VOLUME_NAMES = (
    'daktilo', 'master', 'rain', 'forest', 'ocean', 'fire', 'cafe', 'white', 'pink', 'brown',
)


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


def import_sqlite():
    path = os.path.join(ROOT, 'data', 'oda.sqlite')
    if not os.path.isfile(path):
        return
    src = sqlite3.connect(path)
    src.row_factory = sqlite3.Row
    try:
        rows = src.execute('SELECT * FROM users').fetchall()
        highest = 0
        for row in rows:
            name_hash = row['name_hash'] or ''
            if not name_hash:
                folded = ' '.join((row['name'] or '').split())
                if re.fullmatch(r'[0-9a-f]{64}', folded):
                    name_hash = folded
                elif folded:
                    name_hash = hashlib.sha256(folded.encode('utf-8')).hexdigest()
            if not name_hash:
                continue
            highest = max(highest, int(row['id']))
            existing = DB.users.find_one({'name_hash': name_hash})
            if existing:
                user_id = existing['_id']
            else:
                user_id = int(row['id'])
                user = {
                    '_id': user_id,
                    'name': name_hash,
                    'name_hash': name_hash,
                    'salt': as_bytes(row['salt']),
                    'password_hash': as_bytes(row['password_hash']),
                    'created': int(row['created'] or 0),
                }
                if row['kdf_salt']:
                    user['kdf_salt'] = as_bytes(row['kdf_salt'])
                if row['email']:
                    user['email'] = row['email']
                if row['pass_wrap']:
                    user['pass_wrap'] = row['pass_wrap']
                if row['recovery_wrap']:
                    user['recovery_wrap'] = row['recovery_wrap']
                DB.users.insert_one(user)
            if DB.rooms.find_one({'_id': user_id}):
                continue
            room = src.execute('SELECT * FROM settings WHERE user_id = ?', (row['id'],)).fetchone()
            if not room:
                continue
            doc = {'_id': user_id}
            for key in (
                'active_id', 'time', 'time_mode', 'quiet', 'backed_at', 'today_day',
                'today_words', 'layout', 'volumes', 'script', 'saved_at', 'vault',
            ):
                if key in room.keys() and room[key] is not None:
                    doc[key] = room[key]
            DB.rooms.insert_one(doc)
        if highest:
            DB.counters.update_one({'_id': 'users'}, {'$max': {'n': highest}}, upsert=True)
    finally:
        src.close()


def init_db():
    global CLIENT, DB
    if not MONGO_URL:
        raise SystemExit('ODA_MONGO_URL yok')
    CLIENT = MongoClient(MONGO_URL, serverSelectionTimeoutMS=8000)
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
    import_sqlite()


def clean_id(value):
    if not isinstance(value, str):
        return None
    value = value.strip()
    if not ID_RE.fullmatch(value):
        return None
    return value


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


def smtp_ready():
    host = os.environ.get('ODA_SMTP_HOST', '').strip()
    sender = os.environ.get('ODA_SMTP_FROM', '').strip()
    if not host or not sender:
        return None
    try:
        port = int(os.environ.get('ODA_SMTP_PORT', '587'))
    except ValueError:
        return None
    if port < 1 or port > 65535:
        return None
    return {
        'host': host,
        'port': port,
        'user': os.environ.get('ODA_SMTP_USER', ''),
        'password': os.environ.get('ODA_SMTP_PASSWORD', ''),
        'sender': sender,
        'tls': os.environ.get('ODA_SMTP_TLS', '1') != '0',
    }


def send_reset_mail(email, token, lang='tr'):
    cfg = smtp_ready()
    if not cfg:
        return False
    link = PUBLIC_URL + '/?reset=' + token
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
    try:
        if cfg['port'] == 465:
            client = smtplib.SMTP_SSL(cfg['host'], cfg['port'], timeout=15)
        else:
            client = smtplib.SMTP(cfg['host'], cfg['port'], timeout=15)
        with client:
            client.ehlo()
            if cfg['tls'] and cfg['port'] != 465:
                client.starttls()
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
    return int(value)


def as_bool(value):
    return 1 if value is True or value == 1 else 0


def clean_point(value):
    if not isinstance(value, dict):
        return None
    x = value.get('x')
    y = value.get('y')
    if isinstance(x, bool) or isinstance(y, bool):
        return None
    if not isinstance(x, (int, float)) or not isinstance(y, (int, float)):
        return None
    return {'x': x, 'y': y}


def clean_layout(value):
    layout = {'machineX': 0, 'cup': None, 'mantel': None}
    if not isinstance(value, dict):
        return layout
    if not isinstance(value.get('machineX'), bool) and isinstance(value.get('machineX'), (int, float)):
        layout['machineX'] = value['machineX']
    layout['cup'] = clean_point(value.get('cup'))
    layout['mantel'] = clean_point(value.get('mantel'))
    return layout


def clean_volumes(value):
    volumes = {}
    if not isinstance(value, dict):
        return volumes
    for name in VOLUME_NAMES:
        level = value.get(name)
        if isinstance(level, bool) or not isinstance(level, (int, float)):
            continue
        volumes[name] = max(0, min(1, float(level)))
    return volumes


def clean_choice(value, allowed, default):
    return value if value in allowed else default


def clean_script(value):
    raw = value if isinstance(value, dict) else {}
    return {
        'font': clean_choice(raw.get('font'), ('daktilo', 'kitap', 'mektup'), 'daktilo'),
        'size': clean_choice(raw.get('size'), ('kucuk', 'orta', 'buyuk'), 'orta'),
        'leading': clean_choice(raw.get('leading'), ('sik', 'orta', 'ferah'), 'orta'),
        'measure': clean_choice(raw.get('measure'), ('dar', 'orta', 'genis'), 'orta'),
        'rule': raw.get('rule') is True,
        'bell': raw.get('bell') is not False,
        'ink': 'kirmizi' if raw.get('ink') == 'kirmizi' else 'siyah',
    }


def clean_room(payload):
    if not isinstance(payload, dict):
        return None
    folders = []
    seen_folders = set()
    raw_folders = payload.get('folders') if isinstance(payload.get('folders'), list) else []
    for index, raw in enumerate(raw_folders[:200]):
        if not isinstance(raw, dict):
            continue
        folder_id = clean_id(raw.get('id'))
        name = raw.get('name')
        if not folder_id or folder_id in seen_folders or not isinstance(name, str):
            continue
        name = name.strip()[:40]
        if not name:
            continue
        seen_folders.add(folder_id)
        folders.append({'id': folder_id, 'name': name, 'position': len(folders)})
    docs = []
    seen_docs = set()
    raw_docs = payload.get('docs') if isinstance(payload.get('docs'), list) else []
    for raw in raw_docs[:2000]:
        if not isinstance(raw, dict) or not isinstance(raw.get('body'), str):
            continue
        doc_id = clean_id(raw.get('id'))
        if not doc_id or doc_id in seen_docs:
            continue
        seen_docs.add(doc_id)
        folder_id = clean_id(raw.get('folderId'))
        if folder_id not in seen_folders:
            folder_id = None
        piece_id = clean_id(raw.get('pieceId'))
        title = raw.get('title') if isinstance(raw.get('title'), str) else ''
        docs.append({
            'id': doc_id,
            'title': title[:80],
            'custom_title': as_bool(raw.get('customTitle')),
            'body': raw.get('body')[:400000],
            'cursor_at': max(0, as_int(raw.get('cursor'))),
            'updated': as_int(raw.get('updated'), int(time.time() * 1000)),
            'folder_id': folder_id,
            'shelved': as_bool(raw.get('shelved')),
            'piece_id': piece_id,
            'sheet_no': max(1, as_int(raw.get('sheetNo'), 1)),
            'position': len(docs),
        })
    active_id = clean_id(payload.get('activeId'))
    if active_id not in seen_docs:
        active_id = docs[0]['id'] if docs else None
    clock = payload.get('time') if payload.get('time') in TIMES else 'aksam'
    mode = payload.get('timeMode') if payload.get('timeMode') in ('auto', 'manual') else 'manual'
    today = payload.get('today') if isinstance(payload.get('today'), dict) else {}
    today_day = today.get('day') if isinstance(today.get('day'), str) else ''
    return {
        'active_id': active_id,
        'time': clock,
        'time_mode': mode,
        'quiet': as_bool(payload.get('quiet')),
        'backed_at': as_int(payload.get('backedAt')) if isinstance(payload.get('backedAt'), (int, float)) and not isinstance(payload.get('backedAt'), bool) else None,
        'today_day': today_day[:12],
        'today_words': max(0, as_int(today.get('words'))),
        'layout': clean_layout(payload.get('layout')),
        'volumes': clean_volumes(payload.get('volumes')),
        'script': clean_script(payload.get('script')),
        'saved_at': max(0, as_int(payload.get('savedAt'))),
        'folders': folders,
        'docs': docs,
    }


def stored_json(value):
    if value is None:
        return None
    if isinstance(value, (dict, list)):
        return value
    if isinstance(value, str):
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            return None
    return None


def room_json(user_id):
    settings = DB.rooms.find_one({'_id': user_id})
    if not settings:
        return {'empty': True}
    folders = [
        {'id': row['id'], 'name': row['name']}
        for row in (settings.get('folders') or [])
    ]
    docs = []
    for row in settings.get('docs') or []:
        docs.append({
            'id': row['id'],
            'title': row.get('title') or '',
            'customTitle': bool(row.get('custom_title')),
            'body': row.get('body') or '',
            'cursor': row.get('cursor_at') or 0,
            'updated': row.get('updated') or 0,
            'folderId': row.get('folder_id'),
            'shelved': bool(row.get('shelved')),
            'pieceId': row.get('piece_id'),
            'sheetNo': row.get('sheet_no') or 1,
        })
    layout = stored_json(settings.get('layout'))
    volumes = stored_json(settings.get('volumes'))
    script = stored_json(settings.get('script'))
    vault = stored_json(settings.get('vault'))
    if isinstance(vault, dict) and clean_vault(vault):
        return {
            'version': 3,
            'vault': {'iv': vault['iv'], 'ct': vault['ct']},
            'savedAt': settings.get('saved_at') or 0,
        }
    if not docs and not folders:
        return {'empty': True}
    return {
        'version': 3,
        'activeId': settings.get('active_id'),
        'time': settings.get('time'),
        'timeMode': settings.get('time_mode'),
        'quiet': bool(settings.get('quiet')),
        'backedAt': settings.get('backed_at'),
        'today': {'day': settings.get('today_day') or '', 'words': settings.get('today_words') or 0},
        'layout': layout,
        'volumes': volumes,
        'script': clean_script(script),
        'savedAt': settings.get('saved_at') or 0,
        'folders': folders,
        'docs': docs,
    }


def save_vault(user_id, vault, saved_at):
    stamp = saved_at or int(time.time() * 1000)
    DB.rooms.replace_one(
        {'_id': user_id},
        {'_id': user_id, 'saved_at': stamp, 'vault': vault, 'quiet': 0, 'today_words': 0},
        upsert=True,
    )


def save_room(user_id, room):
    DB.rooms.replace_one(
        {'_id': user_id},
        {
            '_id': user_id,
            'active_id': room['active_id'],
            'time': room['time'],
            'time_mode': room['time_mode'],
            'quiet': 1 if room['quiet'] else 0,
            'backed_at': room['backed_at'],
            'today_day': room['today_day'],
            'today_words': room['today_words'],
            'layout': room['layout'],
            'volumes': room['volumes'],
            'script': room['script'],
            'saved_at': room['saved_at'] or int(time.time() * 1000),
            'folders': room['folders'],
            'docs': room['docs'],
        },
        upsert=True,
    )


def user_from_token(token):
    if not token:
        return None
    session = DB.sessions.find_one({'_id': token})
    if not session:
        return None
    if int(time.time()) - int(session.get('created') or 0) > SESSION_SECONDS:
        DB.sessions.delete_one({'_id': token})
        return None
    user = DB.users.find_one({'_id': session.get('user_id')})
    if not user:
        return None
    return {'id': user['_id'], 'name': user.get('name') or ''}


def open_session(user_id):
    token = secrets.token_urlsafe(32)
    DB.sessions.insert_one({'_id': token, 'user_id': user_id, 'created': int(time.time())})
    stale = list(DB.sessions.find({'user_id': user_id}, {'_id': 1}).sort('created', -1))
    extra = [row['_id'] for row in stale[8:]]
    if extra:
        DB.sessions.delete_many({'_id': {'$in': extra}})
    return token


class Handler(SimpleHTTPRequestHandler):
    server_version = 'Pervaz'
    sys_version = ''

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def setup(self):
        super().setup()
        self.request.settimeout(20)

    def log_message(self, fmt, *args):
        if str(args[0]).startswith('GET /api') or str(args[0]).startswith('PUT') or str(args[0]).startswith('POST'):
            super().log_message(fmt, *args)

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
            "img-src 'self'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
        )))
        self.send_header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
        super().end_headers()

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
            self.send_header('Set-Cookie', 'oda=' + cookie + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + str(SESSION_SECONDS))
        if clear_cookie:
            self.send_header('Set-Cookie', 'oda=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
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
        if name.startswith('.') or name.endswith(('.py', '.sqlite', '.sqlite-wal', '.sqlite-shm', '.key', '.env', '.pem')):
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
        email = clean_email(payload.get('email'))
        pass_wrap = clean_vault(payload.get('passWrap'))
        data_key = b64_bytes(payload.get('dataKey'), 32)
        if not name_hash:
            self.end_json(400, err('name', 'Adını yaz'))
            return
        if not email:
            self.end_json(400, err('mail', 'E-posta adresini yaz'))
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
            self.end_json(409, err('nameTaken', 'Bu ad kullanılıyor'))
            return
        if DB.users.find_one({'email': email}):
            self.end_json(409, err('mailTaken', 'Bu e-posta kullanılıyor'))
            return
        user_id = next_id('users')
        try:
            DB.users.insert_one({
                '_id': user_id,
                'name': name_hash,
                'name_hash': name_hash,
                'salt': kdf_salt,
                'password_hash': digest,
                'created': now,
                'kdf_salt': kdf_salt,
                'email': email,
                'pass_wrap': store_wrap(pass_wrap),
                'recovery_wrap': recovery,
            })
        except DuplicateKeyError as err:
            if 'email' in str(err).lower():
                self.end_json(409, err('mailTaken', 'Bu e-posta kullanılıyor'))
            else:
                self.end_json(409, err('nameTaken', 'Bu ad kullanılıyor'))
            return
        self.end_json(200, {'ok': True}, cookie=open_session(user_id))

    def account_salt(self):
        payload = self.read_json()
        if self.limited('salt:' + self.client_ip(), 30, 900):
            return
        name_hash = clean_hash(payload.get('nameHash')) if isinstance(payload, dict) else None
        if not name_hash:
            self.end_json(400, err('name', 'Adını yaz'))
            return
        row = user_row(DB.users.find_one({'name_hash': name_hash}))
        if row and row['kdf_salt']:
            self.end_json(200, {'salt': base64.b64encode(row['kdf_salt']).decode('ascii')})
            return
        if row:
            self.end_json(200, {'legacy': True})
            return
        fake = hashlib.sha256(b'pencere-onu-tuz|' + name_hash.encode('ascii')).digest()[:16]
        self.end_json(200, {'salt': base64.b64encode(fake).decode('ascii')})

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
            self.end_json(401, err('auth', 'Ad veya parola yanlış'))
            return
        if row['kdf_salt']:
            if not verifier:
                self.end_json(401, err('auth', 'Ad veya parola yanlış'))
                return
            digest = hashlib.sha256(verifier).digest()
            if not secrets.compare_digest(digest, row['password_hash']):
                self.end_json(401, err('auth', 'Ad veya parola yanlış'))
                return
        else:
            password = payload.get('password') if isinstance(payload.get('password'), str) else ''
            if not clean_password(password):
                self.end_json(401, err('auth', 'Ad veya parola yanlış'))
                return
            _, digest = hash_password(password, row['salt'])
            if not secrets.compare_digest(digest, row['password_hash']):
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
        if not fresh or not fresh['email']:
            body['needsEmail'] = True
        if email_error:
            body['emailError'] = 'Bu e-posta kullanılıyor'
            body['emailErrorCode'] = email_error
        return body, open_session(user_id)

    def forgot(self):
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
        if row['name_hash'] != name_hash:
            self.end_json(400, err('nameMismatch', 'Bu ad, bağlantıdaki hesapla eşleşmiyor'))
            return
        DB.users.update_one({'_id': row['user_id']}, {'$set': {
            'kdf_salt': kdf_salt,
            'salt': kdf_salt,
            'password_hash': hashlib.sha256(verifier).digest(),
            'pass_wrap': store_wrap(pass_wrap),
        }})
        DB.resets.delete_many({'user_id': row['user_id']})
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
        token = self.token()
        if token:
            DB.sessions.delete_one({'_id': token})
        self.end_json(200, {'ok': True}, clear_cookie=True)

    def current_user(self):
        row = user_from_token(self.token())
        if not row:
            return None
        return {'id': row['id'], 'name': row['name']}

    def me(self):
        if self.limited('me:' + self.client_ip(), 90, 60):
            return
        user = self.current_user()
        if not user:
            self.end_json(401, err('noSession', 'Oturum açık değil'))
            return
        self.end_json(200, {'ok': True})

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
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print('Pervaz http://%s:%s' % (HOST, PORT), flush=True)
    print('Hesaplar MongoDB', flush=True)
    if smtp_ready():
        print('E-mail yolu açık', flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
