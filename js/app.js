'use strict';

const LOCK_KEY = 'pencere-onu-kilit';
const GUEST_KEY = 'pencere-onu-konuk';
const CANVAS_KEY = 'pencere-onu-tablo';
const CANVAS_LAST = 'pencere-onu-tablo-son';
localStorage.removeItem('pencere-onu-v1');
localStorage.removeItem('pencere-onu-v2');
localStorage.removeItem('pencere-onu-v3');
localStorage.removeItem('pencere-onu-kim');

const catcher = document.getElementById('catcher');
const sheet = document.getElementById('sheet');
const paperWindow = document.getElementById('paper-window');
const rowsEl = document.getElementById('rows');
const barsEl = document.getElementById('bars');
const ribbon = document.getElementById('ribbon');
const veil = document.getElementById('veil');
const lede = document.getElementById('lede');
const titleInput = document.getElementById('title');
const statsEl = document.getElementById('stats');
const saveEl = document.getElementById('save-state');
const toastEl = document.getElementById('toast');
const folderRow = document.getElementById('folder-row');
const folderPages = document.getElementById('folder-pages');
const folderBay = document.getElementById('folder-bay');
const drawer = document.getElementById('drawer');
const drawerBar = document.getElementById('drawer-bar');
const looseRow = document.getElementById('loose-row');
const placeCard = document.getElementById('place-card');
const shelfConfirm = document.getElementById('shelf-confirm');
const soundOpenBtn = document.getElementById('sound-open');
const soundPop = document.getElementById('sound-pop');
const soundLevel = document.getElementById('sound-level');
const bellEl = document.getElementById('bell');
const leverEl = document.getElementById('lever');
const knobL = document.getElementById('knob-l');
const knobR = document.getElementById('knob-r');
const probe = document.getElementById('probe');
const rain = document.getElementById('rain');
const stars = document.getElementById('stars');
const machine = document.getElementById('machine');
const todayEl = document.getElementById('today');
const shelfSearch = document.getElementById('shelf-search');
const looseBay = document.getElementById('loose-bay');
const bookcase = document.getElementById('bookcase');
const shelfModal = document.getElementById('shelf-modal');
const shelfPanel = document.getElementById('shelf');
const booksTop = document.getElementById('books-top');
const booksLow = document.getElementById('books-low');
const door = document.getElementById('door');
const doorMain = document.getElementById('door-main');
const doorName = document.getElementById('door-name');
const doorPass = document.getElementById('door-pass');
const doorNote = document.getElementById('door-note');
const doorForgotPanel = document.getElementById('door-forgot-panel');
const doorForgotMail = document.getElementById('door-forgot-mail');
const doorForgotNote = document.getElementById('door-forgot-note');
const doorReset = document.getElementById('door-reset');
const doorResetName = document.getElementById('door-reset-name');
const doorNew = document.getElementById('door-new');
const doorNew2 = document.getElementById('door-new2');
const doorResetNote = document.getElementById('door-reset-note');
const doorMailAsk = document.getElementById('door-mail-ask');
const doorMailAdd = document.getElementById('door-mail-add');
const doorMailNote = document.getElementById('door-mail-note');
const startHint = document.getElementById('start-hint');
const accountBox = document.getElementById('account');
const accountToggle = document.getElementById('account-toggle');
const accountMenu = document.getElementById('account-menu');
const accountMailBtn = document.getElementById('account-mail');
const logoutBtn = document.getElementById('logout');
const canvasHang = document.getElementById('canvas-hang');
const canvasImg = document.getElementById('canvas-img');
const canvasPlate = document.getElementById('canvas-plate');
const canvasModal = document.getElementById('canvas-modal');
const canvasCard = document.getElementById('canvas-card');
const canvasView = document.getElementById('canvas-view');
const canvasKicker = document.getElementById('canvas-kicker');
const canvasTitle = document.getElementById('canvas-title');
const canvasP1 = document.getElementById('canvas-p1');
const canvasP2 = document.getElementById('canvas-p2');
const canvasPin = document.getElementById('canvas-pin');

const keyEls = new Map();
const barEls = [];
const drops = [];

let docs = [];
let folders = [];
let activeId = null;
let openFolderId = null;
let time = 'aksam';
let weather = storedWeather();
let weatherOpen = false;
let timeOpen = false;
let soundOpen = false;
let started = false;
let booting = true;
let pin = true;
let selAnchor = 0;
let paperDrag = null;
let editCut = false;
let paperClicks = { t: 0, pos: -1, n: 0 };
let stickyShift = false;
let typingForward = false;
let bellArmed = true;
let confirmId = null;
let namingFolder = false;
let placeOpen = false;
let landedId = null;
let saveTimer = 0;
let cursorTimer = 0;
let toastTimer = 0;
let rainTimer = 0;
let rainOn = false;
let rainCtx = null;
let timeMode = 'manual';
let layout = { machineX: 0, cup: null, mantel: null };
let backedAt = null;
let backupNoted = false;
let today = { day: '', words: 0 };
let renamingId = null;
let moveId = null;
let menuId = null;
let shelfQuery = '';
let pendingImport = null;
let dragDocId = null;
let droppedAt = 0;
let shelfOpen = false;
let canvasPiece = null;
const pageAdds = [];
let flowing = false;
let flowWait = 0;
let flowTimer = 0;
let composing = false;
let undoPack = null;
let undoTimer = 0;
let account = null;
let mailFromRoom = false;
let dataKey = null;
let gate = true;
let resetToken = '';
let resetKey = null;
let pendingName = '';
let pendingKey = null;
let syncTimer = 0;
let homeVolumes = null;
let savedAt = 0;
let scriptOpen = false;
let script = normalizeScript(null);
let clockTimer = 0;
let mantelTimer = 0;

const ROWS = [
  { indent: 0, keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '*', '-', 'sil'] },
  { indent: 16, keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'ı', 'o', 'p', 'ğ', 'ü'] },
  { indent: 26, keys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ş', 'i', ','] },
  { indent: 40, keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', 'ö', 'ç', '.'] },
];

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function bytesToB64(bytes) {
  let text = '';
  const raw = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < raw.length; i++) text += String.fromCharCode(raw[i]);
  return btoa(text);
}

function b64ToBytes(text) {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function accountName(value) {
  const name = String(value || '').trim().replace(/\s+/g, ' ');
  if (!name || name.length > 40) return '';
  return name;
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function deriveLock(password, salt) {
  const base = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    salt: salt,
    iterations: 200000,
    hash: 'SHA-256',
  }, base, 512);
  const raw = new Uint8Array(bits);
  return { verifier: raw.slice(0, 32), key: raw.slice(32) };
}

async function holdLock(name, keyBytes) {
  dataKey = await crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  sessionStorage.setItem(LOCK_KEY, JSON.stringify({ name: name, key: bytesToB64(keyBytes) }));
}

async function restoreLock() {
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(LOCK_KEY) || 'null'); } catch (err) { saved = null; }
  if (!saved || typeof saved.key !== 'string') return '';
  try {
    await holdLock(saved.name || '', b64ToBytes(saved.key));
  } catch (err) {
    dataKey = null;
    return '';
  }
  return saved.name || '';
}

async function sealRoom() {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(roomPayload()));
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, dataKey, plain);
  return { iv: bytesToB64(iv), ct: bytesToB64(new Uint8Array(sealed)) };
}

async function readVault(vault) {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64ToBytes(vault.iv) },
    dataKey,
    b64ToBytes(vault.ct)
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

function accountMail(value) {
  const mail = String(value || '').trim().toLowerCase();
  if (!mail || mail.length > 120) return '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return '';
  return mail;
}

async function wrapKey(plainBytes, kekBytes) {
  const kek = await crypto.subtle.importKey('raw', kekBytes, { name: 'AES-GCM' }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, kek, plainBytes);
  return { iv: bytesToB64(iv), ct: bytesToB64(new Uint8Array(sealed)) };
}

async function unwrapKey(wrap, kekBytes) {
  const kek = await crypto.subtle.importKey('raw', kekBytes, { name: 'AES-GCM' }, false, ['decrypt']);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64ToBytes(wrap.iv) },
    kek,
    b64ToBytes(wrap.ct)
  );
  return new Uint8Array(plain);
}

function setDoorMode(mode) {
  if (doorMain) doorMain.hidden = mode !== 'enter';
  if (doorForgotPanel) doorForgotPanel.hidden = mode !== 'forgot';
  if (doorReset) doorReset.hidden = mode !== 'reset';
  if (doorMailAsk) doorMailAsk.hidden = mode !== 'mail';
}

function openVeil() {
  veil.classList.remove('hide');
  veil.inert = false;
  veil.removeAttribute('aria-hidden');
  if (startHint) startHint.hidden = true;
  closeAccountMenu();
  if (accountBox) accountBox.hidden = true;
  delete document.documentElement.dataset.signed;
  if (door) door.hidden = false;
}

function blankDoc() {
  return {
    id: uid(), title: '', customTitle: false, body: '', cursor: 0,
    created: Date.now(), updated: Date.now(), folderId: null, shelved: false,
    pieceId: null, sheetNo: 1, ink: '', flowed: false,
    script: normalizeScript(script),
  };
}

function noteHasBody(doc) {
  return !!(doc && (doc.body.trim() || (doc.customTitle && doc.title.trim())));
}

function visibleOnShelf(doc) {
  if (!doc || !doc.shelved) return false;
  if (doc.folderId) return true;
  return noteHasBody(doc);
}

function active() {
  return docs.find((doc) => doc.id === activeId) || docs[0];
}

function fitInk(body, raw) {
  body = String(body || '');
  if (typeof raw === 'string') {
    let marks = '';
    for (let i = 0; i < raw.length && marks.length < body.length; i++) marks += raw[i] === '1' ? '1' : '0';
    if (marks.length < body.length) marks += '0'.repeat(body.length - marks.length);
    return marks;
  }
  const lines = body.split('\n');
  let out = '';
  for (let i = 0; i < lines.length; i++) {
    out += ((raw && raw[i] === 1) ? '1' : '0').repeat(lines[i].length);
    if (i < lines.length - 1) out += '0';
  }
  return out;
}

function normalizeDoc(doc) {
  if (!doc || typeof doc.body !== 'string') return null;
  const title = typeof doc.title === 'string' ? doc.title : '';
  const customTitle = !!doc.customTitle;
  const has = doc.body.trim().length > 0 || (customTitle && title.trim().length > 0);
  const shelved = doc.shelved === true || (doc.shelved == null && has);
  const updated = Number.isFinite(doc.updated) ? doc.updated : Date.now();
  return {
    id: String(doc.id || uid()),
    title,
    customTitle,
    body: doc.body,
    cursor: Number.isFinite(doc.cursor) ? doc.cursor : doc.body.length,
    created: Number.isFinite(doc.created) ? doc.created : updated,
    updated,
    folderId: typeof doc.folderId === 'string' && doc.folderId ? doc.folderId : null,
    shelved: shelved && (has || !!doc.folderId),
    pieceId: typeof doc.pieceId === 'string' && doc.pieceId ? doc.pieceId : null,
    sheetNo: Number.isFinite(doc.sheetNo) && doc.sheetNo > 0 ? Math.floor(doc.sheetNo) : 1,
    ink: fitInk(doc.body, doc.ink),
    flowed: doc.flowed === true,
    script: normalizeScript(doc.script || script),
  };
}

function normalizeFolder(folder) {
  if (!folder || typeof folder.name !== 'string') return null;
  const name = folder.name.trim().slice(0, 40);
  if (!name) return null;
  return { id: String(folder.id || uid()), name };
}


function daySpan(ms) {
  if (!Number.isFinite(ms)) return null;
  const then = new Date(ms);
  const now = new Date();
  const start = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((start(now) - start(then)) / 86400000);
}

function shelfWhen(ms) {
  const days = daySpan(ms);
  if (days == null) return '';
  if (days <= 0) return t('day.today');
  if (days === 1) return t('day.yesterday');
  const then = new Date(ms);
  const head = then.getDate() + ' ' + months()[then.getMonth()];
  return then.getFullYear() === new Date().getFullYear() ? head : head + ' ' + then.getFullYear();
}

function paperDate(ms) {
  const then = new Date(Number.isFinite(ms) ? ms : Date.now());
  return then.getDate() + ' ' + months()[then.getMonth()] + ' ' + then.getFullYear();
}

function paintDate() {
  const el = document.getElementById('sheet-date');
  if (!el) return;
  const doc = active();
  el.textContent = paperDate(doc && doc.created);
}

function dayKey(date) {
  const d = date || new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + month + '-' + day;
}

function clockTime(date) {
  const hour = (date || new Date()).getHours();
  if (hour >= 5 && hour < 11) return 'sabah';
  if (hour >= 11 && hour < 17) return 'gun';
  if (hour >= 17 && hour < 21) return 'aksam';
  return 'gece';
}

function applyVolumes(volumes) {
  if (!volumes || typeof volumes.daktilo !== 'number') return;
  DaktiloAudio.set('daktilo', volumes.daktilo);
  paintSound();
}

function paintSound() {
  if (!soundLevel) return;
  const value = Math.round((DaktiloAudio.levels.daktilo || 0) * 100);
  soundLevel.value = String(value);
  if (soundOpenBtn) soundOpenBtn.classList.toggle('is-off', value < 1);
}

function setSoundOpen(on) {
  soundOpen = !!on;
  if (soundPop) soundPop.hidden = !soundOpen;
  if (soundOpenBtn) soundOpenBtn.setAttribute('aria-expanded', soundOpen ? 'true' : 'false');
}

function knownWeather(value) {
  return value === 'acik' || value === 'yagmur' || value === 'kar';
}

function storedWeather() {
  try {
    const saved = localStorage.getItem('pencere-onu-hava');
    if (knownWeather(saved)) return saved;
  } catch (err) { /* gizli sekme */ }
  return 'acik';
}

function rememberWeather() {
  try { localStorage.setItem('pencere-onu-hava', weather); } catch (err) { /* gizli sekme */ }
}

function weatherKey(name) {
  if (name === 'kar') return 'weather.snow';
  if (name === 'yagmur') return 'weather.rain';
  return 'weather.clear';
}

function paintWeather() {
  document.documentElement.dataset.weather = weather;
  document.documentElement.dataset.raining = weather === 'yagmur' ? '1' : '0';
  const label = document.getElementById('weather-label');
  if (label) {
    const key = weatherKey(weather);
    label.setAttribute('data-i18n', key);
    label.textContent = t(key);
  }
  const toggle = document.getElementById('weather-toggle');
  if (toggle) {
    toggle.querySelectorAll('svg[data-mark]').forEach((icon) => {
      icon.hidden = icon.dataset.mark !== weather;
    });
  }
  document.querySelectorAll('#weather-menu button[data-weather]').forEach((button) => {
    button.setAttribute('aria-checked', button.dataset.weather === weather ? 'true' : 'false');
  });
}

function setWeatherOpen(on) {
  weatherOpen = !!on;
  const menu = document.getElementById('weather-menu');
  const toggle = document.getElementById('weather-toggle');
  if (menu) menu.hidden = !weatherOpen;
  if (toggle) toggle.setAttribute('aria-expanded', weatherOpen ? 'true' : 'false');
  if (weatherOpen) setTimeOpen(false);
}

function setWeather(next) {
  weather = knownWeather(next) ? next : 'acik';
  drops.length = 0;
  rememberWeather();
  paintWeather();
  syncWeatherLoop();
  if (!booting) scheduleSave();
}

function normalizeScript(raw) {
  const next = { font: 'daktilo', size: 'orta', leading: 'orta', measure: 'orta', rule: false, bell: true, ink: 'siyah' };
  if (!raw || typeof raw !== 'object') return next;
  if (['daktilo', 'kitap', 'mektup'].includes(raw.font)) next.font = raw.font;
  if (['kucuk', 'orta', 'buyuk'].includes(raw.size)) next.size = raw.size;
  if (['sik', 'orta', 'ferah'].includes(raw.leading)) next.leading = raw.leading;
  if (['dar', 'orta', 'genis'].includes(raw.measure)) next.measure = raw.measure;
  if (typeof raw.rule === 'boolean') next.rule = raw.rule;
  if (typeof raw.bell === 'boolean') next.bell = raw.bell;
  if (raw.ink === 'kirmizi') next.ink = 'kirmizi';
  return next;
}

