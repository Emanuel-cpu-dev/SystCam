/* ============================================================
   SystCam — vista de proyecto: levantamiento, cotización,
   checklist y PDF
   ============================================================ */
window.SC = window.SC || {};
(function () {
  'use strict';

  const esc = (s) => SC.ui.esc(s);
  const calc = () => SC.calc;
  const store = () => SC.store;

  const ctx = {
    id: null, tab: 'resumen', selected: null, selectedNode: null,
    tool: 'select', addMode: false, draft: null, calibPts: [],
    view: { z: 1 }, undo: []
  };

  const TABS = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'levantamiento', label: 'Levantamiento' },
    { id: 'fotos', label: 'Fotos' },
    { id: 'cotizacion', label: 'Cotización' },
    { id: 'checklist', label: 'Checklist' },
    { id: 'diseno', label: 'Diseño técnico' }
  ];

  /* ---------- Archivos: imágenes, PDF y fotos ---------- */
  let pdfWorkerSet = false;

  function ensurePdfWorker() {
    if (pdfWorkerSet || !window.pdfjsLib) return;
    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
      pdfWorkerSet = true;
    } catch (e) {}
  }

  function compressImage(file, maxSide, quality) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, (maxSide || 1800) / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const g = cv.getContext('2d');
          g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
          g.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          resolve({ dataUrl: cv.toDataURL('image/jpeg', quality || 0.82), width: w, height: h });
        } catch (err) { URL.revokeObjectURL(url); reject(err); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen')); };
      img.src = url;
    });
  }

  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: 'image/jpeg' });
  }

  async function compressImageToBlob(file, maxSide, quality) {
    const res = await compressImage(file, maxSide, quality);
    return dataUrlToBlob(res.dataUrl);
  }

  async function renderPdfPage(arrayBuffer, pageNum) {
    ensurePdfWorker();
    if (!window.pdfjsLib) throw new Error('pdf.js no disponible');
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const n = Math.max(1, Math.min(pdf.numPages, pageNum || 1));
    const page = await pdf.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(2.4, Math.max(0.4, 1700 / base.width));
    const viewport = page.getViewport({ scale });
    const cv = document.createElement('canvas');
    cv.width = Math.round(viewport.width); cv.height = Math.round(viewport.height);
    const g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: g, viewport }).promise;
    return { dataUrl: cv.toDataURL('image/jpeg', 0.82), pages: pdf.numPages, page: n, width: cv.width, height: cv.height };
  }

  async function handlePlanPdf(file, pid) {
    if (file.size > 30 * 1024 * 1024) { SC.ui.toast('El PDF es muy grande (máx. 30 MB).', 'bad'); return; }
    const p = store().getProject(pid);
    if (!p) return;
    SC.ui.toast('Procesando PDF…', '');
    try {
      const buf = await file.arrayBuffer();
      const res = await renderPdfPage(buf.slice(0), 1);
      await SC.files.put('plan:' + pid, file);
      p.survey.image = res.dataUrl;
      p.survey.planDoc = { name: file.name, size: file.size, pages: res.pages, page: 1 };
      const ok = store().save();
      SC.ui.toast(ok ? 'PDF cargado: página 1 de ' + res.pages : 'PDF cargado, pero el almacenamiento local está lleno.', ok ? 'ok' : 'bad');
      SC.app.render();
    } catch (e) {
      console.warn('SystCam PDF:', e);
      SC.ui.toast('No se pudo leer el PDF. Prueba con otro archivo.', 'bad');
    }
  }

  async function loadPlanPdf(pid, page) {
    const p = store().getProject(pid);
    if (!p) return;
    const doc = p.survey.planDoc || {};
    const blob = await SC.files.get('plan:' + pid);
    if (!blob) { SC.ui.toast('No se encontró el PDF guardado. Vuelve a subirlo.', 'bad'); return; }
    const total = doc.pages || 1;
    const target = Math.max(1, Math.min(total, page || 1));
    if (target === (doc.page || 1)) return;
    SC.ui.toast('Mostrando página ' + target + ' de ' + total + '…', '');
    try {
      const buf = await blob.arrayBuffer();
      const res = await renderPdfPage(buf, target);
      p.survey.image = res.dataUrl;
      p.survey.planDoc = Object.assign({}, doc, { pages: res.pages, page: res.page });
      store().save();
      SC.app.render();
    } catch (e) {
      console.warn('SystCam PDF:', e);
      SC.ui.toast('No se pudo renderizar la página del PDF.', 'bad');
    }
  }

  async function openPlanPdfModal(pid) {
    const p = store().getProject(pid);
    const doc = (p && p.survey && p.survey.planDoc) || {};
    const blob = await SC.files.get('plan:' + pid);
    if (!blob) { SC.ui.toast('No se encontró el PDF guardado.', 'bad'); return; }
    const url = URL.createObjectURL(blob);
    SC.ui.modal(
      '<div class="modal-head"><h3>' + esc(doc.name || 'Plano PDF') + '</h3>' +
        '<div class="row" style="gap:6px">' +
          '<a class="btn btn-sm" href="' + url + '" download="' + esc(doc.name || 'plano.pdf') + '">' + SC.ui.icon('download', 14) + ' Descargar</a>' +
          '<button class="icon-btn" data-modal-close>' + SC.ui.icon('x', 16) + '</button>' +
        '</div></div>' +
      '<div class="modal-body" style="padding:0"><iframe src="' + url + '" title="Plano PDF" style="width:100%;height:72vh;border:0;background:#fff;display:block"></iframe></div>',
      { size: 'lg' }
    );
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  }

  async function openPhotoModal(pid, photoId) {
    const p = store().getProject(pid);
    const meta = ((p && p.photos) || []).find((x) => x.id === photoId);
    const blob = await SC.files.get('photo:' + pid + ':' + photoId);
    if (!blob) { SC.ui.toast('No se encontró la foto.', 'bad'); return; }
    const url = URL.createObjectURL(blob);
    SC.ui.modal(
      '<div class="modal-head"><h3>' + esc((meta && (meta.caption || meta.name)) || 'Foto del sitio') + '</h3>' +
        '<button class="icon-btn" data-modal-close>' + SC.ui.icon('x', 16) + '</button></div>' +
      '<div class="modal-body"><img class="photo-modal-img" src="' + url + '" alt="Foto del sitio"></div>',
      { size: 'lg' }
    );
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function render(id, tab) {
    const p = store().getProject(id);
    if (!p) return SC.views.projects();
    ctx.id = id;
    if (tab) ctx.tab = tab;
    ensureSurvey(p);
    if (ctx._lastId !== id) { ctx.undo = []; ctx.draft = null; ctx.tool = 'select'; ctx.selectedNode = null; ctx.view = { z: 1, x: 0, y: 0 }; ctx._lastId = id; ctx.fullscreen = false; ctx.planAdjust = false; }
    clearPhotoUrls();
    if (!TABS.find((t) => t.id === ctx.tab)) ctx.tab = 'resumen';
    if (ctx.tab !== 'levantamiento') { ctx.fullscreen = false; ctx.planAdjust = false; }

    const t = calc().projectTotals(p);
    const cams = p.survey ? p.survey.cameras.length : 0;

    const head = '' +
      '<div class="page-head">' +
        '<div>' +
          '<div class="row" style="gap:8px"><button class="icon-btn" data-nav="projects">' + SC.ui.icon('back', 16) + '</button>' +
            '<span class="muted small">Proyectos /</span></div>' +
          '<h1 class="mt-8">' + esc(p.name) + '</h1>' +
          '<div class="row wrap mt-8">' + SC.ui.badgeType(p.type) +
            '<span class="badge">' + esc(SC.ui.statusLabel(p.status)) + '</span>' +
            '<span class="small muted">' + esc(store().clientName(p.clientId)) + '</span>' +
            (cams ? '<span class="small muted">· ' + cams + (cams === 1 ? ' cámara' : ' cámaras') + '</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="row wrap" style="gap:8px">' +
          '<button class="btn btn-primary btn-sm" data-act="print-dossier">' + SC.ui.icon('file', 15) + ' Dossier PDF completo</button>' +
          '<button class="btn btn-sm" data-act="print-quote">' + SC.ui.icon('printer', 15) + ' PDF cotización</button>' +
          '<button class="btn btn-danger btn-sm" data-act="del-project">Eliminar</button>' +
        '</div>' +
      '</div>';

    const tabs = '<div class="tabs">' + TABS.map((t2) =>
      '<button class="tab ' + (ctx.tab === t2.id ? 'active' : '') + '" data-tab="' + t2.id + '">' + t2.label +
      (t2.id === 'cotizacion' ? ' · ' + calc().money(t.total) : '') + '</button>').join('') + '</div>';

    let body = '';
    if (ctx.tab === 'resumen') body = resumen(p, t);
    else if (ctx.tab === 'levantamiento') body = levantamiento(p);
    else if (ctx.tab === 'fotos') body = fotos(p);
    else if (ctx.tab === 'cotizacion') body = cotizacion(p, t);
    else if (ctx.tab === 'checklist') body = checklist(p);
    else body = diseno(p, t);

    return SC.views.shell('projects', head + tabs + body);
  }

  /* ---------- Resumen ---------- */
  function resumen(p, t) {
    const cams = p.survey ? p.survey.cameras.length : 0;
    const done = (p.checklist || []).filter((c) => c.done).length;
    const totalChk = (p.checklist || []).length;
    return '' +
      '<div class="stats">' +
        '<div class="stat"><span>Cámaras</span><b>' + cams + '</b><small>en el levantamiento</small></div>' +
        '<div class="stat"><span>Ítems</span><b>' + (p.quote ? p.quote.items.length : 0) + '</b><small>en la cotización</small></div>' +
        '<div class="stat"><span>Total</span><b>' + calc().money(t.total) + '</b><small>con impuestos</small></div>' +
        '<div class="stat"><span>Avance</span><b>' + (totalChk ? Math.round((done / totalChk) * 100) : 0) + '%</b><small>' + done + '/' + totalChk + ' tareas</small></div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card"><div class="card-head"><h2>Datos del proyecto</h2></div><div class="card-body">' +
          '<div class="grid-2" style="gap:12px">' +
            '<div class="field" style="grid-column:1/-1"><label>Nombre</label><input class="input" data-proj="name" value="' + esc(p.name) + '"></div>' +
            '<div class="field"><label>Cliente</label><select class="select" data-proj="clientId">' +
              '<option value="">Sin cliente</option>' +
              store().listClients().map((c) => '<option value="' + c.id + '"' + (c.id === p.clientId ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') +
            '</select></div>' +
            '<div class="field"><label>Tipo</label><select class="select" data-proj="type">' +
              ['cctv', 'redes', 'infra'].map((x) => '<option value="' + x + '"' + (p.type === x ? ' selected' : '') + '>' + x.toUpperCase() + '</option>').join('') +
            '</select></div>' +
            '<div class="field"><label>Estado</label><select class="select" data-proj="status">' +
              ['levantamiento', 'propuesta', 'instalacion', 'entrega', 'cerrado'].map((x) => '<option value="' + x + '"' + (p.status === x ? ' selected' : '') + '>' + esc(SC.ui.statusLabel(x)) + '</option>').join('') +
            '</select></div>' +
            '<div class="field"><label>Dirección</label><input class="input" data-proj="address" value="' + esc(p.address || '') + '"></div>' +
            '<div class="field" style="grid-column:1/-1"><label>Notas</label><textarea class="textarea" data-proj="notes">' + esc(p.notes || '') + '</textarea></div>' +
          '</div>' +
        '</div></div>' +
        '<div class="card"><div class="card-head"><h2>Números</h2></div><div class="card-body">' +
          '<div class="totals">' +
            '<div class="t-row"><span>Equipos y materiales</span><b>' + calc().money(t.subtotal) + '</b></div>' +
            '<div class="t-row"><span>Descuento (' + t.discPct + '%)</span><b>-' + calc().money(t.discount) + '</b></div>' +
            '<div class="t-row"><span>IVA (' + t.taxPct + '%)</span><b>' + calc().money(t.tax) + '</b></div>' +
            '<div class="t-row t-total"><span>Total</span><b>' + calc().money(t.total) + '</b></div>' +
            '<div class="t-row"><span>Costo estimado</span><b>' + calc().money(t.cost) + '</b></div>' +
            '<div class="t-row"><span>Margen bruto</span><b style="color:var(--ok)">' + calc().money(t.margin) + '</b></div>' +
          '</div>' +
        '</div></div>' +
      '</div>' +
      (p.aiNotes ? '<div class="card mt-24"><div class="card-head"><h2>Notas del asistente</h2><span class="badge badge-accent">Asistente</span></div><div class="card-body small muted" style="white-space:pre-wrap">' + esc(p.aiNotes) + '</div></div>' : '');
  }

  /* ---------- Levantamiento: capa de ingeniería ---------- */
  const TOOLS = [
    { id: 'select', icon: 'target', label: 'Seleccionar', key: 'V' },
    { id: 'pan', icon: 'hand', label: 'Mover vista', key: 'H' },
    { id: 'camera', icon: 'camera', label: 'Cámara', key: 'C' },
    { id: 'cable', icon: 'route', label: 'Cableado', key: 'K' },
    { id: 'wall', icon: 'wall', label: 'Muro', key: 'M' },
    { id: 'zone', icon: 'zone', label: 'Zona', key: 'Z' },
    { id: 'nvr', icon: 'server', label: 'NVR / Rack', key: 'N' },
    { id: 'note', icon: 'note', label: 'Nota', key: 'T' },
    { id: 'measure', icon: 'ruler', label: 'Medir', key: 'D' },
    { id: 'calibrate', icon: 'ruler', label: 'Calibrar', key: 'E' }
  ];

  /** Instrucciones contextuales que se muestran bajo la barra de herramientas. */
  function hintHTML(s) {
    const sel = s.cameras.find((c) => c.id === ctx.selected) || null;
    const nodeSel = s.nodes.find((n) => n.id === ctx.selectedNode) || null;
    const tool = ctx.tool || 'select';
    const d = ctx.draft;
    if (ctx.planAdjust) return '<b>Ajustando el plano de fondo…</b> Arrastra para <b>mover la imagen</b> · rueda del mouse para <b>acercar/alejar</b> · usa <b>− / + / Ajustar</b> en el plano. <kbd>Esc</kbd> o <b>Listo</b> para terminar (las cámaras, cables y equipos quedan fijos).';
    if (d) {
      if (d.kind === 'cable') return '<b>Trazando cableado…</b> Haz clic en cada quiebre de la ruta y termina en el NVR/rack. <kbd>Doble clic</kbd>, <kbd>Enter</kbd> o <b>Terminar</b> cierra el enlace · <kbd>Retroceso</kbd> borra el último punto · <kbd>Esc</kbd> cancela.';
      if (d.kind === 'zone') return '<b>Dibujando zona…</b> Haz clic en las esquinas del polígono (mínimo 3). <kbd>Doble clic</kbd>, <kbd>Enter</kbd> o <b>Terminar</b> cierra la zona · <kbd>Retroceso</kbd> borra el último punto · <kbd>Esc</kbd> cancela.';
      if (d.kind === 'wall') return '<b>Dibujando muro…</b> Haz clic en cada vértice. <kbd>Doble clic</kbd>, <kbd>Enter</kbd> o <b>Terminar</b> cierra el muro · <kbd>Retroceso</kbd> borra el último punto · <kbd>Esc</kbd> cancela.';
      if (d.kind === 'measure') return '<b>Midiendo…</b> Haz clic en el segundo punto para fijar la cota. <kbd>Esc</kbd> cancela.';
    }
    if (tool === 'select') {
      if (sel) return '<b>' + esc(sel.label) + ' seleccionada.</b> <b>Arrastra el círculo</b> para moverla · <b>tira del tirador ◉</b> (mantén presionado y mueve) para girar el ángulo · <b>clic derecho</b> sobre la cámara para editar, girar ±15°, duplicar, cablear o eliminar.';
      if (nodeSel) return '<b>' + esc(nodeSel.label || 'Equipo') + ' seleccionado.</b> Arrástralo para moverlo · tira del <b>cuadradito de la esquina</b> para redimensionarlo · <b>clic derecho</b> para editar, renombrar o eliminar · <kbd>Supr</kbd> elimina.';
      return '<b>Explora el plano:</b> haz clic en una cámara, nodo, cable o forma para seleccionarla · arrástrala para moverla · <b>clic derecho</b> sobre cualquier elemento abre el menú de edición · <kbd>Ctrl</kbd> + rueda = zoom · <kbd>Alt</kbd> + arrastrar = mover el plano de fondo · botón <b>Pantalla completa</b> para diseñar a lo grande.';
    }
    if (tool === 'pan') return '<b>Mover la vista:</b> arrastra el plano para desplazarte cuando estés con zoom. La rueda con <kbd>Ctrl</kbd> acerca/aleja. <kbd>Esc</kbd> vuelve a Seleccionar.';
    const map = {
      camera: '<b>Colocar cámara:</b> haz clic en el plano donde quieras la cámara. Quedará seleccionada y volverás a <b>Seleccionar</b> para que la muevas o gires su ángulo. <kbd>Esc</kbd> cancela.',
      nvr: '<b>Colocar NVR / Rack:</b> haz clic en el plano donde estará el equipo. Quedará seleccionado y podrás arrastrarlo; clic derecho para editarlo. <kbd>Esc</kbd> cancela.',
      cable: '<b>Trazar cableado:</b> haz clic en la cámara de origen (o selecciónala antes) y luego en cada quiebre de la ruta. <kbd>Doble clic</kbd>, <kbd>Enter</kbd> o <b>Terminar</b> cierra el enlace · <kbd>Esc</kbd> cancela.',
      wall: '<b>Dibujar muro:</b> haz clic en cada vértice. <kbd>Doble clic</kbd>, <kbd>Enter</kbd> o <b>Terminar</b> cierra la línea · <kbd>Esc</kbd> cancela.',
      zone: '<b>Dibujar zona:</b> haz clic en las esquinas (mínimo 3). <kbd>Doble clic</kbd>, <kbd>Enter</kbd> o <b>Terminar</b> cierra el polígono · <kbd>Esc</kbd> cancela.',
      note: '<b>Agregar nota:</b> haz clic en el plano donde quieras la nota; se te pedirá el texto.',
      measure: '<b>Medir distancia:</b> haz clic en el punto A y luego en el punto B. La cota usa la escala del plano.',
      calibrate: '<b>Calibrar escala:</b> haz clic en 2 puntos del plano cuya distancia real conozcas y escribe los metros.'
    };
    return map[tool] || map.camera;
  }

  function ensureSurvey(p) {
    p.survey = p.survey || { widthM: 20, cameras: [] };
    const s = p.survey;
    if (!Array.isArray(s.cameras)) s.cameras = [];
    if (!Array.isArray(s.cables)) s.cables = [];
    if (!Array.isArray(s.nodes)) s.nodes = [];
    if (!Array.isArray(s.shapes)) s.shapes = [];
    if (s.widthM == null) s.widthM = 20;
    s.nodes.forEach((n) => ensureNode(n));
    return s;
  }

  function pushUndo() {
    const p = ctx.id && store().getProject(ctx.id);
    if (!p) return;
    ensureSurvey(p);
    ctx.undo = ctx.undo || [];
    try { ctx.undo.push(JSON.stringify(p.survey)); } catch (e) {}
    if (ctx.undo.length > 40) ctx.undo.shift();
  }

  function undoSurvey() {
    const p = ctx.id && store().getProject(ctx.id);
    if (!p) return;
    if (!ctx.undo || !ctx.undo.length) { SC.ui.toast('Nada que deshacer', ''); return; }
    try { p.survey = JSON.parse(ctx.undo.pop()); } catch (e) { return; }
    ensureSurvey(p);
    store().save();
    ctx.draft = null;
    if (!p.survey.cameras.some((c) => c.id === ctx.selected)) ctx.selected = null;
    if (!p.survey.nodes.some((n) => n.id === ctx.selectedNode)) ctx.selectedNode = null;
    SC.app.render();
    SC.ui.toast('Cambio deshecho', '');
  }

  function zoomBy(factor) {
    ctx.view = ctx.view || { z: 1, x: 0, y: 0 };
    ctx.view.z = Math.max(1, Math.min(4, (ctx.view.z || 1) * factor));
    ctx.view.x = 0; ctx.view.y = 0;
    SC.app.render();
  }

  /* ---------- Vista del lienzo (zoom + paneo) ---------- */
  function viewState() {
    ctx.view = ctx.view || { z: 1, x: 0, y: 0 };
    const v = ctx.view;
    v.z = Math.max(1, Math.min(4, Number(v.z) || 1));
    const mx = (1000 - 1000 / v.z) / 2, my = (700 - 700 / v.z) / 2;
    v.x = Math.max(-mx, Math.min(mx, Number(v.x) || 0));
    v.y = Math.max(-my, Math.min(my, Number(v.y) || 0));
    return v;
  }

  function viewBoxStr() {
    const v = viewState();
    const vw = 1000 / v.z, vh = 700 / v.z;
    return (500 + v.x - vw / 2).toFixed(2) + ' ' + (350 + v.y - vh / 2).toFixed(2) + ' ' + vw.toFixed(2) + ' ' + vh.toFixed(2);
  }

  function applyViewBox() {
    const svg = document.getElementById('surveySvg');
    if (svg) svg.setAttribute('viewBox', viewBoxStr());
    syncViewUI();
  }

  function syncViewUI() {
    const v = viewState();
    const pct = Math.round(v.z * 100) + '%';
    document.querySelectorAll('[data-view-label]').forEach((el) => { el.textContent = pct; });
    document.querySelectorAll('[data-view-zoom="out"]').forEach((el) => { el.disabled = v.z <= 1; });
    document.querySelectorAll('[data-view-zoom="in"]').forEach((el) => { el.disabled = v.z >= 4; });
  }

  /** Zoom al cursor dentro del plano (sin re-render para que sea fluido). */
  function zoomAt(factor, focus) {
    const v = viewState();
    const z0 = v.z;
    const z1 = Math.max(1, Math.min(4, z0 * factor));
    if (Math.abs(z1 - z0) < 0.001) return;
    const f = focus || { x: 500 + v.x, y: 350 + v.y };
    const left = 500 + v.x - 500 / z0, top = 350 + v.y - 350 / z0;
    const fx = (f.x - left) / (1000 / z0), fy = (f.y - top) / (700 / z0);
    v.z = z1;
    v.x = f.x - fx * (1000 / z1) + 500 / z1 - 500;
    v.y = f.y - fy * (700 / z1) + 350 / z1 - 350;
    viewState();
    applyViewBox();
  }

  /* ---------- Plano de fondo: posición, escala y paneo ---------- */
  function planState(s) {
    s.planView = s.planView || {};
    const pv = s.planView;
    pv.scale = Math.max(0.35, Math.min(8, Number(pv.scale) || 1));
    pv.x = Math.max(-6000, Math.min(6000, Number(pv.x) || 0));
    pv.y = Math.max(-6000, Math.min(6000, Number(pv.y) || 0));
    return pv;
  }

  function planTransform(s) {
    const pv = planState(s);
    return 'translate(' + pv.x.toFixed(2) + ' ' + pv.y.toFixed(2) + ') translate(500 350) scale(' + pv.scale.toFixed(4) + ') translate(-500 -350)';
  }

  function planZoom(factor, focus) {
    const p = store().getProject(ctx.id);
    if (!p || !p.survey || !p.survey.image) return;
    const s = p.survey;
    const pv = planState(s);
    const s0 = pv.scale;
    const s1 = Math.max(0.35, Math.min(8, s0 * factor));
    if (Math.abs(s1 - s0) < 0.0001) return;
    const f = focus || { x: 500, y: 350 };
    // punto de la imagen bajo el cursor
    const lx = (f.x - pv.x - 500) / s0 + 500;
    const ly = (f.y - pv.y - 350) / s0 + 350;
    pv.scale = s1;
    pv.x = f.x - 500 - s1 * (lx - 500);
    pv.y = f.y - 350 - s1 * (ly - 350);
    applyPlanTransform();
  }

  function applyPlanTransform() {
    const p = store().getProject(ctx.id);
    if (!p || !p.survey) return;
    const img = document.querySelector('#surveySvg .plan-img');
    if (img) img.setAttribute('transform', planTransform(p.survey));
    document.querySelectorAll('[data-plan-scale]').forEach((el) => { el.textContent = Math.round(planState(p.survey).scale * 100) + '%'; });
  }

  function planReset() {
    const p = ctx.id && store().getProject(ctx.id);
    if (!p || !p.survey) return;
    p.survey.planView = { x: 0, y: 0, scale: 1 };
    store().save();
    applyPlanTransform();
    SC.ui.toast('Plano ajustado al lienzo', 'ok');
  }

  /* ---------- Equipos activos: tamaños, puertos y dibujo ---------- */
  const NODE_TYPES = {
    nvr: { label: 'NVR / Grabador', tag: 'NVR', w: 150, h: 88, ports: 8 },
    switch: { label: 'Switch PoE', tag: 'SW', w: 150, h: 70, ports: 8 },
    rack: { label: 'Rack', tag: 'RACK', w: 96, h: 164, ports: 0 },
    ap: { label: 'Access point', tag: 'AP', w: 84, h: 54, ports: 1 }
  };

  function nodeDefaults(type) {
    const key = NODE_TYPES[type] ? type : 'nvr';
    const d = NODE_TYPES[key];
    return { type: key, w: d.w, h: d.h, ports: d.ports };
  }

  function ensureNode(n) {
    const d = nodeDefaults(n.type);
    n.type = d.type;
    n.w = Math.max(50, Math.min(420, Number(n.w) || d.w));
    n.h = Math.max(34, Math.min(420, Number(n.h) || d.h));
    if (n.ports == null) n.ports = d.ports;
    n.ports = Math.max(0, Math.min(48, Math.round(Number(n.ports) || 0)));
    return n;
  }

  function nodeTag(n) { return (NODE_TYPES[n.type] || NODE_TYPES.nvr).tag; }

  /** Puertos reales del equipo (PoE + uplink), usados en el dibujo y el dossier. */
  function nodePorts(n) {
    ensureNode(n);
    const list = [];
    if (n.type === 'rack') {
      for (let i = 0; i < 8; i++) list.push({ kind: 'patch', label: 'P' + (i + 1) });
      list.push({ kind: 'uplink', label: 'UP' });
      return list;
    }
    const poe = n.type === 'ap' ? 0 : n.ports;
    for (let i = 0; i < poe; i++) list.push({ kind: 'poe', label: String(i + 1) });
    list.push({ kind: 'uplink', label: n.type === 'switch' ? 'UP' : 'LAN' });
    if (n.type === 'nvr') list.push({ kind: 'power', label: 'PWR' });
    return list;
  }

  function portRect(cls, x, y, w, h, title) {
    return '<rect class="port ' + cls + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1">' +
      (title ? '<title>' + esc(title) + '</title>' : '') + '</rect>';
  }

  function poeGrid(n, x0, y0, w, h, rows) {
    const poe = Math.max(0, Math.min(48, Number(n.ports) || 0));
    if (!poe) return '';
    const r = Math.max(1, Math.min(rows || 1, poe));
    const cols = Math.ceil(poe / r);
    const gap = 2.2;
    const pw = Math.max(3.6, Math.min(14, (w - gap * (cols - 1)) / cols));
    const ph = Math.max(4, Math.min(11, (h - gap * (r - 1)) / r));
    let out = '';
    for (let i = 0; i < poe; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const x = x0 + col * (pw + gap), y = y0 + row * (ph + gap);
      out += portRect('port-poe', x, y, pw, ph, 'Puerto PoE ' + (i + 1));
      if (pw >= 7 && ph >= 7) out += '<text class="port-num" x="' + (x + pw / 2).toFixed(1) + '" y="' + (y + ph / 2 + 1.9).toFixed(1) + '">' + (i + 1) + '</text>';
    }
    return out;
  }

  function nodeInnerSVG(n, print) {
    ensureNode(n);
    const w = n.w, h = n.h, L = -w / 2, T = -h / 2, R = w / 2, B = h / 2;
    const sel = !print && n.id === ctx.selectedNode;
    const tag = nodeTag(n);
    let inner = '<rect class="node-box" x="' + L + '" y="' + T + '" width="' + w + '" height="' + h + '" rx="4"/>';

    if (n.type === 'rack') {
      inner += '<rect class="node-rack-rail" x="' + (L + 4) + '" y="' + (T + 4) + '" width="4" height="' + (h - 8) + '"/>' +
        '<rect class="node-rack-rail" x="' + (R - 8) + '" y="' + (T + 4) + '" width="4" height="' + (h - 8) + '"/>';
      const units = 7, uh = (h - 16) / units;
      for (let i = 0; i < units; i++) {
        const y = T + 8 + i * uh;
        inner += '<rect class="node-unit" x="' + (L + 10) + '" y="' + (y + 1).toFixed(1) + '" width="' + (w - 20) + '" height="' + (uh - 3).toFixed(1) + '" rx="1"/>';
        if (i === 0) {
          for (let k = 0; k < 8; k++) inner += portRect('port-patch', L + 13 + k * ((w - 28) / 8), y + uh / 2 - 2.4, Math.max(2.6, (w - 30) / 10), 4.8, 'Patch panel ' + (k + 1));
        } else if (i === 1 || i === 3 || i === 5) {
          inner += '<circle class="node-led" cx="' + (L + 15) + '" cy="' + (y + uh / 2) + '" r="1.7"/>' +
            '<circle class="node-led orange" cx="' + (L + 20) + '" cy="' + (y + uh / 2) + '" r="1.7"/>';
          for (let v = 0; v < 4; v++) inner += '<line class="node-vent" x1="' + (R - 18 - v * 4) + '" y1="' + (y + uh / 2 - 3) + '" x2="' + (R - 18 - v * 4) + '" y2="' + (y + uh / 2 + 3) + '"/>';
        }
      }
      inner += '<text class="node-txt" x="0" y="' + (T + 11) + '" text-anchor="middle">' + tag + '</text>';
    } else if (n.type === 'ap') {
      inner += '<line class="node-antenna" x1="-10" y1="' + (T + 2) + '" x2="-20" y2="' + (T - 16) + '"/>' +
        '<line class="node-antenna" x1="10" y1="' + (T + 2) + '" x2="20" y2="' + (T - 16) + '"/>' +
        '<rect class="node-face" x="' + (L + 5) + '" y="' + (T + 5) + '" width="' + (w - 10) + '" height="' + (h - 18) + '" rx="3"/>' +
        '<circle class="node-led" cx="0" cy="' + (T + 5 + (h - 18) / 2) + '" r="3"/>' +
        '<text class="node-txt" x="0" y="' + (B - 9) + '" text-anchor="middle">AP</text>' +
        portRect('port-uplink', -5, B - 7, 10, 5, 'Puerto LAN / uplink') +
        '<text class="node-cap" x="' + (R - 3) + '" y="' + (B - 2) + '" text-anchor="end">LAN</text>';
    } else {
      const isNvr = n.type === 'nvr';
      const faceH = Math.max(16, Math.min(30, h * 0.34));
      inner += '<rect class="node-face" x="' + (L + 5) + '" y="' + (T + 5) + '" width="' + (w - 10) + '" height="' + faceH + '" rx="2"/>' +
        '<rect class="node-screen" x="' + (L + 10) + '" y="' + (T + 9) + '" width="' + Math.max(26, w * 0.4) + '" height="' + (faceH - 8) + '" rx="1"/>' +
        '<text class="node-screen-txt" x="' + (L + 14) + '" y="' + (T + 9 + (faceH - 8) / 2 + 3) + '">' + tag + '</text>' +
        '<circle class="node-led" cx="' + (R - 26) + '" cy="' + (T + 5 + faceH / 2) + '" r="2"/>' +
        '<circle class="node-led orange" cx="' + (R - 18) + '" cy="' + (T + 5 + faceH / 2) + '" r="2"/>' +
        '<text class="node-cap" x="' + (R - 10) + '" y="' + (T + 5 + faceH / 2 + 3) + '" text-anchor="end">' + (isNvr ? 'NVR' : 'PoE') + '</text>';

      const bayY = T + 5 + faceH + 5;
      const bayH = B - bayY - 7;
      const bayW = w - 16;
      inner += '<rect class="node-bay" x="' + (L + 8) + '" y="' + bayY + '" width="' + bayW + '" height="' + bayH + '" rx="2"/>';
      const upW = Math.max(11, Math.min(20, w * 0.12));
      const gridW = bayW - upW - 12;
      const poe = n.type === 'switch' ? n.ports : n.ports;
      const rows = n.type === 'switch' ? 2 : (poe > 8 ? 2 : 1);
      inner += poeGrid(n, L + 11, bayY + 3, gridW, bayH - 6, rows);
      const ux = R - 9 - upW;
      inner += portRect('port-uplink', ux, bayY + 4, upW, Math.max(5, bayH - 12), 'Uplink / troncal');
      inner += '<text class="node-cap" x="' + (ux + upW / 2) + '" y="' + (B - 9) + '" text-anchor="middle">' + (isNvr ? 'LAN' : 'UP') + '</text>';
      if (isNvr) inner += portRect('port-power', L + 10, bayY + bayH - 8, 7, 5, 'Alimentación');
    }

    inner += '<text class="node-label" x="0" y="' + (B + 14) + '" text-anchor="middle">' + esc(n.label || tag) + '</text>';
    inner += '<rect class="node-hit" data-node="' + n.id + '" x="' + L + '" y="' + T + '" width="' + w + '" height="' + h + '" fill="transparent"/>';
    if (sel) {
      inner += '<rect class="node-sel-frame" x="' + (L - 4) + '" y="' + (T - 4) + '" width="' + (w + 8) + '" height="' + (h + 8) + '" rx="5"/>' +
        '<g class="node-resize" data-node-resize="' + n.id + '">' +
          '<rect x="' + (R - 3) + '" y="' + (B - 3) + '" width="9" height="9" rx="1.5"/>' +
          '<path d="M' + (R + 1) + ' ' + (B + 3) + ' L' + (R + 3) + ' ' + (B + 1) + ' M' + (R - 1) + ' ' + (B + 4) + ' L' + (R + 4) + ' ' + (B - 1) + '"/>' +
        '</g>';
    }
    return inner;
  }

  function nodeSVG(n, print) {
    const sel = !print && n.id === ctx.selectedNode;
    return '<g class="node-g node-' + n.type + (sel ? ' selected' : '') + '" data-node-g="' + n.id + '" transform="translate(' + n.x + ',' + n.y + ')">' +
      nodeInnerSVG(n, print) + '</g>';
  }

  function toolBtn(t) {
    return '<button type="button" class="tool-btn' + (ctx.tool === t.id ? ' active' : '') + '" data-tool="' + t.id + '" title="' + esc(t.label) + ' (' + t.key + ')">' +
      SC.ui.icon(t.icon, 15) + '<span>' + esc(t.label) + '</span></button>';
  }

  /* ---------- Levantamiento ---------- */
  function levantamiento(p) {
    const s = ensureSurvey(p);
    const cams = s.cameras;
    const nodes = s.nodes;
    const sel = cams.find((c) => c.id === ctx.selected) || null;
    const nodeSel = nodes.find((n) => n.id === ctx.selectedNode) || null;
    const links = calc().surveyLinks(s);
    const z = (ctx.view && ctx.view.z) || 1;
    const allLinked = cams.length > 0 && links.missing.length === 0;
    const hasPlan = !!s.image;
    const guideSteps = [
      { n: 1, t: 'Sube el plano', d: hasPlan ? 'Plano cargado' : 'PDF o foto (opcional): botón “Plano PDF / imagen”', done: hasPlan, on: !hasPlan && !cams.length },
      { n: 2, t: 'Coloca cámaras', d: 'Pulsa <b>Cámara</b> (<kbd>C</kbd>) y haz clic en el plano', done: cams.length > 0, on: cams.length === 0 && hasPlan },
      { n: 3, t: 'Mueve y gira', d: 'Arrastra el círculo · tirador ◉ para el ángulo', done: links.count > 0, on: cams.length > 0 && links.count === 0 },
      { n: 4, t: 'Traza el cableado', d: 'Pulsa <b>Cableado</b> (<kbd>K</kbd>): clic en la cámara y quiebres', done: allLinked, on: cams.length > 0 && links.count > 0 && !allLinked },
      { n: 5, t: 'Calcula y cotiza', d: 'Diseño técnico → Pasar diseño a cotización', href: '#/app/project/' + p.id + '/diseno', done: false, on: allLinked }
    ];
    const guideHTML = '<div class="survey-guide" aria-label="Guía rápida">' + guideSteps.map((st) => {
      const inner = '<span class="g-top"><span class="g-num">' + (st.done ? SC.ui.icon('check', 11) : st.n) + '</span><b>' + st.t + '</b></span><small>' + st.d + '</small>';
      const cls = 'g-step' + (st.on ? ' on' : '') + (st.done ? ' done' : '');
      return st.href
        ? '<a class="' + cls + '" href="' + st.href + '" title="Abrir Diseño técnico">' + inner + '</a>'
        : '<div class="' + cls + '">' + inner + '</div>';
    }).join('') + '</div>';

    const fsBar = !ctx.fullscreen ? '' : '<div class="canvas-fs-bar">' +
      '<div class="tool-group fs-tools" role="toolbar" aria-label="Herramientas en pantalla completa">' +
        TOOLS.map((t) => '<button type="button" class="tool-btn' + (ctx.tool === t.id ? ' active' : '') + '" data-fs-tool="' + t.id + '" title="' + esc(t.label) + ' (' + t.key + ')">' +
          SC.ui.icon(t.icon, 15) + '<span>' + esc(t.label) + '</span></button>').join('') +
      '</div>' +
      '<div class="tool-group">' +
        (s.image ? '<button type="button" class="btn btn-sm" data-act="plan-adjust">' + SC.ui.icon('image', 14) + ' Ajustar plano</button>' : '') +
        '<span class="zoom-group">' +
          '<button type="button" class="icon-btn" data-view-zoom="out" title="Alejar">' + SC.ui.icon('minus', 14) + '</button>' +
          '<span class="tiny mono" data-view-label>' + Math.round(z * 100) + '%</span>' +
          '<button type="button" class="icon-btn" data-view-zoom="in" title="Acercar">' + SC.ui.icon('plus', 14) + '</button>' +
          '<button type="button" class="icon-btn" data-view-zoom="reset" title="Vista 100%">' + SC.ui.icon('target', 14) + '</button>' +
        '</span>' +
        '<button type="button" class="btn btn-sm btn-primary" data-act="survey-fullscreen">' + SC.ui.icon('compress', 14) + ' Salir</button>' +
      '</div>' +
    '</div>';

    const planCtl = (!ctx.planAdjust || !s.image) ? '' : '<div class="plan-ctl">' +
      '<b>Ajustar plano de fondo</b>' +
      '<div class="row" style="gap:4px">' +
        '<button type="button" class="icon-btn" data-act="plan-zoom-out" title="Alejar imagen">' + SC.ui.icon('minus', 14) + '</button>' +
        '<span class="tiny mono" data-plan-scale>' + Math.round(planState(s).scale * 100) + '%</span>' +
        '<button type="button" class="icon-btn" data-act="plan-zoom-in" title="Acercar imagen">' + SC.ui.icon('plus', 14) + '</button>' +
        '<button type="button" class="btn btn-sm" data-act="plan-reset">Ajustar</button>' +
        '<button type="button" class="btn btn-sm btn-primary" data-act="plan-adjust">' + SC.ui.icon('check', 13) + ' Listo</button>' +
      '</div>' +
      '<span class="tiny muted">Arrastra la imagen · rueda del mouse = zoom · Esc para salir</span>' +
    '</div>';

    return '' +
      '<div class="survey">' +
        '<div class="survey-main">' +
          '<div class="survey-toolbar">' +
            '<div class="tool-group" role="toolbar" aria-label="Herramientas de dibujo">' + TOOLS.map(toolBtn).join('') + '</div>' +
            '<div class="tool-group">' +
              '<button type="button" class="btn btn-sm' + (ctx.draft ? ' btn-primary' : ' hidden') + '" data-act="draft-finish">' + SC.ui.icon('check', 14) + ' Terminar</button>' +
              '<button type="button" class="btn btn-sm' + (ctx.draft ? '' : ' hidden') + '" data-act="draft-cancel">Cancelar trazo</button>' +
              '<label class="btn btn-sm" style="cursor:pointer">' + SC.ui.icon('upload', 15) + ' Plano PDF / imagen<input type="file" id="planFile" accept=".pdf,application/pdf,image/*" class="hidden"></label>' +
              (s.image ? '<button type="button" class="btn btn-sm' + (ctx.planAdjust ? ' btn-primary' : '') + '" data-act="plan-adjust" title="Mover y escalar la imagen de fondo">' + SC.ui.icon('image', 14) + ' Ajustar plano</button>' : '') +
              (s.image ? '<button type="button" class="btn btn-sm btn-ghost" data-act="plan-clear">Quitar plano</button>' : '') +
              '<span class="scale-field"><span class="tiny muted">Ancho real</span>' +
                '<input class="input" type="number" min="3" max="400" step="0.1" data-survey="widthM" value="' + (s.widthM || 20) + '" title="Ancho real del plano en metros (define la escala)">' +
                '<span class="tiny muted">m</span></span>' +
              '<span class="zoom-group">' +
                '<button type="button" class="icon-btn" data-view-zoom="out" title="Alejar"' + (z <= 1 ? ' disabled' : '') + '>' + SC.ui.icon('minus', 14) + '</button>' +
                '<span class="tiny mono" data-view-label id="zoomLabel">' + Math.round(z * 100) + '%</span>' +
                '<button type="button" class="icon-btn" data-view-zoom="in" title="Acercar"' + (z >= 4 ? ' disabled' : '') + '>' + SC.ui.icon('plus', 14) + '</button>' +
                '<button type="button" class="icon-btn" data-view-zoom="reset" title="Zoom 100%">' + SC.ui.icon('target', 14) + '</button>' +
              '</span>' +
              '<button type="button" class="icon-btn" data-act="survey-fullscreen" title="Diseñar a pantalla completa">' + SC.ui.icon(ctx.fullscreen ? 'compress' : 'expand', 15) + '</button>' +
              '<button type="button" class="icon-btn" data-act="survey-undo" title="Deshacer (Ctrl+Z)">' + SC.ui.icon('undo', 15) + '</button>' +
            '</div>' +
          '</div>' +
          guideHTML +
          '<div class="survey-hint">' + hintHTML(s) + '</div>' +
          (s.planDoc
            ? '<div class="plan-bar">' +
                '<span class="doc-ico">' + SC.ui.icon('file', 15) + '</span>' +
                '<div class="grow" style="min-width:0">' +
                  '<div class="row" style="gap:6px"><span class="plan-name" title="' + esc(s.planDoc.name) + '">' + esc(s.planDoc.name) + '</span><span class="badge badge-accent">PDF</span></div>' +
                  '<span class="tiny muted">Página ' + (s.planDoc.page || 1) + ' de ' + (s.planDoc.pages || 1) + ' · ' + Math.max(1, Math.round((s.planDoc.size || 0) / 1024)) + ' KB</span>' +
                '</div>' +
                ((s.planDoc.pages || 1) > 1
                  ? '<div class="row" style="gap:4px">' +
                      '<button type="button" class="icon-btn" data-plan-page="' + Math.max(1, (s.planDoc.page || 1) - 1) + '" title="Página anterior"' + ((s.planDoc.page || 1) <= 1 ? ' disabled' : '') + '>' + SC.ui.icon('left', 15) + '</button>' +
                      '<span class="small mono">' + (s.planDoc.page || 1) + '/' + (s.planDoc.pages || 1) + '</span>' +
                      '<button type="button" class="icon-btn" data-plan-page="' + Math.min(s.planDoc.pages || 1, (s.planDoc.page || 1) + 1) + '" title="Página siguiente"' + ((s.planDoc.page || 1) >= (s.planDoc.pages || 1) ? ' disabled' : '') + '>' + SC.ui.icon('right', 15) + '</button>' +
                    '</div>'
                  : '') +
                '<button type="button" class="btn btn-sm" data-plan-open>' + SC.ui.icon('eye', 14) + ' Ver PDF</button>' +
              '</div>'
            : '') +
          '<div class="survey-canvas' + (ctx.tool && ctx.tool !== 'select' ? ' drawing' : '') + (ctx.fullscreen ? ' fs' : '') + (ctx.planAdjust ? ' plan-adjust' : '') + '" id="surveyCanvas">' + surveySVG(p) +
            fsBar + planCtl +
            (!cams.length && !ctx.draft
              ? '<div class="canvas-onboard">' +
                  '<span class="co-kicker">Empieza aquí</span>' +
                  '<b class="co-title">Cómo colocar tu primera cámara</b>' +
                  '<ol>' +
                    '<li>Pulsa <kbd>Cámara</kbd> (o la tecla <kbd>C</kbd>).</li>' +
                    '<li>Haz clic en el plano donde irá la cámara.</li>' +
                    '<li>Arrastra el círculo para moverla y tira del <b>tirador ◉</b> para girar el ángulo.</li>' +
                    '<li><b>Clic derecho</b> sobre la cámara: editar, girar, duplicar, cablear o eliminar.</li>' +
                  '</ol>' +
                '</div>'
              : '') +
          '</div>' +
          '<div class="canvas-legend" role="group" aria-label="Leyenda de colores y símbolos">' +
            '<span class="lg-title">Conexiones</span>' +
            '<span><i class="lg-utp"></i>UTP Cat6 (cobre)</span>' +
            '<span><i class="lg-fibra"></i>Fibra óptica</span>' +
            '<span><i class="lg-over"></i>Excede el límite</span>' +
            '<span><i class="lg-poe"></i>Puerto PoE</span>' +
            '<span><i class="lg-uplink"></i>Uplink / troncal</span>' +
            '<span><i class="lg-lan"></i>Puerto LAN</span>' +
            '<span class="lg-title">Plano</span>' +
            '<span><i class="lg-cam"></i>Cámara</span><span><i class="lg-cone"></i>Cobertura</span><span><i class="lg-rot"></i>Tirador de giro ◉</span>' +
            '<span><i class="lg-node"></i>NVR / Rack / Switch</span>' +
            '<span><i class="lg-wall"></i>Muro</span><span><i class="lg-zone"></i>Zona</span>' +
            '<span><i class="lg-cote"></i>Cota</span>' +
            '<span class="canvas-scale">Escala: 1000 u = ' + (s.widthM || 20) + ' m · 1 m = ' + (s.widthM ? Math.round(1000 / s.widthM) : 50) + ' u · ' + Math.round((s.widthM || 20) * 0.7) + ' × ' + (s.widthM || 20) + ' m</span>' +
          '</div>' +
          '<p class="hint mt-8">' + (s.image ? 'Usa <b>Ajustar plano</b> para mover y escalar la imagen de fondo, o <b>Alt + arrastrar</b> para desplazarla. ' : '') +
            'Los conos muestran cobertura según FOV y alcance. Las rutas de cable se convierten a metros con la escala del plano (incluyen bajada, reserva de rack y % de holgura). <b>Pantalla completa</b> amplía el plano para diseñar con precisión.</p>' +
          (links.missing.length && cams.length
            ? '<div class="notice mt-8">' + SC.ui.icon('route', 15) + '<span>' + links.missing.length + ' cámara' + (links.missing.length > 1 ? 's' : '') + ' sin ruta de cable trazada: ' + esc(links.missing.map((c) => c.label).join(', ')) + '. Usa la herramienta <b>Cableado</b>.</span></div>'
            : '') +
          (cams.length && nodes.length ? '' :
            '<div class="card mt-16"><div class="card-body row between wrap" style="gap:12px"><div class="small muted">' +
              (nodes.length ? '¿Todavía no tienes plano? Sube el PDF del arquitecto o una foto del croquis y dibuja encima.' : 'Agrega un NVR / Rack con la herramienta correspondiente para cerrar las rutas de cableado y calcular el diseño completo.') +
            '</div><a class="btn btn-sm" href="#/app/project/' + p.id + '/fotos">' + SC.ui.icon('image', 14) + ' Subir fotos del sitio</a></div></div>') +
        '</div>' +
        '<aside class="cam-panel">' +
          '<div class="card-head"><h2>Cámaras (' + cams.length + ')</h2>' +
            '<span class="tiny muted mono">' + links.count + ' enlace' + (links.count === 1 ? '' : 's') + ' · ' + links.totalM.toFixed(0) + ' m</span></div>' +
          '<div class="cam-list">' +
            (cams.length ? cams.map((c, idx) => '' +
              '<div class="cam-item ' + (c.id === ctx.selected ? 'active' : '') + '" data-cam-select="' + c.id + '" title="Clic para editar · clic derecho para opciones">' +
                '<span class="cam-num">' + (idx + 1) + '</span>' +
                '<div class="grow"><b>' + esc(c.label) + '</b>' +
                '<div class="tiny muted">' + esc(c.model || (c.mp + 'MP · ' + c.type)) + ' · ' + c.fov + '° · ' + c.rangeM + ' m</div></div>' +
                '<button type="button" class="icon-btn" data-cam-del="' + c.id + '" title="Eliminar cámara" aria-label="Eliminar ' + esc(c.label) + '">' + SC.ui.icon('x', 14) + '</button>' +
              '</div>').join('')
              : '<div class="empty" style="padding:22px"><div class="small muted">Sin cámaras. Pulsa <b>Cámara</b> (o la tecla C) y luego haz clic en el plano.</div></div>') +
          '</div>' +
          (sel ? camForm(sel, p) : '') +
          (nodeSel
            ? (function () {
                ensureNode(nodeSel);
                const portOpts = nodeSel.type === 'nvr' ? [4, 8, 16, 32] : nodeSel.type === 'switch' ? [8, 16, 24] : [1, 2, 4];
                return '<div class="cam-form" id="nodeForm">' +
                  '<div class="row between"><b class="small">Equipo activo</b>' +
                    '<button type="button" class="icon-btn" data-node-del="' + nodeSel.id + '" title="Eliminar equipo">' + SC.ui.icon('x', 14) + '</button></div>' +
                  '<div class="field"><label>Etiqueta</label><input class="input" data-node-field="label" value="' + esc(nodeSel.label || '') + '"></div>' +
                  '<div class="field"><label>Tipo de equipo</label><select class="select" data-node-field="type">' +
                    [['nvr', 'NVR / Grabador'], ['rack', 'Rack'], ['switch', 'Switch PoE'], ['ap', 'Access point']].map((x) =>
                      '<option value="' + x[0] + '"' + (nodeSel.type === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') +
                  '</select></div>' +
                  (nodeSel.type === 'rack' ? '' :
                    '<div class="field"><label>Puertos PoE</label><select class="select" data-node-field="ports">' +
                      portOpts.map((p) => '<option value="' + p + '"' + (Number(nodeSel.ports) === p ? ' selected' : '') + '>' + p + ' puertos</option>').join('') +
                    '</select></div>') +
                  '<div class="field"><label>Tamaño del equipo (unidades del plano)</label>' +
                    '<div class="row" style="gap:6px">' +
                      '<input class="input" type="number" min="50" max="420" step="2" data-node-field="w" value="' + Math.round(nodeSel.w) + '" title="Ancho">' +
                      '<span class="tiny muted">×</span>' +
                      '<input class="input" type="number" min="34" max="420" step="2" data-node-field="h" value="' + Math.round(nodeSel.h) + '" title="Alto">' +
                    '</div></div>' +
                  '<div class="hint">Arrástralo para moverlo · tira del <b>cuadradito de la esquina</b> para redimensionarlo · los puertos PoE (naranja) y uplink (verde) se dibujan según el equipo. Las rutas de cable pueden terminar aquí.</div>' +
                '</div>';
              })()
            : '') +
        '</aside>' +
      '</div>';
  }

  function camModelOptions(c) {
    const models = (window.SC.data && SC.data.cameras) || [];
    return '<option value="">— Modelo genérico / sin marca —</option>' +
      models.map((m, i) => {
        const val = m.brand + ' ' + m.model;
        return '<option value="' + i + '"' + (c.model === val ? ' selected' : '') + '>' +
          esc(m.brand + ' ' + m.model + ' · ' + m.mp + 'MP ' + m.type + ' · $' + m.price) + '</option>';
      }).join('');
  }

  function camForm(c, p) {
    const s = ensureSurvey(p);
    const hres = calc().hres(c.mp);
    const fov = c.fov || 90;
    const pxm = calc().pxPerMeter(hres, c.rangeM || 8, fov);
    const lvl = calc().level(pxm);
    const cls = lvl.cls === 'ok' ? 'badge-ok' : lvl.cls === 'warn' ? 'badge-warn' : 'badge-bad';
    const det = calc().maxDistance(hres, 25, fov);
    const rec = calc().maxDistance(hres, 125, fov);
    const idn = calc().maxDistance(hres, 250, fov);
    const link = calc().surveyLinks(s).byCam(c.id);
    const dori = [2, 4, 5, 6, 8].indexOf(Number(c.mp)) >= 0 ? Number(c.mp) : 4;
    return '' +
      '<div class="cam-form" id="camForm">' +
        '<div class="row between"><b class="small">' + esc(c.label) + '</b><span class="badge ' + cls + '">' + lvl.label + '</span></div>' +
        '<div class="field"><label>Nombre</label><input class="input" data-cam-field="label" value="' + esc(c.label) + '"></div>' +
        '<div class="field"><label>Marca / modelo</label><select class="select" data-cam-field="modelIdx">' + camModelOptions(c) + '</select></div>' +
        '<div class="grid-2" style="gap:8px">' +
          '<div class="field"><label>Tipo</label><select class="select" data-cam-field="type">' +
            ['domo', 'bala', 'turret', 'ptz', 'fisheye', 'box'].map((t) => '<option' + (c.type === t ? ' selected' : '') + '>' + t + '</option>').join('') +
          '</select></div>' +
          '<div class="field"><label>Resolución</label><select class="select" data-cam-field="mp">' +
            [2, 4, 5, 6, 8].map((m) => '<option value="' + m + '"' + (dori === m ? ' selected' : '') + '>' + m + ' MP</option>').join('') +
          '</select></div>' +
          '<div class="field"><label>FOV (°)</label><input class="input" type="number" min="10" max="180" step="1" data-cam-field="fov" value="' + (c.fov || 90) + '"></div>' +
          '<div class="field"><label>Ángulo (°)</label><input class="input" type="number" min="0" max="360" step="1" data-cam-field="angle" value="' + (c.angle || 0) + '"></div>' +
          '<div class="field"><label>Alcance (m)</label><input class="input" type="number" min="1" max="150" step="0.5" data-cam-field="rangeM" value="' + (c.rangeM || 8) + '"></div>' +
          '<div class="field"><label>Altura (m)</label><input class="input" type="number" min="0.5" max="20" step="0.1" data-cam-field="heightM" value="' + (c.heightM || 3) + '"></div>' +
          '<div class="field"><label>PoE (W)</label><input class="input" type="number" min="0" max="90" step="0.5" data-cam-field="w" value="' + calc().cameraWatts(c) + '"></div>' +
          '<div class="field"><label>Bitrate (Mbps)</label><input class="input" type="number" min="0.5" max="60" step="0.5" data-cam-field="mbps" value="' + calc().cameraBitrate(c) + '"></div>' +
        '</div>' +
        '<div class="cam-stats">' +
          '<div><span>DORI a ' + (c.rangeM || 8) + ' m</span><b>' + Math.round(pxm) + ' px/m</b></div>' +
          '<div class="tiny muted">Detectar ≤ ' + det.toFixed(1) + ' m<br>Reconocer ≤ ' + rec.toFixed(1) + ' m<br>Identificar ≤ ' + idn.toFixed(1) + ' m</div>' +
        '</div>' +
        (link
          ? '<div class="link-box' + (link.over ? ' bad' : '') + '">' +
              '<div class="row between"><b class="small">Enlace de red</b><span class="badge ' + (link.over ? 'badge-bad' : 'badge-ok') + '">' + (link.over ? 'Excede ' + link.limitM + ' m' : 'OK') + '</span></div>' +
              '<div class="tiny muted">Ruta ' + link.routeM.toFixed(1) + ' m + bajada ' + link.heightM.toFixed(1) + ' m + 1,5 m reserva = <b>' + link.totalM.toFixed(1) + ' m</b> (+' + link.slackPct + '% reserva). ' +
                (link.over ? 'Usa fibra + conversor PoE o divide el tramo.' : 'Cable ' + (link.type === 'fibra' ? 'fibra óptica' : 'UTP Cat6')) + '</div>' +
              '<button type="button" class="btn btn-sm" data-cable-type="' + link.id + '" style="margin-top:4px">' + SC.ui.icon('route', 13) + ' ' + (link.type === 'fibra' ? 'Cambiar a UTP Cat6' : 'Cambiar a fibra óptica') + '</button>' +
            '</div>'
          : '<div class="link-box"><div class="row between"><b class="small">Enlace de red</b><span class="badge badge-warn">Sin ruta</span></div>' +
              '<div class="tiny muted">Elige <b>Cableado</b> y dibuja la ruta desde esta cámara hasta el NVR/rack para calcular el largo.</div></div>') +
        '<div class="row" style="gap:6px">' +
          '<button type="button" class="btn btn-sm grow" data-act="cam-dup">Duplicar</button>' +
          '<button type="button" class="btn btn-sm btn-danger grow" data-act="cam-del-sel">Eliminar</button>' +
        '</div>' +
        '<div class="gesture-help">' +
          '<b>Cómo moverla y girar el ángulo</b>' +
          '<ul>' +
            '<li><span>Mover</span><i>Arrastra el círculo en el plano (o usa las flechas del teclado).</i></li>' +
            '<li><span>Girar</span><i>Mantén presionado el <b>tirador ◉</b> naranja y muévelo; o pulsa <kbd>R</kbd>; o escribe los grados en «Ángulo».</i></li>' +
            '<li><span>Editar</span><i>Cambia cualquier campo de arriba; se guarda solo.</i></li>' +
            '<li><span>Más</span><i><b>Clic derecho</b> sobre la cámara: girar ±15°, restablecer a 0°, duplicar, cablear o eliminar.</i></li>' +
          '</ul>' +
        '</div>' +
      '</div>';
  }

  function svgPts(points) {
    return (points || []).map((p) => Number(p.x).toFixed(1) + ',' + Number(p.y).toFixed(1)).join(' ');
  }

  /** Posición de la etiqueta de metros: punto medio del tramo más largo, desplazado. */
  function cableLabelPos(pts) {
    const arr = pts && pts.length ? pts : [{ x: 0, y: 0 }];
    let bi = 0, bl = -1;
    for (let i = 1; i < arr.length; i++) {
      const l = Math.hypot(arr[i].x - arr[i - 1].x, arr[i].y - arr[i - 1].y);
      if (l > bl) { bl = l; bi = i; }
    }
    const a = arr[bi - 1] || arr[0], b = arr[bi] || a;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const ux = bl > 0 ? (b.x - a.x) / bl : 1, uy = bl > 0 ? (b.y - a.y) / bl : 0;
    return { x: Math.round((mx - uy * 12 + 3) * 10) / 10, y: Math.round((my + ux * 12 - 3) * 10) / 10 };
  }

  function cablePoints(cable, cam, node) {
    const pts = ((cable && cable.points) || []).map((p) => ({ x: p.x, y: p.y }));
    if (cam && pts.length) pts[0] = { x: cam.x, y: cam.y };
    if (node && pts.length) pts[pts.length - 1] = { x: node.x, y: node.y };
    return pts;
  }

  function shapeSVG(sh, s) {
    const pts = sh.points || [];
    if (!pts.length) return '';
    if (sh.kind === 'zone') {
      if (pts.length < 3) return '';
      const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
      const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
      return '<g class="shape-g" data-shape="' + sh.id + '">' +
        '<polygon class="shape-zone" points="' + svgPts(pts) + '"/>' +
        (sh.label ? '<text class="shape-label" x="' + cx.toFixed(1) + '" y="' + (cy + 4).toFixed(1) + '" text-anchor="middle">' + esc(sh.label) + '</text>' : '') +
      '</g>';
    }
    if (sh.kind === 'wall') {
      return '<g class="shape-g" data-shape="' + sh.id + '">' +
        '<polyline class="shape-wall-hit" points="' + svgPts(pts) + '"/>' +
        '<polyline class="shape-wall" points="' + svgPts(pts) + '"/>' +
        (sh.label ? '<text class="shape-label" x="' + (pts[0].x + 8) + '" y="' + (pts[0].y - 8) + '">' + esc(sh.label) + '</text>' : '') +
      '</g>';
    }
    if (sh.kind === 'measure') {
      if (pts.length < 2) return '';
      const a = pts[0], b = pts[1];
      const m = calc().polylineM([a, b], s.widthM || 20);
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
      const nx = (-dy / l) * 6, ny = (dx / l) * 6;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      return '<g class="shape-g shape-measure" data-shape="' + sh.id + '">' +
        '<line class="shape-measure-hit" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>' +
        '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>' +
        '<line x1="' + (a.x - nx) + '" y1="' + (a.y - ny) + '" x2="' + (a.x + nx) + '" y2="' + (a.y + ny) + '"/>' +
        '<line x1="' + (b.x - nx) + '" y1="' + (b.y - ny) + '" x2="' + (b.x + nx) + '" y2="' + (b.y + ny) + '"/>' +
        '<text class="cote-label" x="' + mx.toFixed(1) + '" y="' + (my - 8).toFixed(1) + '" text-anchor="middle">' + m.toFixed(2) + ' m</text>' +
      '</g>';
    }
    if (sh.kind === 'note') {
      const txt = sh.label || 'Nota';
      const w = Math.max(46, txt.length * 7.2 + 18);
      return '<g class="shape-g shape-note" data-shape="' + sh.id + '" transform="translate(' + pts[0].x + ',' + pts[0].y + ')">' +
        '<rect x="-8" y="-18" width="' + w + '" height="24" rx="2"/>' +
        '<text x="0" y="-2">' + esc(txt) + '</text></g>';
    }
    return '';
  }

  function draftSVG(p) {
    const d = ctx.draft;
    if (!d) return '';
    const s = ensureSurvey(p);
    const pts = d.points || [];
    const kindCls = d.kind === 'zone' ? ' draft-zone' : d.kind === 'cable' ? ' draft-cable' : '';
    let label = '';
    if (pts.length > 1 && d.kind !== 'zone') {
      label = calc().polylineM(pts, s.widthM || 20).toFixed(2) + ' m';
    }
    const last = pts[pts.length - 1] || { x: 0, y: 0 };
    return '<g class="draft-g">' +
      '<polyline id="draftPoly" class="draft-line' + kindCls + '" points="' + svgPts(pts) + '"/>' +
      pts.map((pt) => '<circle class="draft-pt" cx="' + pt.x + '" cy="' + pt.y + '" r="4"/>').join('') +
      '<text id="draftLabel" class="draft-label" x="' + (last.x + 10) + '" y="' + (last.y - 10) + '">' + esc(label) + '</text>' +
    '</g>';
  }

  function surveySVG(p, opts) {
    const s = ensureSurvey(p);
    const print = !!(opts && opts.print);
    const ppm = 1000 / (s.widthM || 20);
    const cams = s.cameras;
    const nodes = s.nodes;
    const shapes = s.shapes;
    const cables = s.cables;
    const selCam = print ? null : ctx.selected;
    const selNode = print ? null : ctx.selectedNode;

    const grid = '<defs><pattern id="grid1" width="' + ppm.toFixed(2) + '" height="' + ppm.toFixed(2) + '" patternUnits="userSpaceOnUse">' +
        '<path d="M' + ppm.toFixed(2) + ' 0H0v' + ppm.toFixed(2) + '" fill="none" stroke="var(--canvas-grid)" stroke-width="1"/></pattern></defs>' +
      '<rect width="1000" height="700" fill="var(--canvas-bg)"/>' +
      '<rect width="1000" height="700" fill="url(#grid1)"/>';

    const planImg = s.image
      ? '<image class="plan-img" href="' + s.image + '" x="0" y="0" width="1000" height="700" transform="' + planTransform(s) + '" preserveAspectRatio="' + (s.planDoc ? 'xMidYMid meet' : 'xMidYMid slice') + '"/>'
      : '';

    const bg = grid +
      '<rect x="30" y="30" width="940" height="640" fill="none" stroke="var(--canvas-line)" stroke-width="2"/>' +
      (s.image ? '' : '<text x="42" y="52" fill="var(--canvas-text)" font-size="13" font-family="monospace">PLANO ESQUEMÁTICO · ' + (s.widthM || 20) + ' m de ancho</text>') +
      planImg;

    const shapesHTML = shapes.map((sh) => shapeSVG(sh, s)).join('');

    const links = calc().surveyLinks(s);
    const cablesHTML = links.rows.map((row) => {
      const cb = cables.find((x) => x.id === row.id);
      if (!cb) return '';
      const railEnd = cb.nodeId ? (nodes.find((n) => n.id === cb.nodeId) || null) : null;
      const pts = cablePoints(cb, row.cam, railEnd);
      const isSel = !print && row.camId && row.camId === selCam;
      const cls = 'cable cable-' + row.type + (row.over ? ' cable-over' : '') + (isSel ? ' cable-sel' : '');
      const lb = cableLabelPos(pts);
      const last = pts[pts.length - 1];
      return '<g class="cable-g' + (isSel ? ' selected' : '') + '" data-cable-g="' + cb.id + '">' +
        '<polyline class="' + cls + '" points="' + svgPts(pts) + '"/>' +
        '<polyline class="cable-hit" data-cable-hit="' + cb.id + '" points="' + svgPts(pts) + '"/>' +
        '<text class="cable-label' + (row.over ? ' over' : '') + '" x="' + lb.x + '" y="' + lb.y + '">' + row.totalM.toFixed(1) + ' m' + (row.type === 'fibra' ? ' · FO' : '') + '</text>' +
        (last ? '<circle class="cable-end cable-end-' + row.type + (row.over ? ' cable-end-over' : '') + '" cx="' + last.x + '" cy="' + last.y + '" r="4"/>' : '') +
        pts.map((pt, i) => '<circle class="cable-pt cable-pt-' + row.type + (row.over ? ' cable-pt-over' : '') + '" cx="' + pt.x + '" cy="' + pt.y + '" r="3"/>' +
          '<circle class="cable-pt-hit" data-cable-pt="' + cb.id + ':' + i + '" cx="' + pt.x + '" cy="' + pt.y + '" r="10" fill="transparent"/>').join('') +
      '</g>';
    }).join('');

    const nodesHTML = nodes.map((n) => nodeSVG(n, print)).join('');

    const cones = cams.map((c) => {
      const len = Math.max(12, (c.rangeM || 8) * ppm);
      const half = ((c.fov || 90) / 2) * Math.PI / 180;
      const w = Math.min(len * 2.2, len * Math.tan(half));
      const sel = !print && c.id === selCam;
      return '<g class="cam-cone-g' + (sel ? ' selected' : '') + '" data-cam-g="' + c.id + '" transform="translate(' + c.x + ',' + c.y + ') rotate(' + (c.angle || 0) + ')">' +
        (sel ? '<circle class="rot-ring" r="54"/>' : '') +
        '<path class="cone" d="M0,0 L' + len.toFixed(1) + ',' + (-w).toFixed(1) + ' A' + len.toFixed(1) + ',' + len.toFixed(1) + ' 0 0 1 ' + len.toFixed(1) + ',' + w.toFixed(1) + ' Z"/>' +
        '<line class="cone-axis" x1="0" y1="0" x2="' + len.toFixed(1) + '" y2="0"/>' +
        (sel
          ? '<path class="rot-arm" d="M38,0 L52,0"/><circle class="cam-rot" cx="54" cy="0" r="7.5"/><circle class="cam-rot-hit" data-cam-rot="' + c.id + '" cx="54" cy="0" r="17" fill="transparent"/>' +
            '<text class="rot-tag" x="54" y="-24" text-anchor="middle" transform="rotate(' + (-(Number(c.angle) || 0)) + ' 54 -24)">' + Math.round(Number(c.angle) || 0) + '°</text>'
          : '') +
      '</g>';
    }).join('');

    const bodies = cams.map((c, idx) => {
      const sel = !print && c.id === selCam;
      return '<g class="cam-body-g' + (sel ? ' selected' : '') + '" data-cam-body="' + c.id + '" transform="translate(' + c.x + ',' + c.y + ')">' +
          '<circle class="cam-ring" r="15"/>' +
          '<circle class="cam-body" r="9"/>' +
          '<text class="cam-idx" y="3.4" text-anchor="middle">' + (idx + 1) + '</text>' +
          '<circle class="cam-hit" data-cam="' + c.id + '" r="19" fill="transparent"/>' +
        '</g>' +
        '<text class="cam-label" data-cam-label="' + c.id + '" x="' + (c.x + 14) + '" y="' + (c.y - 14) + '" pointer-events="none">' + esc(c.label) + '</text>';
    }).join('');

    return '<svg id="' + (print ? 'printSvg' : 'surveySvg') + '" class="survey-svg' + (print ? ' print-svg' : '') + '" viewBox="' + (print ? '0 0 1000 700' : viewBoxStr()) + '" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">' +
      bg + '<g class="layer-shapes">' + shapesHTML + '</g>' +
      '<g class="layer-cables">' + cablesHTML + '</g>' +
      '<g class="layer-nodes">' + nodesHTML + '</g>' +
      '<g class="layer-cones">' + cones + '</g>' +
      '<g class="layer-cams">' + bodies + '</g>' +
      (print ? '' : draftSVG(p)) + '</svg>';
  }

  /* ---------- Fotos del sitio ---------- */
  let photoUrls = new Map();

  function clearPhotoUrls() {
    photoUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) {} });
    photoUrls = new Map();
  }

  async function hydratePhotos(pid) {
    const imgs = document.querySelectorAll('img[data-photo-slot]');
    for (const img of imgs) {
      const key = img.getAttribute('data-photo-slot');
      if (photoUrls.has(key)) { img.src = photoUrls.get(key); continue; }
      const blob = await SC.files.get(key);
      if (!blob) continue;
      const url = URL.createObjectURL(blob);
      photoUrls.set(key, url);
      img.src = url;
      img.classList.add('ready');
    }
  }

  function fotos(p) {
    const list = p.photos || [];
    const pid = p.id;
    return '' +
      '<div class="card" style="margin-bottom:16px">' +
        '<div class="card-body row between wrap" style="gap:14px">' +
          '<div style="max-width:62ch">' +
            '<b>Fotos del sitio y del levantamiento</b>' +
            '<div class="hint mt-8">Sube fotos del frontis, accesos, salas de rack, cámaras existentes o el croquis en papel. Se optimizan y guardan en tu equipo (no se suben a ningún servidor).</div>' +
          '</div>' +
          '<label class="btn btn-primary" style="cursor:pointer">' + SC.ui.icon('upload', 15) + ' Subir fotos<input type="file" id="photoInput" accept="image/*" multiple class="hidden"></label>' +
        '</div>' +
      '</div>' +
      (list.length
        ? '<div class="photo-grid">' + list.map((ph, idx) => '' +
            '<figure class="photo-card" style="margin:0">' +
              '<div class="photo-frame">' +
                '<img data-photo-slot="photo:' + pid + ':' + ph.id + '" alt="' + esc(ph.caption || ph.name || 'Foto del sitio') + '">' +
                '<span class="photo-idx">FOTO ' + String(idx + 1).padStart(2, '0') + '</span>' +
                '<button type="button" class="photo-open" data-photo-open="' + ph.id + '" title="Ver foto completa" aria-label="Ver foto completa"></button>' +
              '</div>' +
              '<figcaption class="photo-meta">' +
                '<input class="input" data-photo-caption="' + ph.id + '" value="' + esc(ph.caption || '') + '" placeholder="Descripción: frontis, rack, acceso…">' +
                '<div class="photo-actions">' +
                  '<span class="photo-name" title="' + esc(ph.name || '') + '">' + esc(ph.name || 'imagen') + (ph.w ? ' · ' + ph.w + '×' + ph.h : '') + '</span>' +
                  '<button type="button" class="icon-btn" data-photo-del="' + ph.id + '" title="Eliminar foto">' + SC.ui.icon('x', 14) + '</button>' +
                '</div>' +
              '</figcaption>' +
            '</figure>').join('') + '</div>'
        : '<div class="card"><div class="empty">' +
            '<div class="e-icon">' + SC.ui.icon('image', 30) + '</div>' +
            '<h3>Aún no hay fotos del sitio</h3>' +
            '<p class="small">Sube varias fotos a la vez (JPG, PNG o WebP). Sirven de respaldo para el levantamiento y la propuesta.</p>' +
          '</div></div>');
  }

  async function handlePhotos(files, pid) {
    const p = store().getProject(pid);
    if (!p) return;
    p.photos = p.photos || [];
    const arr = Array.from(files || []);
    if (!arr.length) return;
    SC.ui.toast('Optimizando ' + arr.length + ' foto' + (arr.length > 1 ? 's' : '') + '…', '');
    let ok = 0;
    for (const f of arr) {
      if (!/^image\//.test(f.type)) continue;
      try {
        const res = await compressImage(f, 1500, 0.78);
        const id = store().uid('ph');
        const blob = dataUrlToBlob(res.dataUrl);
        const stored = await SC.files.put('photo:' + pid + ':' + id, blob);
        p.photos.push({ id, name: f.name || 'foto.jpg', caption: '', w: res.width, h: res.height });
        ok++;
        if (!stored) console.warn('SystCam: foto guardada solo en memoria');
      } catch (err) {
        console.warn('SystCam foto:', err);
      }
    }
    store().save();
    SC.ui.toast(ok ? ok + ' foto' + (ok > 1 ? 's' : '') + ' agregada' + (ok > 1 ? 's' : '') : 'No se pudieron leer las imágenes', ok ? 'ok' : 'bad');
    SC.app.render();
  }

  async function deletePhoto(photoId) {
    const pid = ctx.id;
    const p = store().getProject(pid);
    if (!p || !p.photos) return;
    p.photos = p.photos.filter((x) => x.id !== photoId);
    const key = 'photo:' + pid + ':' + photoId;
    if (photoUrls.has(key)) { try { URL.revokeObjectURL(photoUrls.get(key)); } catch (e) {} photoUrls.delete(key); }
    await SC.files.del(key);
    store().save();
    SC.app.render();
    SC.ui.toast('Foto eliminada', 'ok');
  }

  const loadPlanPage = (page) => loadPlanPdf(ctx.id, Number(page) || 1);
  const openPlanPdf = () => openPlanPdfModal(ctx.id);
  const openPhoto = (photoId) => openPhotoModal(ctx.id, photoId);

  /* ---------- Cotización ---------- */
  function cotizacion(p, t) {
    const q = p.quote || { items: [], discount: 0, tax: 19 };
    const items = q.items || [];
    const rows = items.map((i, idx) => {
      const sub = (Number(i.qty) || 0) * (Number(i.price) || 0);
      return '<tr>' +
        '<td><input data-item="' + i.id + '" data-field="desc" value="' + esc(i.desc) + '"></td>' +
        '<td class="num" style="width:70px"><input data-item="' + i.id + '" data-field="qty" type="number" min="0" step="1" value="' + i.qty + '"></td>' +
        '<td class="num" style="width:100px"><input data-item="' + i.id + '" data-field="price" type="number" min="0" step="0.5" value="' + i.price + '"></td>' +
        '<td class="num" style="width:100px">' + calc().money(sub) + '</td>' +
        '<td style="width:40px"><button class="icon-btn" data-item-del="' + i.id + '">' + SC.ui.icon('x', 14) + '</button></td>' +
      '</tr>';
    }).join('');

    const cat = store().listCatalog();
    const opts = cat.map((c) => '<option value="' + c.id + '">' + esc(c.desc) + ' — ' + calc().money(c.price) + '</option>').join('');

    return '' +
      '<div class="quote-grid">' +
        '<div class="card"><div class="card-head"><h2>Ítems</h2><span class="badge">' + items.length + '</span></div>' +
          '<div class="card-body tight" style="overflow:auto">' +
            '<table class="table quote-table"><thead><tr><th>Descripción</th><th class="num">Cant.</th><th class="num">P. unit.</th><th class="num">Subtotal</th><th></th></tr></thead>' +
            '<tbody>' + (rows || '<tr><td colspan="5"><div class="empty" style="padding:26px">Sin ítems. Agrega del catálogo o crea uno.</div></td></tr>') + '</tbody></table>' +
          '</div>' +
          '<div class="card-body row wrap" style="border-top:1px solid var(--border);gap:8px">' +
            '<select class="select" id="addItemSelect" style="max-width:320px">' + opts + '</select>' +
            '<button class="btn btn-sm" data-act="add-item">' + SC.ui.icon('plus', 14) + ' Agregar del catálogo</button>' +
            '<button class="btn btn-sm btn-ghost" data-act="add-custom">Ítem libre</button>' +
          '</div>' +
        '</div>' +
        '<div class="col">' +
          '<div class="card"><div class="card-head"><h2>Totales</h2></div><div class="card-body">' +
            '<div class="totals">' +
              '<div class="t-row"><span>Subtotal</span><b>' + calc().money(t.subtotal) + '</b></div>' +
              '<div class="t-row"><span>Descuento %</span><input class="input" style="width:80px;padding:5px 8px;text-align:right" type="number" min="0" max="100" step="0.5" data-quote="discount" value="' + (q.discount || 0) + '"></div>' +
              '<div class="t-row"><span>IVA %</span><input class="input" style="width:80px;padding:5px 8px;text-align:right" type="number" min="0" max="50" step="0.5" data-quote="tax" value="' + (q.tax == null ? 19 : q.tax) + '"></div>' +
              '<div class="t-row"><span>Descuento</span><b>-' + calc().money(t.discount) + '</b></div>' +
              '<div class="t-row"><span>Impuesto</span><b>' + calc().money(t.tax) + '</b></div>' +
              '<div class="t-row t-total"><span>Total</span><b>' + calc().money(t.total) + '</b></div>' +
              '<div class="t-row"><span>Margen bruto</span><b style="color:var(--ok)">' + calc().money(t.margin) + '</b></div>' +
            '</div>' +
            '<button class="btn btn-primary btn-block mt-16" data-act="print-quote">' + SC.ui.icon('printer', 15) + ' Generar PDF de cotización</button>' +
            '<button class="btn btn-block mt-8" data-act="print-dossier">' + SC.ui.icon('file', 15) + ' Dossier completo con plano y fotos</button>' +
          '</div></div>' +
          '<div class="card"><div class="card-head"><h2>Notas de la cotización</h2></div><div class="card-body">' +
            '<textarea class="textarea" data-quote-notes placeholder="Validez, condiciones de pago, garantía…">' + esc(q.notes || '') + '</textarea>' +
          '</div></div>' +
        '</div>' +
      '</div>';
  }

  /* ---------- Checklist ---------- */
  function checklist(p) {
    const list = p.checklist || [];
    const done = list.filter((c) => c.done).length;
    const pct = list.length ? Math.round((done / list.length) * 100) : 0;
    return '' +
      '<div class="card">' +
        '<div class="card-head"><h2>Checklist de instalación</h2><span class="badge ' + (pct === 100 ? 'badge-ok' : 'badge-accent') + '">' + pct + '%</span></div>' +
        '<div class="card-body" style="padding-bottom:0">' +
          '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
          '<div class="row between mt-8"><span class="small muted">' + done + ' de ' + list.length + ' tareas completadas</span>' +
            '<button class="btn btn-sm" data-act="check-reset">Reiniciar</button></div>' +
        '</div>' +
        '<div class="checklist mt-16">' +
          (list.length ? list.map((c) => '' +
            '<label class="check-row ' + (c.done ? 'done' : '') + '">' +
              '<input type="checkbox" data-check="' + c.id + '"' + (c.done ? ' checked' : '') + '>' +
              '<span class="cr-text grow">' + esc(c.text) + '</span>' +
              '<button class="icon-btn" data-check-del="' + c.id + '">' + SC.ui.icon('x', 14) + '</button>' +
            '</label>').join('') : '<div class="empty">Sin tareas. Agrega la primera abajo.</div>') +
        '</div>' +
        '<div class="card-body row" style="border-top:1px solid var(--border);gap:8px">' +
          '<input class="input grow" id="newCheck" placeholder="Nueva tarea…">' +
          '<button class="btn" data-act="check-add">Agregar</button>' +
        '</div>' +
      '</div>';
  }

  /* ---------- Diseño técnico ---------- */
  function diseno(p, t) {
    const s = ensureSurvey(p);
    const cams = s.cameras;
    const d = calc().designSummary(p);
    const empty = (!cams.length)
      ? '<div class="card"><div class="empty"><div class="e-icon">' + SC.ui.icon('chart', 30) + '</div>' +
          '<h3>Sin cámaras todavía</h3><p class="small">Agrega cámaras y traza sus rutas de cableado en el levantamiento para calcular DORI, PoE, ancho de banda, switches, NVR, discos y cableado.</p>' +
          '<a class="btn btn-primary mt-16" href="#/app/project/' + p.id + '/levantamiento">' + SC.ui.icon('camera', 15) + ' Ir al levantamiento</a></div></div>'
      : '';

    const linkRows = d.links.rows.map((r) => {
      const c = r.cam || {};
      return '<tr>' +
        '<td><b>' + esc(r.label) + '</b><div class="tiny muted">' + esc(c.model || (c.mp + 'MP ' + c.type)) + '</div></td>' +
        '<td><span class="badge ' + (r.type === 'fibra' ? 'badge-warn' : 'badge-accent') + '">' + (r.type === 'fibra' ? 'Fibra' : 'UTP Cat6') + '</span></td>' +
        '<td class="num">' + r.routeM.toFixed(1) + ' m</td>' +
        '<td class="num">' + r.heightM.toFixed(1) + ' m</td>' +
        '<td class="num">' + r.slackPct + '%</td>' +
        '<td class="num"><b>' + r.totalM.toFixed(1) + ' m</b></td>' +
        '<td class="num muted">' + r.limitM + ' m</td>' +
        '<td><span class="badge ' + (r.over ? 'badge-bad' : 'badge-ok') + '">' + (r.over ? 'Excede: usar fibra' : 'OK') + '</span></td>' +
      '</tr>';
    }).join('');

    const sw = d.switch;
    const swText = sw
      ? sw.count + ' × Switch PoE ' + sw.ports + ' puertos (' + sw.poePorts + ' PoE c/u, presupuesto ' + sw.budgetW + ' W)'
      : '—';
    const uplinkUse = d.trunkGbps > 0 ? Math.round((d.uplinkMbps / (d.trunkGbps * 1000)) * 100) : 0;

    const camRows = cams.map((c) => {
      const link = d.links.byCam(c.id);
      const bitrate = calc().cameraBitrate(c);
      const watts = calc().cameraWatts(c);
      return '<tr>' +
        '<td><b>' + esc(c.label) + '</b><div class="tiny muted">' + esc(c.model || (c.type + ' ' + c.mp + 'MP')) + '</div></td>' +
        '<td class="num">' + c.mp + ' MP</td>' +
        '<td class="num">' + bitrate + ' Mbps</td>' +
        '<td class="num">' + watts + ' W</td>' +
        '<td class="num">' + (link ? link.totalM.toFixed(1) + ' m' : '<span class="muted">sin ruta</span>') + '</td>' +
        '<td>' + (link
          ? '<span class="badge ' + (link.over ? 'badge-bad' : 'badge-ok') + '">' + (link.over ? 'Excede ' + link.limitM + ' m' : 'OK') + '</span>'
          : '<span class="badge badge-warn">Trazar</span>') + '</td>' +
      '</tr>';
    }).join('');

    const doriRows = cams.map((c) => {
      const info = d.dori.find((x) => x.id === c.id) || {};
      const pxm = info.pxm || calc().pxPerMeter(calc().hres(c.mp), c.rangeM || 8, c.fov || 90);
      const lvl = calc().level(pxm);
      const cls = lvl.cls === 'ok' ? 'badge-ok' : lvl.cls === 'warn' ? 'badge-warn' : 'badge-bad';
      return '<tr>' +
        '<td><b>' + esc(c.label) + '</b></td><td>' + c.type + '</td><td class="num">' + c.mp + ' MP</td>' +
        '<td class="num">' + c.fov + '°</td><td class="num">' + (c.rangeM || 8) + ' m</td>' +
        '<td class="num"><b>' + Math.round(pxm) + '</b></td>' +
        '<td><span class="badge ' + cls + '">' + lvl.label + '</span></td>' +
        '<td class="num">' + (info.detect || 0).toFixed(1) + ' m</td>' +
        '<td class="num">' + (info.observe || 0).toFixed(1) + ' m</td>' +
        '<td class="num">' + (info.recognize || 0).toFixed(1) + ' m</td>' +
        '<td class="num">' + (info.identify || 0).toFixed(1) + ' m</td>' +
      '</tr>';
    }).join('');

    return empty + (cams.length ? '' +
      '<div class="design-actions">' +
        '<div><b>Ingeniería del proyecto</b><div class="hint">Enlaces, PoE, switching, almacenamiento y DORI calculados con los datos del levantamiento.</div></div>' +
        '<div class="row wrap" style="gap:8px">' +
          '<a class="btn btn-sm" href="#/app/project/' + p.id + '/levantamiento">' + SC.ui.icon('route', 14) + ' Editar levantamiento</a>' +
          '<button type="button" class="btn btn-sm" data-act="print-dossier">' + SC.ui.icon('file', 14) + ' Dossier PDF completo</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="design-to-quote">' + SC.ui.icon('card', 14) + ' Pasar diseño a cotización</button>' +
        '</div>' +
      '</div>' +
      '<div class="design-stats">' +
        '<div class="stat"><span>Cámaras / caudal</span><b>' + d.cams + ' · ' + d.bwMbps + ' Mbps</b><small>video H.265 estimado</small></div>' +
        '<div class="stat"><span>Almacenamiento</span><b>' + d.tb.toFixed(1) + ' TB</b><small>' + d.days + ' días · ' + d.hours + ' h/día</small></div>' +
        '<div class="stat"><span>Presupuesto PoE</span><b>' + d.poeW + ' W</b><small>con 25% holgura: ' + d.needW.toFixed(0) + ' W</small></div>' +
        '<div class="stat"><span>Cableado</span><b>' + d.totalDistanceM.toFixed(1) + ' m</b><small>' + (d.missingLinks ? d.missingLinks + ' cámara(s) sin ruta' : 'todas las cámaras con ruta') + '</small></div>' +
      '</div>' +

      '<div class="card"><div class="card-head"><h2>Enlaces y cableado</h2>' +
        '<div class="row" style="gap:6px"><span class="badge badge-accent">' + d.links.count + ' enlace' + (d.links.count === 1 ? '' : 's') + '</span>' +
        '<span class="badge">' + d.links.totalM.toFixed(1) + ' m</span></div></div>' +
        '<div class="card-body tight table-scroll"><table class="table">' +
          '<thead><tr><th>Cámara</th><th>Medio</th><th class="num">Ruta en plano</th><th class="num">Bajada</th><th class="num">Holgura</th><th class="num">Total enlace</th><th class="num">Límite</th><th>Estado</th></tr></thead>' +
          '<tbody>' + (linkRows || '<tr><td colspan="8"><div class="empty" style="padding:26px">Sin rutas de cable trazadas. En el levantamiento elige <b>Cableado</b>, haz clic en una cámara y dibuja la ruta hasta el NVR/rack.</div></td></tr>') + '</tbody>' +
        '</table></div>' +
        '<div class="card-body design-notes">' +
          '<p class="hint">Total = (ruta en plano + bajada de la cámara + 1,5 m de reserva en rack) × (1 + holgura %). Límite de 90 m para UTP Cat6 en enlace permanente PoE (100 m incluyendo patch cords). Sobre 90 m: fibra óptica + conversor/media converter PoE o switch remoto.</p>' +
          '<div class="row wrap" style="gap:8px">' +
            '<span class="badge">UTP Cat6: ' + d.links.utpM.toFixed(1) + ' m · ' + d.links.boxes305 + ' caja(s) de 305 m</span>' +
            '<span class="badge badge-warn">Fibra: ' + d.links.fibraM.toFixed(1) + ' m</span>' +
            (d.links.overCount ? '<span class="badge badge-bad">' + d.links.overCount + ' enlace(s) exceden el límite</span>' : '') +
          '</div>' +
          (d.links.missing.length ? '<p class="hint">Sin ruta trazada: ' + esc(d.links.missing.map((c) => c.label).join(', ')) + '.</p>' : '') +
        '</div>' +
      '</div>' +

      '<div class="card mt-24"><div class="card-head"><h2>Presupuesto PoE, switching y ancho de banda</h2><span class="badge badge-accent">Enlaces de red</span></div>' +
        '<div class="card-body">' +
          '<div class="kv-grid">' +
            '<div class="kv"><span>Caudal de video (cámaras)</span><b>' + d.bwMbps + ' Mbps</b></div>' +
            '<div class="kv"><span>Uplink con overhead (+15%)</span><b>' + d.uplinkMbps.toFixed(1) + ' Mbps</b></div>' +
            '<div class="kv"><span>Troncal recomendada</span><b>' + d.trunkGbps + ' × 1 GbE</b><i class="tiny muted">uso estimado ' + uplinkUse + '%</i></div>' +
            '<div class="kv"><span>Consumo PoE de cámaras</span><b>' + d.poeW + ' W</b></div>' +
            '<div class="kv"><span>Presupuesto con holgura 25%</span><b>' + d.needW.toFixed(0) + ' W</b></div>' +
            '<div class="kv"><span>Switches PoE recomendados</span><b>' + swText + '</b></div>' +
            '<div class="kv"><span>Grabación (NVR)</span><b>' + (d.nvrChannels ? 'NVR ' + d.nvrChannels + ' canales' : '—') + '</b></div>' +
            '<div class="kv"><span>Puertos de acceso</span><b>' + d.cams + ' PoE</b><i class="tiny muted">' + (sw ? sw.portsTotal - d.cams + ' libres para uplinks / futuras cámaras' : '') + '</i></div>' +
          '</div>' +
        '</div>' +
        '<div class="card-body tight table-scroll" style="border-top:1px solid var(--border)"><table class="table">' +
          '<thead><tr><th>Cámara</th><th class="num">Resolución</th><th class="num">Caudal</th><th class="num">PoE</th><th class="num">Enlace</th><th>Estado</th></tr></thead>' +
          '<tbody>' + camRows + '</tbody>' +
        '</table></div>' +
        '<div class="card-body design-notes"><p class="hint">Cada cámara se conecta a un puerto PoE (802.3af/at según modelo). El uplink al NVR debe soportar la suma de caudales con 15% de overhead; se recomienda dejar al menos 20% de puertos libres.</p></div>' +
      '</div>' +

      '<div class="card mt-24"><div class="card-head"><h2>Almacenamiento y grabación</h2>' +
        '<div class="row" style="gap:8px"><span class="scale-field"><span class="tiny muted">Días</span>' +
          '<input class="input input-sm" type="number" min="1" max="365" step="1" data-survey-num="days" value="' + d.days + '"></span>' +
          '<span class="scale-field"><span class="tiny muted">Horas/día</span>' +
          '<input class="input input-sm" type="number" min="1" max="24" step="1" data-survey-num="hours" value="' + d.hours + '"></span></div></div>' +
        '<div class="card-body">' +
          '<div class="kv-grid">' +
            '<div class="kv"><span>Almacenamiento requerido</span><b>' + d.tb.toFixed(2) + ' TB</b><i class="tiny muted">' + d.cams + ' cámaras · ' + d.days + ' días · ' + d.hours + ' h/día</i></div>' +
            '<div class="kv"><span>Discos sugeridos</span><b>' + d.hddCount + ' × 8 TB</b><i class="tiny muted">vigilancia 24/7, ~90% utilizable</i></div>' +
            '<div class="kv"><span>NVR mínimo</span><b>' + (d.nvrChannels ? d.nvrChannels + ' canales' : '—') + '</b><i class="tiny muted">' + (d.nvrChannels ? d.cams + ' cámaras conectadas' : 'sin cámaras') + '</i></div>' +
            '<div class="kv"><span>Fórmula</span><b>H.265 + 10%</b><i class="tiny muted">TB = n × Mbps × 3600 × h × días ÷ 8 ÷ 10⁶ × 1,1</i></div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card mt-24"><div class="card-head"><h2>DORI por cámara</h2><span class="badge badge-accent">EN 62676-4</span></div>' +
        '<div class="card-body tight table-scroll"><table class="table">' +
          '<thead><tr><th>Cámara</th><th>Tipo</th><th class="num">Res.</th><th class="num">FOV</th><th class="num">Alcance</th><th class="num">px/m</th><th>Nivel</th><th class="num">Detectar</th><th class="num">Observar</th><th class="num">Reconocer</th><th class="num">Identificar</th></tr></thead>' +
          '<tbody>' + doriRows + '</tbody>' +
        '</table></div>' +
        '<div class="card-body design-notes"><p class="hint">Distancias máximas teóricas para cada criterio DORI con la resolución y FOV configuradas. La columna px/m corresponde al alcance ingresado en el levantamiento.</p></div>' +
      '</div>' +

      '<div class="card mt-24"><div class="card-head"><h2>Referencia DORI</h2></div><div class="card-body tight table-scroll">' +
        '<table class="table"><thead><tr><th>Criterio</th><th class="num">px/m</th><th>Para qué sirve</th></tr></thead><tbody>' +
          calc().DORI.map((x) => '<tr><td><b>' + x.label + '</b></td><td class="num">' + x.pxm + '</td><td class="muted">' + x.desc + '</td></tr>').join('') +
        '</tbody></table>' +
        '<p class="hint" style="padding:14px 18px">Para identificar una cara se requieren ~250 px/m sobre el sujeto; reconocer a un conocido ~125 px/m; observar ~62,5 px/m; detectar presencia ~25 px/m.</p>' +
      '</div></div>' +
      (p.aiNotes ? '<div class="card mt-24"><div class="card-head"><h2>Notas del asistente</h2></div><div class="card-body small" style="white-space:pre-wrap">' + esc(p.aiNotes) + '</div></div>' : '')
      : '');
  }

  /** Genera (o reemplaza) ítems de cotización a partir del diseño técnico. */
  function designToQuote(p) {
    ensureSurvey(p);
    const d = calc().designSummary(p);
    if (!d.cams) { SC.ui.toast('Agrega cámaras en el levantamiento primero.', 'bad'); return 0; }
    p.quote = p.quote || { items: [], discount: 0, tax: 19, notes: '' };
    p.quote.items = (p.quote.items || []).filter((i) => !i.autoDesign);
    const add = (desc, qty, price, cost) => {
      if (!qty || qty <= 0) return;
      p.quote.items.push({ id: store().uid('qi'), desc, qty, price, cost, autoDesign: true });
    };

    // Cámaras agrupadas por modelo
    const groups = new Map();
    p.survey.cameras.forEach((c) => {
      const key = c.model || (c.mp + ' MP ' + c.type + ' PoE');
      const cur = groups.get(key) || { qty: 0, c };
      cur.qty++; groups.set(key, cur);
    });
    const genericPrice = { 2: 85, 4: 120, 5: 140, 6: 155, 8: 195 };
    groups.forEach((g, key) => {
      const c = g.c;
      let price = c.refPrice ? Math.max(1, Math.round(c.refPrice * 1.25)) : (genericPrice[c.mp] || 115);
      if (!c.refPrice && c.type === 'ptz') price += 240;
      if (!c.refPrice && c.type === 'fisheye') price += 80;
      const cost = c.refPrice || Math.round(price * 0.6);
      add('Cámara ' + key + ' (PoE, ' + c.mp + 'MP)', g.qty, price, cost);
    });

    if (d.links.boxes305) add('Cable UTP Cat6 exterior/intemperie (caja 305 m)', d.links.boxes305, 115, 70);
    if (d.links.fibraM > 0) add('Fibra óptica exterior (por metro) + conectores', Math.ceil(d.links.fibraM), 1.8, 1.0);
    if (d.links.overCount) add('Conversor media / PoE extender para enlace > 90 m', d.links.overCount, 95, 55);
    if (d.switch) {
      const swPrice = { 8: 125, 16: 240, 24: 390 }[d.switch.ports] || 240;
      add('Switch PoE ' + d.switch.ports + ' puertos (' + d.switch.poePorts + ' PoE, ' + d.switch.budgetW + ' W)', d.switch.count, swPrice, Math.round(swPrice * 0.6));
    }
    if (d.nvrChannels) {
      const nvrPrice = { 4: 190, 8: 270, 16: 430, 32: 880, 64: 1650 }[d.nvrChannels] || 430;
      add('NVR ' + d.nvrChannels + ' canales (sin disco)', 1, nvrPrice, Math.round(nvrPrice * 0.62));
    }
    if (d.hddCount) add('Disco duro 8 TB para vigilancia 24/7', d.hddCount, 195, 135);
    add('Configuración, direccionamiento IP y puesta en marcha', 1, 180, 0);

    store().save();
    return p.quote.items.filter((i) => i.autoDesign).length;
  }

  /* ---------- PDF ---------- */
  function printQuote(id) {
    const p = store().getProject(id);
    if (!p) return;
    const t = calc().projectTotals(p);
    const s = store().getSettings();
    const acc = store().getAccount() || {};
    const client = store().listClients().find((c) => c.id === p.clientId);
    const date = new Date().toLocaleDateString('es-CL', { day: '2-digit', month: 'long', year: 'numeric' });

    const rows = (p.quote.items || []).map((i, n) => '<tr><td>' + (n + 1) + '</td><td>' + esc(i.desc) + '</td>' +
      '<td class="p-right">' + i.qty + '</td><td class="p-right">' + calc().money(i.price) + '</td>' +
      '<td class="p-right">' + calc().money(i.qty * i.price) + '</td></tr>').join('');

    const html = '' +
      '<div class="p-head"><div>' +
        (s.logo ? '<img src="' + s.logo + '" style="max-height:52px;margin-bottom:8px">' : '') +
        '<h1>' + esc(s.company || acc.company || 'SystCam') + '</h1>' +
        '<div>' + esc(s.phone || '') + ' ' + esc(s.email || '') + '</div>' +
      '</div><div class="p-right"><b>COTIZACIÓN</b><div>' + date + '</div><div>N° ' + p.id.slice(-6).toUpperCase() + '</div></div></div>' +
      '<div style="display:flex;gap:30px;margin-bottom:14px">' +
        '<div><b>Cliente</b><div>' + esc(client ? client.name : '—') + '</div><div>' + esc(client ? client.contact : '') + '</div><div>' + esc(client ? client.phone : '') + '</div></div>' +
        '<div><b>Proyecto</b><div>' + esc(p.name) + '</div><div>' + esc(p.address || '') + '</div></div>' +
      '</div>' +
      '<table><thead><tr><th>#</th><th>Descripción</th><th class="p-right">Cant.</th><th class="p-right">P. unit.</th><th class="p-right">Total</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="p-totals">' +
        '<div><span>Subtotal</span><span>' + calc().money(t.subtotal) + '</span></div>' +
        '<div><span>Descuento (' + t.discPct + '%)</span><span>-' + calc().money(t.discount) + '</span></div>' +
        '<div><span>IVA (' + t.taxPct + '%)</span><span>' + calc().money(t.tax) + '</span></div>' +
        '<div class="grand"><span>TOTAL</span><span>' + calc().money(t.total) + '</span></div>' +
      '</div>' +
      '<div class="p-note">' + esc(p.quote.notes || 'Precios en USD referenciales. Validez de la oferta: 15 días. Equipos sujetos a disponibilidad.') + '</div>' +
      '<div class="p-sign"><div>Firma vendedor</div><div>Firma cliente</div></div>';

    const area = document.getElementById('print-area');
    area.innerHTML = html;
    window.print();
  }

  /* ---------- Dossier técnico completo (PDF) ---------- */
  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  function decodeImage(src) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve();
      im.onerror = () => resolve();
      im.src = src;
    });
  }

  async function printDossier(id) {
    const p = store().getProject(id);
    if (!p) return;
    const s = ensureSurvey(p);
    const t = calc().projectTotals(p);
    const d = calc().designSummary(p);
    const links = calc().surveyLinks(s);
    const acc = store().getAccount() || {};
    const settings = store().getSettings();
    const client = store().listClients().find((c) => c.id === p.clientId);
    const date = new Date().toLocaleDateString('es-CL', { day: '2-digit', month: 'long', year: 'numeric' });
    const money = (v) => calc().money(v);

    SC.ui.toast('Preparando dossier con plano y fotos…', '');

    const photos = [];
    for (const ph of (p.photos || [])) {
      try {
        const blob = await SC.files.get('photo:' + p.id + ':' + ph.id);
        if (!blob) continue;
        photos.push({ data: await blobToDataUrl(blob), caption: ph.caption || ph.name || 'Foto del sitio' });
      } catch (err) { /* foto no disponible */ }
    }
    await Promise.all(photos.map((ph) => decodeImage(ph.data)));

    const camRows = s.cameras.map((c, i) => {
      const lk = links.byCam(c.id);
      const medium = lk ? (lk.type === 'fibra' ? 'Fibra óptica' : 'UTP Cat6') : '—';
      const status = lk ? (lk.over ? 'Excede límite' : 'OK') : 'Sin ruta';
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td><b>' + esc(c.label) + '</b><div class="p-tiny">' + esc(c.model || (c.brand || '') || 'Genérica') + '</div></td>' +
        '<td>' + esc(c.type) + '</td>' +
        '<td class="p-right">' + c.mp + ' MP</td>' +
        '<td class="p-right">' + (c.fov || 90) + '°</td>' +
        '<td class="p-right">' + Math.round(Number(c.angle) || 0) + '°</td>' +
        '<td class="p-right">' + (c.rangeM || 8) + ' m</td>' +
        '<td class="p-right">' + (c.heightM || 3) + ' m</td>' +
        '<td class="p-right">' + calc().cameraWatts(c) + ' W</td>' +
        '<td class="p-right">' + calc().cameraBitrate(c) + ' Mbps</td>' +
        '<td>' + medium + '</td>' +
        '<td class="p-right">' + (lk ? lk.totalM.toFixed(1) + ' m' : '—') + '</td>' +
        '<td class="' + (lk && lk.over ? 'p-bad' : '') + '">' + status + '</td>' +
      '</tr>';
    }).join('');

    const cableRows = links.rows.map((r) => '<tr>' +
      '<td>' + esc(r.label) + '</td>' +
      '<td>' + (r.type === 'fibra' ? 'Fibra óptica' : 'UTP Cat6') + '</td>' +
      '<td class="p-right">' + r.routeM.toFixed(1) + ' m</td>' +
      '<td class="p-right">' + r.heightM.toFixed(1) + ' m</td>' +
      '<td class="p-right">1,5 m</td>' +
      '<td class="p-right">' + r.slackPct + '%</td>' +
      '<td class="p-right"><b>' + r.totalM.toFixed(1) + ' m</b></td>' +
      '<td class="p-right">' + r.limitM + ' m</td>' +
      '<td class="' + (r.over ? 'p-bad' : '') + '">' + (r.over ? 'Excede: usar fibra' : 'OK') + '</td>' +
    '</tr>').join('');

    const nodeRows = s.nodes.map((n) => {
      ensureNode(n);
      const ports = nodePorts(n);
      const by = {};
      ports.forEach((pt) => { by[pt.kind] = (by[pt.kind] || 0) + 1; });
      const portTxt = [
        by.poe ? by.poe + ' PoE' : '',
        by.patch ? by.patch + ' patch panel' : '',
        by.uplink ? by.uplink + ' uplink' : '',
        by.power ? by.power + ' alimentación' : ''
      ].filter(Boolean).join(' + ') || '—';
      return '<tr><td><b>' + esc(n.label) + '</b></td><td>' + (NODE_TYPES[n.type] ? NODE_TYPES[n.type].label : n.type) + '</td>' +
        '<td>' + portTxt + '</td><td class="p-right">' + Math.round(n.w) + ' × ' + Math.round(n.h) + ' u</td>' +
        '<td class="p-right">' + Math.round(n.x) + ', ' + Math.round(n.y) + '</td></tr>';
    }).join('');

    const shapeRows = s.shapes.map((sh) => {
      const names = { wall: 'Muro', zone: 'Zona', note: 'Nota', measure: 'Cota' };
      let detail = '';
      if (sh.kind === 'measure' && sh.points && sh.points.length >= 2) detail = calc().polylineM(sh.points.slice(0, 2), s.widthM || 20).toFixed(2) + ' m';
      else if (sh.kind === 'wall' || sh.kind === 'zone') detail = (sh.points || []).length + ' vértices';
      else detail = sh.label || '—';
      return '<tr><td>' + (names[sh.kind] || sh.kind) + '</td><td>' + esc(sh.label || '—') + '</td><td>' + esc(detail) + '</td></tr>';
    }).join('');

    const quoteRows = ((p.quote && p.quote.items) || []).map((i, n) => '<tr><td>' + (n + 1) + '</td><td>' + esc(i.desc) + '</td>' +
      '<td class="p-right">' + i.qty + '</td><td class="p-right">' + money(i.price) + '</td><td class="p-right">' + money(i.qty * i.price) + '</td></tr>').join('');

    const checkRows = (p.checklist || []).map((c) => '<tr><td class="p-check">' + (c.done ? '✓' : '—') + '</td><td class="' + (c.done ? 'p-ok' : '') + '">' + esc(c.text) + '</td></tr>').join('');
    const doneChk = (p.checklist || []).filter((c) => c.done).length;
    const chkPct = (p.checklist || []).length ? Math.round(doneChk / p.checklist.length * 100) : 0;

    const doriRows = s.cameras.map((c) => {
      const info = d.dori.find((x) => x.id === c.id) || {};
      const pxm = info.pxm || calc().pxPerMeter(calc().hres(c.mp), c.rangeM || 8, c.fov || 90);
      const lvl = calc().level(pxm);
      return '<tr><td><b>' + esc(c.label) + '</b></td><td>' + esc(c.type) + '</td><td class="p-right">' + c.mp + ' MP</td>' +
        '<td class="p-right">' + (c.fov || 90) + '°</td><td class="p-right">' + (c.rangeM || 8) + ' m</td><td class="p-right"><b>' + Math.round(pxm) + '</b></td>' +
        '<td>' + lvl.label + '</td><td class="p-right">' + (info.detect || 0).toFixed(1) + ' m</td><td class="p-right">' + (info.observe || 0).toFixed(1) + ' m</td>' +
        '<td class="p-right">' + (info.recognize || 0).toFixed(1) + ' m</td><td class="p-right">' + (info.identify || 0).toFixed(1) + ' m</td></tr>';
    }).join('');

    const sw = d.switch;
    const planSVG = surveySVG(p, { print: true });
    const scaleTxt = 'Escala: 1000 u = ' + (s.widthM || 20) + ' m · ' + Math.round((s.widthM || 20) * 0.7) + ' × ' + (s.widthM || 20) + ' m';

    const html = '' +
      '<div class="p-dossier">' +
        '<div class="p-head">' +
          '<div>' + (settings.logo ? '<img src="' + settings.logo + '" style="max-height:46px;margin-bottom:6px">' : '') +
            '<h1>' + esc(settings.company || acc.company || 'SystCam') + '</h1>' +
            '<div class="p-tiny">' + esc(settings.phone || '') + ' · ' + esc(settings.email || '') + '</div></div>' +
          '<div class="p-right"><b>DOSSIER TÉCNICO</b><div>' + date + '</div><div>Proyecto N° ' + p.id.slice(-6).toUpperCase() + '</div></div>' +
        '</div>' +

        '<div class="p-section"><h2>1. Datos del proyecto</h2><div class="p-kv2">' +
          '<div><span>Proyecto</span><b>' + esc(p.name) + '</b></div>' +
          '<div><span>Cliente</span><b>' + esc(client ? client.name : 'Sin cliente') + '</b></div>' +
          '<div><span>Contacto</span><b>' + esc(client ? (client.contact || '—') : '—') + '</b></div>' +
          '<div><span>Teléfono / email</span><b>' + esc(client ? (client.phone || '') + ' ' + (client.email || '') : '—') + '</b></div>' +
          '<div><span>Dirección</span><b>' + esc(p.address || '—') + '</b></div>' +
          '<div><span>Tipo / estado</span><b>' + String(p.type || '').toUpperCase() + ' · ' + esc(SC.ui.statusLabel(p.status)) + '</b></div>' +
          '<div><span>Cámaras / equipos</span><b>' + s.cameras.length + ' cámaras · ' + s.nodes.length + ' equipos</b></div>' +
          '<div><span>Enlaces / cable total</span><b>' + links.count + ' enlaces · ' + links.totalM.toFixed(1) + ' m</b></div>' +
        '</div>' +
        (p.notes ? '<p class="p-note"><b>Notas del proyecto:</b> ' + esc(p.notes) + '</p>' : '') +
        '</div>' +

        '<div class="p-section p-break"><h2>2. Plano de levantamiento</h2>' +
          '<div class="p-plan">' + planSVG + '</div>' +
          '<div class="p-plan-foot"><span>' + scaleTxt + '</span><span class="p-legend">' +
            '<i style="background:#c2410c"></i>UTP Cat6 · <i style="background:#a57c00"></i>Fibra · <i style="background:#b91c1c"></i>Excede límite · ' +
            '<i style="background:#f26a1b"></i>Puerto PoE · <i style="background:#2f8f6d"></i>Uplink</span></div>' +
          (s.image ? '' : '<p class="p-note">El proyecto no tiene imagen de plano cargada; se muestra la grilla esquemática con la escala configurada.</p>') +
        '</div>' +

        '<div class="p-section"><h2>3. Cámaras y enlaces</h2>' +
          (camRows ? '<table><thead><tr><th>#</th><th>Cámara / modelo</th><th>Tipo</th><th class="p-right">Res.</th><th class="p-right">FOV</th><th class="p-right">Ángulo</th><th class="p-right">Alcance</th><th class="p-right">Altura</th><th class="p-right">PoE</th><th class="p-right">Bitrate</th><th>Medio</th><th class="p-right">Enlace</th><th>Estado</th></tr></thead><tbody>' + camRows + '</tbody></table>' : '<p class="p-note">Sin cámaras registradas.</p>') +
        '</div>' +

        '<div class="p-section"><h2>4. Cableado y rutas</h2>' +
          (cableRows ? '<table><thead><tr><th>Cámara</th><th>Medio</th><th class="p-right">Ruta</th><th class="p-right">Bajada</th><th class="p-right">Reserva</th><th class="p-right">Holgura</th><th class="p-right">Total</th><th class="p-right">Límite</th><th>Estado</th></tr></thead><tbody>' + cableRows + '</tbody></table>' : '<p class="p-note">Sin rutas de cable trazadas.</p>') +
          '<p class="p-note">Total = (ruta en plano + bajada + 1,5 m de reserva) × (1 + holgura). Límite UTP Cat6: 90 m de enlace permanente. Sobre 90 m se recomienda fibra óptica + conversor PoE.</p>' +
        '</div>' +

        '<div class="p-section"><h2>5. Equipos activos y puertos</h2>' +
          (nodeRows ? '<table><thead><tr><th>Equipo</th><th>Tipo</th><th>Puertos</th><th class="p-right">Tamaño</th><th class="p-right">Posición</th></tr></thead><tbody>' + nodeRows + '</tbody></table>' : '<p class="p-note">Sin equipos activos (NVR, rack, switch o AP) en el plano.</p>') +
        '</div>' +

        (shapeRows ? '<div class="p-section"><h2>6. Zonas, muros, notas y cotas del plano</h2><table><thead><tr><th>Tipo</th><th>Etiqueta</th><th>Detalle</th></tr></thead><tbody>' + shapeRows + '</tbody></table></div>' : '') +

        '<div class="p-section"><h2>7. Ingeniería: PoE, switching y almacenamiento</h2><div class="p-kv2">' +
          '<div><span>Caudal de video</span><b>' + d.bwMbps + ' Mbps</b></div>' +
          '<div><span>Uplink con overhead (+15%)</span><b>' + d.uplinkMbps.toFixed(1) + ' Mbps</b></div>' +
          '<div><span>Troncal recomendada</span><b>' + d.trunkGbps + ' × 1 GbE</b></div>' +
          '<div><span>Consumo PoE</span><b>' + d.poeW + ' W</b></div>' +
          '<div><span>Presupuesto con holgura 25%</span><b>' + d.needW.toFixed(0) + ' W</b></div>' +
          '<div><span>Switches PoE</span><b>' + (sw ? sw.count + ' × ' + sw.ports + ' puertos (' + sw.budgetW + ' W)' : '—') + '</b></div>' +
          '<div><span>Grabación</span><b>' + (d.nvrChannels ? 'NVR ' + d.nvrChannels + ' canales' : '—') + '</b></div>' +
          '<div><span>Almacenamiento</span><b>' + d.tb.toFixed(2) + ' TB · ' + d.hddCount + ' × 8 TB</b></div>' +
          '<div><span>Retención</span><b>' + d.days + ' días · ' + d.hours + ' h/día</b></div>' +
          '<div><span>Cable UTP / fibra</span><b>' + links.utpM.toFixed(1) + ' m · ' + links.boxes305 + ' caja(s) / ' + links.fibraM.toFixed(1) + ' m</b></div>' +
        '</div><p class="p-note">TB = n × Mbps × 3600 × horas × días ÷ 8 ÷ 10⁶ × 1,10 (H.265). Discos de 8 TB con ~90% utilizable. Uplink +15%; presupuesto PoE +25%.</p></div>' +

        '<div class="p-section"><h2>8. DORI por cámara (EN 62676-4)</h2>' +
          (doriRows ? '<table><thead><tr><th>Cámara</th><th>Tipo</th><th class="p-right">Res.</th><th class="p-right">FOV</th><th class="p-right">Alcance</th><th class="p-right">px/m</th><th>Nivel</th><th class="p-right">Detectar</th><th class="p-right">Observar</th><th class="p-right">Reconocer</th><th class="p-right">Identificar</th></tr></thead><tbody>' + doriRows + '</tbody></table>' : '<p class="p-note">Sin cámaras para calcular DORI.</p>') +
        '</div>' +

        '<div class="p-section p-break"><h2>9. Cotización</h2>' +
          '<table><thead><tr><th>#</th><th>Descripción</th><th class="p-right">Cant.</th><th class="p-right">P. unit.</th><th class="p-right">Total</th></tr></thead><tbody>' +
          (quoteRows || '<tr><td colspan="5">Sin ítems en la cotización.</td></tr>') + '</tbody></table>' +
          '<div class="p-totals">' +
            '<div><span>Subtotal</span><span>' + money(t.subtotal) + '</span></div>' +
            '<div><span>Descuento (' + t.discPct + '%)</span><span>-' + money(t.discount) + '</span></div>' +
            '<div><span>IVA (' + t.taxPct + '%)</span><span>' + money(t.tax) + '</span></div>' +
            '<div class="grand"><span>TOTAL</span><span>' + money(t.total) + '</span></div>' +
          '</div>' +
          '<p class="p-note">' + esc((p.quote && p.quote.notes) || 'Precios en USD referenciales. Validez de la oferta: 15 días. Equipos sujetos a disponibilidad.') + '</p>' +
          '<div class="p-sign"><div>Firma vendedor</div><div>Firma cliente</div></div>' +
        '</div>' +

        '<div class="p-section"><h2>10. Checklist de instalación · ' + chkPct + '%</h2>' +
          (checkRows ? '<table><thead><tr><th>OK</th><th>Tarea</th></tr></thead><tbody>' + checkRows + '</tbody></table>' : '<p class="p-note">Sin tareas registradas.</p>') +
        '</div>' +

        (photos.length ? '<div class="p-section p-break"><h2>11. Registro fotográfico</h2><div class="p-photos">' +
          photos.map((ph) => '<figure><img src="' + ph.data + '" alt="' + esc(ph.caption) + '"><figcaption>' + esc(ph.caption) + '</figcaption></figure>').join('') +
          '</div></div>' : '') +

        (p.aiNotes ? '<div class="p-section"><h2>Notas del asistente</h2><p class="p-note" style="white-space:pre-wrap">' + esc(p.aiNotes) + '</p></div>' : '') +

        '<div class="p-foot">Documento generado por SystCam · ' + date + ' · ' + esc(settings.company || acc.company || '') + '</div>' +
      '</div>';

    const area = document.getElementById('print-area');
    area.innerHTML = html;
    setTimeout(() => window.print(), 120);
  }

  /* ---------- Interacción del levantamiento ---------- */
  let keyHandler = null;
  let finishDraftExternal = null;
  let menuEl = null;
  let menuCleanup = null;

  /** Cierra el menú contextual flotante del plano. */
  function closeCtxMenu() {
    if (menuCleanup) { try { menuCleanup(); } catch (e) {} menuCleanup = null; }
    if (menuEl && menuEl.parentNode) menuEl.parentNode.removeChild(menuEl);
    menuEl = null;
  }

  /** Menú contextual flotante: title + items [{label, icon, kbd, danger, disabled, fn} | {sep:true}]. */
  function openCtxMenu(x, y, title, items) {
    closeCtxMenu();
    const el = document.createElement('div');
    el.className = 'ctx-menu';
    el.id = 'surveyMenu';
    el.setAttribute('role', 'menu');
    el.innerHTML = (title ? '<div class="ctx-title">' + esc(title) + '</div>' : '') +
      items.map((it, i) => {
        if (it.sep) return '<div class="ctx-sep" role="separator"></div>';
        return '<button type="button" class="ctx-item' + (it.danger ? ' danger' : '') + '" data-mi="' + i + '" role="menuitem"' + (it.disabled ? ' disabled' : '') + '>' +
          (it.icon && SC.ui.icon ? SC.ui.icon(it.icon, 14) : '<span class="ctx-ico"></span>') +
          '<span class="ctx-label">' + it.label + '</span>' +
          (it.kbd ? '<kbd>' + esc(it.kbd) + '</kbd>' : '') +
        '</button>';
      }).join('');
    document.body.appendChild(el);

    const r = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    let left = x, top = y;
    if (left + r.width > vw - 8) left = vw - r.width - 8;
    if (top + r.height > vh - 8) top = vh - r.height - 8;
    el.style.left = Math.round(Math.max(8, left)) + 'px';
    el.style.top = Math.round(Math.max(8, top)) + 'px';

    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-mi]');
      if (!b || b.disabled) return;
      const it = items[Number(b.getAttribute('data-mi'))];
      closeCtxMenu();
      if (it && it.fn) it.fn();
    });
    el.addEventListener('contextmenu', (ev) => ev.preventDefault());

    const onDown = (ev) => { if (menuEl === el && !el.contains(ev.target)) closeCtxMenu(); };
    const onKey = (ev) => {
      if (ev.key === 'Escape' && menuEl === el) { ev.preventDefault(); ev.stopPropagation(); closeCtxMenu(); }
    };
    const onScroll = () => { if (menuEl === el) closeCtxMenu(); };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    menuCleanup = () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
    menuEl = el;
  }

  function deleteCamera(id) {
    const p = ctx.id && store().getProject(ctx.id);
    if (!p) return;
    const s = ensureSurvey(p);
    const cam = s.cameras.find((c) => c.id === id);
    if (!cam) return;
    pushUndo();
    const before = s.cables.length;
    s.cameras = s.cameras.filter((c) => c.id !== id);
    s.cables = s.cables.filter((cb) => cb.camId !== id);
    if (ctx.selected === id) ctx.selected = null;
    if (ctx.draft && ctx.draft.camId === id) ctx.draft = null;
    store().save();
    SC.app.render();
    SC.ui.toast(cam.label + ' eliminada' + (before !== s.cables.length ? ' (y su ruta de cable)' : ''), 'ok');
  }

  function bind() {
    if (ctx._winCleanup) { try { ctx._winCleanup(); } catch (e) {} ctx._winCleanup = null; }
    closeCtxMenu();

    const p = store().getProject(ctx.id);
    if (!p) return;
    const s = ensureSurvey(p);

    if (ctx.tab === 'fotos') {
      hydratePhotos(ctx.id);
      const input = document.getElementById('photoInput');
      if (input) {
        input.addEventListener('change', () => {
          const files = Array.from(input.files || []);
          input.value = '';
          handlePhotos(files, ctx.id);
        });
      }
    }

    const svg = document.getElementById('surveySvg');
    if (!svg) {
      if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
      return;
    }

    let drag = null;

    const zoom = () => Math.max(1, Math.min(4, (ctx.view && ctx.view.z) || 1));
    const clampX = (v) => Math.max(4, Math.min(996, v));
    const clampY = (v) => Math.max(4, Math.min(696, v));
    const round1 = (v) => Math.round(v * 10) / 10;

    const toSvg = (e) => {
      try {
        const ctm = svg.getScreenCTM();
        if (ctm && svg.createSVGPoint) {
          const pt = svg.createSVGPoint();
          pt.x = e.clientX; pt.y = e.clientY;
          const q = pt.matrixTransform(ctm.inverse());
          return { x: q.x, y: q.y };
        }
      } catch (err) {}
      const r = svg.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 1000, y: ((e.clientY - r.top) / r.height) * 700 };
    };

    const nearestCamera = (pt, maxDist, excludeId) => {
      let best = null, bd = (maxDist || 18) / zoom();
      s.cameras.forEach((c) => {
        if (excludeId && c.id === excludeId) return;
        const dd = Math.hypot(c.x - pt.x, c.y - pt.y);
        if (dd < bd) { bd = dd; best = c; }
      });
      return best;
    };

    const snapPoint = (pt, opts) => {
      const o = opts || {};
      const r = 16 / zoom();
      let best = null, bd = r;
      if (o.cams !== false) {
        s.cameras.forEach((c) => {
          if (o.excludeCam && c.id === o.excludeCam) return;
          const dd = Math.hypot(c.x - pt.x, c.y - pt.y);
          if (dd < bd) { bd = dd; best = { x: c.x, y: c.y }; }
        });
      }
      s.nodes.forEach((n) => {
        const dd = Math.hypot(n.x - pt.x, n.y - pt.y);
        if (dd < bd) { bd = dd; best = { x: n.x, y: n.y, nodeId: n.id }; }
      });
      return best || { x: clampX(pt.x), y: clampY(pt.y) };
    };

    const paintSelection = () => {
      svg.querySelectorAll('[data-cam-g]').forEach((g) => g.classList.toggle('selected', g.getAttribute('data-cam-g') === ctx.selected));
      svg.querySelectorAll('[data-cam-body]').forEach((g) => g.classList.toggle('selected', g.getAttribute('data-cam-body') === ctx.selected));
      svg.querySelectorAll('[data-node-g]').forEach((g) => g.classList.toggle('selected', g.getAttribute('data-node-g') === ctx.selectedNode));
    };

    const selectedCam = () => s.cameras.find((c) => c.id === ctx.selected) || null;

    const commitUndo = (snap) => {
      if (!snap) return;
      ctx.undo = ctx.undo || [];
      ctx.undo.push(snap);
      if (ctx.undo.length > 40) ctx.undo.shift();
    };

    const addCameraAt = (pt) => {
      pushUndo();
      const cam = store().newCamera(round1(clampX(pt.x)), round1(clampY(pt.y)));
      const nums = s.cameras.map((c) => { const m = /(\d+)\s*$/.exec(c.label || ''); return m ? Number(m[1]) : 0; });
      cam.label = 'CAM ' + String((nums.length ? Math.max.apply(null, nums) : 0) + 1).padStart(2, '0');
      s.cameras.push(cam);
      ctx.selected = cam.id; ctx.selectedNode = null;
      ctx.tool = 'select'; ctx.addMode = false; ctx._lastDown = null;
      store().save();
      SC.app.render();
      SC.ui.toast(cam.label + ' colocada · arrástrala para moverla o tira del tirador ◉ para girar', 'ok');
      return cam;
    };

    const addNodeAt = (pt) => {
      pushUndo();
      const n = Object.assign({
        id: store().uid('nd'), type: 'nvr',
        label: 'NVR' + (s.nodes.length ? ' ' + (s.nodes.length + 1) : ''),
        x: round1(clampX(pt.x)), y: round1(clampY(pt.y))
      }, nodeDefaults('nvr'));
      s.nodes.push(n);
      ctx.selectedNode = n.id; ctx.selected = null;
      ctx.tool = 'select'; ctx.addMode = false; ctx._lastDown = null;
      store().save();
      SC.app.render();
      SC.ui.toast('NVR colocado · arrástralo, tira de la esquina para redimensionarlo o clic derecho para editarlo', 'ok');
      return n;
    };

    const addNoteAt = (pt) => {
      const txt = window.prompt('Texto de la nota:', 'Nota técnica');
      if (txt == null || !txt.trim()) return;
      pushUndo();
      s.shapes.push({ id: store().uid('sh'), kind: 'note', label: txt.trim(), points: [{ x: round1(clampX(pt.x)), y: round1(clampY(pt.y)) }] });
      ctx.tool = 'select'; ctx.addMode = false; ctx._lastDown = null;
      store().save();
      SC.app.render();
      SC.ui.toast('Nota agregada · clic derecho sobre ella para editarla', 'ok');
    };

    const duplicateCameraById = (id) => {
      const src = s.cameras.find((c) => c.id === id);
      if (!src) return;
      pushUndo();
      const copy = Object.assign({}, src, {
        id: store().uid('cam'), label: src.label + 'B',
        x: Math.min(990, src.x + 28), y: Math.min(690, src.y + 28)
      });
      s.cameras.push(copy);
      ctx.selected = copy.id; ctx.selectedNode = null;
      store().save();
      SC.app.render();
      SC.ui.toast('Cámara duplicada', 'ok');
    };

    const focusCamForm = () => {
      requestAnimationFrame(() => {
        const f = document.getElementById('camForm');
        if (!f) return;
        f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        f.classList.add('flash');
        setTimeout(() => f.classList.remove('flash'), 1300);
        const inp = f.querySelector('[data-cam-field="label"]');
        if (inp) inp.focus({ preventScroll: true });
      });
    };

    const focusNodeForm = () => {
      requestAnimationFrame(() => {
        const f = document.getElementById('nodeForm');
        if (!f) return;
        f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        f.classList.add('flash');
        setTimeout(() => f.classList.remove('flash'), 1300);
        const inp = f.querySelector('[data-node-field="label"]');
        if (inp) inp.focus({ preventScroll: true });
      });
    };

    const toggleCableType = (id) => {
      const cb = s.cables.find((c) => c.id === id);
      if (!cb) return;
      pushUndo();
      cb.type = cb.type === 'fibra' ? 'utp' : 'fibra';
      store().save();
      SC.app.render();
      SC.ui.toast('Cableado cambiado a ' + (cb.type === 'fibra' ? 'fibra óptica' : 'UTP Cat6'), 'ok');
    };

    const deleteCableById = (id) => {
      pushUndo();
      s.cables = s.cables.filter((c) => c.id !== id);
      store().save();
      SC.app.render();
      SC.ui.toast('Cableado eliminado', 'ok');
    };

    const editShapeLabel = (id) => {
      const sh = s.shapes.find((x) => x.id === id);
      if (!sh) return;
      const cur = sh.label || '';
      const txt = window.prompt(sh.kind === 'note' ? 'Texto de la nota:' : 'Etiqueta (opcional):', cur);
      if (txt == null || txt.trim() === cur) return;
      pushUndo();
      sh.label = txt.trim();
      store().save();
      SC.app.render();
      SC.ui.toast('Texto actualizado', 'ok');
    };

    const deleteShapeById = (id) => {
      pushUndo();
      s.shapes = s.shapes.filter((x) => x.id !== id);
      store().save();
      SC.app.render();
      SC.ui.toast('Elemento eliminado', 'ok');
    };

    /** Redibuja en vivo una ruta (polilínea, etiqueta, vértices y zona de clic). */
    const refreshCableDOM = (cb) => {
      const cam = s.cameras.find((c) => c.id === cb.camId) || null;
      const nd = cb.nodeId ? (s.nodes.find((n) => n.id === cb.nodeId) || null) : null;
      const pts = cablePoints(cb, cam, nd);
      const g = svg.querySelector('[data-cable-g="' + cb.id + '"]');
      if (!g) return;
      const poly = g.querySelector('.cable');
      if (poly) poly.setAttribute('points', svgPts(pts));
      const hit = g.querySelector('.cable-hit');
      if (hit) hit.setAttribute('points', svgPts(pts));
      (cb.points || []).forEach((pt, i) => {
        const p = pts[i] || pt;
        const h = g.querySelector('[data-cable-pt="' + cb.id + ':' + i + '"]');
        if (!h) return;
        h.setAttribute('cx', p.x); h.setAttribute('cy', p.y);
        const vis = h.previousElementSibling;
        if (vis && vis.classList.contains('cable-pt')) { vis.setAttribute('cx', p.x); vis.setAttribute('cy', p.y); }
      });
      const end = g.querySelector('.cable-end');
      const last = pts[pts.length - 1];
      if (end && last) { end.setAttribute('cx', last.x); end.setAttribute('cy', last.y); }
      const lab = g.querySelector('.cable-label');
      if (lab) {
        const info = calc().cableInfo(cb, s, cam);
        const lp = cableLabelPos(pts);
        lab.setAttribute('x', lp.x); lab.setAttribute('y', lp.y);
        lab.textContent = info.totalM.toFixed(1) + ' m' + (info.type === 'fibra' ? ' · FO' : '');
      }
    };

    const finishDraft = () => {
      const d = ctx.draft;
      if (!d) return;
      ctx._lastDown = null;
      const ps = ensureSurvey(p);
      if (d.kind === 'cable') {
        let cam = ps.cameras.find((c) => c.id === d.camId) || null;
        if (!cam && d.points.length) cam = nearestCamera(d.points[0], 30);
        if (!cam) { SC.ui.toast('El cableado debe iniciar en una cámara.', 'bad'); ctx.draft = null; SC.app.render(); return; }
        if (d.points.length < 2) { SC.ui.toast('Agrega al menos un quiebre o el extremo en el NVR.', 'bad'); return; }
        pushUndo();
        const pts = d.points.map((pt) => ({ x: round1(pt.x), y: round1(pt.y) }));
        pts[0] = { x: cam.x, y: cam.y };
        const cable = { id: store().uid('cb'), camId: cam.id, type: 'utp', slack: 10, points: pts };
        const lastDraft = d.points[d.points.length - 1];
        const atNode = lastDraft && lastDraft.nodeId ? ps.nodes.find((n) => n.id === lastDraft.nodeId) : null;
        if (atNode) {
          cable.nodeId = atNode.id;
          pts[pts.length - 1] = { x: round1(atNode.x), y: round1(atNode.y) };
        }
        ps.cables.push(cable);
        ctx.draft = null;
        ctx.selected = cam.id;
        ctx.selectedNode = null;
        ctx.tool = 'select'; ctx.addMode = false;
        store().save();
        SC.app.render();
        const info = calc().cableInfo(cable, ps, cam);
        SC.ui.toast('Enlace ' + cam.label + ': ' + info.totalM.toFixed(1) + ' m' + (info.over ? ' · excede 90 m: usa fibra' : '') + ' · clic derecho en el cable para cambiar el medio', info.over ? 'bad' : 'ok');
        return;
      }
      if (d.kind === 'measure') {
        if (d.points.length < 2) { ctx.draft = null; SC.app.render(); return; }
        pushUndo();
        ps.shapes.push({ id: store().uid('sh'), kind: 'measure', points: d.points.slice(0, 2).map((pt) => ({ x: round1(pt.x), y: round1(pt.y) })) });
        ctx.draft = null;
        ctx.tool = 'select'; ctx.addMode = false;
        store().save();
        SC.app.render();
        SC.ui.toast('Cota: ' + calc().polylineM(d.points.slice(0, 2), ps.widthM || 20).toFixed(2) + ' m', 'ok');
        return;
      }
      if (d.kind === 'wall' || d.kind === 'zone') {
        const minPts = d.kind === 'zone' ? 3 : 2;
        if (d.points.length < minPts) { SC.ui.toast('Agrega más puntos para cerrar ' + (d.kind === 'zone' ? 'la zona.' : 'el muro.'), 'bad'); return; }
        pushUndo();
        const label = d.kind === 'zone' ? 'Zona ' + (ps.shapes.filter((x) => x.kind === 'zone').length + 1) : '';
        ps.shapes.push({ id: store().uid('sh'), kind: d.kind, label, points: d.points.map((pt) => ({ x: round1(pt.x), y: round1(pt.y) })) });
        ctx.draft = null;
        ctx.tool = 'select'; ctx.addMode = false;
        store().save();
        SC.app.render();
        SC.ui.toast(d.kind === 'zone' ? 'Zona agregada' : 'Muro agregado', 'ok');
      }
    };

    const updateDraftPreview = (cursor) => {
      const d = ctx.draft;
      if (!d) return;
      const poly = document.getElementById('draftPoly');
      if (!poly) return;
      const lab = document.getElementById('draftLabel');
      const pt = snapPoint(cursor, { cams: d.kind !== 'cable' });
      const pts = d.points.concat([pt]);
      poly.setAttribute('points', svgPts(pts));
      if (lab) {
        if (d.kind === 'zone') { lab.textContent = ''; return; }
        const m = calc().polylineM(pts, ensureSurvey(p).widthM || 20);
        lab.textContent = m.toFixed(2) + ' m';
        lab.setAttribute('x', pt.x + 10);
        lab.setAttribute('y', pt.y - 10);
      }
    };

    /* ---------- Clic derecho: menú contextual ---------- */
    const camMenu = (cam, x, y) => {
      ctx.selected = cam.id; ctx.selectedNode = null;
      SC.app.render();
      const angle = Number(cam.angle) || 0;
      const rotateBy = (delta) => {
        const cur = s.cameras.find((c) => c.id === cam.id);
        if (!cur) return;
        pushUndo();
        cur.angle = ((Number(cur.angle) || 0) + delta + 360) % 360;
        store().save();
        SC.app.render();
        SC.ui.toast(cur.label + ': ángulo ' + cur.angle + '°', 'ok');
      };
      openCtxMenu(x, y, cam.label + ' · ' + (cam.model || ((cam.mp || 4) + 'MP ' + (cam.type || 'cámara'))), [
        { label: 'Editar propiedades', icon: 'settings', fn: focusCamForm },
        { label: 'Trazar cableado desde aquí', icon: 'route', fn: () => {
          ctx.selected = cam.id; ctx.selectedNode = null;
          ctx.tool = 'cable'; ctx.addMode = false; ctx.draft = null; ctx.calibPts = [];
          SC.app.render();
          SC.ui.toast('Haz clic en el primer quiebre de la ruta · doble clic o Enter para terminar', '');
        } },
        { sep: true },
        { label: 'Girar −15°  (→ ' + ((angle - 15 + 360) % 360) + '°)', icon: 'undo', kbd: 'R', fn: () => rotateBy(-15) },
        { label: 'Girar +15°  (→ ' + ((angle + 15) % 360) + '°)', icon: 'undo', kbd: 'R', fn: () => rotateBy(15) },
        { label: 'Restablecer ángulo a 0°', icon: 'target', fn: () => {
          const cur = s.cameras.find((c) => c.id === cam.id);
          if (!cur) return;
          pushUndo(); cur.angle = 0; store().save(); SC.app.render();
          SC.ui.toast(cur.label + ': ángulo 0°', 'ok');
        } },
        { sep: true },
        { label: 'Duplicar cámara', icon: 'camera', fn: () => duplicateCameraById(cam.id) },
        { label: 'Eliminar cámara', icon: 'trash', danger: true, kbd: 'Supr', fn: () => deleteCamera(cam.id) }
      ]);
    };

    const nodeMenu = (n, x, y) => {
      ctx.selectedNode = n.id; ctx.selected = null;
      SC.app.render();
      openCtxMenu(x, y, n.label || 'Equipo activo', [
        { label: 'Editar equipo', icon: 'settings', fn: focusNodeForm },
        { label: 'Renombrar…', icon: 'note', fn: () => {
          const cur = s.nodes.find((k) => k.id === n.id);
          if (!cur) return;
          const txt = window.prompt('Nombre o etiqueta del equipo:', cur.label || '');
          if (txt == null || !txt.trim()) return;
          pushUndo(); cur.label = txt.trim(); store().save(); SC.app.render();
          SC.ui.toast('Equipo renombrado', 'ok');
        } },
        { sep: true },
        { label: 'Eliminar equipo', icon: 'trash', danger: true, kbd: 'Supr', fn: () => {
          pushUndo();
          s.nodes = s.nodes.filter((k) => k.id !== n.id);
          if (ctx.selectedNode === n.id) ctx.selectedNode = null;
          store().save(); SC.app.render();
          SC.ui.toast('Equipo eliminado', 'ok');
        } }
      ]);
    };

    const cableMenu = (cb, x, y) => {
      const cam = s.cameras.find((c) => c.id === cb.camId) || null;
      const info = calc().cableInfo(cb, s, cam);
      ctx.selected = cam ? cam.id : ctx.selected;
      ctx.selectedNode = null;
      SC.app.render();
      openCtxMenu(x, y, 'Cableado' + (cam ? ' · ' + cam.label : '') + ' · ' + info.totalM.toFixed(1) + ' m', [
        { label: cb.type === 'fibra' ? 'Cambiar a UTP Cat6' : 'Cambiar a fibra óptica', icon: 'route', fn: () => toggleCableType(cb.id) },
        ...(cam ? [{ label: 'Editar cámara de origen', icon: 'settings', fn: focusCamForm }] : []),
        { sep: true },
        { label: 'Eliminar cableado', icon: 'trash', danger: true, fn: () => deleteCableById(cb.id) }
      ]);
    };

    const shapeMenu = (sh, x, y) => {
      const names = { wall: 'Muro', zone: 'Zona', note: 'Nota', measure: 'Cota' };
      const label = names[sh.kind] || 'Elemento';
      const items = [];
      if (sh.kind !== 'measure') {
        items.push({ label: sh.kind === 'note' ? 'Editar texto…' : 'Editar etiqueta…', icon: 'note', fn: () => editShapeLabel(sh.id) });
        items.push({ sep: true });
      }
      items.push({ label: 'Eliminar ' + label.toLowerCase(), icon: 'trash', danger: true, fn: () => deleteShapeById(sh.id) });
      openCtxMenu(x, y, label, items);
    };

    const emptyMenu = (e) => {
      const pt = toSvg(e);
      const wx = round1(clampX(pt.x)), wy = round1(clampY(pt.y));
      const items = [
        { label: 'Colocar cámara aquí', icon: 'camera', kbd: 'C', fn: () => addCameraAt({ x: wx, y: wy }) },
        { label: 'Colocar NVR / Rack aquí', icon: 'server', kbd: 'N', fn: () => addNodeAt({ x: wx, y: wy }) },
        { label: 'Agregar nota aquí', icon: 'note', kbd: 'T', fn: () => addNoteAt({ x: wx, y: wy }) }
      ];
      if (ctx.draft) {
        items.push({ sep: true },
          { label: 'Terminar trazo', icon: 'check', kbd: 'Enter', fn: finishDraft },
          { label: 'Cancelar trazo', icon: 'x', kbd: 'Esc', fn: () => { ctx.draft = null; ctx.calibPts = []; ctx._lastDown = null; SC.app.render(); } });
      }
      const extra = [];
      if (ctx.undo && ctx.undo.length) extra.push({ label: 'Deshacer último cambio', icon: 'undo', kbd: 'Ctrl+Z', fn: undoSurvey });
      if (((ctx.view && ctx.view.z) || 1) > 1) extra.push({ label: 'Zoom 100%', icon: 'target', fn: () => { ctx.view = { z: 1 }; SC.app.render(); } });
      if (extra.length) { items.push({ sep: true }); extra.forEach((it) => items.push(it)); }
      openCtxMenu(e.clientX, e.clientY, 'Plano · ' + (s.widthM || 20) + ' m de ancho', items);
    };

    svg.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (drag) return;
      closeCtxMenu();
      const t = e.target;
      const rot = t.closest('.cam-rot-hit');
      const camHit = t.closest('.cam-hit');
      if (rot || camHit) {
        const id = rot ? rot.getAttribute('data-cam-rot') : camHit.getAttribute('data-cam');
        const cam = s.cameras.find((c) => c.id === id);
        if (cam) { camMenu(cam, e.clientX, e.clientY); return; }
      }
      const nh = t.closest('.node-hit');
      if (nh) {
        const n = s.nodes.find((k) => k.id === nh.getAttribute('data-node'));
        if (n) { nodeMenu(n, e.clientX, e.clientY); return; }
      }
      const ch = t.closest('.cable-pt-hit, .cable-hit');
      if (ch) {
        const raw = ch.getAttribute('data-cable-pt') || ch.getAttribute('data-cable-hit') || '';
        const cb = s.cables.find((k) => k.id === raw.split(':')[0]);
        if (cb) { cableMenu(cb, e.clientX, e.clientY); return; }
      }
      const sh = t.closest('[data-shape]');
      if (sh) {
        const shape = s.shapes.find((k) => k.id === sh.getAttribute('data-shape'));
        if (shape) { shapeMenu(shape, e.clientX, e.clientY); return; }
      }
      emptyMenu(e);
    });

    const camListEl = document.querySelector('.cam-list');
    if (camListEl) {
      camListEl.addEventListener('contextmenu', (e) => {
        const item = e.target.closest('[data-cam-select]');
        if (!item) return;
        e.preventDefault();
        const cam = s.cameras.find((c) => c.id === item.getAttribute('data-cam-select'));
        if (cam) camMenu(cam, e.clientX, e.clientY);
      });
    }

    svg.addEventListener('pointerdown', (e) => {
      if (e.button === 1) {
        const pt0 = toSvg(e);
        const v0 = viewState();
        drag = { kind: 'view', x0: pt0.x, y0: pt0.y, vx: v0.x, vy: v0.y };
        try { svg.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
        return;
      }
      if (e.button !== 0) return;
      closeCtxMenu();
      let tool = ctx.tool || 'select';
      const ptDown = toSvg(e);

      // Modo "Ajustar plano" o Alt+arrastrar: mueve únicamente la imagen de fondo
      if (s.image && (ctx.planAdjust || e.altKey)) {
        const pv = planState(s);
        drag = { kind: 'plan', moved: false, x0: ptDown.x, y0: ptDown.y, px: pv.x, py: pv.y, snap: JSON.stringify(p.survey) };
        try { svg.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
        return;
      }

      // Herramienta "Mover vista"
      if (tool === 'pan') {
        const v0 = viewState();
        drag = { kind: 'view', x0: ptDown.x, y0: ptDown.y, vx: v0.x, vy: v0.y };
        try { svg.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
        return;
      }

      // Redimensionar equipo desde la esquina inferior derecha
      const rz = e.target.closest('[data-node-resize]');
      if (rz) {
        const n = s.nodes.find((x) => x.id === rz.getAttribute('data-node-resize'));
        if (n) {
          ensureNode(n);
          ctx.selectedNode = n.id; ctx.selected = null;
          drag = { kind: 'noderesize', id: n.id, moved: false, snap: JSON.stringify(p.survey), w0: n.w, h0: n.h, x0: ptDown.x, y0: ptDown.y };
          try { svg.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
          return;
        }
      }

      // Tirador de giro: responde siempre, incluso si otra herramienta está activa
      const rot = e.target.closest('.cam-rot-hit');
      if (rot) {
        const cam = s.cameras.find((c) => c.id === rot.getAttribute('data-cam-rot'));
        if (cam) {
          ctx.tool = 'select'; ctx.addMode = false;
          ctx.selected = cam.id; ctx.selectedNode = null;
          const pt0 = ptDown;
          drag = {
            kind: 'rot', id: cam.id, moved: false, snap: JSON.stringify(p.survey),
            a0: Math.atan2(pt0.y - cam.y, pt0.x - cam.x) * 180 / Math.PI,
            ang0: Number(cam.angle) || 0
          };
          try { svg.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
          return;
        }
      }

      // Con Cámara/NVR, si el clic cae sobre algo existente se selecciona en vez de duplicarlo
      if ((tool === 'camera' || tool === 'nvr') && e.target.closest('.cam-hit, .node-hit, .cable-pt-hit, .cable-hit')) {
        tool = 'select';
      }

      if (tool === 'select') {
        const cpt = e.target.closest('.cable-pt-hit');
        if (cpt) {
          const parts = (cpt.getAttribute('data-cable-pt') || '').split(':');
          const cb = s.cables.find((x) => x.id === parts[0]);
          const idx = Number(parts[1]);
          if (!cb || !cb.points || !cb.points[idx]) return;
          if (idx === 0) {
            const cam = s.cameras.find((c) => c.id === cb.camId);
            if (cam) {
              ctx.selected = cam.id; ctx.selectedNode = null;
              SC.app.render();
              SC.ui.toast('El inicio del cable sigue a ' + cam.label + '. Arrastra la cámara para moverlo.', '');
            }
            return;
          }
          ctx.selected = cb.camId || ctx.selected;
          ctx.selectedNode = null;
          drag = { kind: 'cablept', id: cb.id, idx, moved: false, snap: JSON.stringify(p.survey) };
          try { svg.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
          return;
        }
        const hit = e.target.closest('.cam-hit');
        if (hit) {
          const id = hit.getAttribute('data-cam');
          const cam = s.cameras.find((c) => c.id === id);
          if (!cam) return;
          ctx.tool = 'select'; ctx.addMode = false;
          ctx.selected = id; ctx.selectedNode = null;
          paintSelection();
          drag = { kind: 'cam', id, moved: false, snap: JSON.stringify(p.survey) };
          try { svg.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
          return;
        }
        const nhit = e.target.closest('.node-hit');
        if (nhit) {
          const id = nhit.getAttribute('data-node');
          ctx.selectedNode = id; ctx.selected = null;
          paintSelection();
          drag = { kind: 'node', id, moved: false, snap: JSON.stringify(p.survey) };
          try { svg.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
          return;
        }
        const chit = e.target.closest('.cable-hit');
        if (chit) {
          const cb = s.cables.find((x) => x.id === chit.getAttribute('data-cable-hit'));
          if (cb) {
            ctx.selected = cb.camId || ctx.selected;
            ctx.selectedNode = null;
            SC.app.render();
            return;
          }
        }
        if (ctx.selected || ctx.selectedNode) {
          ctx.selected = null; ctx.selectedNode = null;
          SC.app.render();
        }
        return;
      }

      // Herramientas de dibujo / colocación: usar pointerdown como clic
      e.preventDefault();
      const pt = toSvg(e);
      const now = Date.now();
      // ctx guarda el último clic porque cada render vuelve a enlazar los eventos
      const prevDown = ctx._lastDown;
      const isDouble = !!prevDown && (now - prevDown.t) < 380 && Math.hypot(pt.x - prevDown.x, pt.y - prevDown.y) < 14 / zoom();
      ctx._lastDown = { t: now, x: pt.x, y: pt.y };

      if ((tool === 'camera' || tool === 'nvr' || tool === 'note') && e.detail > 1) return;

      if (tool === 'camera') { addCameraAt(pt); return; }
      if (tool === 'nvr') { addNodeAt(pt); return; }
      if (tool === 'note') { addNoteAt(pt); return; }
      if (tool === 'calibrate') {
        ctx.calibPts = ctx.calibPts || [];
        if (!ctx.calibPts.length) {
          ctx.calibPts = [{ x: pt.x, y: pt.y }];
          SC.ui.toast('Primer punto fijado. Haz clic en el segundo punto de distancia conocida.', '');
          return;
        }
        const a = ctx.calibPts[0];
        ctx.calibPts = [];
        const pxDist = Math.hypot(pt.x - a.x, pt.y - a.y);
        if (pxDist < 5) { SC.ui.toast('Los puntos están demasiado cerca.', 'bad'); return; }
        const raw = window.prompt('Distancia real entre los dos puntos (metros):', '10');
        if (raw == null) return;
        const dm = Number(String(raw).replace(',', '.'));
        if (!(dm > 0)) { SC.ui.toast('Distancia inválida.', 'bad'); return; }
        pushUndo();
        s.widthM = Math.max(1, Math.min(2000, Math.round((1000 * dm / pxDist) * 100) / 100));
        ctx.tool = 'select';
        store().save();
        SC.app.render();
        SC.ui.toast('Escala calibrada: ' + s.widthM + ' m de ancho real.', 'ok');
        return;
      }
      if (tool === 'cable') {
        const d = ctx.draft;
        if (!d || d.kind !== 'cable') {
          let cam = null;
          const hitCam = e.target.closest('.cam-hit');
          if (hitCam) cam = s.cameras.find((c) => c.id === hitCam.getAttribute('data-cam')) || null;
          if (!cam) cam = nearestCamera(pt, 18);
          if (!cam && ctx.selected) cam = selectedCam();
          if (!cam) { SC.ui.toast('Haz clic sobre una cámara para iniciar el cableado (o selecciónala antes).', 'bad'); return; }
          ctx.selected = cam.id; ctx.selectedNode = null;
          const pts = [{ x: cam.x, y: cam.y }];
          if (Math.hypot(pt.x - cam.x, pt.y - cam.y) > 16 / zoom()) {
            pts.push(snapPoint(pt, { cams: false }));
          }
          ctx.draft = { kind: 'cable', camId: cam.id, points: pts };
          SC.app.render();
          return;
        }
        if (isDouble) { finishDraft(); return; }
        const sp = snapPoint(pt, { cams: false });
        const last = d.points[d.points.length - 1];
        if (last && Math.hypot(sp.x - last.x, sp.y - last.y) < 4 / zoom()) return;
        d.points.push(sp);
        SC.app.render();
        return;
      }
      if (tool === 'wall' || tool === 'zone' || tool === 'measure') {
        const d = ctx.draft;
        if (!d || d.kind !== tool) {
          ctx.draft = { kind: tool, points: [snapPoint(pt, { cams: true })] };
          SC.app.render();
          return;
        }
        if (isDouble) {
          if (tool === 'measure') { finishDraft(); return; }
          finishDraft(); return;
        }
        const sp = snapPoint(pt, { cams: true });
        const last = d.points[d.points.length - 1];
        if (last && Math.hypot(sp.x - last.x, sp.y - last.y) < 4 / zoom()) return;
        d.points.push(sp);
        if (tool === 'measure' && d.points.length >= 2) { finishDraft(); return; }
        SC.app.render();
      }
    });

    const movePointer = (e) => {
      if (drag) {
        const pt = toSvg(e);
        if (drag.kind === 'plan') {
          if (!drag.moved) { drag.moved = true; commitUndo(drag.snap); }
          const pv = planState(s);
          pv.x = drag.px + (pt.x - drag.x0);
          pv.y = drag.py + (pt.y - drag.y0);
          applyPlanTransform();
          return;
        }
        if (drag.kind === 'view') {
          const v = viewState();
          v.x = drag.vx - (pt.x - drag.x0);
          v.y = drag.vy - (pt.y - drag.y0);
          viewState();
          applyViewBox();
          return;
        }
        if (drag.kind === 'noderesize') {
          const n = s.nodes.find((x) => x.id === drag.id);
          if (!n) return;
          if (!drag.moved) { drag.moved = true; commitUndo(drag.snap); }
          n.w = Math.max(50, Math.min(420, round1(drag.w0 + 2 * (pt.x - drag.x0))));
          n.h = Math.max(34, Math.min(420, round1(drag.h0 + 2 * (pt.y - drag.y0))));
          const g = svg.querySelector('[data-node-g="' + n.id + '"]');
          if (g) g.innerHTML = nodeInnerSVG(n);
          return;
        }
        if (drag.kind === 'cam') {
          const cam = s.cameras.find((c) => c.id === drag.id);
          if (!cam) return;
          if (!drag.moved) { drag.moved = true; commitUndo(drag.snap); }
          cam.x = round1(clampX(pt.x));
          cam.y = round1(clampY(pt.y));
          const g1 = svg.querySelector('[data-cam-g="' + cam.id + '"]');
          const g2 = svg.querySelector('[data-cam-body="' + cam.id + '"]');
          const lb = svg.querySelector('[data-cam-label="' + cam.id + '"]');
          if (g1) g1.setAttribute('transform', 'translate(' + cam.x + ',' + cam.y + ') rotate(' + (cam.angle || 0) + ')');
          if (g2) g2.setAttribute('transform', 'translate(' + cam.x + ',' + cam.y + ')');
          if (lb) { lb.setAttribute('x', cam.x + 14); lb.setAttribute('y', cam.y - 14); }
          s.cables.filter((cb) => cb.camId === cam.id).forEach(refreshCableDOM);
          return;
        }
        if (drag.kind === 'rot') {
          const cam = s.cameras.find((c) => c.id === drag.id);
          if (!cam) return;
          if (!drag.moved) { drag.moved = true; commitUndo(drag.snap); }
          let cur = Math.atan2(pt.y - cam.y, pt.x - cam.x) * 180 / Math.PI;
          let ang = drag.ang0 + (cur - drag.a0);
          if (e.shiftKey) ang = Math.round(ang / 15) * 15;
          ang = ((Math.round(ang) % 360) + 360) % 360;
          cam.angle = ang;
          const g1 = svg.querySelector('[data-cam-g="' + cam.id + '"]');
          if (g1) g1.setAttribute('transform', 'translate(' + cam.x + ',' + cam.y + ') rotate(' + cam.angle + ')');
          const tag = g1 && g1.querySelector('.rot-tag');
          if (tag) {
            tag.textContent = Math.round(cam.angle) + '°';
            tag.setAttribute('transform', 'rotate(' + (-cam.angle) + ' 54 -24)');
          }
          const inp = document.querySelector('[data-cam-field="angle"]');
          if (inp) inp.value = cam.angle;
          return;
        }
        if (drag.kind === 'node') {
          const n = s.nodes.find((x) => x.id === drag.id);
          if (!n) return;
          if (!drag.moved) { drag.moved = true; commitUndo(drag.snap); }
          n.x = round1(clampX(pt.x));
          n.y = round1(clampY(pt.y));
          const g = svg.querySelector('[data-node-g="' + n.id + '"]');
          if (g) g.setAttribute('transform', 'translate(' + n.x + ',' + n.y + ')');
          // Las rutas conectadas al equipo lo siguen en vivo
          s.cables.forEach((cb) => {
            if (cb.nodeId !== n.id || !cb.points || !cb.points.length) return;
            cb.points[cb.points.length - 1] = { x: n.x, y: n.y };
            refreshCableDOM(cb);
          });
          return;
        }
        if (drag.kind === 'cablept') {
          const cb = s.cables.find((x) => x.id === drag.id);
          if (!cb || !cb.points || !cb.points[drag.idx]) return;
          if (!drag.moved) { drag.moved = true; commitUndo(drag.snap); }
          cb.points[drag.idx].x = round1(clampX(pt.x));
          cb.points[drag.idx].y = round1(clampY(pt.y));
          if (drag.idx === cb.points.length - 1 && cb.nodeId) delete cb.nodeId;
          refreshCableDOM(cb);
          return;
        }
      }
      if (ctx.draft) updateDraftPreview(toSvg(e));
    };

    const endDrag = (e) => {
      if (!drag) return;
      const kind = drag.kind;
      const moved = drag.moved;
      drag = null;
      try { if (e && svg.hasPointerCapture && svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId); } catch (err) {}
      if (kind === 'view') return;
      if (kind === 'plan') { if (moved) store().save(); return; }
      if (moved) {
        store().save();
        SC.app.render();
      } else if (svg.isConnected) {
        SC.app.render();
      }
    };

    svg.addEventListener('pointermove', (e) => { if (!drag) movePointer(e); });
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);

    // El gesto sigue funcionando aunque el puntero salga del SVG (listeners de ventana)
    const winMove = (e) => { if (drag) movePointer(e); };
    const winUp = (e) => { if (drag) endDrag(e); };
    window.addEventListener('pointermove', winMove);
    window.addEventListener('pointerup', winUp);
    window.addEventListener('pointercancel', winUp);
    ctx._winCleanup = () => {
      window.removeEventListener('pointermove', winMove);
      window.removeEventListener('pointerup', winUp);
      window.removeEventListener('pointercancel', winUp);
    };

    svg.addEventListener('wheel', (e) => {
      const pt = toSvg(e);
      const f = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      if (s.image && (ctx.planAdjust || (e.altKey && !e.ctrlKey))) {
        e.preventDefault();
        planZoom(f, pt);
        return;
      }
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomAt(f, pt);
    }, { passive: false });

    const onKey = (e) => {
      if (ctx.tab !== 'levantamiento' || !document.getElementById('surveySvg')) return;
      const t = e.target || {};
      const tag = (t.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && (e.key || '').toLowerCase() === 'z') {
        if (!typing) {
          e.preventDefault();
          if (ctx.draft && (ctx.draft.points || []).length > 1) {
            ctx.draft.points.pop();
            SC.app.render();
          } else if (ctx.draft) {
            ctx.draft = null; ctx.calibPts = []; SC.app.render();
          } else {
            undoSurvey();
          }
        }
        return;
      }
      if (typing) return;

      if (e.key === 'Escape') {
        if (ctx.planAdjust) { ctx.planAdjust = false; SC.app.render(); }
        else if (ctx.draft) { ctx.draft = null; ctx.calibPts = []; SC.app.render(); }
        else if (ctx.fullscreen) { ctx.fullscreen = false; SC.app.render(); }
        else if (ctx.tool !== 'select') { ctx.tool = 'select'; ctx.calibPts = []; SC.app.render(); }
        else if (ctx.selected || ctx.selectedNode) { ctx.selected = null; ctx.selectedNode = null; SC.app.render(); }
        return;
      }
      if (e.key === 'Enter') {
        if (ctx.draft) { e.preventDefault(); finishDraft(); }
        return;
      }
      if (e.key === 'Backspace' && ctx.draft) {
        e.preventDefault();
        if ((ctx.draft.points || []).length > 1) { ctx.draft.points.pop(); SC.app.render(); }
        else { ctx.draft = null; ctx.calibPts = []; SC.app.render(); }
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (ctx.selected) { e.preventDefault(); deleteCamera(ctx.selected); return; }
        if (ctx.selectedNode) {
          e.preventDefault();
          pushUndo();
          s.nodes = s.nodes.filter((n) => n.id !== ctx.selectedNode);
          ctx.selectedNode = null;
          store().save(); SC.app.render();
          SC.ui.toast('Equipo eliminado', 'ok');
        }
        return;
      }
      const cam = selectedCam();
      if (cam && /^Arrow/.test(e.key)) {
        e.preventDefault();
        pushUndo();
        const dpx = (e.shiftKey ? 0.1 : 0.5) * 1000 / (s.widthM || 20);
        if (e.key === 'ArrowLeft') cam.x = clampX(cam.x - dpx);
        else if (e.key === 'ArrowRight') cam.x = clampX(cam.x + dpx);
        else if (e.key === 'ArrowUp') cam.y = clampY(cam.y - dpx);
        else if (e.key === 'ArrowDown') cam.y = clampY(cam.y + dpx);
        store().save(); SC.app.render();
        return;
      }
      if (cam && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        pushUndo();
        cam.angle = ((Number(cam.angle) || 0) + (e.shiftKey ? -15 : 15) + 360) % 360;
        store().save(); SC.app.render();
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const key = (e.key || '').toLowerCase();
        if (key === 'f' && !ctx.draft) {
          e.preventDefault();
          ctx.fullscreen = !ctx.fullscreen;
          SC.app.render();
          return;
        }
        const map = { v: 'select', h: 'pan', c: 'camera', k: 'cable', m: 'wall', z: 'zone', n: 'nvr', t: 'note', d: 'measure', e: 'calibrate' };
        const nt = map[key];
        if (nt && !ctx.draft) {
          ctx.tool = nt;
          ctx.addMode = nt === 'camera';
          ctx.calibPts = [];
          ctx.planAdjust = false;
          SC.app.render();
        }
      }
    };
    finishDraftExternal = finishDraft;
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    keyHandler = onKey;
    document.addEventListener('keydown', keyHandler);

    const file = document.getElementById('planFile');
    if (file) {
      file.addEventListener('change', () => {
        const f = file.files && file.files[0];
        file.value = '';
        if (!f) return;
        const isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
        if (isPdf) { handlePlanPdf(f, ctx.id); return; }
        if (!/^image\//.test(f.type)) { SC.ui.toast('Formato no compatible. Sube un PDF o una imagen.', 'bad'); return; }
        if (f.size > 15 * 1024 * 1024) { SC.ui.toast('La imagen es muy grande (máx. 15 MB).', 'bad'); return; }
        compressImage(f, 1800, 0.82).then((res) => {
          p.survey.image = res.dataUrl;
          delete p.survey.planDoc;
          store().save();
          SC.ui.toast('Plano cargado', 'ok');
          SC.app.render();
        }).catch(() => {
          const reader = new FileReader();
          reader.onload = () => {
            p.survey.image = reader.result;
            delete p.survey.planDoc;
            store().save();
            SC.ui.toast('Plano cargado', 'ok');
            SC.app.render();
          };
          reader.readAsDataURL(f);
        });
      });
    }
  }

  SC.project = {
    render, bind, printQuote, printDossier, ctx, designToQuote, deleteCamera, undo: undoSurvey, pushUndo,
    finishDraft: () => { if (finishDraftExternal) finishDraftExternal(); },
    loadPlanPage, openPlanPdf, openPhoto, deletePhoto,
    planZoom, planReset, nodeDefaults, nodePorts
  };
})();
