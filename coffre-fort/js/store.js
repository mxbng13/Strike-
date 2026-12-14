// Stockage chiffré : IndexedDB + WebCrypto (AES-GCM 256).
// La clé qui ouvre le coffre est dérivée du code par Argon2id (64 Mo de mémoire par essai :
// très coûteux à deviner en masse, même avec des cartes graphiques).
// Une clé de données aléatoire chiffre tout ; elle est elle-même chiffrée par la clé du code.
// Sans le code, personne (ni le développeur, ni un serveur, il n'y en a pas) ne peut rien lire.

const DB_NAME = 'coffre-fort';
const DB_VERSION = 1;
const ITERATIONS = 600000; // ancien format (PBKDF2), migré automatiquement
const ARGON = { m: 65536, t: 3 }; // 64 Mo, 3 passes
const enc = new TextEncoder();
const dec = new TextDecoder();

let db = null;
let dataKey = null; // CryptoKey, en mémoire seulement tant que le coffre est ouvert

function req(r) {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}

export async function openDB() {
  if (db) return db;
  db = await new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('config')) d.createObjectStore('config');
      if (!d.objectStoreNames.contains('items')) d.createObjectStore('items', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return db;
}

function tx(stores, mode = 'readonly') {
  return db.transaction(stores, mode);
}
const get = (store, key) => req(tx([store]).objectStore(store).get(key));
const getAll = (store) => req(tx([store]).objectStore(store).getAll());

function done(t) {
  return new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
}