function applyScript() {
  machine.dataset.font = script.font;
  machine.dataset.size = script.size;
  machine.dataset.leading = script.leading;
  machine.dataset.measure = script.measure;
  machine.dataset.rule = script.rule ? '1' : '0';
  machine.dataset.ink = script.ink;
  document.querySelectorAll('#script-panel [data-script]').forEach((button) => {
    const key = button.parentElement.dataset.key;
    const current = script[key];
    const on = key === 'bell' || key === 'rule'
      ? (button.dataset.script === '1') === !!current
      : button.dataset.script === current;
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function scriptGroup(doc) {
  if (!doc) return [];
  const mates = pieceMates(doc);
  return mates.length ? mates : [doc];
}

// A page keeps the typewriter settings it was written with. Pages of one piece share them.
function adoptScript(doc) {
  const group = scriptGroup(doc);
  const source = group.length ? group[0] : null;
  script = normalizeScript(source && source.script ? source.script : script);
  group.forEach((item) => { item.script = normalizeScript(script); });
  applyScript();
}

function setScript(key, value) {
  script = normalizeScript(Object.assign({}, script, { [key]: value }));
  scriptGroup(active()).forEach((item) => { item.script = normalizeScript(script); });
  applyScript();
  if (!booting) persist();
  if (key === 'font' || key === 'size' || key === 'leading' || key === 'measure') {
    const doc = active();
    render();
    flowPiece(doc, catcher.selectionStart || 0, catcher.selectionEnd || 0, true);
    followCaret();
  }
}

function setScriptOpen(on) {
  scriptOpen = !!on;
  const panel = document.getElementById('script-panel');
  const button = document.getElementById('script-open');
  if (panel) panel.hidden = !scriptOpen;
  if (button) button.setAttribute('aria-expanded', scriptOpen ? 'true' : 'false');
}

function applyRoom(data) {
  savedAt = data && Number.isFinite(data.savedAt) ? data.savedAt : 0;
  time = clockTime();
  timeMode = 'manual';
  script = normalizeScript(data && data.script);
  applyScript();
  layout = normalizeLayout(data && data.layout);
  if (!data || !Array.isArray(data.docs)) {
    docs = [blankDoc()];
    folders = [];
    activeId = docs[0].id;
    today = { day: dayKey(), words: 0 };
    backedAt = null;
    if (homeVolumes) applyVolumes(homeVolumes);
    weather = data && knownWeather(data.weather) ? data.weather : weather;
    return;
  }
  docs = data.docs.map(normalizeDoc).filter(Boolean);
  if (!docs.length) docs = [blankDoc()];
  folders = Array.isArray(data.folders) ? data.folders.map(normalizeFolder).filter(Boolean) : [];
  const folderIds = new Set(folders.map((folder) => folder.id));
  docs.forEach((doc) => {
    if (doc.folderId && !folderIds.has(doc.folderId)) doc.folderId = null;
  });
  activeId = docs.some((doc) => doc.id === data.activeId) ? data.activeId : docs[0].id;
  const savedDay = data.today && typeof data.today.day === 'string' ? data.today.day : '';
  const savedWords = data.today && Number.isFinite(data.today.words) ? Math.max(0, Math.floor(data.today.words)) : 0;
  today = savedDay === dayKey() ? { day: savedDay, words: savedWords } : { day: dayKey(), words: 0 };
  backedAt = Number.isFinite(data.backedAt) ? data.backedAt : null;
  if (knownWeather(data.weather)) weather = data.weather;
  applyVolumes(data.volumes);
}

function roomPayload() {
  return {
    version: 3,
    activeId,
    time,
    timeMode,
    backedAt,
    today,
    layout,
    savedAt,
    volumes: Object.assign({}, DaktiloAudio.levels),
    weather,
    script,
    folders,
    docs,
  };
}

function persist() {
  savedAt = Date.now();
  scheduleSync();
}

function normalizePoint(point) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  return { x: point.x, y: point.y };
}

function normalizeLayout(raw) {
  const next = { machineX: 0, cup: null, mantel: null };
  if (!raw || typeof raw !== 'object') return next;
  if (Number.isFinite(raw.machineX)) next.machineX = raw.machineX;
  next.cup = normalizePoint(raw.cup);
  next.mantel = normalizePoint(raw.mantel);
  return next;
}

function applyPiece(id, pos) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!pos) {
    el.style.left = '';
    el.style.right = '';
    el.style.bottom = '';
    return;
  }
  el.style.right = 'auto';
  el.style.left = pos.x + 'px';
  el.style.bottom = pos.y + 'px';
}

function applyLayout() {
  document.documentElement.style.setProperty('--machine-x', layout.machineX + 'px');
  applyPiece('cup', layout.cup);
  applyPiece('mantel', layout.mantel);
}

function pieceShown(el) {
  return !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
}

function clampDesk(el, pos) {
  if (!pieceShown(el)) return pos;
  const desk = document.getElementById('desk').getBoundingClientRect();
  const maxX = Math.max(4, window.innerWidth - el.offsetWidth - 4);
  const maxY = Math.max(4, desk.height - 8);
  return {
    x: Math.min(Math.max(4, pos.x), maxX),
    y: Math.min(Math.max(4, pos.y), maxY),
  };
}

function phoneLayout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return w <= 960 || (w <= 1180 && h <= 540);
}

let phoneKeyboard = false;
let phoneBaseW = 0;
let phoneBaseH = 0;

function setDragHint(show) {
  if (machine) machine.removeAttribute('title');
  ['roller-wrap', 'basket'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (show) el.title = t('drag');
    else el.removeAttribute('title');
  });
}

function fitPhone() {
  const root = document.documentElement;
  if (!phoneLayout()) {
    phoneKeyboard = false;
    phoneBaseW = 0;
    phoneBaseH = 0;
    root.style.removeProperty('--bar-h');
    root.style.removeProperty('--kb');
    delete root.dataset.kb;
    setDragHint(true);
    return;
  }
  const bar = document.getElementById('topbar');
  if (bar) root.style.setProperty('--bar-h', bar.offsetHeight + 'px');
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (!phoneBaseW || Math.abs(w - phoneBaseW) > 120) {
    phoneBaseW = w;
    phoneBaseH = h;
    phoneKeyboard = false;
  } else if (h > phoneBaseH) phoneBaseH = h;
  const view = window.visualViewport;
  const vvShort = view ? Math.max(0, h - view.height) : 0;
  const layoutDrop = Math.max(0, phoneBaseH - h);
  const signal = Math.max(vvShort, layoutDrop);
  if (signal > 160) phoneKeyboard = true;
  else if (signal < 70) phoneKeyboard = false;
  if (!phoneKeyboard) {
    root.style.removeProperty('--kb');
    delete root.dataset.kb;
    setDragHint(false);
    return;
  }
  root.dataset.kb = '1';
  const stage = document.getElementById('stage');
  let overlap = 0;
  if (stage && view) {
    const raw = root.style.getPropertyValue('--kb');
    const current = raw ? parseFloat(raw) || 0 : 0;
    overlap = stage.getBoundingClientRect().bottom + current - view.height;
  }
  if (overlap > 80 && overlap < h * 0.72) root.style.setProperty('--kb', Math.round(overlap) + 'px');
  else root.style.removeProperty('--kb');
  setDragHint(false);
}

function clampMachine(x) {
  if (phoneLayout()) {
    document.documentElement.style.setProperty('--machine-x', '0px');
    return x;
  }
  document.documentElement.style.setProperty('--machine-x', x + 'px');
  const rect = machine.getBoundingClientRect();
  let next = x;
  if (rect.width < 2) return x;
  if (rect.left < 8) next += 8 - rect.left;
  else if (rect.right > window.innerWidth - 8) next -= rect.right - (window.innerWidth - 8);
  if (next !== x) document.documentElement.style.setProperty('--machine-x', next + 'px');
  return next;
}

function clampLayout() {
  layout.machineX = clampMachine(layout.machineX);
  const cup = document.getElementById('cup');
  const mantel = document.getElementById('mantel');
  if (layout.cup) layout.cup = clampDesk(cup, layout.cup);
  if (layout.mantel) layout.mantel = clampDesk(mantel, layout.mantel);
  applyLayout();
}

function readPiece(el) {
  const rect = el.getBoundingClientRect();
  return { x: rect.left, y: window.innerHeight - rect.bottom };
}

function bindPieceDrag(el) {
  el.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const origin = layout[el.id] || readPiece(el);
    const startX = event.clientX;
    const startY = event.clientY;
    el.classList.add('dragging');
    el.setPointerCapture(event.pointerId);
    const move = (ev) => {
      const pos = {
        x: origin.x + (ev.clientX - startX),
        y: origin.y - (ev.clientY - startY),
      };
      layout[el.id] = clampDesk(el, pos);
      applyPiece(el.id, layout[el.id]);
    };
    const up = () => {
      el.classList.remove('dragging');
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      persist();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}

function bindMachineDrag() {
  const stage = document.getElementById('stage');
  machine.addEventListener('pointerdown', (event) => {
    if (phoneLayout()) return;
    if (event.button !== 0) return;
    if (paperDrag) return;
    const onPage = event.composedPath().some((node) => (
      node.nodeType === 1 && node.closest('.key, #paper-window, #leaves, #script-panel, #script-open, button, a, input, textarea')
    ));
    if (onPage) return;
    event.preventDefault();
    const origin = layout.machineX;
    const startX = event.clientX;
    stage.classList.add('dragging');
    machine.setPointerCapture(event.pointerId);
    const move = (ev) => {
      layout.machineX = clampMachine(origin + (ev.clientX - startX));
    };
    const up = () => {
      stage.classList.remove('dragging');
      machine.removeEventListener('pointermove', move);
      machine.removeEventListener('pointerup', up);
      machine.removeEventListener('pointercancel', up);
      persist();
    };
    machine.addEventListener('pointermove', move);
    machine.addEventListener('pointerup', up);
    machine.addEventListener('pointercancel', up);
  });
}

let saveKey = 'save.ready';

function setSave(key) {
  saveKey = key;
  if (saveEl) saveEl.textContent = t(key);
}

function scheduleSave() {
  if (booting) return;
  setSave('save.writing');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    settleShelf(active());
    persist();
    setSave('save.saved');
  }, 320);
}

function settleShelf(doc) {
  if (!doc) return;
  if (!noteHasBody(doc)) {
    if (doc.shelved && !doc.folderId) {
      doc.shelved = false;
      renderShelf();
    }
    return;
  }
  if (!doc.shelved) {
    doc.shelved = true;
    landedId = doc.id;
    renderShelf();
    return;
  }
  updateShelfLabels(doc);
}

function quietSave() {
  if (booting) return;
  clearTimeout(cursorTimer);
  cursorTimer = setTimeout(persist, 500);
}

let toastKey = '';
let toastVars = null;

function say(el, key) {
  if (!el) return;
  if (key) el.dataset.msg = key;
  else delete el.dataset.msg;
  el.textContent = key ? t(key) : '';
}

function sayApi(el, data, fallback) {
  if (!el) return;
  if (data && data.code) {
    say(el, 'err.' + data.code);
    return;
  }
  delete el.dataset.msg;
  el.textContent = (data && data.error) || t(fallback);
}

function toast(key, vars) {
  toastKey = key;
  toastVars = vars || null;
  paintToast();
}

function paintToast() {
  if (!toastKey || !toastEl) return;
  toastEl.replaceChildren(document.createTextNode(t(toastKey, toastVars)));
  if (undoPack) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.undo = '1';
    button.textContent = t('undo');
    button.addEventListener('click', undoDelete);
    toastEl.appendChild(button);
  }
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  const life = undoPack ? Math.max(1600, undoPack.until - Date.now()) : 1600;
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), Math.max(200, life));
}

function undoDelete() {
  const pack = undoPack;
  if (!pack) return;
  undoPack = null;
  clearTimeout(undoTimer);
  if (pack.spawnedId) {
    docs = docs.filter((item) => {
      if (item.id !== pack.spawnedId) return true;
      return noteHasBody(item) || item.shelved;
    });
  }
  const at = Math.max(0, Math.min(pack.index, docs.length));
  docs.splice(at, 0, pack.doc);
  if (pack.wasActive || !docs.some((item) => item.id === activeId)) {
    activeId = pack.doc.id;
    loadDoc(pack.doc);
  }
  renderShelf();
  persist();
  toast('toast.restored');
  catcher.focus();
}

function shownTitle(doc) {
  if (doc.customTitle && doc.title.trim()) return doc.title.trim();
  const line = doc.body.split('\n').map((part) => part.trim()).find(Boolean);
  return line ? line.slice(0, 60) : t('untitled');
}

function wordCount(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function updateMeta() {
  const doc = active();
  if (document.activeElement !== titleInput) titleInput.value = shownTitle(doc);
  statsEl.textContent = t('words', { n: wordCount(doc.body) });
  paintToday();
}

function sheetLabel(doc) {
  const name = shownTitle(doc);
  return doc.sheetNo > 1 ? name + ' · ' + doc.sheetNo : name;
}

function updateShelfLabels(doc) {
  document.querySelectorAll('#shelf [data-doc="' + doc.id + '"]').forEach((node) => {
    const label = node.querySelector('.label');
    const preview = node.querySelector('.preview');
    if (label) label.textContent = sheetLabel(doc);
    if (preview) preview.textContent = doc.body.replace(/\s+/g, ' ').trim().slice(0, 90);
    const when = node.querySelector('.when');
    if (when) when.textContent = shelfWhen(doc.updated);
  });
}

function slug(name) {
  return name.toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'not';
}

function restart(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

function rememberKey(char, el) {
  if (!keyEls.has(char)) keyEls.set(char, []);
  keyEls.get(char).push(el);
}

function addKey(parent, char, label, opts) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'key' + (opts.wide ? ' wide' : '') + (opts.space ? ' space' : '');
  button.dataset.char = char;
  button.dataset.bar = opts.bar == null ? '' : String(opts.bar);
  button.tabIndex = -1;
  button.textContent = label;
  if (opts.label) button.setAttribute('aria-label', opts.label);
  let stamp = 0;
  const press = (event) => {
    try { DaktiloAudio.start(); } catch (err) { /* a locked phone stays quiet */ }
    event.preventDefault();
    const now = event.timeStamp || performance.now();
    if (now - stamp < 80) return;
    stamp = now;
    onVirtualKey(char);
  };
  button.addEventListener('pointerdown', press);
  button.addEventListener('touchstart', press, { passive: false });
  button.addEventListener('touchend', (event) => event.preventDefault(), { passive: false });
  parent.appendChild(button);
  rememberKey(char, button);
  return button;
}

function buildKeys() {
  ROWS.forEach((row) => {
    const line = document.createElement('div');
    line.className = 'keys-row';
    line.style.marginLeft = row.indent + 'px';
    row.keys.forEach((char, index) => {
      const bar = Math.round(index * 10 / Math.max(1, row.keys.length - 1));
      if (char === 'sil') {
        const key = addKey(line, 'Backspace', t('key.delete'), { wide: true, bar: bar });
        key.setAttribute('data-i18n', 'key.delete');
      } else addKey(line, char, char, { bar: bar });
    });
    rowsEl.appendChild(line);
  });
  const bottom = document.createElement('div');
  bottom.className = 'keys-row';
  addKey(bottom, 'Shift', 'shift', { wide: true });
  const space = addKey(bottom, ' ', '', { wide: true, space: true, label: t('key.space') });
  space.setAttribute('data-i18n-aria', 'key.space');
  const enter = addKey(bottom, 'Enter', t('key.return'), { wide: true });
  enter.setAttribute('data-i18n', 'key.return');
  rowsEl.appendChild(bottom);
}

function buildBars() {
  const count = 11;
  for (let i = 0; i < count; i++) {
    const bar = document.createElement('div');
    bar.className = 'bar';
    const angle = -46 + (92 * i) / (count - 1);
    bar.style.setProperty('--a', angle.toFixed(2) + 'deg');
    const stem = document.createElement('i');
    bar.appendChild(stem);
    barsEl.appendChild(bar);
    barEls.push(bar);
  }
}

function buildStars() {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 52; i++) {
    const star = document.createElement('i');
    star.style.left = (Math.random() * 100).toFixed(2) + '%';
    star.style.top = (Math.random() * 58).toFixed(2) + '%';
    const size = Math.random() < 0.18 ? 2 : 1;
    star.style.width = size + 'px';
    star.style.height = size + 'px';
    frag.appendChild(star);
  }
  stars.appendChild(frag);
}

function textLen(node) {
  if (!node) return 0;
  if (node.nodeType === 3) return node.data.length;
  if (node.nodeType !== 1) return 0;
  if (node.classList.contains('caret') || node.classList.contains('ghost')) return 0;
  let count = 0;
  node.childNodes.forEach((child) => { count += textLen(child); });
  return count;
}

function lineStart(index) {
  const lines = catcher.value.split('\n');
  let abs = 0;
  for (let i = 0; i < index && i < lines.length; i++) abs += lines[i].length + 1;
  return abs;
}

function colWithin(lineEl, node, offset) {
  const host = node.nodeType === 1 ? node : node.parentElement;
  if (host && host.classList.contains('ghost')) return 0;
  if (node === lineEl) {
    let col = 0;
    for (let i = 0; i < offset && i < lineEl.childNodes.length; i++) col += textLen(lineEl.childNodes[i]);
    return col;
  }
  let col = 0;
  function walk(parent) {
    for (const child of parent.childNodes) {
      if (child === node) {
        if (child.nodeType === 3) col += offset;
        return true;
      }
      if (child.nodeType === 3) col += child.data.length;
      else if (child.nodeType === 1) {
        if (child.classList.contains('caret') || child.classList.contains('ghost')) continue;
        if (walk(child)) return true;
      }
    }
    return false;
  }
  walk(lineEl);
  return col;
}

function cursorFromPoint(x, y) {
  const direct = pointToCursor(x, y);
  const len = catcher.value.length;
  if (direct != null) return Math.max(0, Math.min(direct, len));
  const lines = sheet.children;
  if (!lines.length) return 0;
  let chosen = lines.length - 1;
  for (let i = 0; i < lines.length; i++) {
    const rect = lines[i].getBoundingClientRect();
    if (y <= rect.bottom) {
      chosen = i;
      break;
    }
  }
  const rect = lines[chosen].getBoundingClientRect();
  if (y < rect.top - 2 && chosen === 0) return 0;
  const parts = catcher.value.split('\n');
  const lineText = parts[chosen] || '';
  const start = lineStart(chosen);
  if (x <= rect.left + 1) return start;
  return start + lineText.length;
}

function setPaperRange(anchor, focusPos) {
  const len = catcher.value.length;
  const a = Math.max(0, Math.min(anchor, len));
  const b = Math.max(0, Math.min(focusPos, len));
  selAnchor = a;
  const start = Math.min(a, b);
  const end = Math.max(a, b);
  if (catcher.selectionStart !== start || catcher.selectionEnd !== end) {
    try { catcher.setSelectionRange(start, end); } catch (err) { /* the field can be mid-focus */ }
  }
  render();
}

