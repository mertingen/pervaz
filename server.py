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

ROOT = os.path.dirname(os.path.abspath(__file__))


def load_smtp_env():
    path = os.path.join(ROOT, 'data', 'smtp.env')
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


load_smtp_env()
DB_PATH = os.environ.get('ODA_DB', os.path.join(ROOT, 'data', 'oda.sqlite'))
PEPPER_PATH = os.environ.get('ODA_RECOVERY_KEY', os.path.join(ROOT, 'data', 'recovery.key'))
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


def connect():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=5)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    conn.execute('PRAGMA journal_mode = WAL')
    return conn


def init_db():
    with connect() as conn:
        conn.executescript(
            '''
            CREATE TABLE IF NOT EXISTS users (
              id INTEGER PRIMARY KEY,
              name TEXT NOT NULL COLLATE NOCASE UNIQUE,
              salt BLOB NOT NULL,
              password_hash BLOB NOT NULL,
              created INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
              token TEXT PRIMARY KEY,
              user_id INTEGER NOT NULL REFERENCES users(id),
              created INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS folders (
              user_id INTEGER NOT NULL REFERENCES users(id),
              id TEXT NOT NULL,
              name TEXT NOT NULL,
              position INTEGER NOT NULL,
              PRIMARY KEY (user_id, id)
            );
            CREATE TABLE IF NOT EXISTS docs (
              user_id INTEGER NOT NULL REFERENCES users(id),
              id TEXT NOT NULL,
              title TEXT NOT NULL DEFAULT '',
              custom_title INTEGER NOT NULL DEFAULT 0,
              body TEXT NOT NULL DEFAULT '',
              cursor_at INTEGER NOT NULL DEFAULT 0,
              updated INTEGER NOT NULL,
              folder_id TEXT,
              shelved INTEGER NOT NULL DEFAULT 0,
              piece_id TEXT,
              sheet_no INTEGER NOT NULL DEFAULT 1,
              position INTEGER NOT NULL,
              PRIMARY KEY (user_id, id)
            );
            CREATE TABLE IF NOT EXISTS settings (
              user_id INTEGER PRIMARY KEY REFERENCES users(id),
              active_id TEXT,
              time TEXT,
              time_mode TEXT,
              quiet INTEGER NOT NULL DEFAULT 0,
              backed_at INTEGER,
              today_day TEXT,
              today_words INTEGER NOT NULL DEFAULT 0,
              layout TEXT,
              volumes TEXT,
              script TEXT,
              saved_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS reset_tokens (
              token_hash TEXT PRIMARY KEY,
              user_id INTEGER NOT NULL REFERENCES users(id),
              expires INTEGER NOT NULL
            );
            '''
        )
        columns = {row[1] for row in conn.execute('PRAGMA table_info(settings)')}
        if 'script' not in columns:
            conn.execute('ALTER TABLE settings ADD COLUMN script TEXT')
        if 'vault' not in columns:
            conn.execute('ALTER TABLE settings ADD COLUMN vault TEXT')
        user_cols = {row[1] for row in conn.execute('PRAGMA table_info(users)')}
        if 'name_hash' not in user_cols:
            conn.execute('ALTER TABLE users ADD COLUMN name_hash TEXT')
        if 'kdf_salt' not in user_cols:
            conn.execute('ALTER TABLE users ADD COLUMN kdf_salt BLOB')
        if 'email' not in user_cols:
            conn.execute('ALTER TABLE users ADD COLUMN email TEXT')
        if 'pass_wrap' not in user_cols:
            conn.execute('ALTER TABLE users ADD COLUMN pass_wrap TEXT')
        if 'recovery_wrap' not in user_cols:
            conn.execute('ALTER TABLE users ADD COLUMN recovery_wrap TEXT')
        conn.execute('CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users(email)')
        rows = conn.execute('SELECT id, name, name_hash FROM users').fetchall()
        for row in rows:
            current = row['name_hash']
            if not current:
                folded = ' '.join((row['name'] or '').split())
                if re.fullmatch(r'[0-9a-f]{64}', folded):
                    current = folded
                else:
                    current = hashlib.sha256(folded.encode('utf-8')).hexdigest()
            if row['name'] != current or row['name_hash'] != current:
                conn.execute(
                    'UPDATE users SET name = ?, name_hash = ? WHERE id = ?',
                    (current, current, row['id']),
                )
        conn.execute('CREATE UNIQUE INDEX IF NOT EXISTS users_name_hash ON users(name_hash)')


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


