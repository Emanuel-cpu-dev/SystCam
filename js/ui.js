/* ============================================================
   SystCam — helpers de UI
   ============================================================ */
window.SC = window.SC || {};
(function () {
  'use strict';

  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.2a3 3 0 0 1 0 5.6"/><path d="M18 20a6 6 0 0 0-2-4.5"/>',
    box: '<path d="M12 3 4 7v10l8 4 8-4V7Z"/><path d="M4 7l8 4 8-4"/><path d="M12 11v10"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 17h12v4H6z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 20h16"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5"/><path d="M4 4h16"/>',
    camera: '<path d="M3 8h11l4-2v9l-4-2H3Z"/><circle cx="8.5" cy="10.5" r="1.6"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.1a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4Z"/>',
    install: '<path d="M12 3v10M8 9l4 4 4-4"/><rect x="4" y="15" width="16" height="6" rx="2"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6Z"/><path d="M9 12l2 2 4-4"/>',
    wifi: '<path d="M2 8.8a16 16 0 0 1 20 0"/><path d="M5 12.5a11 11 0 0 1 14 0"/><path d="M8.5 16a6 6 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1.2" fill="currentColor" stroke="none"/>',
    ruler: '<path d="M3 17 17 3l4 4L7 21Z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    disk: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    moon: '<path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.8 8.8 0 1 0 10.7 10.7Z"/>',
    auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 16l-5-5-8 9"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    target: '<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    route: '<path d="M5 19c0-6 4-7 7-7s7-1 7-6"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="6" r="2"/><rect x="9" y="10.5" width="6" height="3" rx="1"/>',
    wall: '<path d="M3 6h18v12H3z"/><path d="M3 12h18M9 6v6M15 12v6"/>',
    zone: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M8 9h8v6H8z" stroke-dasharray="2 2"/>',
    note: '<path d="M5 5h14v10H11l-6 4Z"/><path d="M8 9h8M8 12h5"/>',
    server: '<rect x="4" y="4" width="16" height="7" rx="1"/><rect x="4" y="14" width="16" height="6" rx="1"/><path d="M8 7.5h.01M8 17h.01"/>',
    minus: '<path d="M5 12h14"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    expand: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
    compress: '<path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/>',
    hand: '<path d="M8 13V5a1.6 1.6 0 0 1 3.2 0v6"/><path d="M11.2 11V4a1.6 1.6 0 0 1 3.2 0v7"/><path d="M14.4 11.5V6a1.6 1.6 0 0 1 3.2 0v8.5a6.5 6.5 0 0 1-6.5 6.5h-.8a6 6 0 0 1-4.8-2.4L3 15.2a1.6 1.6 0 0 1 2.4-2.1L8 15.5"/>'
  };

  const ui = {
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      })[c]);
    },

    icon(name, size) {
      const p = ICONS[name] || '';
      const s = size || 18;
      return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    },

    logo() {
      return '<div class="brand-mark">S</div>' +
        '<div><span style="line-height:1.1;display:block">SystCam</span>' +
        '<small>Proyectos CCTV · Redes · Infra</small></div>';
    },

    date(iso) {
      if (!iso) return '—';
      const d = new Date(iso);
      return d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
    },

    toast(msg, kind) {
      const root = document.getElementById('toast-root');
      if (!root) return;
      const el = document.createElement('div');
      el.className = 'toast ' + (kind || '');
      el.textContent = msg;
      root.appendChild(el);
      setTimeout(() => {
        el.style.transition = 'opacity .25s, transform .25s';
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        setTimeout(() => el.remove(), 260);
      }, 2600);
    },

    modal(html, opts) {
      const root = document.getElementById('modal-root');
      root.innerHTML =
        '<div class="modal-backdrop" data-modal-close>' +
          '<div class="modal" role="dialog" aria-modal="true" onclick="event.stopPropagation()">' +
            html +
          '</div>' +
        '</div>';
      const backdrop = root.querySelector('.modal-backdrop');
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) ui.closeModal();
      });
      document.addEventListener('keydown', ui._escHandler = (e) => {
        if (e.key === 'Escape') ui.closeModal();
      });
      if (opts && opts.focus) {
        const f = root.querySelector(opts.focus);
        if (f) setTimeout(() => f.focus(), 40);
      }
    },

    closeModal() {
      const root = document.getElementById('modal-root');
      if (root) root.innerHTML = '';
      if (ui._escHandler) {
        document.removeEventListener('keydown', ui._escHandler);
        ui._escHandler = null;
      }
    },

    confirm(message, onOk, okLabel) {
      ui.modal(
        '<div class="modal-head"><h3>Confirmar</h3><button class="icon-btn" data-modal-close>' + ui.icon('x', 16) + '</button></div>' +
        '<div class="modal-body"><p class="muted">' + ui.esc(message) + '</p></div>' +
        '<div class="modal-foot">' +
          '<button class="btn" data-modal-close>Cancelar</button>' +
          '<button class="btn btn-danger" id="confirmOk">' + ui.esc(okLabel || 'Eliminar') + '</button>' +
        '</div>'
      );
      document.getElementById('confirmOk').onclick = () => {
        ui.closeModal();
        onOk();
      };
    },

    download(filename, text, mime) {
      const blob = new Blob([text], { type: mime || 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    },

    badgeType(type) {
      const map = {
        cctv: { label: 'CCTV', cls: 'badge-accent' },
        redes: { label: 'Redes', cls: 'badge-ok' },
        infra: { label: 'Infra', cls: 'badge-warn' }
      };
      const t = map[type] || map.cctv;
      return '<span class="badge ' + t.cls + '">' + t.label + '</span>';
    },

    statusLabel(s) {
      const map = {
        levantamiento: 'Levantamiento', propuesta: 'Propuesta',
        instalacion: 'Instalación', entrega: 'Entrega', cerrado: 'Cerrado'
      };
      return map[s] || s || '—';
    }
  };

  /* ---------- Tema: claro / oscuro / automático ---------- */
  const THEME_KEY = 'systcam.theme';
  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const VALID = ['light', 'auto', 'dark'];

  function themeMode() {
    try {
      const m = localStorage.getItem(THEME_KEY);
      return VALID.indexOf(m) >= 0 ? m : 'auto';
    } catch (e) { return 'auto'; }
  }
  function resolved(mode) {
    return mode === 'dark' || (mode === 'auto' && mq && mq.matches) ? 'dark' : 'light';
  }
  function applyTheme(mode) {
    const m = VALID.indexOf(mode) >= 0 ? mode : themeMode();
    const r = resolved(m);
    document.documentElement.setAttribute('data-theme', r);
    document.documentElement.setAttribute('data-theme-mode', m);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', r === 'dark' ? '#0c0c0b' : '#efede8');
    return r;
  }
  function setTheme(mode) {
    if (VALID.indexOf(mode) < 0) mode = 'auto';
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
    applyTheme(mode);
    return mode;
  }

  ui.theme = {
    key: THEME_KEY,
    mode: themeMode,
    resolved: () => resolved(themeMode()),
    apply: applyTheme,
    set: setTheme
  };

  ui.themeSwitch = function (opts) {
    const mode = themeMode();
    const items = [
      { id: 'light', icon: 'sun', label: 'Claro' },
      { id: 'auto', icon: 'auto', label: 'Automático' },
      { id: 'dark', icon: 'moon', label: 'Oscuro' }
    ];
    return '<div class="theme-switch' + (opts && opts.compact ? ' compact' : '') + '" role="group" aria-label="Tema de la interfaz">' +
      items.map((i) => '<button type="button" class="theme-btn' + (mode === i.id ? ' active' : '') + '" data-theme-set="' + i.id + '" title="Tema ' + i.label.toLowerCase() + '" aria-label="Tema ' + i.label + '" aria-pressed="' + (mode === i.id) + '">' +
        ui.icon(i.icon, 14) + '<span>' + i.label + '</span></button>').join('') +
      '</div>';
  };

  if (mq) {
    const onChange = () => { if (themeMode() === 'auto') applyTheme('auto'); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
  applyTheme(themeMode());

  // Cierra modales por delegación
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-modal-close]') && !e.target.closest('[data-modal-keep]')) {
      // solo si el click es en el backdrop o en el botón de cierre
      if (e.target.classList.contains('modal-backdrop') || e.target.closest('.icon-btn') || e.target.closest('.btn')) {
        ui.closeModal();
      }
    }
  });

  SC.ui = ui;
})();