function isWordChar(ch) {
  return /[\p{L}\p{N}'’\-]/u.test(ch);
}

function selectWord(pos) {
  const text = catcher.value;
  let i = Math.max(0, Math.min(pos, text.length));
  if (i > 0 && (i === text.length || !isWordChar(text[i]))) i--;
  if (i < 0 || i >= text.length || !isWordChar(text[i])) return;
  let a = i;
  let b = i + 1;
  while (a > 0 && isWordChar(text[a - 1])) a--;
  while (b < text.length && isWordChar(text[b])) b++;
  setPaperRange(a, b);
}

function selectLine(pos) {
  const text = catcher.value;
  const p = Math.max(0, Math.min(pos, text.length));
  const breakAt = p > 0 ? text.lastIndexOf('\n', p - 1) : -1;
  const a = breakAt < 0 ? 0 : breakAt + 1;
  let b = text.indexOf('\n', p);
  if (b < 0) b = text.length;
  else b += 1;
  setPaperRange(a, b);
}

function paperSelectionText() {
  const a = catcher.selectionStart;
  const b = catcher.selectionEnd;
  if (a == null || b == null || a === b) return '';
  return catcher.value.slice(Math.min(a, b), Math.max(a, b));
}

function foreignField(node) {
  if (!node || node === catcher || !node.closest) return false;
  return !!node.closest('input, textarea, select, [contenteditable="true"]');
}

function finishPaperDrag(reshape) {
  if (!paperDrag) return;
  const info = paperDrag;
  paperDrag = null;
  if (info.frame) cancelAnimationFrame(info.frame);
  try { paperWindow.releasePointerCapture(info.pointerId); } catch (err) { /* capture may already be gone */ }
  if (!reshape || info.moved || info.shift) return;
  const now = performance.now();
  if (now - paperClicks.t < 400 && Math.abs(info.pos - paperClicks.pos) <= 2) paperClicks.n += 1;
  else paperClicks.n = 1;
  paperClicks.t = now;
  paperClicks.pos = info.pos;
  if (paperClicks.n >= 3) selectLine(info.pos);
  else if (paperClicks.n >= 2) selectWord(info.pos);
}

function stepPaperDrag() {
  if (!paperDrag) return;
  const box = paperWindow.getBoundingClientRect();
  const y = paperDrag.y;
  const edge = y < box.top + 28 || y > box.bottom - 28;
  if (y < box.top + 28) paperWindow.scrollTop -= 14;
  else if (y > box.bottom - 28) paperWindow.scrollTop += 14;
  const pos = cursorFromPoint(paperDrag.x, paperDrag.y);
  setPaperRange(paperDrag.anchor, pos);
  paperDrag.frame = edge ? requestAnimationFrame(stepPaperDrag) : 0;
}

function clearSelectionText() {
  const before = catcher.value || '';
  const start = catcher.selectionStart;
  const end = catcher.selectionEnd;
  if (start == null || end == null || start === end) return;
  const a = Math.min(start, end);
  const b = Math.max(start, end);
  const next = before.slice(0, a) + before.slice(b);
  holdVoice();
  if (document.activeElement === catcher) {
    try { catcher.setSelectionRange(a, b); } catch (err) { /* selection can be mid-update */ }
    try {
      if (document.execCommand('delete') && catcher.value === next) {
        onEdit();
        selAnchor = catcher.selectionStart;
        return;
      }
    } catch (err) { /* fall through to a direct edit */ }
  }
  catcher.value = next;
  placeCaret(a);
  onEdit();
}

function closeEditMenu() {
  const menu = document.getElementById('edit-menu');
  if (menu) menu.hidden = true;
}

function openEditMenu(x, y) {
  const menu = document.getElementById('edit-menu');
  if (!menu) return;
  const text = paperSelectionText();
  menu.querySelector('[data-act="cut"]').disabled = !text;
  menu.querySelector('[data-act="copy"]').disabled = !text;
  menu.querySelector('[data-act="all"]').disabled = !catcher.value;
  menu.hidden = false;
  const width = menu.offsetWidth;
  const height = menu.offsetHeight;
  menu.style.left = Math.max(8, Math.min(x, window.innerWidth - width - 8)) + 'px';
  menu.style.top = Math.max(8, Math.min(y, window.innerHeight - height - 8)) + 'px';
}

function plainPaste(text) {
  text = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!text) return;
  insertText(text);
  if (text.length < 2) {
    feedback(text === '\n' ? 'return' : text === ' ' ? 'space' : 'key', text === '\n' ? '' : text);
    return;
  }
  const count = Math.min(8, text.length);
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      DaktiloAudio.hit('key', '');
      if (i % 2 === 0) swing('');
    }, i * 32);
  }
}

function pointToCursor(x, y) {
  let node = null;
  let offset = 0;
  if (document.caretRangeFromPoint) {
    const range = document.caretRangeFromPoint(x, y);
    if (!range) return null;
    node = range.startContainer;
    offset = range.startOffset;
  } else if (document.caretPositionFromPoint) {
    const pos = document.caretPositionFromPoint(x, y);
    if (!pos) return null;
    node = pos.offsetNode;
    offset = pos.offset;
  } else return null;
  const lineEl = node.nodeType === 1 ? node.closest('.line') : node.parentElement && node.parentElement.closest('.line');
  if (!lineEl || !sheet.contains(lineEl)) return null;
  const index = Array.prototype.indexOf.call(sheet.children, lineEl);
  return lineStart(index) + colWithin(lineEl, node, offset);
}

function paintLine(el, line, abs, selA, selB, marks) {
  const len = line.length;
  const lineSel = len === 0 && selA !== selB && selA <= abs && selB > abs;
  el.classList.toggle('sel-line', lineSel);
  const a = Math.max(0, Math.min(len, selA - abs));
  const b = Math.max(0, Math.min(len, selB - abs));
  const hasSel = selA !== selB && b > a;
  const caretAt = selA === selB && selA >= abs && selA <= abs + len ? selA - abs : -1;
  const ghost = catcher.value === '' && caretAt === 0;
  const inkSlice = typeof marks === 'string' ? marks.slice(abs, abs + len) : '';
  const key = line + '\n' + a + ':' + b + ':' + caretAt + (ghost ? ':h' : '') + (lineSel ? ':L' : '') + ':' + inkSlice + ':' + lang;
  if (el.dataset.k === key) return;
  el.dataset.k = key;
  el.classList.remove('red');
  const frag = document.createDocumentFragment();
  const add = (str, cls) => {
    if (!str) return;
    if (!cls) {
      frag.appendChild(document.createTextNode(str));
      return;
    }
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = str;
    frag.appendChild(span);
  };
  let buf = '';
  let bufCls = null;
  const flush = () => {
    if (!buf) return;
    add(buf, bufCls);
    buf = '';
    bufCls = null;
  };
  const caret = () => {
    flush();
    const node = document.createElement('span');
    node.className = 'caret';
    frag.appendChild(node);
  };
  for (let i = 0; i < len; i++) {
    if (caretAt === i) caret();
    const red = inkSlice[i] === '1';
    const sel = hasSel && i >= a && i < b;
    const cls = (red ? 'red' : '') + (sel ? (red ? ' sel' : 'sel') : '');
    if (buf && cls !== bufCls) flush();
    bufCls = cls;
    buf += line[i];
  }
  flush();
  if (caretAt === len) caret();
  if (ghost) add(' ' + t('ghost'), 'ghost');
  el.replaceChildren(frag);
}

function render() {
  const text = catcher.value;
  const selA = catcher.selectionStart;
  const selB = catcher.selectionEnd;
  const lines = text.split('\n');
  while (sheet.children.length < lines.length) {
    const line = document.createElement('div');
    line.className = 'line';
    sheet.appendChild(line);
  }
  while (sheet.children.length > lines.length) sheet.lastChild.remove();
  const marks = (active() && active().ink) || '';
  let abs = 0;
  for (let i = 0; i < lines.length; i++) {
    paintLine(sheet.children[i], lines[i], abs, selA, selB, marks);
    abs += lines[i].length + 1;
  }
}

function retint(oldBody, oldMarks, newBody, red) {
  oldBody = String(oldBody || '');
  newBody = String(newBody || '');
  const old = fitInk(oldBody, oldMarks);
  if (oldBody === newBody) return old;
  let pre = 0;
  const maxPre = Math.min(oldBody.length, newBody.length);
  while (pre < maxPre && oldBody[pre] === newBody[pre]) pre++;
  let suf = 0;
  const maxSuf = Math.min(oldBody.length, newBody.length) - pre;
  while (
    suf < maxSuf &&
    oldBody[oldBody.length - 1 - suf] === newBody[newBody.length - 1 - suf]
  ) suf++;
  const bit = red ? '1' : '0';
  const mid = newBody.length - pre - suf;
  return old.slice(0, pre) + bit.repeat(mid) + (suf ? old.slice(old.length - suf) : '');
}

function followCaret() {
  if (!pin) return;
  const caret = sheet.querySelector('.caret');
  if (!caret) return;
  const caretBox = caret.getBoundingClientRect();
  const box = paperWindow.getBoundingClientRect();
  if (caretBox.top < box.top + 8) paperWindow.scrollTop += caretBox.top - (box.top + 8);
  else if (caretBox.bottom > box.bottom - 12) paperWindow.scrollTop += caretBox.bottom - (box.bottom - 12);
}

function onEdit() {
  const doc = active();
  const before = wordCount(doc.body);
  const after = wordCount(catcher.value);
  doc.ink = retint(doc.body, doc.ink, catcher.value, script.ink === 'kirmizi');
  doc.body = catcher.value;
  doc.cursor = catcher.selectionStart;
  const selEnd = catcher.selectionEnd;
  doc.updated = Date.now();
  pin = true;
  render();
  if (!composing) flowPiece(doc, doc.cursor, selEnd, false);
  followCaret();
  if (after > before) addToday(after - before);
  updateMeta();
  updateShelfLabels(active());
  maybeBell();
  scheduleSave();
}

function paintToday() {
  if (todayEl) todayEl.textContent = t('today', { n: today.words });
}

function addToday(gain) {
  if (!(gain > 0)) return;
  rollToday();
  today.words += gain;
  paintToday();
}

function rollToday() {
  const key = dayKey();
  if (today.day === key) {
    paintToday();
    return;
  }
  today = { day: key, words: 0 };
  paintToday();
  if (!booting) persist();
}

function maybeBell() {
  if (!script.bell || !typingForward) return;
  const caret = sheet.querySelector('.caret');
  if (!caret) return;
  const remain = sheet.getBoundingClientRect().right - caret.getBoundingClientRect().right;
  const ch = probe.getBoundingClientRect().width || 12;
  if (remain < ch * 8 && bellArmed) {
    bellArmed = false;
    DaktiloAudio.bell();
    restart(bellEl, 'ring');
  }
  if (remain > ch * 14) bellArmed = true;
}

function loadDoc(doc) {
  adoptScript(doc);
  catcher.value = doc.body;
  const cursor = Math.max(0, Math.min(doc.cursor || 0, doc.body.length));
  try { catcher.setSelectionRange(cursor, cursor); } catch (err) { /* the caret is applied again after the page settles */ }
  selAnchor = cursor;
  pin = true;
  render();
  if (!flowing) flowPiece(doc, cursor, cursor, true);
  updateMeta();
  paintDate();
  paintLeaves();
  requestAnimationFrame(followCaret);
}

function depress(id) {
  (keyEls.get(id) || []).forEach((el) => {
    el.classList.add('down');
    setTimeout(() => el.classList.remove('down'), 90);
  });
}

function shiftHold(on) {
  (keyEls.get('Shift') || []).forEach((el) => el.classList.toggle('hold', on || stickyShift));
}

function swing(ch) {
  const el = ch ? (keyEls.get(ch) || [])[0] : null;
  const idx = el && el.dataset.bar !== ''
    ? Number(el.dataset.bar)
    : Math.floor(Math.random() * barEls.length);
  const bar = barEls[idx];
  if (!bar) return;
  restart(bar, 'hit');
  restart(ribbon, 'flash');
}

function nudge() {
  restart(machine, 'kick');
}

function spin() {
  restart(knobL, 'spin');
  restart(knobR, 'spin');
  restart(leverEl, 'pull');
}

let voiceUntil = 0;
let lastOsVoice = { type: '', data: '', at: 0 };

function holdVoice() {
  voiceUntil = performance.now() + 50;
}

function feedback(kind, ch) {
  try { DaktiloAudio.start(); } catch (err) { /* typing still shows */ }
  DaktiloAudio.hit(kind, ch || '');
  nudge();
  if (kind === 'return') {
    spin();
    depress('Enter');
    return;
  }
  if (kind === 'backspace') {
    depress('Backspace');
    return;
  }
  if (kind === 'space') {
    depress(' ');
    return;
  }
  const base = (ch || '').toLocaleLowerCase('tr');
  depress(base);
  if (ch && base !== ch && base.toLocaleUpperCase('tr') === ch) depress('Shift');
  swing(base);
}

function focusCatcher() {
  try { catcher.focus({ preventScroll: true }); }
  catch (err) { catcher.focus(); }
}

function placeCaret(pos) {
  selAnchor = pos;
  try { catcher.setSelectionRange(pos, pos); } catch (err) { /* the phone keyboard may be mid-composition */ }
}

function insertText(str) {
  holdVoice();
  const before = catcher.value || '';
  const start = catcher.selectionStart;
  const end = catcher.selectionEnd;
  if (document.activeElement === catcher) {
    try {
      if (document.execCommand('insertText', false, str) && catcher.value !== before) {
        onEdit();
        return;
      }
    } catch (err) { /* fall through to a direct edit */ }
  }
  const a = start == null ? before.length : start;
  const b = end == null ? a : end;
  catcher.value = before.slice(0, a) + str + before.slice(b);
  placeCaret(a + str.length);
  onEdit();
}

function deleteBack() {
  typingForward = false;
  holdVoice();
  if (breakToPrevious()) return;
  const before = catcher.value || '';
  const start = catcher.selectionStart;
  const end = catcher.selectionEnd;
  if (document.activeElement === catcher && before.length && (start == null || end == null || start !== end || start > 0)) {
    try {
      if (document.execCommand('delete') && catcher.value !== before) {
        onEdit();
        return;
      }
    } catch (err) { /* fall through to a direct edit */ }
  }
  const a = start == null ? before.length : start;
  const b = end == null ? a : end;
  if (a !== b) {
    catcher.value = before.slice(0, a) + before.slice(b);
    placeCaret(a);
  } else if (a > 0) {
    catcher.value = before.slice(0, a - 1) + before.slice(b);
    placeCaret(a - 1);
  }
  onEdit();
}

function onVirtualKey(id) {
  if (!started) begin({ virtual: true });
  if (phoneLayout()) document.documentElement.dataset.focus = '1';
  else focusCatcher();
  if (id === 'Shift') {
    stickyShift = !stickyShift;
    shiftHold(stickyShift);
    return;
  }
  if (id === 'Backspace') {
    deleteBack();
    feedback('backspace');
    return;
  }
  if (id === 'Enter') {
    typingForward = false;
    insertText('\n');
    feedback('return');
    return;
  }
  let ch = id;
  if (stickyShift && ch.length === 1) {
    ch = ch.toLocaleUpperCase('tr');
    stickyShift = false;
    shiftHold(false);
  }
  typingForward = true;
  insertText(ch);
  feedback(ch === ' ' ? 'space' : 'key', ch);
  typingForward = false;
}

function begin(event) {
  if (started) return;
  started = true;
  try { DaktiloAudio.start(); } catch (err) { /* typing still works without sound */ }
  veil.classList.add('hide');
  veil.inert = true;
  veil.setAttribute('aria-hidden', 'true');
  if (!(event && event.virtual && phoneLayout())) focusCatcher();
  document.documentElement.dataset.focus = '1';
  if (!event || event.type !== 'keydown') return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Enter') {
    insertText('\n');
    feedback('return');
  } else if (event.key === 'Backspace') {
    feedback('backspace');
  } else if (event.key.length === 1) {
    typingForward = true;
    insertText(event.key);
    feedback(event.key === ' ' ? 'space' : 'key', event.key);
    typingForward = false;
  }
}

function onTypeKey(event) {
  if (canvasModal && !canvasModal.hidden) return;
  if (event.key === 'Shift') {
    shiftHold(true);
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey) {
    if (event.key.toLowerCase() === 'n') {
      event.preventDefault();
      newPage();
    }
    return;
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
    pin = true;
    if (!event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey && crossSheet(event.key)) {
      event.preventDefault();
      return;
    }
  }
  if (event.repeat && event.key.length === 1 && event.key !== ' ') {
    event.preventDefault();
    return;
  }
  if (event.key === 'Tab') {
    event.preventDefault();
    typingForward = true;
    insertText('  ');
    feedback('key', ' ');
    typingForward = false;
    return;
  }
  if (event.key === 'Enter') {
    typingForward = false;
    holdVoice();
    feedback('return');
    return;
  }
  if (event.key === 'Backspace' || event.key === 'Delete') {
    if (event.key === 'Backspace' && breakToPrevious()) {
      event.preventDefault();
      typingForward = false;
      holdVoice();
      feedback('backspace');
      return;
    }
    if (event.key === 'Delete' && breakToNext()) {
      event.preventDefault();
      typingForward = false;
      holdVoice();
      feedback('backspace');
      return;
    }
    typingForward = false;
    holdVoice();
    feedback('backspace');
    return;
  }
  if (event.key.length === 1) {
    typingForward = true;
    holdVoice();
    feedback(event.key === ' ' ? 'space' : 'key', event.key);
  }
}

function voiceInput(event) {
  if (performance.now() < voiceUntil) return;
  const type = event.inputType || '';
  if (!type || type === 'insertFromPaste' || type === 'historyUndo' || type === 'historyRedo') return;
  const data = event.data == null ? '' : String(event.data);
  const now = performance.now();
  const same = data === lastOsVoice.data && now - lastOsVoice.at < 60;
  if (type === 'insertCompositionText' && same) return;
  if (type === 'insertText' && lastOsVoice.type === 'insertCompositionText' && data === lastOsVoice.data && now - lastOsVoice.at < 150) return;
  if (type.indexOf('delete') === 0 || type === 'deleteByCut') {
    lastOsVoice = { type: type, data: '', at: now };
    typingForward = false;
    feedback('backspace');
    return;
  }
  if (type === 'insertLineBreak' || type === 'insertParagraph' || data === '\n') {
    lastOsVoice = { type: type, data: '\n', at: now };
    typingForward = false;
    feedback('return');
    return;
  }
  if (type !== 'insertText' && type !== 'insertCompositionText' && type !== 'insertReplacementText' && type !== 'insertFromDrop') return;
  const ch = data.slice(-1);
  lastOsVoice = { type: type, data: data, at: now };
  typingForward = true;
  feedback(!ch || ch === '\n' ? 'key' : ch === ' ' ? 'space' : 'key', ch === '\n' ? '' : ch);
}