def room_json(conn, user_id):
    settings = conn.execute('SELECT * FROM settings WHERE user_id = ?', (user_id,)).fetchone()
    if not settings:
        return {'empty': True}
    folders = [
        {'id': row['id'], 'name': row['name']}
        for row in conn.execute(
            'SELECT id, name FROM folders WHERE user_id = ? ORDER BY position',
            (user_id,),
        )
    ]
    docs = []
    for row in conn.execute('SELECT * FROM docs WHERE user_id = ? ORDER BY position', (user_id,)):
        docs.append({
            'id': row['id'],
            'title': row['title'],
            'customTitle': bool(row['custom_title']),
            'body': row['body'],
            'cursor': row['cursor_at'],
            'updated': row['updated'],
            'folderId': row['folder_id'],
            'shelved': bool(row['shelved']),
            'pieceId': row['piece_id'],
            'sheetNo': row['sheet_no'],
        })
    try:
        layout = json.loads(settings['layout'] or 'null')
    except json.JSONDecodeError:
        layout = None
    try:
        volumes = json.loads(settings['volumes'] or 'null')
    except json.JSONDecodeError:
        volumes = None
    try:
        script = json.loads(settings['script'] or 'null')
    except (json.JSONDecodeError, KeyError, IndexError):
        script = None
    vault_raw = None
    try:
        vault_raw = settings['vault']
    except (KeyError, IndexError):
        vault_raw = None
    if vault_raw:
        try:
            vault = json.loads(vault_raw)
        except json.JSONDecodeError:
            vault = None
        if isinstance(vault, dict) and clean_vault(vault):
            return {
                'version': 3,
                'vault': {'iv': vault['iv'], 'ct': vault['ct']},
                'savedAt': settings['saved_at'],
            }
    if not docs and not folders:
        return {'empty': True}
    return {
        'version': 3,
        'activeId': settings['active_id'],
        'time': settings['time'],
        'timeMode': settings['time_mode'],
        'quiet': bool(settings['quiet']),
        'backedAt': settings['backed_at'],
        'today': {'day': settings['today_day'] or '', 'words': settings['today_words'] or 0},
        'layout': layout,
        'volumes': volumes,
        'script': clean_script(script),
        'savedAt': settings['saved_at'],
        'folders': folders,
        'docs': docs,
    }


def save_vault(conn, user_id, vault, saved_at):
    conn.execute('DELETE FROM docs WHERE user_id = ?', (user_id,))
    conn.execute('DELETE FROM folders WHERE user_id = ?', (user_id,))
    stamp = saved_at or int(time.time() * 1000)
    conn.execute(
        '''INSERT INTO settings (
             user_id, active_id, time, time_mode, quiet, backed_at, today_day, today_words,
             layout, volumes, script, saved_at, vault
           ) VALUES (?, NULL, NULL, NULL, 0, NULL, NULL, 0, NULL, NULL, NULL, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             active_id = NULL,
             time = NULL,
             time_mode = NULL,
             quiet = 0,
             backed_at = NULL,
             today_day = NULL,
             today_words = 0,
             layout = NULL,
             volumes = NULL,
             script = NULL,
             saved_at = excluded.saved_at,
             vault = excluded.vault''',
        (user_id, stamp, json.dumps(vault, separators=(',', ':'))),
    )


