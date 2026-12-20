/* ============================================================
   SystCam — archivos del proyecto (IndexedDB)
   Guarda PDFs de planos y fotos del sitio fuera de localStorage
   para no agotar la cuota. Si IndexedDB no está disponible,
   usa un respaldo en memoria (solo dura la sesión).
   ============================================================ */
window.SC = window.SC || {};
(function () {
  'use strict';

  const DB_NAME = 'systcam-files';
  const STORE = 'files';
  let dbPromise = null;
  const memory = new Map();

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        if (!window.indexedDB) { resolve(null); return; }
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
    return dbPromise;
  }

  function tx(mode, fn) {
    return open().then((db) => {
      if (!db) return null;
      return new Promise((resolve, reject) => {
        try {
          const t = db.transaction(STORE, mode);
          const out = fn(t.objectStore(STORE));
          t.oncomplete = () => resolve(out && 'result' in out ? out.result : undefined);
          t.onerror = () => reject(t.error);
          t.onabort = () => reject(t.error);
        } catch (e) { reject(e); }
      });
    });
  }

  async function put(key, blob) {
    try {
      await tx('readwrite', (st) => st.put(blob, key));
      memory.set(key, blob);
      return true;
    } catch (e) {
      console.warn('SystCam files: no se pudo guardar en IndexedDB', e);
      memory.set(key, blob);
      return false;
    }
  }

  async function get(key) {
    try {
      const r = await tx('readonly', (st) => st.get(key));
      if (r) return r;
    } catch (e) {}
    return memory.get(key) || null;
  }

  async function del(key) {
    memory.delete(key);
    try { await tx('readwrite', (st) => st.delete(key)); } catch (e) {}
  }

  async function delPrefix(prefix) {
    for (const k of [...memory.keys()]) if (k.indexOf(prefix) === 0) memory.delete(k);
    try {
      const db = await open();
      if (!db) return;
      await new Promise((resolve) => {
        const t = db.transaction(STORE, 'readwrite');
        const st = t.objectStore(STORE);
        const req = st.openKeyCursor();
        req.onsuccess = () => {
          const cur = req.result;
          if (!cur) return;
          if (String(cur.key).indexOf(prefix) === 0) st.delete(cur.key);
          cur.continue();
        };
        t.oncomplete = resolve;
        t.onerror = resolve;
      });
    } catch (e) {}
  }

  async function clear() {
    memory.clear();
    try { await tx('readwrite', (st) => st.clear()); } catch (e) {}
  }

  SC.files = { put, get, del, delPrefix, clear };
})();