const FOLDER_TONES = ['#e4d0a4', '#d9c4a4', '#e6d3c2', '#cfd6c4', '#e3cbb4', '#d8c7aa'];

function folderTone(id) {
  let n = 0;
  for (let i = 0; i < id.length; i++) n = (n + id.charCodeAt(i) * 3) % FOLDER_TONES.length;
  return FOLDER_TONES[n];
}

function looseDocs() {
  return docs.filter((doc) => doc.shelved && !doc.folderId && noteHasBody(doc));
}

function folderDocs(id) {
  return docs.filter((doc) => doc.shelved && doc.folderId === id && (noteHasBody(doc) || doc.folderId));
}

function freshPage() {
  let next = docs.find((item) => !item.pieceId && !item.shelved && !noteHasBody(item));
  if (!next) {
    next = blankDoc();
    docs.unshift(next);
  } else {
    next.script = normalizeScript(script);
  }
  activeId = next.id;
  loadDoc(next);
}

function parkAndFresh(folderId) {
  const doc = active();
  if (!noteHasBody(doc)) {
    toast('toast.empty');
    return false;
  }
  doc.shelved = true;
  doc.folderId = folderId;
  doc.updated = Date.now();
  landedId = doc.id;
  openFolderId = folderId || null;
  freshPage();
  renderShelf();
  persist();
  catcher.focus();
  return true;
}

function newPage() {
  const doc = active();
  const adding = !(doc.pieceId && !noteHasBody(doc)) && (noteHasBody(doc) || doc.shelved);
  if (adding && !allowPageAdd()) return;
  if (doc.pieceId && !noteHasBody(doc)) {
    docs = docs.filter((item) => item.id !== doc.id);
    if (!docs.length) docs.push(blankDoc());
    freshPage();
    renderShelf();
    persist();
    catcher.focus();
    return;
  }
  let revealLoose = false;
  if (noteHasBody(doc) && !doc.shelved) {
    doc.shelved = true;
    if (!doc.pieceId) doc.folderId = null;
    landedId = doc.id;
    revealLoose = !doc.folderId;
  }
  if (revealLoose) openFolderId = null;
  if (noteHasBody(doc) || doc.shelved) freshPage();
  renderShelf();
  persist();
  catcher.focus();
}

function openDoc(id) {
  if (!started) begin();
  if (id !== activeId) {
    settleShelf(active());
    activeId = id;
    loadDoc(active());
    persist();
  }
  placeOpen = false;
  moveId = null;
  menuId = null;
  renderShelf();
  if (shelfOpen) closeShelf();
  else catcher.focus();
}

function removeNote(id) {
  const index = docs.findIndex((doc) => doc.id === id);
  if (index < 0) return;
  const doc = docs[index];
  const wasActive = activeId === id;
  docs.splice(index, 1);
  let spawnedId = null;
  if (!docs.length) {
    const blank = blankDoc();
    docs.push(blank);
    spawnedId = blank.id;
  }
  confirmId = null;
  if (wasActive) {
    activeId = docs[Math.max(0, index - 1)].id;
    loadDoc(active());
  } else paintLeaves();
  renderShelf();
  persist();
  undoPack = { doc: doc, index: index, wasActive: wasActive, spawnedId: spawnedId, until: Date.now() + 6000 };
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => {
    undoPack = null;
    const button = toastEl.querySelector('button');
    if (button && button.dataset.undo) button.remove();
  }, 6000);
  toast('toast.deleted');
}

function removeFolder(id) {
  folders = folders.filter((folder) => folder.id !== id);
  docs.forEach((doc) => {
    if (doc.folderId === id) doc.folderId = null;
  });
  if (openFolderId === id) openFolderId = null;
  confirmId = null;
  menuId = null;
  moveId = null;
  renderShelf();
  persist();
  toast('toast.unfiled');
}

function commitFolder(name) {
  if (!namingFolder) return;
  namingFolder = false;
  const clean = name.trim().slice(0, 40);
  if (!clean) {
    renderShelf();
    return;
  }
  const folder = { id: uid(), name: clean };
  folders.push(folder);
  openFolderId = folder.id;
  renderShelf();
  persist();
  toast('toast.folder');
  catcher.focus();
}

function commitRename(name) {
  if (!renamingId) return;
  const id = renamingId;
  renamingId = null;
  const folder = folders.find((item) => item.id === id);
  const clean = String(name || '').trim().slice(0, 40);
  if (folder && clean) folder.name = clean;
  renderShelf();
  if (folder && clean) persist();
  catcher.focus();
}

function moveDoc(id, folderId) {
  const doc = docs.find((item) => item.id === id);
  moveId = null;
  menuId = null;
  dragDocId = null;
  if (!doc) {
    renderShelf();
    return;
  }
  const nextFolder = folderId || null;
  if (doc.folderId === nextFolder && doc.shelved) {
    renderShelf();
    catcher.focus();
    return;
  }
  doc.folderId = nextFolder;
  doc.shelved = true;
  doc.updated = Date.now();
  openFolderId = nextFolder;
  renderShelf();
  persist();
  toast(nextFolder ? 'toast.moved' : 'toast.loose');
  catcher.focus();
}

function sheetLineHeight() {
  const lh = parseFloat(getComputedStyle(sheet).lineHeight);
  return lh > 0 ? lh : 31;
}

// A4 is 210mm by 297mm. A page holds that many rows at the current line width.
function pageCapacity() {
  const width = sheet.getBoundingClientRect().width;
  if (width < 8) return 0;
  const date = document.getElementById('sheet-date');
  const dateH = date ? date.getBoundingClientRect().height : 0;
  const rows = Math.floor((width * (297 / 210) - dateH) / sheetLineHeight());
  return rows > 12 ? rows : 12;
}

function paintedRows() {
  const lh = sheetLineHeight();
  const kids = sheet.children;
  let rows = 0;
  for (let i = 0; i < kids.length; i++) {
    const h = kids[i].getBoundingClientRect().height;
    rows += Math.max(1, Math.round(h / lh) || 1);
  }
  return rows || 1;
}

function textFits(text) {
  catcher.value = text;
  const end = text.length;
  try { catcher.setSelectionRange(end, end); } catch (err) { /* the measure still paints */ }
  render();
  return paintedRows() <= pageCapacity();
}

function snapCut(text, index) {
  if (index >= text.length) return text.length;
  if (index > 0 && index < text.length) {
    const lead = text.charCodeAt(index - 1);
    const tail = text.charCodeAt(index);
    if (lead >= 0xD800 && lead <= 0xDBFF && tail >= 0xDC00 && tail <= 0xDFFF) {
      if (index + 1 <= text.length && textFits(text.slice(0, index + 1))) return index + 1;
      return Math.max(1, index - 1);
    }
  }
  return Math.max(1, index);
}

function tidyCut(text, best) {
  const floor = Math.max(1, Math.floor(best * 0.7));
  for (let i = best; i >= floor; i--) {
    if (text[i - 1] === '\n') return snapCut(text, i);
  }
  for (let i = best; i >= floor; i--) {
    const ch = text[i - 1];
    if (ch === ' ' || ch === '\t') return snapCut(text, i);
  }
  return snapCut(text, best);
}

function takePage(text) {
  const limit = text.length;
  if (!limit) return 0;
  let lo = 0;
  let hi = Math.min(limit, 48);
  while (hi < limit && textFits(text.slice(0, hi))) {
    lo = hi;
    hi = Math.min(limit, hi * 2);
  }
  if (hi === limit && textFits(text)) return limit;
  let best = Math.max(1, lo);
  let low = lo + 1;
  let high = hi - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (textFits(text.slice(0, mid))) {
      best = mid;
      low = mid + 1;
    } else high = mid - 1;
  }
  if (!best || !textFits(text.slice(0, best))) best = 1;
  return tidyCut(text, best);
}

function paginate(text, ink) {
  const pages = [];
  if (!text) return [{ body: '', ink: '' }];
  let rest = text;
  let marks = ink || '';
  let guard = 0;
  while (rest && guard < 80) {
    guard++;
    let cut = takePage(rest);
    if (cut < 1) cut = 1;
    if (cut > rest.length) cut = rest.length;
    pages.push({ body: rest.slice(0, cut), ink: marks.slice(0, cut) });
    rest = rest.slice(cut);
    marks = marks.slice(cut);
  }
  if (rest) pages.push({ body: rest, ink: marks });
  return pages;
}

function pieceSheets(doc) {
  const mates = pieceMates(doc);
  return mates.length ? mates : [doc];
}

function assemble(sheets, focus, localStart, localEnd) {
  let text = '';
  let ink = '';
  let cursor = 0;
  let cursorEnd = 0;
  let seen = false;
  const a0 = localStart == null ? 0 : localStart;
  const b0 = localEnd == null ? a0 : localEnd;
  for (let i = 0; i < sheets.length; i++) {
    const body = String(sheets[i].body || '');
    if (i > 0 && sheets[i].flowed !== true && body) {
      const prev = String(sheets[i - 1].body || '');
      if (prev && !prev.endsWith('\n')) {
        text += '\n\n';
        ink += '00';
      }
    }
    if (focus && sheets[i].id === focus.id) {
      const a = Math.max(0, Math.min(Math.min(a0, b0), body.length));
      const b = Math.max(a, Math.min(Math.max(a0, b0), body.length));
      cursor = text.length + a;
      cursorEnd = text.length + b;
      seen = true;
    }
    text += body;
    ink += fitInk(body, sheets[i].ink);
  }
  if (!seen) {
    cursor = text.length;
    cursorEnd = cursor;
  }
  return { text: text, ink: ink, cursor: cursor, cursorEnd: cursorEnd };
}

function restoreTyping(doc, a, b) {
  if (!doc) return;
  const body = doc.body || '';
  const start = Math.max(0, Math.min(a == null ? body.length : a, body.length));
  const end = Math.max(start, Math.min(b == null ? start : b, body.length));
  activeId = doc.id;
  doc.cursor = start;
  catcher.value = body;
  try { catcher.setSelectionRange(start, end); } catch (err) { /* the phone keyboard may be mid-composition */ }
  selAnchor = start;
  render();
}

function stampPiece(all) {
  all.forEach((doc) => { doc.flowed = true; });
  if (all.length < 2) {
    if (all[0]) all[0].sheetNo = 1;
    return;
  }
  let pieceId = null;
  for (let i = 0; i < all.length; i++) {
    if (all[i].pieceId) {
      pieceId = all[i].pieceId;
      break;
    }
  }
  if (!pieceId) pieceId = uid();
  all.forEach((doc, i) => {
    doc.pieceId = pieceId;
    doc.sheetNo = i + 1;
  });
}

function applyFlow(list, from, pages, caret, caretEnd, origin, localStart, localEnd) {
  const tail = list.slice(from);
  if (from > 0 && pages.every((page) => !page.body)) {
    const drop = new Set(tail.map((item) => item.id));
    docs = docs.filter((item) => !drop.has(item.id));
    if (!docs.length) docs.push(blankDoc());
    const head = list.slice(0, from);
    stampPiece(head);
    const prev = head[head.length - 1];
    const at = prev.body.length;
    prev.cursor = at;
    activeId = prev.id;
    catcher.value = prev.body;
    try { catcher.setSelectionRange(at, at); } catch (err) { /* the caret returns to the previous page */ }
    selAnchor = at;
    pin = true;
    render();
    paintDate();
    paintLeaves();
    renderShelf();
    if (!booting) scheduleSave();
    return;
  }
  const same = pages.length === tail.length && pages.every((page, i) => page.body === tail[i].body);
  if (same) {
    let stamped = false;
    tail.forEach((doc) => {
      if (doc.flowed !== true) {
        doc.flowed = true;
        stamped = true;
      }
    });
    restoreTyping(origin, localStart, localEnd);
    if (stamped && !booting) scheduleSave();
    return;
  }
  const head = list.slice(0, from);
  const kept = [];
  let created = 0;
  for (let i = 0; i < pages.length; i++) {
    let doc = tail[i];
    if (!doc) {
      doc = blankDoc();
      doc.created = origin.created;
      doc.folderId = origin.folderId || null;
      docs.unshift(doc);
      created++;
    }
    doc.body = pages[i].body;
    doc.ink = fitInk(pages[i].body, pages[i].ink);
    doc.updated = Date.now();
    if (noteHasBody(doc)) doc.shelved = true;
    kept.push(doc);
  }
  const extras = tail.slice(pages.length);
  const drop = new Set(extras.map((item) => item.id));
  if (drop.size) {
    docs = docs.filter((item) => !drop.has(item.id));
    if (!docs.length) docs.push(kept[0] || blankDoc());
  }
  const all = head.concat(kept);
  stampPiece(all);
  const snap = normalizeScript(origin.script || script);
  all.forEach((item) => { item.script = normalizeScript(snap); });
  let seen = 0;
  let home = kept[kept.length - 1];
  let local = home.body.length;
  for (let i = 0; i < kept.length; i++) {
    const nextSeen = seen + kept[i].body.length;
    if (caret <= nextSeen || i === kept.length - 1) {
      home = kept[i];
      local = Math.max(0, Math.min(kept[i].body.length, caret - seen));
      break;
    }
    seen = nextSeen;
  }
  let mark = local;
  seen = 0;
  for (let i = 0; i < kept.length; i++) {
    const nextSeen = seen + kept[i].body.length;
    if (caretEnd <= nextSeen || i === kept.length - 1) {
      if (kept[i].id === home.id) mark = Math.max(local, Math.min(kept[i].body.length, caretEnd - seen));
      break;
    }
    seen = nextSeen;
  }
  home.cursor = local;
  activeId = home.id;
  catcher.value = home.body;
  try { catcher.setSelectionRange(local, mark); } catch (err) { /* the caret still lands on this page */ }
  selAnchor = local;
  pin = true;
  render();
  paintDate();
  paintLeaves();
  if (created || drop.size) renderShelf();
  else all.forEach(updateShelfLabels);
  if (!booting) scheduleSave();
}

function flowPiece(origin, localStart, localEnd, whole) {
  if (flowing || composing || !origin) return;
  const cap = pageCapacity();
  if (!cap) {
    if (flowWait) return;
    flowWait = requestAnimationFrame(() => {
      flowWait = 0;
      const doc = active();
      if (doc && pageCapacity()) flowPiece(doc, catcher.selectionStart || 0, catcher.selectionEnd || 0, true);
    });
    return;
  }
  const list = pieceSheets(origin);
  const index = Math.max(0, list.findIndex((item) => item.id === origin.id));
  if (!whole && index === list.length - 1 && catcher.value === origin.body && paintedRows() <= cap) return;
  const from = whole ? 0 : index;
  const start = localStart == null ? (origin.cursor || 0) : localStart;
  const end = localEnd == null ? start : localEnd;
  flowing = true;
  try {
    const packed = assemble(list.slice(from), origin, start, end);
    const pages = paginate(packed.text, packed.ink);
    applyFlow(list, from, pages, packed.cursor, packed.cursorEnd, origin, start, end);
  } finally {
    flowing = false;
    const doc = active();
    if (doc && catcher.value !== doc.body) restoreTyping(doc, doc.cursor || 0, doc.cursor || 0);
  }
}

function showSheet(doc, pos) {
  if (!doc) return;
  const at = Math.max(0, Math.min(pos || 0, doc.body.length));
  if (activeId !== doc.id) settleShelf(active());
  adoptScript(doc);
  activeId = doc.id;
  doc.cursor = at;
  catcher.value = doc.body;
  placeCaret(at);
  pin = true;
  render();
  updateMeta();
  paintDate();
  paintLeaves();
  quietSave();
  requestAnimationFrame(followCaret);
}

function crossSheet(key) {
  const a = catcher.selectionStart;
  const b = catcher.selectionEnd;
  if (a == null || a !== b) return false;
  const doc = active();
  const mates = pieceMates(doc);
  if (mates.length < 2) return false;
  const index = mates.findIndex((item) => item.id === doc.id);
  if ((key === 'ArrowLeft' || key === 'ArrowUp') && a === 0 && index > 0) {
    showSheet(mates[index - 1], mates[index - 1].body.length);
    return true;
  }
  if ((key === 'ArrowRight' || key === 'ArrowDown') && a === catcher.value.length && index < mates.length - 1) {
    showSheet(mates[index + 1], 0);
    return true;
  }
  return false;
}

function siblingDrop(body, fromEnd) {
  let drop = 1;
  if (fromEnd) {
    const cut = body.length - 1;
    const tail = body.charCodeAt(cut);
    const lead = cut > 0 ? body.charCodeAt(cut - 1) : 0;
    if (tail >= 0xDC00 && tail <= 0xDFFF && lead >= 0xD800 && lead <= 0xDBFF) drop = 2;
    return drop;
  }
  const lead = body.charCodeAt(0);
  const tail = body.length > 1 ? body.charCodeAt(1) : 0;
  if (lead >= 0xD800 && lead <= 0xDBFF && tail >= 0xDC00 && tail <= 0xDFFF) drop = 2;
  return drop;
}

function breakToPrevious() {
  const doc = active();
  const start = catcher.selectionStart;
  const end = catcher.selectionEnd;
  if (start == null || end == null || start !== end || start !== 0) return false;
  const mates = pieceMates(doc);
  const index = mates.findIndex((item) => item.id === doc.id);
  const prev = index > 0 ? mates[index - 1] : null;
  if (!prev || !prev.body) return false;
  const drop = siblingDrop(prev.body, true);
  const at = prev.body.length - drop;
  prev.body = prev.body.slice(0, at);
  prev.ink = fitInk(prev.body, String(prev.ink || '').slice(0, at));
  prev.updated = Date.now();
  activeId = prev.id;
  catcher.value = prev.body;
  placeCaret(at);
  onEdit();
  return true;
}