// ---------- Crypto ----------
async function pinKey(pin, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}
async function kdf(secret, auth) {
  if (auth.kdf === 'argon2id') {
    const raw = await self.hashwasm.argon2id({
      password: secret, salt: auth.salt, parallelism: 1, iterations: auth.t, memorySize: auth.m,
      hashLength: 32, outputType: 'binary',
    });
    return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  return pinKey(secret, auth.salt, auth.iterations);
}
async function encryptWith(key, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const out = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
  return { iv, data: out };
}
const decryptWith = (key, iv, data) => crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
const importDataKey = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

const encrypt = (data) => encryptWith(dataKey, data);
const decrypt = (iv, data) => decryptWith(dataKey, iv, data);
const encJSON = (o) => encrypt(enc.encode(JSON.stringify(o)));
const decJSON = async (iv, data) => JSON.parse(dec.decode(await decrypt(iv, data)));

// ---------- Code d'accès ----------
export async function hasPin() {
  await openDB();
  return !!(await get('config', 'auth'));
}

async function wrapRaw(pin, raw) {
  const auth = { kdf: 'argon2id', salt: crypto.getRandomValues(new Uint8Array(16)), ...ARGON };
  const k = await kdf(pin, auth);
  const w = await encryptWith(k, raw);
  return { ...auth, iv: w.iv, wrapped: w.data };
}

export async function createPin(pin) {
  await openDB();
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const auth = await wrapRaw(pin, raw);
  const t = tx(['config'], 'readwrite');
  t.objectStore('config').put(auth, 'auth');
  await done(t);
  dataKey = await importDataKey(raw);
}

async function unwrap(pin, auth) {
  const k = await kdf(pin, auth);
  return decryptWith(k, auth.iv, auth.wrapped); // lève une erreur si le code est faux
}

export async function unlock(pin) {
  await openDB();
  const auth = await get('config', 'auth');
  try {
    const raw = await unwrap(pin, auth);
    dataKey = await importDataKey(raw);
    if (auth.kdf !== 'argon2id') { // mise à niveau de la protection
      const next = await wrapRaw(pin, raw);
      const t = tx(['config'], 'readwrite');
      t.objectStore('config').put(next, 'auth');
      await done(t);
    }
    return true;
  } catch {
    return false;
  }
}

export async function changePin(oldPin, newPin) {
  const auth = await get('config', 'auth');
  let raw;
  try { raw = await unwrap(oldPin, auth); } catch { return false; }
  const next = await wrapRaw(newPin, raw);
  const t = tx(['config'], 'readwrite');
  t.objectStore('config').put(next, 'auth');
  await done(t);
  return true;
}

export async function checkPin(pin) {
  const auth = await get('config', 'auth');
  try { await unwrap(pin, auth); return true; } catch { return false; }
}

export function lock() { dataKey = null; }
export const isUnlocked = () => !!dataKey;

export async function wipeAll() {
  const t = tx(['config', 'items', 'blobs'], 'readwrite');
  t.objectStore('config').clear();
  t.objectStore('items').clear();
  t.objectStore('blobs').clear();
  await done(t);
  dataKey = null;
}

// ---------- Données chiffrées diverses (albums, brouillon, position) ----------
export async function getSecret(name) {
  const r = await get('config', name);
  if (!r) return null;
  try { return await decJSON(r.iv, r.data); } catch { return null; }
}
export async function putSecret(name, obj) {
  const e = await encJSON(obj);
  const t = tx(['config'], 'readwrite');
  t.objectStore('config').put({ iv: e.iv, data: e.data }, name);
  await done(t);
}
export async function delSecret(name) {
  const t = tx(['config'], 'readwrite');
  t.objectStore('config').delete(name);
  await done(t);
}
export const getAlbums = async () => (await getSecret('albums')) || [];
export const saveAlbums = (list) => putSecret('albums', list);

// ---------- Fichiers ----------
// meta = { name, type, size, date, added, w, h, duration, fav }
export async function listItems() {
  const rows = await getAll('items');
  const out = [];
  for (const r of rows) {
    try { out.push({ id: r.id, ...(await decJSON(r.iv, r.meta)) }); } catch { /* entrée illisible ignorée */ }
  }
  out.sort((a, b) => (b.added || 0) - (a.added || 0));
  return out;
}

export async function addItem(meta, dataBuf, thumbBuf, id = crypto.randomUUID()) {
  const m = await encJSON(meta);
  const th = thumbBuf ? await encrypt(thumbBuf) : null;
  const b = await encrypt(dataBuf);
  const t = tx(['items', 'blobs'], 'readwrite');
  t.objectStore('items').put({ id, iv: m.iv, meta: m.data, tiv: th?.iv || null, thumb: th?.data || null });
  t.objectStore('blobs').put({ id, iv: b.iv, data: b.data });
  await done(t);
  return id;
}

export async function updateMeta(id, meta) {
  const r = await get('items', id);
  if (!r) return;
  const m = await encJSON(meta);
  r.iv = m.iv; r.meta = m.data;
  const t = tx(['items'], 'readwrite');
  t.objectStore('items').put(r);
  await done(t);
}

export async function replaceItem(id, meta, dataBuf, thumbBuf) {
  await addItem(meta, dataBuf, thumbBuf, id);
}

export async function getThumb(id) {
  const r = await get('items', id);
  if (!r || !r.thumb) return null;
  return decrypt(r.tiv, r.thumb);
}

export async function getData(id) {
  const r = await get('blobs', id);
  if (!r) return null;
  return decrypt(r.iv, r.data);
}

export async function deleteItems(ids) {
  const t = tx(['items', 'blobs'], 'readwrite');
  for (const id of ids) { t.objectStore('items').delete(id); t.objectStore('blobs').delete(id); }
  await done(t);
}

// ---------- Sauvegarde (fichier .coffre, reste chiffré) ----------
const MAGIC = 'COFFRE-SAUVEGARDE-1\n';

function u32(n) { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b; }
const toB64 = (u8) => { let s = ''; const a = new Uint8Array(u8); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function exportBackup(onProgress) {
  const auth = await get('config', 'auth');
  const al = await get('config', 'albums');
  const header = enc.encode(JSON.stringify({
    kdf: auth.kdf, m: auth.m, t: auth.t,
    salt: toB64(auth.salt), iterations: auth.iterations, iv: toB64(auth.iv), wrapped: toB64(auth.wrapped),
    albums: al ? { iv: toB64(al.iv), data: toB64(al.data) } : null,
  }));
  const parts = [MAGIC, u32(header.length), header];
  const ids = (await getAll('items')).map((r) => r.id);
  let i = 0;
  for (const id of ids) {
    const it = await get('items', id);
    const bl = await get('blobs', id);
    if (!it || !bl) continue;
    const head = enc.encode(JSON.stringify({
      id, iv: toB64(it.iv), tiv: it.tiv ? toB64(it.tiv) : null, biv: toB64(bl.iv),
      metaLen: it.meta.byteLength, thumbLen: it.thumb ? it.thumb.byteLength : 0, dataLen: bl.data.byteLength,
    }));
    parts.push(u32(head.length), head, it.meta);
    if (it.thumb) parts.push(it.thumb);
    parts.push(bl.data);
    onProgress?.(++i, ids.length);
  }
  return new Blob(parts, { type: 'application/octet-stream' });
}

// Restaure une sauvegarde (code de la sauvegarde demandé) et l'ajoute au coffre ouvert.
export async function importBackup(file, pin, onProgress) {
  let pos = 0;
  const readBuf = async (n) => { const b = await file.slice(pos, pos + n).arrayBuffer(); pos += n; if (b.byteLength !== n) throw new Error('Fichier incomplet'); return b; };
  const readU32 = async () => new DataView(await readBuf(4)).getUint32(0);
  const magic = dec.decode(await readBuf(MAGIC.length));
  if (magic !== MAGIC) throw new Error("Ce fichier n'est pas une sauvegarde du coffre");
  const h = JSON.parse(dec.decode(await readBuf(await readU32())));
  let key;
  try {
    const raw = await unwrap(pin, { kdf: h.kdf, m: h.m, t: h.t, salt: fromB64(h.salt), iterations: h.iterations, iv: fromB64(h.iv), wrapped: fromB64(h.wrapped) });
    key = await importDataKey(raw);
  } catch { throw new Error('Code de la sauvegarde incorrect'); }
  if (h.albums) { // fusion des albums
    const theirs = JSON.parse(dec.decode(await decryptWith(key, fromB64(h.albums.iv), fromB64(h.albums.data))));
    const mine = await getAlbums();
    const ids = new Set(mine.map((a) => a.id));
    await saveAlbums([...mine, ...theirs.filter((a) => !ids.has(a.id))]);
  }
  const existing = new Set((await getAll('items')).map((r) => r.id));
  let added = 0;
  while (pos < file.size) {
    const e = JSON.parse(dec.decode(await readBuf(await readU32())));
    const meta = await readBuf(e.metaLen);
    const thumb = e.thumbLen ? await readBuf(e.thumbLen) : null;
    const data = await readBuf(e.dataLen);
    if (existing.has(e.id)) continue;
    const m = JSON.parse(dec.decode(await decryptWith(key, fromB64(e.iv), meta)));
    const th = thumb ? await decryptWith(key, fromB64(e.tiv), thumb) : null;
    const d = await decryptWith(key, fromB64(e.biv), data);
    await addItem(m, d, th, e.id);
    added++;
    onProgress?.(pos, file.size);
  }
  return added;
}
