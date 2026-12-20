/* ============================================================
   SystCam — Motor de diseño automático de proyectos
   Entiende texto en español y genera: cámaras, lentes, FOV,
   DORI, NVR, switches PoE, almacenamiento, cableado,
   conectores, BOM con precios y checklist.
   (Motor local, sin API. Se puede conectar un LLM después.)
   ============================================================ */
window.SC = window.SC || {};
(function () {
  'use strict';

  const D = () => SC.data;
  const C = () => SC.calc;

  const norm = (s) => String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  /* ---------- 1. Interpretar el texto ---------- */
  const SITE_KEYS = [
    ['retail', ['minimarket', 'supermercado', 'almacen', 'tienda', 'retail', 'botilleria', 'farmacia', 'panaderia', 'local comercial', 'negocio']],
    ['home', ['casa', 'hogar', 'vivienda', 'departamento', 'domicilio', 'residencial']],
    ['office', ['oficina', 'empresa', 'corporativo', 'call center', 'coworking']],
    ['industrial', ['bodega', 'galpon', 'industria', 'industrial', 'fabrica', 'planta', 'centro de distribucion', 'logistica']],
    ['building', ['edificio', 'condominio', 'torre', 'comunidad', 'consorcio']],
    ['school', ['colegio', 'escuela', 'liceo', 'universidad', 'campus', 'jardin infantil']],
    ['parking', ['estacionamiento', 'parking', 'parqueadero', 'garaje', 'garage']],
    ['restaurant', ['restaurante', 'restaurant', 'cafeteria', 'bar', 'pub', 'comida']],
    ['hotel', ['hotel', 'hostal', 'hosteria', 'motel']],
    ['clinic', ['clinica', 'hospital', 'consultorio', 'centro medico', 'laboratorio']],
    ['construction', ['obra', 'construccion', 'faena', 'proyecto inmobiliario']],
    ['rural', ['campo', 'finca', 'parcela', 'agricola', 'viña', 'vina', 'granja', 'rural']]
  ];

  const BRAND_ALIASES = {
    hikvision: ['hikvision', 'hik'],
    dahua: ['dahua'],
    axis: ['axis'],
    bosch: ['bosch'],
    hanwha: ['hanwha', 'samsung', 'wisenet'],
    uniview: ['uniview', 'unv'],
    vivotek: ['vivotek'],
    avigilon: ['avigilon'],
    pelco: ['pelco'],
    mobotix: ['mobotix'],
    tiandy: ['tiandy'],
    zkteco: ['zkteco', 'zk teco', 'zk'],
    intelbras: ['intelbras'],
    reolink: ['reolink'],
    amcrest: ['amcrest'],
    swann: ['swann'],
    annke: ['annke'],
    ezviz: ['ezviz'],
    imou: ['imou'],
    'tp-link': ['tp-link', 'tplink', 'vigi', 'omada'],
    ubiquiti: ['ubiquiti', 'unifi'],
    xiaomi: ['xiaomi', 'mi home'],
    milesight: ['milesight'],
    geovision: ['geovision'],
    arecont: ['arecont'],
    panasonic: ['panasonic', 'i-pro', 'ipro'],
    cisco: ['cisco', 'meraki'],
    idis: ['idis'],
    honeywell: ['honeywell']
  };

  function parse(text) {
    const t = norm(text);
    const intent = {
      raw: text,
      siteType: null,
      cams: null,
      budget: null,
      brand: null,
      mp: null,
      objective: null,
      days: null,
      indoor: null,
      notes: []
    };

    for (const [key, words] of SITE_KEYS) {
      if (words.some((w) => t.includes(w))) { intent.siteType = key; break; }
    }

    const camMatch = t.match(/(\d{1,3})\s*(camaras?|cams?|puntos?|camaras? de seguridad)/);
    if (camMatch) intent.cams = Math.min(200, parseInt(camMatch[1], 10));

    const budMatch = t.match(/presupuesto[^\d]{0,12}(\d[\d.,]*)/) || t.match(/(\d[\d.,]{2,})\s*(usd|dolares|clp|pesos|mxn|cop|ars)/);
    if (budMatch) {
      let v = budMatch[1].replace(/\./g, '').replace(',', '.');
      intent.budget = parseFloat(v) || null;
    }

    for (const [id, words] of Object.entries(BRAND_ALIASES)) {
      if (words.some((w) => t.includes(w))) { intent.brand = id; break; }
    }

    if (/(8\s*mp|4k|8k|8 megapixel)/.test(t)) intent.mp = 8;
    else if (/(5\s*mp|5 megapixel)/.test(t)) intent.mp = 5;
    else if (/(4\s*mp|4 megapixel|2k|2\.5k)/.test(t)) intent.mp = 4;
    else if (/(2\s*mp|2 megapixel|1080p|full hd)/.test(t)) intent.mp = 2;

    if (/(patente|placa|matricula|lpr|anpr)/.test(t)) intent.objective = 'lpr';
    else if (/(identificar|cara|rostro|reconocimiento facial)/.test(t)) intent.objective = 'identify';
    else if (/(reconocer|persona|personas)/.test(t)) intent.objective = 'recognize';
    else if (/(detectar|presencia|perimetro|movimiento)/.test(t)) intent.objective = 'detect';

    const daysMatch = t.match(/(\d{1,3})\s*dias/);
    if (daysMatch) intent.days = Math.min(365, parseInt(daysMatch[1], 10));

    if (/(interior|adentro|dentro)/.test(t)) intent.indoor = true;
    if (/(exterior|afuera|perimetro|patio)/.test(t)) intent.indoor = false;

    if (/(wifi|inalambric)/.test(t)) intent.notes.push('Se pidió WiFi: para CCTV profesional conviene cableado PoE; WiFi solo para casos puntuales.');
    if (/(sin internet|offline|local)/.test(t)) intent.notes.push('Operación local sin nube: se prioriza grabación en NVR.');

    return intent;
  }

  /* ---------- 2. Reglas de ingeniería ---------- */
  const KIND_TYPE = {
    acceso: ['turret', 'domo', 'bala'],
    caja: ['domo', 'turret'],
    sala: ['turret', 'domo', 'fisheye'],
    bodega: ['domo', 'bala'],
    perimetro: ['bala', 'ptz'],
    circulacion: ['turret', 'domo'],
    critico: ['domo', 'turret'],
    oficina: ['domo', 'turret']
  };

  function pxmFor(objective) {
    const d = C().DORI.find((x) => x.key === objective);
    return d ? d.pxm : 125;
  }

  function requiredFov(hres, pxm, dist) {
    const maxWidth = hres / pxm;
    const fov = (2 * Math.atan(maxWidth / (2 * Math.max(0.5, dist))) * 180) / Math.PI;
    return Math.min(180, fov);
  }

  function pickCamera({ brand, mp, indoor, kind, objective, distance }) {
    const pool0 = D().cameras.filter((c) => c.poe !== 'WiFi');
    const useKey = indoor ? 'interior' : 'exterior';
    let pool = pool0.filter((c) => c.use === useKey);
    if (!pool.length) pool = pool0;

    const brandPool = brand ? pool.filter((c) => c.brand.toLowerCase() === brand) : [];
    if (brandPool.length) pool = brandPool;

    const types = KIND_TYPE[kind] || ['domo', 'turret', 'bala'];
    const pxm = pxmFor(objective);

    // Preferir modelos que cumplen el objetivo; si ninguno cumple, se ajusta
    // el lente (equivalente a elegir la opción de 4 mm / 6 mm del modelo).
    const scored = pool.map((c) => {
      const hres = C().hres(c.mp);
      const needFov = requiredFov(hres, pxm, distance);
      const fits = c.hfov <= needFov;
      const maxD = C().maxDistance(hres, pxm, c.hfov);
      let score = fits ? 100 : 0;
      score += Math.max(0, 40 - Math.abs(c.mp - (mp || 4)) * 12);
      score += types.includes(c.type) ? 22 : 0;
      if (c.type === 'ptz') score -= 40;
      if (c.type === 'fisheye') score -= 12;
      score += Math.min(12, c.hfov / 10);
      score -= c.price / 60;
      return { c, score, fits, maxD, needFov };
    });

    scored.sort((a, b) => b.score - a.score);
    const best = scored[0];
    const hres = C().hres(best.c.mp);

    if (best.fits) {
      return { cam: best.c, fits: true, maxD: C().maxDistance(hres, pxm, best.c.hfov), needFov: best.needFov, requiredPxm: pxm };
    }

    // Ajuste de lente: FOV necesario, con piso de 40° para no prometer milagros
    const newFov = Math.max(40, Math.min(best.c.hfov, Math.floor(best.needFov * 0.95)));
    const focal = (2.8 * Math.tan((51.5 * Math.PI) / 180)) / Math.tan((newFov * Math.PI) / 360);
    const adjusted = {
      ...best.c,
      hfov: newFov,
      lens: focal.toFixed(1) + ' mm (ajustado)',
      note: best.c.note + ' Lente calculado para cumplir el objetivo.',
      adjusted: true
    };
    return {
      cam: adjusted,
      fits: true,
      adjusted: true,
      maxD: C().maxDistance(hres, pxm, newFov),
      needFov: best.needFov,
      requiredPxm: pxm
    };
  }

  /* ---------- 3. Generar plan ---------- */
  function generate(intent) {
    const D_ = D();
    const site = intent.siteType || 'retail';
    const tpl = D_.siteTemplates[site] || D_.siteTemplates.retail;

    let zones = tpl.zones.map((z) => ({ ...z }));
    // Ajustar cantidad total si el usuario pidió un número
    if (intent.cams) {
      const base = zones.reduce((a, z) => a + z.qty, 0);
      const factor = intent.cams / base;
      let assigned = 0;
      zones.forEach((z, i) => {
        if (i === zones.length - 1) z.qty = Math.max(1, intent.cams - assigned);
        else {
          z.qty = Math.max(1, Math.round(z.qty * factor));
          assigned += z.qty;
        }
      });
    }

    // Objetivo global manda sobre las zonas de acceso
    if (intent.objective && intent.objective !== 'lpr') {
      zones.forEach((z) => { if (z.kind === 'acceso' || z.kind === 'caja') z.objective = intent.objective; });
    }

    const mp = intent.mp || 4;
    const items = [];
    let totalCams = 0;
    let poeWatts = 0;
    let bitrate = 0;
    const notes = [];
    const camRows = [];

    zones.forEach((z) => {
      const pick = pickCamera({
        brand: intent.brand, mp, indoor: z.indoor,
        kind: z.kind, objective: z.objective, distance: z.distance
      });
      const cam = pick.cam;
      totalCams += z.qty;
      poeWatts += cam.w * z.qty;
      bitrate += (C().BITRATE[cam.mp] || 6) * z.qty;

      const row = {
        zone: z.name, qty: z.qty, brand: cam.brand, model: cam.model,
        type: cam.type, mp: cam.mp, lens: cam.lens, hfov: cam.hfov,
        price: cam.price, w: cam.w, url: cam.url, note: cam.note,
        objective: z.objective, distance: z.distance,
        maxD: Math.round(pick.maxD * 10) / 10,
        ok: pick.fits && pick.maxD >= z.distance,
        purpose: z.kind
      };
      camRows.push(row);
      items.push({
        desc: cam.brand + ' ' + cam.model + ' (' + cam.mp + 'MP, ' + cam.lens + ') — ' + z.name,
        qty: z.qty, cost: cam.price, price: Math.round(cam.price * 1.35)
      });

      if (!row.ok) {
        notes.push('⚠ ' + z.name + ': con ' + cam.model + ' (' + cam.hfov + '° y ' + cam.mp + 'MP) el alcance para "' + objectiveLabel(z.objective) + '" es ~' + row.maxD + ' m y necesitas ' + z.distance + ' m. Agrega una cámara, usa lente varifocal más cerrada o sube a 8MP.');
      }
    });

    // NVR (respetando la marca pedida si tiene modelo suficiente)
    let nvrPool = D_.nvrs.filter((n) => n.ch >= totalCams);
    const nvrBranded = intent.brand ? nvrPool.filter((n) => n.brand.toLowerCase() === intent.brand) : [];
    if (nvrBranded.length) nvrPool = nvrBranded;
    nvrPool.sort((a, b) => a.price - b.price);
    const nvr = nvrPool[0] || D_.nvrs[D_.nvrs.length - 1];
    items.push({ desc: 'NVR ' + nvr.brand + ' ' + nvr.model + ' (' + nvr.ch + ' canales)', qty: 1, cost: nvr.price, price: Math.round(nvr.price * 1.35) });

    // Switch PoE
    const needPorts = Math.max(totalCams, 4);
    const poeNeed = poeWatts * 1.25;
    let swPool = D_.switches.filter((s) => s.poeBudget >= poeNeed && s.poePorts >= Math.min(needPorts, 24));
    const swBranded = intent.brand ? swPool.filter((s) => s.brand.toLowerCase() === intent.brand) : [];
    if (swBranded.length) swPool = swBranded;
    swPool.sort((a, b) => a.price - b.price);
    const sw = swPool[0] || D_.switches.slice().sort((a, b) => b.poeBudget - a.poeBudget)[0];
    if (totalCams > 24) notes.push('Son ' + totalCams + ' cámaras: divide la instalación en 2 switches PoE con uplink al NVR/switch central.');
    if (nvr.poePorts >= totalCams && totalCams <= 8) {
      notes.push('El NVR tiene ' + nvr.poePorts + ' puertos PoE: puedes conectar las cámaras directo al NVR y ahorrar el switch (se incluye igual para mayor flexibilidad).');
    }
    items.push({ desc: 'Switch PoE ' + sw.brand + ' ' + sw.model + ' (' + sw.ports + ' puertos, ' + sw.poeBudget + 'W)', qty: 1, cost: sw.price, price: Math.round(sw.price * 1.35) });

    // Almacenamiento
    const days = intent.days || 30;
    const tb = C().storageTB({ cams: totalCams, mbps: bitrate / Math.max(1, totalCams), hours: 24, days, overhead: 0.1 });
    const drive = D_.storage.find((s) => s.tb === 8) || D_.storage[D_.storage.length - 1];
    const driveQty = Math.max(1, Math.ceil(tb / drive.tb));
    items.push({ desc: drive.brand + ' ' + drive.model + ' (' + drive.tb + 'TB, ' + days + ' días)', qty: driveQty, cost: drive.price, price: Math.round(drive.price * 1.3) });

    // Cableado
    const meters = Math.ceil(totalCams * 25 * 1.2 + 30);
    const rolls = Math.ceil(meters / 305);
    const cable = D_.cabling.find((c) => c.type === 'utp6') || D_.cabling[0];
    items.push({ desc: cable.brand + ' ' + cable.model + ' (rollo 305 m)', qty: rolls, cost: cable.price, price: Math.round(cable.price * 1.3) });
    const rj = D_.accessories.find((a) => a.desc.includes('RJ45 Cat6'));
    items.push({ desc: rj.desc, qty: Math.max(1, Math.ceil((totalCams * 2 * 1.1) / 100)), cost: rj.price, price: Math.round(rj.price * 1.4) });
    const patch = D_.accessories.find((a) => a.desc.includes('Patch panel'));
    if (totalCams > 8) items.push({ desc: patch.desc, qty: 1, cost: patch.price, price: Math.round(patch.price * 1.4) });
    const rack = D_.accessories.find((a) => a.desc.includes('Rack de pared'));
    if (totalCams > 4) items.push({ desc: rack.desc, qty: 1, cost: rack.price, price: Math.round(rack.price * 1.4) });
    const ups = D_.accessories.find((a) => a.desc.includes('UPS 1000VA'));
    items.push({ desc: ups.desc, qty: 1, cost: ups.price, price: Math.round(ups.price * 1.4) });
    const canal = D_.accessories.find((a) => a.desc.includes('Canaleta'));
    items.push({ desc: canal.desc, qty: Math.ceil((totalCams * 10) / 2), cost: canal.price, price: Math.round(canal.price * 1.5) });
    const ptzCount = camRows.filter((r) => r.type === 'ptz').reduce((a, r) => a + r.qty, 0);
    if (ptzCount) {
      const inj = D_.accessories.find((a) => a.desc.includes('802.3at 30W'));
      items.push({ desc: inj.desc + ' (PTZ)', qty: ptzCount, cost: inj.price, price: Math.round(inj.price * 1.4) });
    }

    // Mano de obra
    items.push({ desc: 'Instalación por cámara (incluye cableado y montaje)', qty: totalCams, cost: 0, price: 45 });
    items.push({ desc: 'Configuración, puesta en marcha y capacitación', qty: 1, cost: 0, price: Math.max(120, Math.round(totalCams * 8)) });

    // Totales
    const subtotal = items.reduce((a, i) => a + i.qty * i.price, 0);
    const cost = items.reduce((a, i) => a + i.qty * i.cost, 0);
    const tax = subtotal * 0.19;

    // Notas técnicas
    notes.push('Consumo PoE estimado: ' + Math.round(poeWatts) + ' W. Switch elegido: ' + sw.poeBudget + ' W de presupuesto (margen ' + Math.round((sw.poeBudget / Math.max(1, poeWatts) - 1) * 100) + '%).');
    notes.push('Ancho de banda estimado: ' + Math.round(bitrate) + ' Mbps en total. Con 1 Gbps hay margen de sobra.');
    notes.push('Almacenamiento calculado: ' + tb.toFixed(1) + ' TB para ' + days + ' días a 24 h/día (' + driveQty + ' × ' + drive.tb + ' TB).');
    notes.push('Altura recomendada de montaje: 2,5–3 m. Evita contraluz en accesos y usa máscaras de privacidad si hay vecinos.');
    notes.push('Ciberseguridad: cambia la contraseña por defecto, aísla las cámaras en una VLAN, actualiza firmware y cierra el acceso WAN directo.');

    const checklist = (SC.store.CHECKLISTS.cctv || []).slice();

    if (intent.budget && subtotal + tax > intent.budget) {
      notes.push('Presupuesto: el total estimado (' + C().money(subtotal + tax) + ') supera los ' + C().money(intent.budget) + ' indicados. Opciones: reducir cámaras, bajar a 2MP, acortar los días de grabación o instalar por etapas.');
    }

    return {
      title: 'Proyecto CCTV — ' + tpl.label,
      siteType: site,
      siteLabel: tpl.label,
      totalCams,
      camRows,
      zones,
      nvr,
      switch: sw,
      storage: { tb, days, drive, driveQty },
      cabling: { meters, rolls, connectors: totalCams * 2 },
      poeWatts,
      bitrate,
      items,
      subtotal,
      cost,
      tax,
      total: subtotal + tax,
      margin: subtotal - cost,
      notes,
      checklist,
      intent
    };
  }

  function objectiveLabel(k) {
    const d = C().DORI.find((x) => x.key === k);
    return d ? d.label : k;
  }

  /* ---------- 4. Respuesta tipo chat ---------- */
  function chat(text) {
    const intent = parse(text);
    const hasSomething = intent.siteType || intent.cams || intent.brand || intent.objective;

    if (!hasSomething) {
      return {
        reply: 'Cuéntame el proyecto y lo armo: tipo de sitio, cuántas cámaras y qué necesitas ver.\n\n' +
          'Ejemplo: “Minimarket de 300 m², 12 cámaras, identificar caras en cajas y patente en el acceso, presupuesto 2.500 USD, Hikvision, 30 días de grabación”.',
        plan: null
      };
    }

    const plan = generate(intent);
    const lines = [];
    lines.push('Listo. Diseñé un proyecto para **' + plan.siteLabel + '** con **' + plan.totalCams + ' cámaras**.');
    lines.push('');
    lines.push('**Equipos principales**');
    plan.camRows.slice(0, 6).forEach((r) => {
      lines.push('• ' + r.qty + '× ' + r.brand + ' ' + r.model + ' — ' + r.mp + 'MP, ' + r.lens + ', ' + r.hfov + '° (' + r.zone + ')');
    });
    if (plan.camRows.length > 6) lines.push('• … y ' + (plan.camRows.length - 6) + ' zonas más');
    lines.push('');
    lines.push('**Infraestructura**');
    lines.push('• NVR: ' + plan.nvr.brand + ' ' + plan.nvr.model + ' (' + plan.nvr.ch + ' canales)');
    lines.push('• Switch PoE: ' + plan.switch.brand + ' ' + plan.switch.model + ' (' + plan.switch.poeBudget + ' W)');
    lines.push('• Almacenamiento: ' + plan.storage.tb.toFixed(1) + ' TB → ' + plan.storage.driveQty + ' × ' + plan.storage.drive.model);
    lines.push('• Cable: ' + plan.cabling.meters + ' m (~' + plan.cabling.rolls + ' rollo/s) + ' + plan.cabling.connectors + ' conectores RJ45');
    lines.push('');
    lines.push('**Inversión estimada**: ' + C().money(plan.total) + ' + IVA (equipos + mano de obra).');
    if (plan.intent.budget && plan.total > plan.intent.budget) {
      lines.push('⚠ Supera tu presupuesto de ' + C().money(plan.intent.budget) + '. Puedes reducir cámaras, bajar a 2MP, acortar días de grabación o hacerlo por etapas.');
    }
    const bad = plan.camRows.filter((r) => !r.ok);
    if (bad.length) {
      lines.push('');
      lines.push('⚠ Revisa ' + bad.length + ' zona(s) con distancia insuficiente para el objetivo. Te dejé la explicación en las notas.');
    }
    lines.push('');
    lines.push('Puedes aplicarlo a un proyecto nuevo o existente y ajustar todo.');

    return { reply: lines.join('\n'), plan };
  }

  /* ---------- 5. Aplicar a un proyecto ---------- */
  function apply(plan, projectId) {
    const store = SC.store;
    let p = projectId ? store.getProject(projectId) : null;
    if (!p) {
      p = store.addProject({
        name: plan.title,
        type: 'cctv',
        address: '',
        notes: 'Generado por el asistente SystCam.'
      });
    }

    // Levantamiento: distribuir cámaras en grilla
    const all = [];
    plan.camRows.forEach((r) => {
      for (let i = 0; i < r.qty; i++) all.push(r);
    });
    const cols = Math.ceil(Math.sqrt(all.length * 1.4));
    const rows = Math.ceil(all.length / cols);
    p.survey = p.survey || { image: null, widthM: 20, cameras: [] };
    p.survey.widthM = Math.max(15, Math.min(80, Math.round(all.length * 2.2)));
    p.survey.cameras = all.map((r, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 90 + (col * (820 / Math.max(1, cols - 1)));
      const y = 90 + (row * (520 / Math.max(1, rows - 1)));
      return {
        id: store.uid('cam'),
        label: 'CAM ' + String(i + 1).padStart(2, '0'),
        type: r.type,
        mp: r.mp,
        fov: r.hfov,
        angle: (i * 37) % 360,
        x: isFinite(x) ? x : 500,
        y: isFinite(y) ? y : 350,
        rangeM: r.distance,
        heightM: 2.8
      };
    });

    // Cotización
    p.quote = p.quote || { items: [], discount: 0, tax: 19, notes: '' };
    p.quote.items = plan.items.map((it) => ({
      id: store.uid('qi'), desc: it.desc, qty: it.qty, price: it.price, cost: it.cost
    }));
    p.quote.tax = 19;
    p.quote.notes = 'Propuesta generada automáticamente. Precios referenciales en USD; validar con proveedor.';

    // Checklist
    p.checklist = plan.checklist.map((t) => ({ id: store.uid('chk'), text: t, done: false }));

    p.aiNotes = plan.notes.join('\n');
    p.aiPlan = {
      totalCams: plan.totalCams, poeWatts: plan.poeWatts, bitrate: plan.bitrate,
      storageTB: plan.storage.tb, nvr: plan.nvr.model, switch: plan.switch.model,
      generatedAt: new Date().toISOString()
    };
    store.save();
    return p;
  }

  SC.ai = { parse, generate, chat, apply, objectiveLabel, requiredFov };
})();