function breakToNext() {
  const doc = active();
  const start = catcher.selectionStart;
  const end = catcher.selectionEnd;
  if (start == null || end == null || start !== end || start !== (catcher.value || '').length) return false;
  const mates = pieceMates(doc);
  const index = mates.findIndex((item) => item.id === doc.id);
  const next = mates[index + 1];
  if (!next || !next.body) return false;
  const drop = siblingDrop(next.body, false);
  next.body = next.body.slice(drop);
  next.ink = fitInk(next.body, String(next.ink || '').slice(drop));
  next.updated = Date.now();
  onEdit();
  return true;
}

function pieceMates(doc) {
  if (!doc || !doc.pieceId) return [];
  return docs.filter((item) => item.pieceId === doc.pieceId)
    .sort((a, b) => (a.sheetNo || 1) - (b.sheetNo || 1) || a.updated - b.updated);
}

function paintLeaves() {
  const leaves = document.getElementById('leaves');
  if (!leaves) return;
  const doc = active();
  const mates = pieceMates(doc);
  if (mates.length < 2) {
    leaves.hidden = true;
    const label = document.getElementById('leaf-label');
    if (label) label.textContent = '';
    return;
  }
  leaves.hidden = false;
  const index = Math.max(0, mates.findIndex((item) => item.id === doc.id));
  document.getElementById('leaf-label').textContent = (index + 1) + ' / ' + mates.length;
  document.getElementById('leaf-prev').disabled = index <= 0;
  document.getElementById('leaf-next').disabled = index >= mates.length - 1;
}

function stepLeaf(dir) {
  const mates = pieceMates(active());
  const index = mates.findIndex((item) => item.id === activeId);
  const next = mates[index + dir];
  if (!next) return;
  const pos = Number.isFinite(next.cursor) ? next.cursor : 0;
  showSheet(next, pos);
  if (shelfOpen) closeShelf();
  else catcher.focus();
}

function searchLocale() {
  return lang === 'en' ? 'en' : 'tr';
}

function normQuery() {
  return shelfQuery.trim().toLocaleLowerCase(searchLocale());
}

function textHit(value) {
  const q = normQuery();
  if (!q) return false;
  return String(value || '').toLocaleLowerCase(searchLocale()).includes(q);
}

function pageMatches(doc) {
  if (!normQuery()) return true;
  return textHit(shownTitle(doc)) || textHit(doc.title) || textHit(doc.body);
}

function folderMatches(folder) {
  if (!normQuery()) return true;
  if (textHit(folder.name)) return true;
  return folderDocs(folder.id).some(pageMatches);
}

function exportShelf() {
  const payload = {
    pencere: 1,
    exported: new Date().toISOString(),
    activeId: activeId,
    folders: folders.map((folder) => ({ id: folder.id, name: folder.name })),
    docs: docs.filter(noteHasBody).map((doc) => ({
      id: doc.id,
      title: doc.title,
      customTitle: doc.customTitle,
      body: doc.body,
      cursor: doc.cursor,
      updated: doc.updated,
      folderId: doc.folderId,
      shelved: true,
      pieceId: doc.pieceId,
      sheetNo: doc.sheetNo,
      created: doc.created,
      ink: doc.ink,
      flowed: doc.flowed === true,
      script: normalizeScript(doc.script),
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pencere-onu-raf.json';
  link.click();
  URL.revokeObjectURL(url);
  backedAt = Date.now();
  paintBackup();
  persist();
  toast('toast.backup');
}

function readBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data = null;
    try { data = JSON.parse(String(reader.result || '')); } catch (err) { data = null; }
    if (!data || !Array.isArray(data.docs) || !Array.isArray(data.folders)) {
      toast('toast.backupBad');
      return;
    }
    const nextFolders = data.folders.map(normalizeFolder).filter(Boolean);
    const nextDocs = data.docs.map(normalizeDoc).filter(Boolean);
    const ids = new Set(nextFolders.map((folder) => folder.id));
    nextDocs.forEach((doc) => {
      if (doc.folderId && !ids.has(doc.folderId)) doc.folderId = null;
    });
    pendingImport = { folders: nextFolders, docs: nextDocs, activeId: data.activeId };
    confirmId = 'import';
    placeOpen = false;
    renderShelf();
  };
  reader.onerror = () => toast('toast.backupBad');
  reader.readAsText(file);
}

function applyImport() {
  const pack = pendingImport;
  pendingImport = null;
  confirmId = null;
  if (!pack) return;
  folders = pack.folders;
  docs = pack.docs.length ? pack.docs : [blankDoc()];
  activeId = docs.some((doc) => doc.id === pack.activeId) ? pack.activeId : docs[0].id;
  if (!folders.some((folder) => folder.id === openFolderId)) openFolderId = null;
  moveId = null;
  menuId = null;
  renamingId = null;
  namingFolder = false;
  placeOpen = false;
  undoPack = null;
  loadDoc(active());
  renderShelf();
  persist();
  toast('toast.imported');
  catcher.focus();
}

function previewLine(doc) {
  const lines = doc.body.split('\n').map((part) => part.trim()).filter(Boolean);
  const title = shownTitle(doc);
  const next = lines.find((line) => line !== title);
  return next ? next.slice(0, 160) : '';
}

function fillSheet(button, doc) {
  const row = document.createElement('span');
  row.className = 'label-row';
  const label = document.createElement('span');
  label.className = 'label';
  label.textContent = sheetLabel(doc);
  const when = document.createElement('span');
  when.className = 'when';
  when.textContent = shelfWhen(doc.updated);
  row.append(label, when);
  const preview = document.createElement('span');
  preview.className = 'preview';
  preview.textContent = previewLine(doc);
  button.append(row, preview);
}

function pageMore(doc) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'page-more';
  button.textContent = '⋯';
  button.setAttribute('aria-label', t('menu.page'));
  button.setAttribute('aria-expanded', menuId === doc.id ? 'true' : 'false');
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    menuId = menuId === doc.id ? null : doc.id;
    moveId = null;
    if (confirmId !== 'import') confirmId = null;
    renderShelf();
  });
  return button;
}

function pageMenu(doc) {
  const menu = document.createElement('div');
  menu.className = 'page-menu';
  const move = document.createElement('button');
  move.type = 'button';
  move.textContent = t('move');
  if (!doc.folderId && !folders.length) move.disabled = true;
  move.addEventListener('click', (event) => {
    event.stopPropagation();
    menuId = null;
    moveId = doc.id;
    renderShelf();
  });
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'danger';
  del.textContent = t('delete');
  del.addEventListener('click', (event) => {
    event.stopPropagation();
    menuId = null;
    moveId = null;
    confirmId = doc.id;
    renderShelf();
  });
  menu.append(move, del);
  return menu;
}

function clearDrop() {
  document.querySelectorAll('.over').forEach((el) => el.classList.remove('over'));
}

function armDrag(el, doc) {
  el.draggable = true;
  el.addEventListener('dragstart', (event) => {
    dragDocId = doc.id;
    event.dataTransfer.setData('text/plain', doc.id);
    event.dataTransfer.effectAllowed = 'move';
  });
  el.addEventListener('dragend', () => {
    dragDocId = null;
    clearDrop();
  });
}

function armDrop(el, folderId) {
  el.addEventListener('dragover', (event) => {
    if (!dragDocId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    el.classList.add('over');
  });
  el.addEventListener('dragleave', (event) => {
    if (event.relatedTarget && el.contains(event.relatedTarget)) return;
    el.classList.remove('over');
  });
  el.addEventListener('drop', (event) => {
    event.preventDefault();
    el.classList.remove('over');
    const id = (event.dataTransfer && event.dataTransfer.getData('text/plain')) || dragDocId;
    droppedAt = Date.now();
    dragDocId = null;
    if (id) moveDoc(id, folderId);
  });
}

function moveMenu(doc) {
  const menu = document.createElement('div');
  menu.className = 'move-menu';
  if (doc.folderId) {
    const loose = document.createElement('button');
    loose.type = 'button';
    loose.textContent = t('loose');
    loose.addEventListener('click', (event) => {
      event.stopPropagation();
      moveDoc(doc.id, null);
    });
    menu.appendChild(loose);
  }
  folders.forEach((folder) => {
    if (folder.id === doc.folderId) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = folder.name;
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      moveDoc(doc.id, folder.id);
    });
    menu.appendChild(button);
  });
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = t('cancel');
  cancel.addEventListener('click', (event) => {
    event.stopPropagation();
    moveId = null;
    renderShelf();
    catcher.focus();
  });
  menu.appendChild(cancel);
  return menu;
}

function appendPage(parent, doc, cardClass, landing) {
  const card = document.createElement('div');
  card.className = cardClass + (doc.id === landing ? ' land' : '');
  card.dataset.doc = doc.id;
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'pulled' + (doc.id === activeId ? ' here' : '');
  fillSheet(open, doc);
  open.addEventListener('click', () => openDoc(doc.id));
  armDrag(open, doc);
  card.append(open, pageMore(doc));
  if (menuId === doc.id) card.appendChild(pageMenu(doc));
  if (moveId === doc.id) card.appendChild(moveMenu(doc));
  parent.appendChild(card);
}

function addFolderButton() {
  const add = document.createElement('button');
  add.type = 'button';
  add.id = 'new-folder';
  add.className = 'folder-add';
  add.textContent = t('folder.new');
  add.setAttribute('aria-label', t('folder.new'));
  add.addEventListener('click', () => {
    namingFolder = true;
    renamingId = null;
    placeOpen = false;
    openFolderId = null;
    menuId = null;
    moveId = null;
    renderShelf();
  });
  return add;
}

function looseRail() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'folder rail' + (openFolderId ? '' : ' on');
  button.setAttribute('aria-pressed', openFolderId ? 'false' : 'true');
  const spine = document.createElement('span');
  spine.className = 'spine';
  spine.textContent = t('pages');
  const count = document.createElement('span');
  count.className = 'count';
  count.textContent = String(looseDocs().length);
  button.append(spine, count);
  armDrop(button, null);
  button.addEventListener('click', () => {
    if (Date.now() - droppedAt < 500) return;
    openFolderId = null;
    renamingId = null;
    menuId = null;
    moveId = null;
    if (typeof confirmId === 'string' && confirmId.indexOf('folder:') === 0) confirmId = null;
    renderShelf();
    catcher.focus();
  });
  return button;
}

function renderFolderIndex(query) {
  folderRow.replaceChildren();
  if (namingFolder) {
    const input = document.createElement('input');
    input.id = 'folder-name';
    input.className = 'folder-name';
    input.maxLength = 40;
    input.placeholder = t('folder.name');
    input.setAttribute('aria-label', t('folder.name'));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        commitFolder(input.value);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        namingFolder = false;
        renderShelf();
        catcher.focus();
      }
    });
    input.addEventListener('blur', () => commitFolder(input.value));
    folderRow.appendChild(input);
    requestAnimationFrame(() => input.focus());
    return;
  }
  folderRow.appendChild(looseRail());
  const visibleFolders = query ? folders.filter(folderMatches) : folders.slice();
  if (!visibleFolders.length) {
    const hint = document.createElement('p');
    hint.className = 'row-hint';
    hint.textContent = folders.length ? t('folder.miss') : t('folder.none');
    folderRow.appendChild(hint);
  }
  visibleFolders.forEach((folder) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'folder' + (folder.id === openFolderId ? ' on' : '');
    button.setAttribute('aria-pressed', folder.id === openFolderId ? 'true' : 'false');
    button.style.setProperty('--tone', folderTone(folder.id));
    const spine = document.createElement('span');
    spine.className = 'spine';
    spine.textContent = folder.name;
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = String(folderDocs(folder.id).length);
    button.append(spine, count);
    armDrop(button, folder.id);
    button.addEventListener('click', () => {
      if (Date.now() - droppedAt < 500) return;
      openFolderId = folder.id;
      if (confirmId !== 'import') confirmId = null;
      moveId = null;
      menuId = null;
      renamingId = null;
      renderShelf();
      catcher.focus();
    });
    folderRow.appendChild(button);
  });
  folderRow.appendChild(addFolderButton());
}

function renderLoose(query, landing) {
  looseRow.replaceChildren();
  let loose = looseDocs();
  if (query) loose = loose.filter(pageMatches);
  if (!loose.length) {
    const hint = document.createElement('p');
    hint.className = 'row-hint';
    hint.textContent = query ? t('page.miss') : t('page.none');
    looseRow.appendChild(hint);
  }
  loose.forEach((doc) => appendPage(looseRow, doc, 'loose-slip', landing));
}

function renderDrawer(opened, query, landing) {
  drawer.setAttribute('aria-label', opened.name);
  drawerBar.replaceChildren();
  const top = document.createElement('div');
  top.className = 'drawer-top';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'drawer-back';
  back.textContent = t('back.files');
  back.addEventListener('click', () => {
    openFolderId = null;
    renamingId = null;
    menuId = null;
    moveId = null;
    if (typeof confirmId === 'string' && confirmId.indexOf('folder:') === 0) confirmId = null;
    renderShelf();
    catcher.focus();
  });
  const scatter = document.createElement('button');
  scatter.type = 'button';
  scatter.className = 'drawer-scatter';
  scatter.textContent = t('pages.out');
  scatter.addEventListener('click', () => {
    confirmId = 'folder:' + opened.id;
    moveId = null;
    menuId = null;
    renderShelf();
  });
  top.append(back, scatter);
  const head = document.createElement('div');
  head.className = 'drawer-head';
  if (renamingId === opened.id) {
    const input = document.createElement('input');
    input.id = 'rename-folder';
    input.maxLength = 40;
    input.value = opened.name;
    input.setAttribute('aria-label', t('folder.name'));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        commitRename(input.value);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        renamingId = null;
        renderShelf();
        catcher.focus();
      }
    });
    input.addEventListener('blur', () => commitRename(input.value));
    head.appendChild(input);
    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
  } else {
    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'drawer-name';
    name.textContent = opened.name;
    name.title = t('rename');
    name.addEventListener('click', () => {
      renamingId = opened.id;
      namingFolder = false;
      moveId = null;
      menuId = null;
      renderShelf();
    });
    head.appendChild(name);
  }
  drawerBar.append(top, head);
  folderPages.replaceChildren();
  let pages = folderDocs(opened.id);
  if (query && !textHit(opened.name)) pages = pages.filter(pageMatches);
  if (!pages.length) {
    const empty = document.createElement('p');
    empty.className = 'drawer-empty';
    empty.textContent = query ? t('page.miss') : t('page.empty');
    folderPages.appendChild(empty);
  }
  pages.forEach((doc) => appendPage(folderPages, doc, 'pulled-row', landing));
}

function renderShelf() {
  const focus = document.activeElement;
  if (focus && ((namingFolder && focus.id === 'folder-name') || (renamingId && focus.id === 'rename-folder'))) return;
  const landing = landedId;
  const query = normQuery();
  const opened = folders.find((folder) => folder.id === openFolderId);
  const drilled = !!(opened && !namingFolder && (!query || folderMatches(opened)));
  folderBay.hidden = false;
  looseBay.hidden = drilled;
  drawer.hidden = !drilled;
  renderFolderIndex(query);
  if (drilled) {
    looseRow.replaceChildren();
    renderDrawer(opened, query, landing);
  } else {
    drawerBar.replaceChildren();
    folderPages.replaceChildren();
    renderLoose(query, landing);
  }
  landedId = null;
  renderConfirm();
  renderPlace();
  paintBookcase();
  paintBackup();
}

const BOOK_TONES = ['#6e2c2c', '#314232', '#24344c', '#8a5a30', '#4a3040', '#1c3a34', '#5c3318', '#6a3a28'];
const BOOK_KEYS = ['book.1', 'book.2', 'book.3', 'book.4', 'book.5', 'book.6'];

function bookTone(name, index) {
  let n = index * 3;
  const text = String(name || '');
  for (let i = 0; i < text.length; i++) n += text.charCodeAt(i);
  return BOOK_TONES[n % BOOK_TONES.length];
}

const BOOK_SLOTS = [0, 2, 4, 8, 10, 12, 5, 13];
const BOOKS_PER_ROW = 7;

function paintBookcase() {
  if (!booksTop || !booksLow) return;
  const named = folders.map((folder) => folder.name);
  const labels = (named.length ? named : BOOK_KEYS.map((key) => t(key))).slice(0, BOOK_SLOTS.length);
  const total = BOOKS_PER_ROW * 2;
  const slots = new Array(total).fill('');
  labels.forEach((title, index) => {
    const pos = BOOK_SLOTS[index];
    if (pos < total) slots[pos] = title;
  });
  const loose = looseDocs().length > 0;
  fillBookRow(booksTop, slots.slice(0, BOOKS_PER_ROW), 0);
  fillBookRow(booksLow, slots.slice(BOOKS_PER_ROW, loose ? total - 1 : total), BOOKS_PER_ROW);
  if (loose) {
    const quire = document.createElement('span');
    quire.className = 'quire';
    booksLow.appendChild(quire);
  }
}

function fillBookRow(row, titles, offset) {
  row.replaceChildren();
  titles.forEach((title, index) => {
    const book = document.createElement('span');
    const n = offset + index;
    const cloth = n % 5 === 4;
    book.className = 'book' + (n % 3 === 1 ? ' band' : '') + (n % 4 === 2 ? ' mark' : '') + (cloth ? ' cloth' : '');
    book.style.setProperty('--tone', cloth ? '#d9c4a4' : bookTone(title || String(n), n));
    book.style.setProperty('--bh', (78 + (n % 5) * 5) + '%');
    book.style.setProperty('--lean', ((n % 2 === 0 ? -1 : 1) * (n % 3 === 0 ? 0 : 1)) + 'deg');
    if (title) book.textContent = title;
    row.appendChild(book);
  });
}

