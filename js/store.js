/* ============================================================
   SystCam — estado, persistencia y planes
   ============================================================ */
window.SC = window.SC || {};
(function () {
  'use strict';

  const KEY = 'systcam.v1';
  const TRIAL_DAYS = 7;
  const uid = (p) => (p || 'id') + Math.random().toString(36).slice(2, 9);

  const PLANS = {
    basico: {
      id: 'basico', name: 'Básico', monthly: 9, annual: 86,
      tagline: 'Para instaladores que empiezan',
      features: [
        '3 proyectos activos',
        '1 usuario',
        'Levantamiento con plano',
        'Calculadoras DORI y almacenamiento',
        'Cotización en PDF',
        '7 días de prueba gratis'
      ]
    },
    pro: {
      id: 'pro', name: 'Pro', monthly: 19, annual: 182, popular: true,
      tagline: 'El plan de la mayoría',
      features: [
        'Proyectos y clientes ilimitados',
        'Hasta 5 usuarios',
        'Catálogo de equipos propio',
        'Tu logo en la cotización',
        'Checklist con fotos',
        'Soporte por WhatsApp'
      ]
    },
    empresa: {
      id: 'empresa', name: 'Empresa', monthly: 39, annual: 374,
      tagline: 'Para equipos y multi-sucursal',
      features: [
        'Usuarios ilimitados',
        'Multi-empresa y multi-sucursal',
        'Plantillas de proyecto',
        'Reportes y as-built',
        'Exportación e importación',
        'Soporte prioritario'
      ]
    }
  };

  const CHECKLISTS = {
    cctv: [
      'Levantamiento aprobado por el cliente',
      'Tendido de cableado y canalizaciones',
      'Montaje de cámaras en ubicación definitiva',
      'Instalación y configuración del NVR',
      'Direccionamiento IP y VLAN de CCTV',
      'Ajuste de ángulos, foco y máscaras',
      'Pruebas día / noche y grabación',
      'Configuración de acceso remoto',
      'Capacitación al cliente',
      'Acta de entrega firmada'
    ],
    redes: [
      'Levantamiento y plan de red',
      'Cableado estructurado y etiquetado',
      'Certificación de puntos',
      'Configuración de switch y router',
      'VLANs, DHCP y direccionamiento',
      'Cobertura WiFi y canales',
      'Documentación de red (as-built)',
      'Pruebas de velocidad y redundancia',
      'Acta de entrega firmada'
    ],
    infra: [
      'Levantamiento del sitio',
      'Planos y permisos',
      'Canalizaciones y ductos',
      'Rack, energía y puesta a tierra',
      'Instalación de equipos',
      'Certificación y etiquetado',
      'Documentación as-built',
      'Pruebas y puesta en marcha',
      'Acta de entrega firmada'
    ]
  };

  const DEFAULT_CATALOG = [
    { cat: 'Cámaras', desc: 'Cámara domo IP 4MP PoE', unit: 'un', cost: 45, price: 85 },
    { cat: 'Cámaras', desc: 'Cámara bala IP 4MP PoE', unit: 'un', cost: 48, price: 90 },
    { cat: 'Cámaras', desc: 'Cámara PTZ 4MP 25x', unit: 'un', cost: 320, price: 520 },
    { cat: 'Grabación', desc: 'NVR 8 canales PoE', unit: 'un', cost: 120, price: 210 },
    { cat: 'Grabación', desc: 'NVR 16 canales PoE', unit: 'un', cost: 220, price: 380 },
    { cat: 'Grabación', desc: 'Disco duro 4TB vigilancia', unit: 'un', cost: 95, price: 145 },
    { cat: 'Redes', desc: 'Switch PoE 8 puertos', unit: 'un', cost: 60, price: 105 },
    { cat: 'Redes', desc: 'Cable UTP Cat6 exterior (100 m)', unit: 'rollo', cost: 55, price: 90 },
    { cat: 'Redes', desc: 'Conector RJ45 (pack 100)', unit: 'pack', cost: 12, price: 22 },
    { cat: 'Materiales', desc: 'Canaleta / tubería (tramo 3 m)', unit: 'un', cost: 6, price: 12 },
    { cat: 'Mano de obra', desc: 'Instalación por cámara', unit: 'un', cost: 0, price: 45 },
    { cat: 'Mano de obra', desc: 'Configuración y puesta en marcha', unit: 'servicio', cost: 0, price: 120 }
  ];

  function blankState() {
    return {
      version: 1,
      account: null,
      users: [],
      settings: { company: '', logo: null, currency: 'USD', symbol: '$', tax: 19, phone: '', email: '' },
      clients: [],
      projects: [],
      catalog: DEFAULT_CATALOG.map((x) => ({ ...x, id: uid('cat') }))
    };
  }

  let state = null;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      state = raw ? JSON.parse(raw) : blankState();
    } catch (e) {
      state = blankState();
    }
    if (!state || typeof state !== 'object') state = blankState();
    if (!Array.isArray(state.projects)) state.projects = [];
    if (!Array.isArray(state.clients)) state.clients = [];
    if (!Array.isArray(state.catalog) || !state.catalog.length) {
      state.catalog = DEFAULT_CATALOG.map((x) => ({ ...x, id: uid('cat') }));
    }
    if (!state.settings) state.settings = blankState().settings;
    if (!state.settings.symbol) state.settings.symbol = '$';
    if (window.SC && SC.auth) {
      SC.auth.ensure(state);
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    }
    return state;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.warn('SystCam: no se pudo guardar', e);
      return false;
    }
  }

  /* ---------- Cuenta / prueba ---------- */
  function getAccount() { return state.account; }

  function signup({ company, email, plan, cycle, owner }) {
    state.account = {
      company: company || 'Mi empresa',
      email: email || '',
      plan: plan || 'pro',
      cycle: cycle || 'monthly',
      status: owner ? 'active' : 'trial',
      owner: !!owner,
      trialStart: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    if (!state.settings.company) state.settings.company = state.account.company;
    if (!state.settings.email) state.settings.email = state.account.email;
    save();
    return state.account;
  }

  function setPlan(plan, cycle) {
    if (!state.account) return;
    state.account.plan = plan;
    if (cycle) state.account.cycle = cycle;
    state.account.status = 'active';
    save();
  }

  function activateOwner() {
    if (!state.account) return;
    state.account.owner = true;
    state.account.status = 'active';
    state.account.plan = 'empresa';
    save();
  }

  function trialEndsAt() {
    const a = state.account;
    if (!a) return null;
    return new Date(new Date(a.trialStart).getTime() + TRIAL_DAYS * 86400000);
  }

  function trialDaysLeft() {
    const a = state.account;
    if (!a) return 0;
    if (a.owner || a.status === 'active') return TRIAL_DAYS;
    const end = trialEndsAt().getTime();
    return Math.max(0, Math.ceil((end - Date.now()) / 86400000));
  }

  function isOwner() { return !!(state.account && state.account.owner); }
  function isExpired() {
    const a = state.account;
    if (!a) return false;
    if (a.owner || a.status === 'active') return false;
    return trialDaysLeft() <= 0;
  }

  /* ---------- Clientes ---------- */
  function listClients() { return state.clients; }
  function addClient(data) {
    const c = {
      id: uid('cli'),
      name: (data.name || '').trim() || 'Cliente sin nombre',
      contact: data.contact || '', phone: data.phone || '',
      email: data.email || '', address: data.address || '',
      notes: data.notes || '', createdAt: new Date().toISOString()
    };
    state.clients.unshift(c);
    save();
    return c;
  }
  function updateClient(id, patch) {
    const c = state.clients.find((x) => x.id === id);
    if (c) { Object.assign(c, patch); save(); }
    return c;
  }
  function deleteClient(id) {
    state.clients = state.clients.filter((x) => x.id !== id);
    state.projects.forEach((p) => { if (p.clientId === id) p.clientId = ''; });
    save();
  }
  function clientName(id) {
    const c = state.clients.find((x) => x.id === id);
    return c ? c.name : 'Sin cliente';
  }

  /* ---------- Proyectos ---------- */
  function listProjects() { return state.projects; }
  function getProject(id) { return state.projects.find((p) => p.id === id) || null; }

  function addProject(data) {
    const type = data.type || 'cctv';
    const p = {
      id: uid('prj'),
      name: (data.name || '').trim() || 'Proyecto sin nombre',
      clientId: data.clientId || '',
      type,
      address: data.address || '',
      notes: data.notes || '',
      status: 'levantamiento',
      createdAt: new Date().toISOString(),
      survey: { image: null, widthM: 20, cameras: [], cables: [], nodes: [], shapes: [], days: 30, hours: 24 },
      quote: { items: [], discount: 0, tax: state.settings.tax || 19, notes: '' },
      checklist: (CHECKLISTS[type] || CHECKLISTS.cctv).map((t) => ({ id: uid('chk'), text: t, done: false }))
    };
    state.projects.unshift(p);
    save();
    return p;
  }

  function updateProject(id, patch) {
    const p = getProject(id);
    if (p) { Object.assign(p, patch); save(); }
    return p;
  }

  function deleteProject(id) {
    state.projects = state.projects.filter((p) => p.id !== id);
    save();
  }

  function newCamera(x, y) {
    const n = (state.projects.reduce((a, p) => a + (p.survey ? p.survey.cameras.length : 0), 0)) + 1;
    return {
      id: uid('cam'), label: 'CAM ' + n, type: 'domo', mp: 4,
      model: '', brand: '', w: 7, mbps: 6,
      fov: 90, angle: 0, x: x || 500, y: y || 350, rangeM: 8, heightM: 3
    };
  }

  /* ---------- Catálogo ---------- */
  function listCatalog() { return state.catalog; }
  function addCatalogItem(data) {
    const it = {
      id: uid('cat'), cat: data.cat || 'General',
      desc: (data.desc || '').trim() || 'Ítem', unit: data.unit || 'un',
      cost: Number(data.cost) || 0, price: Number(data.price) || 0
    };
    state.catalog.push(it);
    save();
    return it;
  }
  function updateCatalogItem(id, patch) {
    const it = state.catalog.find((x) => x.id === id);
    if (it) { Object.assign(it, patch); save(); }
    return it;
  }
  function deleteCatalogItem(id) {
    state.catalog = state.catalog.filter((x) => x.id !== id);
    save();
  }

  /* ---------- Ajustes ---------- */
  function getSettings() { return state.settings; }
  function updateSettings(patch) {
    Object.assign(state.settings, patch);
    save();
    return state.settings;
  }

  /* ---------- Datos de ejemplo ---------- */
  function seedDemo() {
    if (!state.account) {
      signup({ company: 'Andes Seguridad SpA', email: 'demo@systcam.app', plan: 'pro', cycle: 'monthly' });
    }
    state.settings.company = state.account.company;
    state.settings.phone = '+56 9 1234 5678';
    state.settings.email = state.account.email;

    const c1 = addClient({ name: 'Constructora Andes', contact: 'Marcela Rojas', phone: '+56 9 8765 4321', email: 'mrojas@andes.cl', address: 'Av. Providencia 1200, Santiago' });
    const c2 = addClient({ name: 'Minimarket El Sol', contact: 'Luis Pérez', phone: '+56 9 5555 1212', email: 'luis@elsol.cl', address: 'Gran Avenida 450, San Miguel' });

    const p1 = addProject({ name: 'CCTV Torre Andes — Oficinas', clientId: c1.id, type: 'cctv', address: 'Av. Providencia 1200, Santiago', notes: 'Obra en ejecución. Entrega parcial por piso.' });
    p1.survey.widthM = 26;
    p1.survey.cameras = [
      { id: uid('cam'), label: 'CAM 01', type: 'domo', mp: 4, fov: 90, angle: 15, x: 170, y: 180, rangeM: 9, heightM: 2.8 },
      { id: uid('cam'), label: 'CAM 02', type: 'bala', mp: 4, fov: 70, angle: 95, x: 470, y: 140, rangeM: 12, heightM: 3.2 },
      { id: uid('cam'), label: 'CAM 03', type: 'domo', mp: 8, fov: 100, angle: 210, x: 720, y: 420, rangeM: 10, heightM: 2.6 },
      { id: uid('cam'), label: 'CAM 04', type: 'ptz', mp: 4, fov: 60, angle: 300, x: 300, y: 520, rangeM: 16, heightM: 4 }
    ];
    p1.quote.items = [
      { id: uid('qi'), desc: 'Cámara domo IP 4MP PoE', qty: 16, price: 85, cost: 45 },
      { id: uid('qi'), desc: 'Cámara bala IP 4MP PoE', qty: 6, price: 90, cost: 48 },
      { id: uid('qi'), desc: 'Cámara PTZ 4MP 25x', qty: 2, price: 520, cost: 320 },
      { id: uid('qi'), desc: 'NVR 16 canales PoE', qty: 2, price: 380, cost: 220 },
      { id: uid('qi'), desc: 'Disco duro 4TB vigilancia', qty: 4, price: 145, cost: 95 },
      { id: uid('qi'), desc: 'Switch PoE 8 puertos', qty: 3, price: 105, cost: 60 },
      { id: uid('qi'), desc: 'Cable UTP Cat6 exterior (100 m)', qty: 8, price: 90, cost: 55 },
      { id: uid('qi'), desc: 'Instalación por cámara', qty: 24, price: 45, cost: 0 },
      { id: uid('qi'), desc: 'Configuración y puesta en marcha', qty: 1, price: 120, cost: 0 }
    ];
    p1.quote.discount = 5;
    p1.checklist.forEach((c, i) => { c.done = i < 4; });
    p1.status = 'instalacion';

    const p2 = addProject({ name: 'Red WiFi Minimarket El Sol', clientId: c2.id, type: 'redes', address: 'Gran Avenida 450, San Miguel', notes: '3 locales + bodega. Requiere roaming.' });
    p2.quote.items = [
      { id: uid('qi'), desc: 'Access point WiFi 6', qty: 3, price: 130, cost: 78 },
      { id: uid('qi'), desc: 'Switch PoE 8 puertos', qty: 1, price: 105, cost: 60 },
      { id: uid('qi'), desc: 'Cable UTP Cat6 exterior (100 m)', qty: 3, price: 90, cost: 55 },
      { id: uid('qi'), desc: 'Configuración y puesta en marcha', qty: 1, price: 120, cost: 0 }
    ];
    p2.checklist.forEach((c, i) => { c.done = i < 7; });
    p2.status = 'entrega';

    const p3 = addProject({ name: 'Rack y energía — Bodega Central', clientId: c1.id, type: 'infra', address: 'Ruta 68 km 12, Pudahuel', notes: 'Pendiente visita técnica.' });

    save();
    return { p1, p2, p3 };
  }

  /* ---------- Export / Import ---------- */
  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }
  function importJSON(text) {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || !Array.isArray(data.projects)) {
      throw new Error('Archivo inválido');
    }
    state = data;
    if (!state.settings) state.settings = blankState().settings;
    save();
    return true;
  }
  function resetAll() {
    state = blankState();
    save();
  }

  SC.store = {
    PLANS, CHECKLISTS, TRIAL_DAYS,
    load, save, get: () => state,
    getAccount, signup, setPlan, activateOwner, trialEndsAt, trialDaysLeft, isOwner, isExpired,
    listClients, addClient, updateClient, deleteClient, clientName,
    listProjects, getProject, addProject, updateProject, deleteProject, newCamera,
    listCatalog, addCatalogItem, updateCatalogItem, deleteCatalogItem,
    getSettings, updateSettings,
    seedDemo, exportJSON, importJSON, resetAll,
    uid
  };
})();