def save_room(conn, user_id, room):
    conn.execute('DELETE FROM docs WHERE user_id = ?', (user_id,))
    conn.execute('DELETE FROM folders WHERE user_id = ?', (user_id,))
    conn.executemany(
        'INSERT INTO folders (user_id, id, name, position) VALUES (?, ?, ?, ?)',
        [(user_id, folder['id'], folder['name'], folder['position']) for folder in room['folders']],
    )
    conn.executemany(
        '''INSERT INTO docs (
             user_id, id, title, custom_title, body, cursor_at, updated, folder_id,
             shelved, piece_id, sheet_no, position
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        [(
            user_id, doc['id'], doc['title'], doc['custom_title'], doc['body'], doc['cursor_at'],
            doc['updated'], doc['folder_id'], doc['shelved'], doc['piece_id'], doc['sheet_no'], doc['position'],
        ) for doc in room['docs']],
    )
    conn.execute(
        '''INSERT INTO settings (
             user_id, active_id, time, time_mode, quiet, backed_at, today_day, today_words,
             layout, volumes, script, saved_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             active_id = excluded.active_id,
             time = excluded.time,
             time_mode = excluded.time_mode,
             quiet = excluded.quiet,
             backed_at = excluded.backed_at,
             today_day = excluded.today_day,
             today_words = excluded.today_words,
             layout = excluded.layout,
             volumes = excluded.volumes,
             script = excluded.script,
             saved_at = excluded.saved_at''',
        (
            user_id, room['active_id'], room['time'], room['time_mode'], room['quiet'], room['backed_at'],
            room['today_day'], room['today_words'], json.dumps(room['layout']), json.dumps(room['volumes']),
            json.dumps(room['script']),
            room['saved_at'] or int(time.time() * 1000),
        ),
    )


def user_from_token(conn, token):
    if not token:
        return None
    row = conn.execute(
        '''SELECT users.id, users.name, sessions.created
           FROM sessions JOIN users ON users.id = sessions.user_id
           WHERE sessions.token = ?''',
        (token,),
    ).fetchone()
    if not row:
        return None
    if int(time.time()) - row['created'] > SESSION_SECONDS:
        conn.execute('DELETE FROM sessions WHERE token = ?', (token,))
        conn.commit()
        return None
    return row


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

    def open_session(self, conn, user_id):
        token = secrets.token_urlsafe(32)
        conn.execute(
            'INSERT INTO sessions (token, user_id, created) VALUES (?, ?, ?)',
            (token, user_id, int(time.time())),
        )
        stale = conn.execute(
            'SELECT token FROM sessions WHERE user_id = ? ORDER BY created DESC',
            (user_id,),
        ).fetchall()
        for row in stale[8:]:
            conn.execute('DELETE FROM sessions WHERE token = ?', (row['token'],))
        return token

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
        with connect() as conn:
            if conn.execute('SELECT 1 FROM users WHERE name_hash = ?', (name_hash,)).fetchone():
                self.end_json(409, err('nameTaken', 'Bu ad kullanılıyor'))
                return
            if conn.execute('SELECT 1 FROM users WHERE email = ?', (email,)).fetchone():
                self.end_json(409, err('mailTaken', 'Bu e-posta kullanılıyor'))
                return
            try:
                cur = conn.execute(
                    '''INSERT INTO users (
                         name, salt, password_hash, created, name_hash, kdf_salt, email, pass_wrap, recovery_wrap
                       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                    (name_hash, kdf_salt, digest, now, name_hash, kdf_salt, email, store_wrap(pass_wrap), recovery),
                )
            except sqlite3.IntegrityError as err:
                if 'email' in str(err).lower():
                    self.end_json(409, err('mailTaken', 'Bu e-posta kullanılıyor'))
                else:
                    self.end_json(409, err('nameTaken', 'Bu ad kullanılıyor'))
                return
            token = self.open_session(conn, cur.lastrowid)
        self.end_json(200, {'ok': True}, cookie=token)

    def account_salt(self):
        payload = self.read_json()
        if self.limited('salt:' + self.client_ip(), 30, 900):
            return
        name_hash = clean_hash(payload.get('nameHash')) if isinstance(payload, dict) else None
        if not name_hash:
            self.end_json(400, err('name', 'Adını yaz'))
            return
        with connect() as conn:
            row = conn.execute(
                'SELECT kdf_salt FROM users WHERE name_hash = ?',
                (name_hash,),
            ).fetchone()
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
        with connect() as conn:
            row = conn.execute('SELECT * FROM users WHERE name_hash = ?', (name_hash or '',)).fetchone()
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
                if pass_wrap and data_key:
                    try:
                        recovery = seal_recovery(data_key)
                    except Exception:
                        self.end_json(500, err('lock', 'Şifre hazırlanamadı'))
                        return
                    conn.execute(
                        '''UPDATE users
                           SET kdf_salt = ?, salt = ?, password_hash = ?, pass_wrap = ?, recovery_wrap = ?
                           WHERE id = ?''',
                        (kdf_salt, kdf_salt, hashlib.sha256(verifier).digest(), store_wrap(pass_wrap), recovery, row['id']),
                    )
                else:
                    conn.execute(
                        'UPDATE users SET kdf_salt = ?, salt = ?, password_hash = ? WHERE id = ?',
                        (kdf_salt, kdf_salt, hashlib.sha256(verifier).digest(), row['id']),
                    )
            body, token = self.login_body(conn, row['id'], payload)
        self.end_json(200, body, cookie=token)

    def login_body(self, conn, user_id, payload):
        row = conn.execute('SELECT email, pass_wrap FROM users WHERE id = ?', (user_id,)).fetchone()
        email_error = None
        if row and not row['email']:
            mail = clean_email(payload.get('email'))
            if mail:
                taken = conn.execute('SELECT id FROM users WHERE email = ?', (mail,)).fetchone()
                if taken and taken['id'] != user_id:
                    email_error = 'mailTaken'
                else:
                    conn.execute('UPDATE users SET email = ? WHERE id = ?', (mail, user_id))
        fresh = conn.execute('SELECT email, pass_wrap FROM users WHERE id = ?', (user_id,)).fetchone()
        body = {'ok': True}
        wrap = wrap_blob(fresh['pass_wrap']) if fresh else None
        if wrap:
            body['passWrap'] = wrap
        if not fresh or not fresh['email']:
            body['needsEmail'] = True
        if email_error:
            body['emailError'] = 'Bu e-posta kullanılıyor'
            body['emailErrorCode'] = email_error
        return body, self.open_session(conn, user_id)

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
        with connect() as conn:
            conn.execute('DELETE FROM reset_tokens WHERE expires < ?', (int(time.time()),))
            row = conn.execute(
                'SELECT id, recovery_wrap FROM users WHERE email = ?',
                (email,),
            ).fetchone()
            if row and wrap_blob(row['recovery_wrap']):
                raw = secrets.token_urlsafe(32)
                digest = token_hash(raw)
                conn.execute('DELETE FROM reset_tokens WHERE user_id = ?', (row['id'],))
                conn.execute(
                    'INSERT INTO reset_tokens (token_hash, user_id, expires) VALUES (?, ?, ?)',
                    (digest, row['id'], int(time.time()) + RESET_SECONDS),
                )
        if raw and not send_reset_mail(email, raw, mail_lang):
            with connect() as conn:
                conn.execute('DELETE FROM reset_tokens WHERE token_hash = ?', (token_hash(raw),))
            self.end_json(503, err('mailFail', 'E-mail gönderilemedi'))
            return
        self.end_json(200, {'ok': True, 'note': FORGOT_NOTE})

    def reset_row(self, conn, digest):
        if not digest:
            return None
        row = conn.execute(
            '''SELECT reset_tokens.expires, reset_tokens.user_id, users.name_hash, users.recovery_wrap
               FROM reset_tokens JOIN users ON users.id = reset_tokens.user_id
               WHERE reset_tokens.token_hash = ?''',
            (digest,),
        ).fetchone()
        if not row:
            return None
        if row['expires'] < int(time.time()):
            conn.execute('DELETE FROM reset_tokens WHERE token_hash = ?', (digest,))
            return None
        return row

    def reset_verify(self):
        payload = self.read_json()
        if self.limited('reset-verify:' + self.client_ip(), 20, 3600):
            return
        digest = token_hash(payload.get('token')) if isinstance(payload, dict) else None
        with connect() as conn:
            row = self.reset_row(conn, digest)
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
        with connect() as conn:
            row = self.reset_row(conn, digest)
            if not row:
                self.end_json(400, err('resetBad', 'Bağlantının süresi dolmuş veya bağlantı geçersiz'))
                return
            if row['name_hash'] != name_hash:
                self.end_json(400, err('nameMismatch', 'Bu ad, bağlantıdaki hesapla eşleşmiyor'))
                return
            conn.execute(
                'UPDATE users SET kdf_salt = ?, salt = ?, password_hash = ?, pass_wrap = ? WHERE id = ?',
                (kdf_salt, kdf_salt, hashlib.sha256(verifier).digest(), store_wrap(pass_wrap), row['user_id']),
            )
            conn.execute('DELETE FROM reset_tokens WHERE user_id = ?', (row['user_id'],))
            token = self.open_session(conn, row['user_id'])
        self.end_json(200, {'ok': True}, cookie=token)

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
        with connect() as conn:
            taken = conn.execute('SELECT id FROM users WHERE email = ?', (email,)).fetchone()
            if taken and taken['id'] != user['id']:
                self.end_json(409, err('mailTaken', 'Bu e-posta kullanılıyor'))
                return
            conn.execute('UPDATE users SET email = ? WHERE id = ?', (email, user['id']))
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
        with connect() as conn:
            row = conn.execute(
                'SELECT pass_wrap, recovery_wrap FROM users WHERE id = ?',
                (user['id'],),
            ).fetchone()
            if not row:
                self.end_json(401, err('noSession', 'Oturum açık değil'))
                return
            if not row['pass_wrap']:
                conn.execute(
                    'UPDATE users SET pass_wrap = ? WHERE id = ? AND pass_wrap IS NULL',
                    (store_wrap(pass_wrap), user['id']),
                )
            if not row['recovery_wrap']:
                conn.execute(
                    'UPDATE users SET recovery_wrap = ? WHERE id = ? AND recovery_wrap IS NULL',
                    (recovery, user['id']),
                )
        self.end_json(200, {'ok': True})

    def logout(self):
        if self.limited('out:' + self.client_ip(), 30, 60):
            return
        token = self.token()
        with connect() as conn:
            if token:
                conn.execute('DELETE FROM sessions WHERE token = ?', (token,))
        self.end_json(200, {'ok': True}, clear_cookie=True)

    def current_user(self):
        with connect() as conn:
            row = user_from_token(conn, self.token())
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
        with connect() as conn:
            self.end_json(200, room_json(conn, user['id']))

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
        with connect() as conn:
            save_vault(conn, user['id'], vault, saved_at)
        self.end_json(200, {'ok': True})


def main():
    load_pepper()
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print('Pervaz http://%s:%s' % (HOST, PORT), flush=True)
    if smtp_ready():
        print('E-mail yolu açık', flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