function paintingById(id) {
  if (!id || typeof PAINTINGS === 'undefined') return null;
  for (let i = 0; i < PAINTINGS.length; i++) {
    if (PAINTINGS[i].id === id) return PAINTINGS[i];
  }
  return null;
}

function paintingCopy(piece) {
  if (!piece) return null;
  if (lang === 'en' && typeof PAINTING_EN !== 'undefined' && PAINTING_EN[piece.id]) {
    const extra = PAINTING_EN[piece.id];
    return {
      title: extra.title || piece.title,
      year: extra.year || piece.year,
      place: extra.place || piece.place,
      p1: extra.p1 || piece.p1,
      p2: extra.p2 || piece.p2,
    };
  }
  return piece;
}

function showCanvas(piece) {
  canvasPiece = piece;
  if (!canvasHang || !piece) return;
  const copy = paintingCopy(piece);
  canvasImg.src = piece.src;
  canvasImg.alt = copy.title;
  canvasPlate.textContent = piece.plate;
  canvasHang.setAttribute('aria-label', copy.title + ', ' + piece.artist);
}

function fillCanvasCopy() {
  if (!canvasPiece) return;
  const copy = paintingCopy(canvasPiece);
  if (canvasView) canvasView.alt = copy.title;
  if (canvasKicker) canvasKicker.textContent = canvasPiece.artist + ' · ' + copy.year + ' · ' + copy.place;
  if (canvasTitle) canvasTitle.textContent = copy.title;
  if (canvasP1) canvasP1.textContent = copy.p1;
  if (canvasP2) canvasP2.textContent = copy.p2;
  if (canvasPin) {
    const held = canvasPinned();
    canvasPin.textContent = t(held ? 'pin.off' : 'pin.on');
    canvasPin.setAttribute('aria-pressed', held ? 'true' : 'false');
  }
  paintCanvasCount();
}

function canvasIndex(piece) {
  if (!piece || typeof PAINTINGS === 'undefined') return -1;
  for (let i = 0; i < PAINTINGS.length; i++) {
    if (PAINTINGS[i].id === piece.id) return i;
  }
  return -1;
}

function paintCanvasCount() {
  const el = document.getElementById('canvas-count');
  if (!el || typeof PAINTINGS === 'undefined' || !PAINTINGS.length || !canvasPiece) return;
  const index = canvasIndex(canvasPiece);
  el.textContent = (index < 0 ? 1 : index + 1) + ' / ' + PAINTINGS.length;
}

function warmCanvas(index) {
  if (typeof PAINTINGS === 'undefined' || !PAINTINGS.length) return;
  [index - 1, index + 1].forEach((slot) => {
    const piece = PAINTINGS[(slot + PAINTINGS.length) % PAINTINGS.length];
    if (!piece) return;
    const img = new Image();
    img.src = piece.src;
  });
}

function presentCanvas(piece) {
  if (!piece) return;
  showCanvas(piece);
  if (canvasView) canvasView.src = piece.src;
  fillCanvasCopy();
  try { sessionStorage.setItem(CANVAS_LAST, piece.id); } catch (err) { /* gizli sekme */ }
  warmCanvas(Math.max(0, canvasIndex(piece)));
}

function stepCanvas(dir) {
  if (!canvasPiece || typeof PAINTINGS === 'undefined' || !PAINTINGS.length) return;
  let index = canvasIndex(canvasPiece);
  if (index < 0) index = 0;
  const next = PAINTINGS[(index + dir + PAINTINGS.length) % PAINTINGS.length];
  presentCanvas(next);
  if (canvasCard) canvasCard.scrollTop = 0;
}

function canvasPinned() {
  return !!(canvasPiece && localStorage.getItem(CANVAS_KEY) === canvasPiece.id);
}

function pickCanvas() {
  if (!canvasHang || typeof PAINTINGS === 'undefined' || !PAINTINGS.length) return;
  const pinned = paintingById(localStorage.getItem(CANVAS_KEY));
  if (pinned) {
    showCanvas(pinned);
    return;
  }
  let last = '';
  try { last = sessionStorage.getItem(CANVAS_LAST) || ''; } catch (err) { last = ''; }
  const pool = [];
  for (let i = 0; i < PAINTINGS.length; i++) {
    if (PAINTINGS[i].id !== last) pool.push(PAINTINGS[i]);
  }
  const choice = pool[Math.floor(Math.random() * pool.length)] || PAINTINGS[0];
  showCanvas(choice);
  try { sessionStorage.setItem(CANVAS_LAST, choice.id); } catch (err) { /* gizli sekme */ }
}

function openCanvas() {
  if (!canvasPiece || !canvasModal) return;
  if (!started) begin();
  if (shelfOpen) closeShelf();
  setScriptOpen(false);
  setSoundOpen(false);
  presentCanvas(canvasPiece);
  canvasModal.hidden = false;
  canvasHang.setAttribute('aria-expanded', 'true');
  canvasCard.focus();
}

function closeCanvas() {
  if (!canvasModal || canvasModal.hidden) return;
  const pinned = paintingById(localStorage.getItem(CANVAS_KEY));
  if (pinned && (!canvasPiece || pinned.id !== canvasPiece.id)) showCanvas(pinned);
  canvasModal.hidden = true;
  if (canvasHang) canvasHang.setAttribute('aria-expanded', 'false');
  if (started) catcher.focus();
}

function toggleCanvasPin() {
  if (!canvasPiece) return;
  if (canvasPinned()) {
    localStorage.removeItem(CANVAS_KEY);
    canvasPin.textContent = t('pin.on');
    canvasPin.setAttribute('aria-pressed', 'false');
    return;
  }
  localStorage.setItem(CANVAS_KEY, canvasPiece.id);
  canvasPin.textContent = t('pin.off');
  canvasPin.setAttribute('aria-pressed', 'true');
  try { sessionStorage.setItem(CANVAS_LAST, canvasPiece.id); } catch (err) { /* gizli sekme */ }
}

function openShelf() {
  if (!started) begin();
  setScriptOpen(false);
  setSoundOpen(false);
  shelfOpen = true;
  shelfModal.hidden = false;
  bookcase.setAttribute('aria-expanded', 'true');
  shelfPanel.focus();
  maybeBackupReminder();
}

function closeShelf() {
  shelfOpen = false;
  shelfModal.hidden = true;
  if (bookcase) bookcase.setAttribute('aria-expanded', 'false');
  if (placeOpen) {
    placeOpen = false;
    renderPlace();
  }
  catcher.focus();
}

function renderConfirm() {
  const folderConfirm = typeof confirmId === 'string' && confirmId.indexOf('folder:') === 0;
  const importing = confirmId === 'import';
  const doc = !folderConfirm && !importing && docs.find((item) => item.id === confirmId);
  if (!folderConfirm && !importing && !doc) {
    shelfConfirm.hidden = true;
    shelfConfirm.replaceChildren();
    return;
  }
  shelfConfirm.hidden = false;
  shelfConfirm.replaceChildren();
  const text = document.createElement('p');
  text.textContent = importing ? t('confirm.import') : folderConfirm ? t('confirm.folder') : t('confirm.page');
  const yes = document.createElement('button');
  yes.type = 'button';
  yes.textContent = t('yes');
  const no = document.createElement('button');
  no.type = 'button';
  no.textContent = t('cancel');
  yes.addEventListener('click', () => {
    if (importing) applyImport();
    else if (folderConfirm) removeFolder(confirmId.slice(7));
    else removeNote(doc.id);
  });
  no.addEventListener('click', () => {
    if (importing) pendingImport = null;
    confirmId = null;
    renderShelf();
    catcher.focus();
  });
  shelfConfirm.append(text, yes, no);
}

function renderPlace() {
  placeCard.hidden = !placeOpen;
  placeCard.replaceChildren();
  if (!placeOpen) return;
  const title = document.createElement('p');
  title.className = 'place-title';
  title.textContent = t('place.title');
  const note = document.createElement('p');
  note.className = 'place-note';
  note.textContent = t('place.note');
  placeCard.append(title, note);
  const loose = document.createElement('button');
  loose.type = 'button';
  loose.className = 'choice sheet';
  loose.textContent = t('place.loose');
  loose.addEventListener('click', () => {
    placeOpen = false;
    if (!parkAndFresh(null)) {
      placeOpen = true;
      renderPlace();
      return;
    }
    toast('toast.shelved');
  });
  placeCard.appendChild(loose);
  folders.forEach((folder) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice file';
    button.textContent = folder.name;
    button.addEventListener('click', () => {
      placeOpen = false;
      if (!parkAndFresh(folder.id)) {
        placeOpen = true;
        renderPlace();
        return;
      }
      openFolderId = folder.id;
      toast('toast.filed');
      renderShelf();
    });
    placeCard.appendChild(button);
  });
  const form = document.createElement('form');
  const input = document.createElement('input');
  input.maxLength = 40;
  input.placeholder = t('folder.name');
  input.setAttribute('aria-label', t('place.name'));
  const add = document.createElement('button');
  add.type = 'submit';
  add.textContent = t('place.add');
  form.append(input, add);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = input.value.trim().slice(0, 40);
    if (!name) return;
    const folder = { id: uid(), name };
    folders.push(folder);
    placeOpen = false;
    if (!parkAndFresh(folder.id)) {
      folders.pop();
      placeOpen = true;
      renderPlace();
      return;
    }
    openFolderId = folder.id;
    toast('toast.filed');
    renderShelf();
  });
  placeCard.appendChild(form);
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'quiet';
  cancel.textContent = t('cancel');
  cancel.addEventListener('click', () => {
    placeOpen = false;
    renderPlace();
    catcher.focus();
  });
  placeCard.appendChild(cancel);
}

function pieceText(doc) {
  const mates = pieceMates(doc);
  const sheets = (mates.length ? mates : [doc]).map((item) => item.body.replace(/\s+$/g, ''));
  while (sheets.length > 1 && !sheets[sheets.length - 1]) sheets.pop();
  while (sheets.length > 1 && !sheets[0]) sheets.shift();
  if (sheets.length < 2) return sheets[0] || '';
  return sheets.join('\n\n—\n\n');
}

function download() {
  const doc = active();
  const blob = new Blob([pieceText(doc)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = slug(shownTitle(doc)) + '.txt';
  link.click();
  URL.revokeObjectURL(url);
  toast('toast.downloaded');
}

function pullSheet() {
  const doc = active();
  if (!noteHasBody(doc)) {
    toast('toast.empty');
    return;
  }
  const parts = [];
  if (doc.customTitle && doc.title.trim()) parts.push(doc.title.trim());
  parts.push(paperDate(doc.created));
  parts.push('');
  parts.push(doc.body.replace(/\s+$/g, ''));
  const blob = new Blob([parts.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = slug(shownTitle(doc)) + '.txt';
  link.click();
  URL.revokeObjectURL(url);
  toast('toast.pulled');
}

function backupLine() {
  if (!backedAt) return t('backup.none');
  const days = daySpan(backedAt);
  if (days <= 0) return t('backup.today');
  if (days === 1) return t('backup.yesterday');
  return t('backup.days', { n: days });
}

function paintBackup() {
  const note = document.getElementById('backup-note');
  if (note) note.textContent = backupLine();
}

function maybeBackupReminder() {
  if (backupNoted) return;
  backupNoted = true;
  const notes = docs.filter(noteHasBody);
  if (!notes.length) return;
  if (!backedAt) {
    const oldest = notes.reduce((min, doc) => Math.min(min, doc.updated), Date.now());
    if (daySpan(oldest) >= 14) toast('backup.stale');
    return;
  }
  const days = daySpan(backedAt);
  if (days >= 14) toast('backup.days', { n: days });
}

function chooseTime(next) {
  timeMode = 'manual';
  applyTime(next);
  setTimeOpen(false);
  toast('time.' + time);
}

function paintTime() {
  const label = document.getElementById('time-label');
  const key = 'time.' + (['sabah', 'gun', 'aksam', 'gece'].includes(time) ? time : 'aksam');
  if (label) {
    label.setAttribute('data-i18n', key);
    label.textContent = t(key);
  }
  const toggle = document.getElementById('time-toggle');
  if (toggle) {
    toggle.querySelectorAll('svg[data-mark]').forEach((icon) => {
      icon.hidden = icon.dataset.mark !== time;
    });
  }
  document.querySelectorAll('#time-menu button[data-time]').forEach((button) => {
    button.setAttribute('aria-checked', button.dataset.time === time ? 'true' : 'false');
  });
}

function setTimeOpen(on) {
  timeOpen = !!on;
  const menu = document.getElementById('time-menu');
  const toggle = document.getElementById('time-toggle');
  if (menu) menu.hidden = !timeOpen;
  if (toggle) toggle.setAttribute('aria-expanded', timeOpen ? 'true' : 'false');
  if (timeOpen) setWeatherOpen(false);
}

function followClock() {
  rollToday();
}

function buildDial() {
  const ns = 'http://www.w3.org/2000/svg';
  const ticks = document.getElementById('dial-ticks');
  const nums = document.getElementById('dial-nums');
  if (!ticks || ticks.childElementCount) return;
  const cx = 100;
  const cy = 100;
  for (let i = 0; i < 60; i++) {
    if (i % 15 === 0) continue;
    const hour = i % 5 === 0;
    const angle = (i * 6 - 90) * Math.PI / 180;
    const inner = hour ? 52 : 58;
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', (cx + Math.cos(angle) * inner).toFixed(1));
    line.setAttribute('y1', (cy + Math.sin(angle) * inner).toFixed(1));
    line.setAttribute('x2', (cx + Math.cos(angle) * 62).toFixed(1));
    line.setAttribute('y2', (cy + Math.sin(angle) * 62).toFixed(1));
    line.setAttribute('stroke', hour ? '#2a1c12' : '#8a6844');
    line.setAttribute('stroke-width', hour ? '1.8' : '0.7');
    line.setAttribute('stroke-linecap', 'round');
    ticks.appendChild(line);
  }
  ['12', '3', '6', '9'].forEach((label, i) => {
    const angle = (i * 90 - 90) * Math.PI / 180;
    const text = document.createElementNS(ns, 'text');
    text.setAttribute('x', (cx + Math.cos(angle) * 44).toFixed(1));
    text.setAttribute('y', (cy + Math.sin(angle) * 44).toFixed(1));
    text.textContent = label;
    nums.appendChild(text);
  });
}

function paintMantel() {
  const hourHand = document.getElementById('hand-hour');
  if (!hourHand) return;
  const now = new Date();
  const sec = now.getSeconds();
  const min = now.getMinutes();
  const hour = now.getHours();
  const turn = (id, deg) => {
    document.getElementById(id).setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' 100 100)');
  };
  turn('hand-hour', (hour % 12) * 30 + min * 0.5);
  turn('hand-minute', min * 6 + sec * 0.1);
  turn('hand-second', sec * 6);
  const mantel = document.getElementById('mantel');
  if (mantel) {
    const hh = String(hour).padStart(2, '0');
    const mm = String(min).padStart(2, '0');
    mantel.setAttribute('aria-label', t('clock', { time: hh + ':' + mm }));
  }
}

function armMantel() {
  paintMantel();
  clearTimeout(mantelTimer);
  const wait = 1000 - (Date.now() % 1000) + 30;
  mantelTimer = setTimeout(function tick() {
    paintMantel();
    mantelTimer = setTimeout(tick, 1000 - (Date.now() % 1000) + 20);
  }, wait);
}

function armClock() {
  const wait = 60000 - (Date.now() % 60000) + 50;
  clearTimeout(clockTimer);
  clockTimer = setTimeout(function tick() {
    followClock();
    clockTimer = setTimeout(tick, 60000);
  }, wait);
}

function applyTime(next) {
  if (!['sabah', 'gun', 'aksam', 'gece'].includes(next)) next = 'aksam';
  time = next;
  document.documentElement.dataset.time = time;
  paintTime();
  syncScene();
  if (!booting) scheduleSave();
}

function refreshPhoto() {
  const image = document.querySelector('.view[data-time="' + time + '"]');
  const ok = !!(image && !image.dataset.broken && image.complete && image.naturalWidth > 0);
  document.documentElement.classList.toggle('photo', ok);
}

function sizeRain() {
  const rect = rain.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  rain.width = Math.max(1, Math.floor(rect.width * dpr));
  rain.height = Math.max(1, Math.floor(rect.height * dpr));
  if (rainCtx) rainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawRain(width, height) {
  if (drops.length < 160) {
    for (let i = 0; i < 5; i++) {
      drops.push({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 12 + Math.random() * 16,
        speed: 10 + Math.random() * 8,
        alpha: 0.28 + Math.random() * 0.4,
      });
    }
  }
  rainCtx.lineCap = 'round';
  for (let i = drops.length - 1; i >= 0; i--) {
    const drop = drops[i];
    drop.y += drop.speed;
    drop.x += 1.4;
    rainCtx.strokeStyle = 'rgba(214, 228, 238, ' + Math.min(0.9, drop.alpha + 0.25).toFixed(3) + ')';
    rainCtx.lineWidth = drop.len > 20 ? 1.5 : 1;
    rainCtx.beginPath();
    rainCtx.moveTo(drop.x, drop.y);
    rainCtx.lineTo(drop.x + 2.4, drop.y + drop.len);
    rainCtx.stroke();
    if (drop.y > height + 24) drops.splice(i, 1);
  }
}

function drawSnow(width, height) {
  if (drops.length < 80) {
    for (let i = 0; i < 2; i++) {
      drops.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.2 + Math.random() * 2.4,
        speed: 0.55 + Math.random() * 1.15,
        drift: (Math.random() - 0.5) * 0.7,
        alpha: 0.55 + Math.random() * 0.4,
      });
    }
  }
  for (let i = drops.length - 1; i >= 0; i--) {
    const flake = drops[i];
    flake.y += flake.speed;
    flake.x += flake.drift + Math.sin(flake.y * 0.04) * 0.35;
    rainCtx.fillStyle = 'rgba(255, 255, 255, ' + flake.alpha.toFixed(3) + ')';
    rainCtx.beginPath();
    rainCtx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
    rainCtx.fill();
    if (flake.y > height + 8) drops.splice(i, 1);
  }
}

function tickWeather() {
  if (!rainOn) return;
  const width = rain.clientWidth;
  const height = rain.clientHeight;
  if (document.hidden || width < 2 || !rainCtx) {
    rainOn = false;
    drops.length = 0;
    if (rainCtx) rainCtx.clearRect(0, 0, width, height);
    return;
  }
  rainCtx.clearRect(0, 0, width, height);
  if (weather === 'kar') drawSnow(width, height);
  else if (weather === 'yagmur') drawRain(width, height);
  rainTimer = requestAnimationFrame(tickWeather);
}

function syncWeatherLoop() {
  const on = (weather === 'yagmur' || weather === 'kar') && !document.hidden;
  if (on && !rainOn) {
    rainOn = true;
    sizeRain();
    rainTimer = requestAnimationFrame(tickWeather);
  } else if (!on && rainOn) {
    rainOn = false;
    cancelAnimationFrame(rainTimer);
    drops.length = 0;
    if (rainCtx) rainCtx.clearRect(0, 0, rain.clientWidth, rain.clientHeight);
  }
}

function syncScene() {
  paintWeather();
  refreshPhoto();
  syncWeatherLoop();
}

function showDoor(key) {
  if (!door) return;
  setDoorMode('enter');
  say(doorNote, key || '');
  openVeil();
  if (doorName) doorName.focus();
}

function showForgot(key) {
  if (!door) return;
  setDoorMode('forgot');
  say(doorForgotNote, key || '');
  openVeil();
  if (doorForgotMail) doorForgotMail.focus();
}

function showReset(key) {
  if (!door) return;
  setDoorMode('reset');
  say(doorResetNote, key || '');
  openVeil();
  if (doorResetName) doorResetName.focus();
}

function showMailAsk(key, fromRoom) {
  if (!door) return;
  mailFromRoom = !!fromRoom;
  setDoorMode('mail');
  say(doorMailNote, key || '');
  const skip = document.getElementById('door-mail-skip');
  if (skip) {
    const label = mailFromRoom ? 'door.close' : 'door.skip';
    skip.setAttribute('data-i18n', label);
    skip.textContent = t(label);
  }
  if (doorMailAdd) doorMailAdd.value = mailFromRoom && account ? (account.email || '') : '';
  openVeil();
  if (doorMailAdd) doorMailAdd.focus();
}

function closeMailToRoom() {
  mailFromRoom = false;
  if (doorMailAdd) doorMailAdd.value = '';
  say(doorMailNote, '');
  if (door) door.hidden = true;
  if (started) {
    veil.classList.add('hide');
    veil.inert = true;
    veil.setAttribute('aria-hidden', 'true');
    if (startHint) startHint.hidden = true;
  } else if (startHint) {
    startHint.hidden = false;
  }
  paintAccount();
}

function closeAccountMenu() {
  if (accountMenu) accountMenu.hidden = true;
  if (accountToggle) accountToggle.setAttribute('aria-expanded', 'false');
}

function paintAccount() {
  const signed = !!(account && account.name);
  const guest = sessionStorage.getItem(GUEST_KEY) === '1';
  if (accountBox) accountBox.hidden = !signed && !guest;
  if (signed || guest) document.documentElement.dataset.signed = '1';
  else delete document.documentElement.dataset.signed;
  if (!accountToggle) return;
  if (signed) {
    accountToggle.textContent = account.name;
    accountToggle.setAttribute('aria-haspopup', 'menu');
    return;
  }
  closeAccountMenu();
  accountToggle.removeAttribute('aria-haspopup');
  accountToggle.textContent = t('logout');
}

function showStart() {
  if (door) door.hidden = true;
  if (startHint) startHint.hidden = false;
  paintAccount();
}

function paintLede() {
  if (!lede) return;
  const key = active().body.trim() ? 'lede.back' : 'lede.fresh';
  lede.setAttribute('data-i18n', key);
  lede.textContent = t(key);
}

function refreshLanguage() {
  paintLede();
  updateMeta();
  paintToday();
  setSave(saveKey);
  if (toastEl && toastEl.classList.contains('show')) paintToast();
  render();
  paintDate();
  paintLeaves();
  renderShelf();
  paintBackup();
  paintBookcase();
  paintMantel();
  paintAccount();
  paintWeather();
  paintTime();
  if (canvasPiece) {
    showCanvas(canvasPiece);
    fillCanvasCopy();
  }
  requestAnimationFrame(() => {
    fitPhone();
    sizeRain();
  });
}

function refreshRoom() {
  applyLayout();
  applyTime(time);
  loadDoc(active());
  renderShelf();
  rollToday();
  paintLede();
  requestAnimationFrame(() => clampLayout());
}

function scheduleSync(wait) {
  if (booting || !account) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(pushRoom, wait || 400);
}

function allowPageAdd() {
  const now = Date.now();
  while (pageAdds.length && now - pageAdds[0] > 60000) pageAdds.shift();
  if (pageAdds.length >= 20) {
    toast('toast.wait');
    return false;
  }
  pageAdds.push(now);
  return true;
}

async function pushRoom() {
  if (!account || !dataKey) return;
  let vault = null;
  try { vault = await sealRoom(); } catch (err) { vault = null; }
  if (!vault) {
    setSave('save.local');
    return;
  }
  let response = null;
  try {
    response = await fetch('/api/room', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: 3, savedAt: savedAt, vault: vault }),
    });
  } catch (err) {
    setSave('save.local');
    return;
  }
  if (response.status === 429) {
    setSave('save.later');
    scheduleSync(20000);
    return;
  }
  if (response.status === 401) {
    account = null;
    started = false;
    delete document.documentElement.dataset.focus;
    showDoor('err.closed');
    return;
  }
  if (response.status === 409) {
    toast('toast.refresh');
    return;
  }
  if (saveKey === 'save.local') setSave('save.saved');
}

