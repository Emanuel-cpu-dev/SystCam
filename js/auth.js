/* ============================================================
   SystCam — autenticación local (usuarios, roles, SUPERADMIN)
   Nota: al ser una app 100% local sin servidor, la validación
   ocurre en el navegador. Sirve para uso personal/equipo; para
   un SaaS público se debe mover a un backend (Supabase/Auth).
   ============================================================ */
window.SC = window.SC || {};
(function () {
  'use strict';

  const SESSION_KEY = 'systcam.session';
  const ITER = 10000;

  // Superadmin — contraseña hasheada (SHA-256 + salt + 10.000 iteraciones)
  const SUPER_SALT = 'e0f50f9461562738ee9eb7a86c7eb7c0';
  const SUPER_HASH = '9822f1c3a617ae26840e441671fde5b291bc0bebebe5e674ceb9bc34b707f450';

  /* ---------- SHA-256 síncrono (UTF-8) ---------- */
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256(str) {
    let bytes;
    if (typeof TextEncoder !== 'undefined') bytes = Array.from(new TextEncoder().encode(str));
    else {
      bytes = [];
      const s = unescape(encodeURIComponent(str));
      for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    }
    const l = bytes.length;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const hi = Math.floor((l * 8) / 0x100000000);
    const lo = (l * 8) >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let i = 0; i < bytes.length; i += 64) {
      const w = new Array(64).fill(0);
      for (let j = 0; j < 16; j++) {
        w[j] = (bytes[i + j * 4] << 24) | (bytes[i + j * 4 + 1] << 16) | (bytes[i + j * 4 + 2] << 8) | bytes[i + j * 4 + 3];
      }
      for (let j = 16; j < 64; j++) {
        const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
        const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
        w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let j = 0; j < 64; j++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[j] + w[j]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  function hashPassword(password, salt, iter) {
    let h = sha256(salt + ':' + password);
    const n = iter || ITER;
    for (let i = 1; i < n; i++) h = sha256(h + salt);
    return h;
  }

  function randomSalt() {
    try {
      const a = new Uint8Array(16);
      crypto.getRandomValues(a);
      return Array.from(a).map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      return Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
    }
  }

  /* ---------- Estado de usuarios ---------- */
  function ensure(state) {
    if (!state) return;
    if (!Array.isArray(state.users)) state.users = [];
    if (!state.users.some((u) => u.role === 'superadmin')) {
      state.users.unshift({
        id: 'usr_superadmin',
        username: 'superadmin',
        name: 'Superadmin',
        email: 'admin@systcam.app',
        role: 'superadmin',
        salt: SUPER_SALT,
        hash: SUPER_HASH,
        iter: ITER,
        active: true,
        createdAt: new Date().toISOString(),
        workspace: null
      });
    }
  }

  function currentUser() {
    try {
      const state = SC.store && SC.store.get && SC.store.get();
      if (!state) return null;
      const id = localStorage.getItem(SESSION_KEY);
      if (!id) return null;
      return (state.users || []).find((u) => u.id === id) || null;
    } catch (e) { return null; }
  }

  function isSuperadmin() {
    const u = currentUser();
    return !!(u && u.role === 'superadmin' && u.active);
  }

  function defaultWorkspace(user) {
    const now = new Date().toISOString();
    if (user.role === 'superadmin' || user.owner) {
      return {
        company: user.company || (user.role === 'superadmin' ? 'SystCam' : user.name),
        email: user.email,
        plan: 'empresa',
        cycle: 'monthly',
        status: 'active',
        owner: true,
        trialStart: now,
        createdAt: now,
        role: user.role
      };
    }
    return {
      company: user.company || user.name || 'Mi empresa',
      email: user.email,
      plan: user.plan || 'pro',
      cycle: 'monthly',
      status: 'trial',
      owner: false,
      trialStart: now,
      createdAt: now,
      role: 'user'
    };
  }

  function login(username, password) {
    const state = SC.store.get();
    ensure(state);
    const key = String(username || '').trim().toLowerCase();
    const u = state.users.find((x) => (x.username || '').toLowerCase() === key || (x.email || '').toLowerCase() === key);
    if (!u) return { ok: false, error: 'Usuario o contraseña incorrectos.' };
    if (!u.active) return { ok: false, error: 'Usuario desactivado. Contacta al administrador.' };
    const pass = String(password || '');
    const h = hashPassword(pass, u.salt, u.iter || ITER);
    let ok = h === u.hash;

    // Recuperación de propietario: si el registro local quedó con otro hash
    // (por ejemplo, datos de una versión anterior), acepta la contraseña
    // canónica del superadmin y migra el registro.
    if (!ok && u.role === 'superadmin') {
      const cands = pass === pass.trim() ? [pass] : [pass, pass.trim()];
      for (const cand of cands) {
        if (hashPassword(cand, SUPER_SALT, ITER) === SUPER_HASH) {
          u.salt = SUPER_SALT; u.hash = SUPER_HASH; u.iter = ITER;
          ok = true;
          break;
        }
      }
    }

    if (!ok) return { ok: false, error: 'Usuario o contraseña incorrectos.' };

    try { localStorage.setItem(SESSION_KEY, u.id); } catch (e) {}
    if (u.role === 'superadmin') u.workspace = defaultWorkspace(u);
    state.account = u.workspace || defaultWorkspace(u);
    state.settings.company = state.account.company || state.settings.company;
    SC.store.save();
    return { ok: true, user: u };
  }

  function logout() {
    try { if (window.__smditTrack) window.__smditTrack('exit'); } catch (e) {}
    try {
      const state = SC.store.get();
      const u = currentUser();
      if (u && state && state.account) { u.workspace = state.account; }
      if (state) { state.account = null; SC.store.save(); }
      localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  function createUser(data) {
    const state = SC.store.get();
    ensure(state);
    const username = String(data.username || data.email || '').trim().toLowerCase();
    const password = String(data.password || '');
    if (!username) return { ok: false, error: 'Falta el usuario.' };
    if (/\s/.test(username)) return { ok: false, error: 'El usuario no puede tener espacios.' };
    if (password.length < 6) return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
    if (state.users.some((u) => (u.username || '').toLowerCase() === username)) {
      return { ok: false, error: 'Ese usuario ya existe.' };
    }
    const salt = randomSalt();
    const user = {
      id: SC.store.uid('usr'),
      username,
      name: String(data.name || data.company || username).trim(),
      email: String(data.email || username).trim(),
      company: String(data.company || data.name || '').trim(),
      role: data.role === 'superadmin' ? 'superadmin' : 'user',
      plan: data.plan || 'pro',
      owner: !!data.owner,
      salt,
      hash: hashPassword(password, salt),
      iter: ITER,
      active: true,
      createdAt: new Date().toISOString(),
      workspace: null
    };
    state.users.push(user);
    SC.store.save();
    return { ok: true, user };
  }

  function resetPassword(id, newPassword) {
    const state = SC.store.get();
    const u = (state.users || []).find((x) => x.id === id);
    if (!u) return { ok: false, error: 'Usuario no encontrado.' };
    if (String(newPassword || '').length < 6) return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
    u.salt = randomSalt();
    u.hash = hashPassword(String(newPassword), u.salt);
    u.iter = ITER;
    SC.store.save();
    return { ok: true };
  }

  function toggleUser(id) {
    const state = SC.store.get();
    const u = (state.users || []).find((x) => x.id === id);
    if (!u) return { ok: false, error: 'Usuario no encontrado.' };
    if (u.role === 'superadmin') return { ok: false, error: 'El superadmin no se puede desactivar.' };
    u.active = !u.active;
    SC.store.save();
    return { ok: true, user: u };
  }

  function deleteUser(id) {
    const state = SC.store.get();
    const u = (state.users || []).find((x) => x.id === id);
    if (!u) return { ok: false, error: 'Usuario no encontrado.' };
    if (u.role === 'superadmin') return { ok: false, error: 'El superadmin no se puede eliminar.' };
    state.users = state.users.filter((x) => x.id !== id);
    SC.store.save();
    return { ok: true };
  }

  function loginDemo() {
    const state = SC.store.get();
    ensure(state);
    if (!state.users.some((u) => u.username === 'demo')) {
      createUser({ name: 'Demo', username: 'demo', email: 'demo@systcam.app', company: 'Demo Instalaciones', password: 'demo1234', plan: 'pro' });
    }
    return login('demo', 'demo1234');
  }

  SC.auth = {
    sha256, hashPassword, ensure, currentUser, isSuperadmin, login, logout,
    createUser, resetPassword, toggleUser, deleteUser, loginDemo, SESSION_KEY
  };
})();