async function takeRoom(name) {
  account = { name: name, email: '' };
  try {
    const who = await fetch('/api/me');
    if (who.ok) {
      const body = await who.json();
      account.email = body.email || '';
    }
  } catch (err) { /* rumuz yine görünür */ }
  sessionStorage.removeItem(GUEST_KEY);
  let room = null;
  try {
    const response = await fetch('/api/room');
    if (response.status === 401) {
      account = null;
      showDoor('err.closed');
      return;
    }
    if (!response.ok) {
      showStart();
      return;
    }
    room = await response.json();
  } catch (err) {
    showStart();
    return;
  }
  let legacy = false;
  if (room && room.vault) {
    const stamp = room.savedAt;
    try {
      room = await readVault(room.vault);
    } catch (err) {
      account = null;
      showDoor('err.wrongKey');
      return;
    }
    if (room && Number.isFinite(stamp)) room.savedAt = stamp;
  } else if (room && Array.isArray(room.docs) && (room.docs.length || (room.folders && room.folders.length))) {
    legacy = true;
  }
  booting = true;
  applyRoom(room && !room.empty ? room : null);
  refreshRoom();
  booting = false;
  if (legacy) await pushRoom();
  showStart();
}

async function enterAccount(path) {
  const name = accountName(doorName.value);
  const password = doorPass.value;
  const joining = path === '/api/register';
  say(doorNote, '');
  if (!name) {
    say(doorNote, 'err.name');
    return;
  }
  if (!password || password.length < 8) {
    say(doorNote, 'err.passShort');
    return;
  }
  if (!crypto.subtle) {
    say(doorNote, 'err.browser');
    return;
  }
  say(doorNote, joining ? 'err.locking' : 'err.entering');
  const nameHash = await sha256Hex(name);
  let saltInfo = { salt: '' };
  if (!joining) {
    let saltResponse = null;
    try {
      saltResponse = await fetch('/api/salt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nameHash: nameHash }),
      });
      saltInfo = await saltResponse.json();
    } catch (err) {
      say(doorNote, 'err.offline');
      return;
    }
    if (!saltResponse.ok) {
      sayApi(doorNote, saltInfo, 'err.wait');
      return;
    }
  }
  const salt = !joining && saltInfo.salt ? b64ToBytes(saltInfo.salt) : crypto.getRandomValues(new Uint8Array(16));
  let keys = null;
  try {
    keys = await deriveLock(password, salt);
  } catch (err) {
    say(doorNote, 'err.browser');
    return;
  }
  let keyBytes = keys.key;
  const body = {
    nameHash: nameHash,
    kdfSalt: bytesToB64(salt),
    verifier: bytesToB64(keys.verifier),
  };
  if (saltInfo.legacy) body.password = password;
  if (joining || saltInfo.legacy) {
    try {
      if (joining) keyBytes = crypto.getRandomValues(new Uint8Array(32));
      body.passWrap = await wrapKey(keyBytes, keys.key);
      body.dataKey = bytesToB64(keyBytes);
    } catch (err) {
      say(doorNote, 'err.browser');
      return;
    }
  }
  let response = null;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (err) {
    say(doorNote, 'err.offline');
    return;
  }
  let data = {};
  try { data = await response.json(); } catch (err) { data = {}; }
  if (!response.ok) {
    sayApi(doorNote, data, 'err.enter');
    return;
  }
  if (!joining && data.passWrap) {
    try {
      keyBytes = await unwrapKey(data.passWrap, keys.key);
    } catch (err) {
      say(doorNote, 'err.wrongKey');
      return;
    }
  } else if (!joining) {
    try {
      await fetch('/api/wrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passWrap: await wrapKey(keyBytes, keys.key),
          dataKey: bytesToB64(keyBytes),
        }),
      });
    } catch (err) { /* eski hesap yine de açılır */ }
  }
  if (doorPass) doorPass.value = '';
  if (data.needsEmail) {
    pendingName = name;
    pendingKey = keyBytes;
    showMailAsk(data.emailErrorCode ? 'err.' + data.emailErrorCode : '', false);
    return;
  }
  await holdLock(name, keyBytes);
  await takeRoom(name);
}

async function forgotPassword() {
  const typed = doorForgotMail ? doorForgotMail.value.trim() : '';
  const mail = accountMail(typed);
  say(doorForgotNote, '');
  if (!mail) {
    say(doorForgotNote, typed ? 'err.mailBad' : 'err.mail');
    return;
  }
  let response = null;
  try {
    response = await fetch('/api/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: mail, lang: lang }),
    });
  } catch (err) {
    say(doorForgotNote, 'err.offline');
    return;
  }
  let data = {};
  try { data = await response.json(); } catch (err) { data = {}; }
  if (!response.ok) {
    sayApi(doorForgotNote, data, 'err.mailFail');
    return;
  }
  say(doorForgotNote, 'forgot.sent');
}

async function openReset(token) {
  resetToken = token;
  resetKey = null;
  showReset('');
  if (doorResetName && doorName && doorName.value && !doorResetName.value) doorResetName.value = doorName.value;
  let response = null;
  try {
    response = await fetch('/api/reset/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: token }),
    });
  } catch (err) {
    say(doorResetNote, 'err.offline');
    return;
  }
  let data = {};
  try { data = await response.json(); } catch (err) { data = {}; }
  if (!response.ok || !data.dataKey) {
    sayApi(doorResetNote, data, 'err.resetBad');
    return;
  }
  try {
    resetKey = b64ToBytes(data.dataKey);
  } catch (err) {
    resetKey = null;
    say(doorResetNote, 'err.resetBad');
  }
}

async function finishReset() {
  const name = accountName(doorResetName ? doorResetName.value : '');
  const password = doorNew ? doorNew.value : '';
  const again = doorNew2 ? doorNew2.value : '';
  say(doorResetNote, '');
  if (!name) {
    say(doorResetNote, 'err.name');
    return;
  }
  if (!resetKey) {
    say(doorResetNote, 'err.resetBad');
    return;
  }
  if (!password || password.length < 8) {
    say(doorResetNote, 'err.passShort');
    return;
  }
  if (password !== again) {
    say(doorResetNote, 'err.mismatch');
    return;
  }
  say(doorResetNote, 'err.locking');
  let keys = null;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  try {
    keys = await deriveLock(password, salt);
  } catch (err) {
    say(doorResetNote, 'err.browser');
    return;
  }
  let passWrap = null;
  try {
    passWrap = await wrapKey(resetKey, keys.key);
  } catch (err) {
    say(doorResetNote, 'err.browser');
    return;
  }
  let response = null;
  try {
    response = await fetch('/api/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: resetToken,
        nameHash: await sha256Hex(name),
        verifier: bytesToB64(keys.verifier),
        kdfSalt: bytesToB64(salt),
        passWrap: passWrap,
      }),
    });
  } catch (err) {
    say(doorResetNote, 'err.offline');
    return;
  }
  let data = {};
  try { data = await response.json(); } catch (err) { data = {}; }
  if (!response.ok) {
    sayApi(doorResetNote, data, 'err.passFail');
    return;
  }
  const keyBytes = resetKey;
  resetKey = null;
  resetToken = '';
  if (doorNew) doorNew.value = '';
  if (doorNew2) doorNew2.value = '';
  history.replaceState(null, '', location.pathname);
  await holdLock(name, keyBytes);
  await takeRoom(name);
  toast('toast.password');
}

function leaveReset() {
  resetToken = '';
  resetKey = null;
  history.replaceState(null, '', location.pathname);
  showDoor();
}

function toggleAccountMenu() {
  if (!account) {
    leaveAccount();
    return;
  }
  const open = !!(accountMenu && accountMenu.hidden);
  if (!open) {
    closeAccountMenu();
    return;
  }
  if (accountMenu) accountMenu.hidden = false;
  if (accountToggle) accountToggle.setAttribute('aria-expanded', 'true');
}

async function saveAskedMail(skip) {
  if (!skip) {
    const typed = doorMailAdd ? doorMailAdd.value.trim() : '';
    const mail = accountMail(typed);
    if (!mail) {
      say(doorMailNote, typed ? 'err.mailBad' : 'err.mail');
      return;
    }
    let response = null;
    try {
      response = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail }),
      });
    } catch (err) {
      say(doorMailNote, 'err.offline');
      return;
    }
    let data = {};
    try { data = await response.json(); } catch (err) { data = {}; }
    if (!response.ok) {
      sayApi(doorMailNote, data, 'err.mailSave');
      return;
    }
    if (account) account.email = mail;
  }
  if (mailFromRoom) {
    closeMailToRoom();
    return;
  }
  const name = pendingName;
  const keyBytes = pendingKey;
  pendingName = '';
  pendingKey = null;
  if (!keyBytes) {
    showDoor('err.unlock');
    return;
  }
  await holdLock(name, keyBytes);
  await takeRoom(name);
}

async function enterGuest() {
  sessionStorage.setItem(GUEST_KEY, '1');
  sessionStorage.removeItem(LOCK_KEY);
  dataKey = null;
  account = null;
  try { await fetch('/api/logout', { method: 'POST' }); } catch (err) { /* konuk sunucuya yazmaz */ }
  showStart();
}

async function leaveAccount() {
  clearTimeout(syncTimer);
  if (!account) {
    sessionStorage.removeItem(GUEST_KEY);
    sessionStorage.removeItem(LOCK_KEY);
    dataKey = null;
    started = false;
    delete document.documentElement.dataset.focus;
    showDoor();
    return;
  }
  if (account) {
    try { await pushRoom(); } catch (err) { /* çıkış yine de kapanır */ }
    try { await fetch('/api/logout', { method: 'POST' }); } catch (err) { /* çerez yerelde silinir */ }
  }
  account = null;
  dataKey = null;
  sessionStorage.removeItem(LOCK_KEY);
  sessionStorage.removeItem(GUEST_KEY);
  if (shelfOpen) closeShelf();
  booting = true;
  applyRoom(null);
  refreshRoom();
  booting = false;
  started = false;
  delete document.documentElement.dataset.focus;
  showDoor();
}

function readResetToken() {
  let token = '';
  try {
    const hash = location.hash.charAt(0) === '#' ? location.hash.slice(1) : location.hash;
    token = new URLSearchParams(hash).get('reset') || new URLSearchParams(location.search).get('reset') || '';
  } catch (err) {
    token = '';
  }
  if (!token) return '';
  const url = new URL(location.href);
  url.searchParams.delete('reset');
  url.hash = '';
  history.replaceState(null, '', url.pathname + url.search);
  return token;
}

async function greet() {
  const reset = readResetToken();
  if (reset) {
    gate = false;
    await openReset(reset);
    return;
  }
  if (sessionStorage.getItem(GUEST_KEY) === '1') {
    gate = false;
    showStart();
    return;
  }
  let response = null;
  try {
    response = await fetch('/api/me');
  } catch (err) {
    gate = false;
    showStart();
    return;
  }
  if (response.status === 401) {
    gate = false;
    showDoor();
    return;
  }
  if (!response.ok) {
    gate = false;
    showStart();
    return;
  }
  const name = await restoreLock();
  if (!dataKey) {
    gate = false;
    showDoor('err.unlock');
    return;
  }
  await takeRoom(name || '');
  gate = false;
}

function bind() {
  veil.addEventListener('pointerdown', (event) => {
    if (gate || (door && !door.hidden)) return;
    if (event.target.closest && event.target.closest('#door')) return;
    begin();
  });
  if (door) {
    door.addEventListener('submit', (event) => {
      event.preventDefault();
      if (doorReset && !doorReset.hidden) {
        finishReset();
        return;
      }
      if (doorMailAsk && !doorMailAsk.hidden) {
        saveAskedMail(false);
        return;
      }
      if (doorForgotPanel && !doorForgotPanel.hidden) {
        forgotPassword();
        return;
      }
      enterAccount('/api/login');
    });
    document.getElementById('door-join').addEventListener('click', () => enterAccount('/api/register'));
    document.getElementById('door-guest').addEventListener('click', () => enterGuest());
    document.getElementById('door-forgot').addEventListener('click', () => showForgot());
    document.getElementById('door-forgot-back').addEventListener('click', () => showDoor());
    document.getElementById('door-reset-back').addEventListener('click', () => leaveReset());
    document.getElementById('door-mail-save').addEventListener('click', () => saveAskedMail(false));
    document.getElementById('door-mail-skip').addEventListener('click', () => saveAskedMail(true));
  }
  if (accountToggle) accountToggle.addEventListener('click', () => toggleAccountMenu());
  if (accountMailBtn) accountMailBtn.addEventListener('click', () => showMailAsk('', true));
  if (logoutBtn) logoutBtn.addEventListener('click', () => leaveAccount());
  document.addEventListener('pointerdown', (event) => {
    if (!accountBox || accountBox.hidden || !accountMenu || accountMenu.hidden) return;
    if (accountBox.contains(event.target)) return;
    closeAccountMenu();
  });
  const langBox = document.getElementById('lang');
  if (langBox) {
    langBox.addEventListener('click', (event) => {
      const button = event.target.closest('[data-lang]');
      if (!button) return;
      setLang(button.dataset.lang);
    });
  }
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && accountMenu && !accountMenu.hidden) {
      event.preventDefault();
      closeAccountMenu();
      return;
    }
    if (door && !door.hidden) return;
    if (canvasModal && !canvasModal.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCanvas();
        return;
      }
      if (!event.altKey && !event.ctrlKey && !event.metaKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        stepCanvas(event.key === 'ArrowLeft' ? -1 : 1);
        return;
      }
      const save = (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's';
      if (!save) return;
    }
    const command = (event.ctrlKey || event.metaKey) && !event.altKey;
    if (command && event.key.toLowerCase() === 's') {
      event.preventDefault();
      if (!started) begin();
      const doc = active();
      settleShelf(doc);
      persist();
      setSave('save.saved');
      toast(doc.shelved ? 'toast.savedShelf' : 'toast.saved');
      return;
    }
    if (!started) {
      if (gate) return;
      event.preventDefault();
      begin(event);
      return;
    }
    if (timeOpen && event.key === 'Escape') {
      event.preventDefault();
      setTimeOpen(false);
      catcher.focus();
      return;
    }
    if (weatherOpen && event.key === 'Escape') {
      event.preventDefault();
      setWeatherOpen(false);
      catcher.focus();
      return;
    }
    if (soundOpen && (event.key === 'Escape' || event.target !== soundLevel)) {
      const escape = event.key === 'Escape';
      setSoundOpen(false);
      if (escape) {
        event.preventDefault();
        catcher.focus();
        return;
      }
    }
    if (event.key === 'Escape') {
      const editMenu = document.getElementById('edit-menu');
      if (editMenu && !editMenu.hidden) {
        event.preventDefault();
        closeEditMenu();
        return;
      }
      if (scriptOpen && !shelfOpen) {
        setScriptOpen(false);
        catcher.focus();
        return;
      }
      if (placeOpen) {
        placeOpen = false;
        renderPlace();
        return;
      }
      const busy = !!(confirmId || moveId || menuId || renamingId || namingFolder || (shelfSearch && shelfSearch.value));
      if (confirmId === 'import') pendingImport = null;
      confirmId = null;
      moveId = null;
      menuId = null;
      renamingId = null;
      namingFolder = false;
      if (shelfSearch && shelfSearch.value) {
        shelfSearch.value = '';
        shelfQuery = '';
      }
      renderShelf();
      if (shelfOpen && !busy) closeShelf();
      else if (!shelfOpen) catcher.focus();
      return;
    }
    const target = event.target;
    if (shelfOpen) {
      const inShelf = target && target.closest && target.closest('#shelf');
      if (!inShelf) {
        event.preventDefault();
        return;
      }
    }
    if (target && target.closest && target.closest('input, textarea, button, select, a')) return;
    if (shelfOpen) return;
    catcher.focus();
    if (command || event.altKey || event.key.length !== 1) return;
    event.preventDefault();
    typingForward = true;
    insertText(event.key);
    feedback(event.key === ' ' ? 'space' : 'key', event.key);
    typingForward = false;
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'Shift') shiftHold(false);
  });
  catcher.addEventListener('keydown', onTypeKey);
  catcher.addEventListener('compositionstart', () => { composing = true; });
  catcher.addEventListener('compositionend', () => {
    composing = false;
    Promise.resolve().then(() => {
      if (!composing) onEdit();
    });
  });
  catcher.addEventListener('input', (event) => {
    if (event.inputType === 'insertFromPaste') {
      typingForward = true;
      const count = Math.min(8, (event.data || '').length || 4);
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          DaktiloAudio.hit('key', '');
          if (i % 2 === 0) swing('');
        }, i * 32);
      }
    } else voiceInput(event);
    onEdit();
    typingForward = false;
  });
  catcher.addEventListener('focus', () => {
    document.documentElement.dataset.focus = '1';
    if (shelfOpen) shelfPanel.focus();
  });
  catcher.addEventListener('blur', () => { document.documentElement.dataset.focus = '0'; });
  document.addEventListener('selectionchange', () => {
    if (flowing || !started || document.activeElement !== catcher) return;
    const doc = active();
    const a = catcher.selectionStart;
    const b = catcher.selectionEnd;
    if (a == null || b == null) return;
    if (a === b) selAnchor = a;
    else if (selAnchor !== a && selAnchor !== b) selAnchor = a;
    doc.cursor = a;
    render();
    if (pin && !paperDrag) followCaret();
    quietSave();
  });
  paperWindow.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    if (event.target.closest && event.target.closest('button, a, input, textarea')) return;
    closeEditMenu();
    try { DaktiloAudio.start(); } catch (err) { /* the phone may still be muted */ }
    if (!started) begin();
    focusCatcher();
    if (event.pointerType !== 'touch') {
      try { paperWindow.setPointerCapture(event.pointerId); } catch (err) { /* the pointer can leave early */ }
    }
    if (event.pointerType === 'mouse') event.preventDefault();
    const pos = cursorFromPoint(event.clientX, event.clientY);
    const anchor = event.shiftKey ? selAnchor : pos;
    setPaperRange(anchor, pos);
    paperDrag = {
      pointerId: event.pointerId,
      anchor: anchor,
      pos: pos,
      detail: event.detail || 1,
      shift: event.shiftKey,
      x0: event.clientX,
      y0: event.clientY,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      frame: 0,
    };
  });
  document.addEventListener('pointermove', (event) => {
    if (!paperDrag || event.pointerId !== paperDrag.pointerId) return;
    if (!paperDrag.moved) {
      const dx = event.clientX - paperDrag.x0;
      const dy = event.clientY - paperDrag.y0;
      if (dx * dx + dy * dy < 25) return;
      if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) + 4) {
        finishPaperDrag(false);
        return;
      }
      paperDrag.moved = true;
      try { paperWindow.setPointerCapture(event.pointerId); } catch (err) { /* already captured */ }
    }
    event.preventDefault();
    paperDrag.x = event.clientX;
    paperDrag.y = event.clientY;
    if (!paperDrag.frame) paperDrag.frame = requestAnimationFrame(stepPaperDrag);
  });
  document.addEventListener('pointerup', (event) => {
    if (!paperDrag || event.pointerId !== paperDrag.pointerId) return;
    finishPaperDrag(true);
  });
  document.addEventListener('pointercancel', (event) => {
    if (!paperDrag || event.pointerId !== paperDrag.pointerId) return;
    finishPaperDrag(false);
  });
  paperWindow.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    if (!started) begin();
    focusCatcher();
    const pos = cursorFromPoint(event.clientX, event.clientY);
    const a = catcher.selectionStart;
    const b = catcher.selectionEnd;
    const inside = a !== b && pos >= Math.min(a, b) && pos <= Math.max(a, b);
    if (!inside) setPaperRange(pos, pos);
    openEditMenu(event.clientX, event.clientY);
  });
  paperWindow.addEventListener('scroll', () => closeEditMenu(), { passive: true });
  document.addEventListener('copy', (event) => {
    if (!started || foreignField(event.target) || foreignField(document.activeElement)) return;
    const text = paperSelectionText();
    if (!text || !event.clipboardData) return;
    event.preventDefault();
    event.clipboardData.setData('text/plain', text);
  });
  document.addEventListener('cut', (event) => {
    if (!started || foreignField(event.target) || foreignField(document.activeElement)) return;
    const text = paperSelectionText();
    if (!text || !event.clipboardData) return;
    event.preventDefault();
    event.clipboardData.setData('text/plain', text);
    editCut = true;
    clearSelectionText();
    feedback('backspace');
  });
  const editMenu = document.getElementById('edit-menu');
  if (editMenu) {
    editMenu.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
    });
    editMenu.addEventListener('mousedown', (event) => {
      event.preventDefault();
    });
    editMenu.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      const act = button.dataset.act;
      closeEditMenu();
      focusCatcher();
      if (act === 'copy') {
        const text = paperSelectionText();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch (err) { copied = false; }
        if (!copied && text && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
      } else if (act === 'cut') {
        editCut = false;
        const text = paperSelectionText();
        try { document.execCommand('cut'); } catch (err) { /* the cut event handles it when it fires */ }
        if (!editCut && text) {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => {});
          clearSelectionText();
          feedback('backspace');
        }
      } else if (act === 'paste') {
        const read = navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : Promise.reject();
        read.then((text) => plainPaste(text)).catch(() => {});
      } else if (act === 'all') {
        selAnchor = 0;
        try { catcher.setSelectionRange(0, catcher.value.length); } catch (err) { /* nothing to select */ }
        render();
      }
    });
  }
  document.addEventListener('pointerdown', (event) => {
    if (!editMenu || editMenu.hidden || editMenu.contains(event.target)) return;
    closeEditMenu();
  });
  paperWindow.addEventListener('wheel', () => { pin = false; }, { passive: true });
  titleInput.addEventListener('input', () => {
    const doc = active();
    doc.title = titleInput.value;
    doc.customTitle = titleInput.value.trim().length > 0;
    doc.updated = Date.now();
    updateShelfLabels(doc);
    scheduleSave();
  });
  titleInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      catcher.focus();
    }
  });
  titleInput.addEventListener('blur', updateMeta);
  const timeToggle = document.getElementById('time-toggle');
  if (timeToggle) {
    timeToggle.addEventListener('click', () => {
      if (!started) begin();
      setTimeOpen(!timeOpen);
    });
  }
  document.querySelectorAll('#time-menu button[data-time]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!started) begin();
      chooseTime(button.dataset.time);
      catcher.focus();
    });
  });
  if (soundOpenBtn) {
    soundOpenBtn.addEventListener('click', () => {
      if (!started) begin();
      try { DaktiloAudio.start(); } catch (err) { /* the slider still opens */ }
      const next = !soundOpen;
      if (next) setScriptOpen(false);
      setSoundOpen(next);
      if (next && soundLevel) soundLevel.focus();
    });
  }
  if (soundLevel) {
    soundLevel.addEventListener('input', () => {
      try { DaktiloAudio.start(); } catch (err) { /* the number still updates */ }
      DaktiloAudio.set('daktilo', Number(soundLevel.value) / 100);
      paintSound();
      scheduleSave();
    });
    soundLevel.addEventListener('change', () => catcher.focus());
  }
  const weatherToggle = document.getElementById('weather-toggle');
  if (weatherToggle) {
    weatherToggle.addEventListener('click', () => {
      if (!started) begin();
      setWeatherOpen(!weatherOpen);
    });
  }
  document.querySelectorAll('#weather-menu button[data-weather]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!started) begin();
      setWeather(button.dataset.weather);
      setWeatherOpen(false);
      catcher.focus();
    });
  });
  document.getElementById('script-new').addEventListener('click', () => {
    if (!started) begin();
    newPage();
  });
  document.getElementById('shelve').addEventListener('click', () => {
    if (!started) begin();
    if (!noteHasBody(active())) {
      toast('toast.empty');
      return;
    }
    placeOpen = !placeOpen;
    menuId = null;
    moveId = null;
    const typingName = document.activeElement && (document.activeElement.id === 'folder-name' || document.activeElement.id === 'rename-folder');
    if (typingName) renderPlace();
    else renderShelf();
  });
  document.getElementById('download').addEventListener('click', download);
  document.getElementById('sheet-delete').addEventListener('click', () => {
    if (!started) begin();
    removeNote(active().id);
    catcher.focus();
  });
  document.getElementById('script-open').addEventListener('click', () => {
    if (!started) begin();
    const next = !scriptOpen;
    setScriptOpen(next);
    if (next) setSoundOpen(false);
    catcher.focus();
  });
  document.getElementById('sheet-output').addEventListener('click', () => {
    if (!started) begin();
    pullSheet();
    catcher.focus();
  });
  document.getElementById('script-panel').addEventListener('click', (event) => {
    const choice = event.target.closest('[data-script]');
    if (!choice) return;
    const key = choice.parentElement.dataset.key;
    const raw = choice.dataset.script;
    setScript(key, key === 'bell' || key === 'rule' ? raw === '1' : raw);
    catcher.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    if (scriptOpen && !event.target.closest('#script-panel, #script-open')) {
      setScriptOpen(false);
    }
    if (timeOpen && !event.target.closest('#daytime')) setTimeOpen(false);
    if (weatherOpen && !event.target.closest('#weather')) setWeatherOpen(false);
    if (soundOpen && !event.target.closest('#sound-open, #sound-pop')) setSoundOpen(false);
  });
  document.getElementById('backup').addEventListener('click', exportShelf);
  document.getElementById('restore').addEventListener('click', () => {
    document.getElementById('restore-file').click();
  });
  document.getElementById('restore-file').addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (file) readBackup(file);
  });
  shelfSearch.addEventListener('input', () => {
    shelfQuery = shelfSearch.value;
    renderShelf();
  });
  bookcase.addEventListener('click', openShelf);
  if (canvasHang) canvasHang.addEventListener('click', openCanvas);
  if (canvasPin) canvasPin.addEventListener('click', toggleCanvasPin);
  const canvasPrev = document.getElementById('canvas-prev');
  const canvasNext = document.getElementById('canvas-next');
  if (canvasPrev) canvasPrev.addEventListener('click', () => stepCanvas(-1));
  if (canvasNext) canvasNext.addEventListener('click', () => stepCanvas(1));
  const canvasStage = document.getElementById('canvas-stage');
  if (canvasStage) {
    let canvasSwipe = null;
    canvasStage.addEventListener('pointerdown', (event) => {
      if (event.target.closest && event.target.closest('button')) return;
      canvasSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    canvasStage.addEventListener('pointerup', (event) => {
      if (!canvasSwipe || canvasSwipe.id !== event.pointerId) return;
      const dx = event.clientX - canvasSwipe.x;
      const dy = event.clientY - canvasSwipe.y;
      canvasSwipe = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) + 8) return;
      stepCanvas(dx < 0 ? 1 : -1);
    });
    canvasStage.addEventListener('pointercancel', () => { canvasSwipe = null; });
  }
  const canvasClose = document.getElementById('canvas-close');
  if (canvasClose) canvasClose.addEventListener('click', closeCanvas);
  const canvasVeil = document.querySelector('.canvas-veil');
  if (canvasVeil) canvasVeil.addEventListener('click', closeCanvas);
  document.getElementById('close-shelf').addEventListener('click', () => {
    closeShelf();
  });
  document.querySelector('.shelf-veil').addEventListener('click', closeShelf);
  document.getElementById('leaf-prev').addEventListener('click', () => stepLeaf(-1));
  document.getElementById('leaf-next').addEventListener('click', () => stepLeaf(1));
  armDrop(looseBay, null);
  bindPieceDrag(document.getElementById('cup'));
  bindPieceDrag(document.getElementById('mantel'));
  bindMachineDrag();
  document.addEventListener('pointerdown', (event) => {
    if (placeOpen && !placeCard.contains(event.target) && !event.target.closest('#shelve')) {
      placeOpen = false;
      renderPlace();
    }
    if ((moveId || menuId) && !event.target.closest('.move-menu, .page-menu, .page-more')) {
      moveId = null;
      menuId = null;
      renderShelf();
    }
  });
  document.getElementById('full').addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (err) { /* the browser can refuse fullscreen */ }
  });
  document.querySelectorAll('.view').forEach((image) => {
    image.addEventListener('error', () => {
      image.dataset.broken = '1';
      refreshPhoto();
    });
    image.addEventListener('load', refreshPhoto);
  });
  document.addEventListener('visibilitychange', () => {
    syncWeatherLoop();
    if (!document.hidden) paintMantel();
  });
  window.addEventListener('resize', () => {
    fitPhone();
    sizeRain();
    clampLayout();
    if (!booting) persist();
    clearTimeout(flowTimer);
    flowTimer = setTimeout(() => {
      const doc = active();
      if (!doc || flowing || booting) return;
      render();
      flowPiece(doc, catcher.selectionStart || 0, catcher.selectionEnd || 0, true);
      followCaret();
    }, 180);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitPhone);
    window.visualViewport.addEventListener('scroll', fitPhone);
  }
}

function init() {
  fitPhone();
  rainCtx = rain.getContext('2d');
  homeVolumes = Object.assign({}, DaktiloAudio.levels);
  buildDial();
  armMantel();
  applyRoom(null);
  applyLayout();
  buildKeys();
  buildBars();
  buildStars();
  paintSound();
  applyTime(time);
  loadDoc(active());
  renderShelf();
  rollToday();
  paintLede();
  pickCanvas();
  bind();
  booting = false;
  rollToday();
  armClock();
  requestAnimationFrame(() => {
    fitPhone();
    clampLayout();
    sizeRain();
    syncScene();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      render();
      const doc = active();
      if (doc) flowPiece(doc, catcher.selectionStart || doc.cursor || 0, catcher.selectionEnd || doc.cursor || 0, true);
      followCaret();
      fitPhone();
      sizeRain();
    });
  }
  refreshLanguage();
  greet();
}

init();
