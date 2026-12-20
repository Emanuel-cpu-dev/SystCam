/* ============================================================
   SystCam — router, eventos y PWA
   ============================================================ */
window.SC = window.SC || {};
SC.state = SC.state || { projectFilter: 'todos' };

(function () {
  'use strict';

  const store = () => SC.store;
  const views = () => SC.views;
  const esc = (s) => SC.ui.esc(s);

  /* ---------- Router ---------- */
  function parseHash() {
    const h = location.hash.replace(/^#/, '') || '/';
    return h.split('/').filter(Boolean);
  }

  let lastHash = null;

  function render() {
    const root = document.getElementById('root');
    const parts = parseHash();
    const user = window.SC && SC.auth ? SC.auth.currentUser() : null;
    const routeChanged = lastHash !== location.hash;
    lastHash = location.hash;
    const prevScroll = { x: window.scrollX || 0, y: window.scrollY || 0 };

    // Rutas de la app protegidas
    if (parts[0] === 'app' && !user) {
      location.hash = '#/login';
      return;
    }
    if (parts[0] === 'login' && user) {
      location.hash = '#/app/dashboard';
      return;
    }

    let html = '';
    let title = 'SystCam — Proyectos CCTV · Redes · Infra';
    let isProject = false;

    if (parts[0] === 'app') {
      const page = parts[1] || 'dashboard';
      if (page === 'project' && parts[2]) {
        const tab = parts[3] || null;
        html = SC.project.render(parts[2], tab);
        isProject = true;
        const p = store().getProject(parts[2]);
        title = (p ? p.name : 'Proyecto') + ' — SystCam';
      } else if (page === 'projects') { html = views().projects(); title = 'Proyectos — SystCam'; }
      else if (page === 'clients') { html = views().clients(); title = 'Clientes — SystCam'; }
      else if (page === 'catalog') { html = views().catalog(); title = 'Catálogo — SystCam'; }
      else if (page === 'assistant') { html = views().assistant(); title = 'Asistente — SystCam'; }
      else if (page === 'plan') { html = views().plan(); title = 'Plan y ajustes — SystCam'; }
      else if (page === 'users' && SC.auth.isSuperadmin()) { html = views().users(); title = 'Usuarios — SystCam'; }
      else { html = views().dashboard(); title = 'Panel — SystCam'; }
    } else if (parts[0] === 'signup') {
      html = views().signup(new URLSearchParams(location.hash.split('?')[1] || '').get('plan'));
      title = 'Crear cuenta — SystCam';
    } else if (parts[0] === 'login') {
      html = views().login();
      title = 'Iniciar sesión — SystCam';
    } else {
      html = views().landing();
    }

    root.innerHTML = html;
    document.title = title;
    // Conserva la posición de lectura en re-renders de la misma ruta (p. ej. al mover una cámara)
    if (routeChanged) window.scrollTo(0, 0);
    else window.scrollTo(prevScroll.x, prevScroll.y);

    if (isProject) SC.project.bind();
    refreshInstallButtons();

    if (parts[0] === 'login') {
      const u = document.querySelector('#loginForm input[name=username]');
      if (u) setTimeout(() => u.focus(), 60);
    }

    if (parts[1] === 'assistant') {
      const log = document.getElementById('chatLog');
      if (log) log.scrollTop = log.scrollHeight;
      const inp = document.getElementById('chatInput');
      if (inp && window.innerWidth > 860) setTimeout(() => inp.focus(), 80);
    }
  }

  /* ---------- Navegación ---------- */
  function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  /* ---------- Modales ---------- */
  function newProjectModal() {
    const clients = store().listClients();
    SC.ui.modal(
      '<div class="modal-head"><h3>Nuevo proyecto</h3><button class="icon-btn" data-modal-close>' + SC.ui.icon('x', 16) + '</button></div>' +
      '<form id="projectForm">' +
        '<div class="modal-body">' +
          '<div class="field"><label>Nombre del proyecto</label><input class="input" name="name" placeholder="CCTV Local Providencia" required></div>' +
          '<div class="grid-2">' +
            '<div class="field"><label>Cliente</label><select class="select" name="clientId"><option value="">Sin cliente</option>' +
              clients.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('') + '</select></div>' +
            '<div class="field"><label>Tipo</label><select class="select" name="type"><option value="cctv">CCTV</option><option value="redes">Redes</option><option value="infra">Infraestructura</option></select></div>' +
          '</div>' +
          '<div class="field"><label>Dirección</label><input class="input" name="address" placeholder="Calle, número, ciudad"></div>' +
          '<div class="field"><label>Notas</label><textarea class="textarea" name="notes" placeholder="Alcance, condiciones, contacto en sitio…"></textarea></div>' +
        '</div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-modal-close>Cancelar</button><button class="btn btn-primary" type="submit">Crear proyecto</button></div>' +
      '</form>',
      { focus: 'input[name=name]' }
    );

    document.getElementById('projectForm').onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      const p = store().addProject({
        name: f.name.value, clientId: f.clientId.value, type: f.type.value,
        address: f.address.value, notes: f.notes.value
      });
      SC.ui.closeModal();
      SC.ui.toast('Proyecto creado', 'ok');
      go('#/app/project/' + p.id);
    };
  }

  function newClientModal() {
    SC.ui.modal(
      '<div class="modal-head"><h3>Nuevo cliente</h3><button class="icon-btn" data-modal-close>' + SC.ui.icon('x', 16) + '</button></div>' +
      '<form id="clientForm"><div class="modal-body">' +
        '<div class="field"><label>Nombre / empresa</label><input class="input" name="name" required></div>' +
        '<div class="grid-2">' +
          '<div class="field"><label>Contacto</label><input class="input" name="contact"></div>' +
          '<div class="field"><label>Teléfono</label><input class="input" name="phone"></div>' +
        '</div>' +
        '<div class="field"><label>Email</label><input class="input" name="email" type="email"></div>' +
        '<div class="field"><label>Dirección</label><input class="input" name="address"></div>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-modal-close>Cancelar</button><button class="btn btn-primary" type="submit">Guardar</button></div>' +
      '</form>',
      { focus: 'input[name=name]' }
    );
    document.getElementById('clientForm').onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      store().addClient({ name: f.name.value, contact: f.contact.value, phone: f.phone.value, email: f.email.value, address: f.address.value });
      SC.ui.closeModal();
      SC.ui.toast('Cliente guardado', 'ok');
      render();
    };
  }

  function newItemModal() {
    SC.ui.modal(
      '<div class="modal-head"><h3>Nuevo ítem de catálogo</h3><button class="icon-btn" data-modal-close>' + SC.ui.icon('x', 16) + '</button></div>' +
      '<form id="itemForm"><div class="modal-body">' +
        '<div class="field"><label>Descripción</label><input class="input" name="desc" required></div>' +
        '<div class="grid-2">' +
          '<div class="field"><label>Categoría</label><input class="input" name="cat" value="General"></div>' +
          '<div class="field"><label>Unidad</label><input class="input" name="unit" value="un"></div>' +
          '<div class="field"><label>Costo</label><input class="input" name="cost" type="number" min="0" step="0.5" value="0"></div>' +
          '<div class="field"><label>Precio venta</label><input class="input" name="price" type="number" min="0" step="0.5" value="0"></div>' +
        '</div>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-modal-close>Cancelar</button><button class="btn btn-primary" type="submit">Agregar</button></div>' +
      '</form>',
      { focus: 'input[name=desc]' }
    );
    document.getElementById('itemForm').onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      store().addCatalogItem({ desc: f.desc.value, cat: f.cat.value, unit: f.unit.value, cost: f.cost.value, price: f.price.value });
      SC.ui.closeModal();
      SC.ui.toast('Ítem agregado', 'ok');
      render();
    };
  }

  function newUserModal() {
    SC.ui.modal(
      '<div class="modal-head"><h3>Nuevo usuario</h3><button class="icon-btn" data-modal-close>' + SC.ui.icon('x', 16) + '</button></div>' +
      '<form id="userForm"><div class="modal-body">' +
        '<div class="grid-2">' +
          '<div class="field"><label>Nombre</label><input class="input" name="name" required></div>' +
          '<div class="field"><label>Usuario</label><input class="input" name="username" placeholder="jperez" required></div>' +
        '</div>' +
        '<div class="field"><label>Email</label><input class="input" name="email" type="email"></div>' +
        '<div class="field"><label>Contraseña</label><input class="input" name="password" type="password" minlength="6" required></div>' +
        '<div class="grid-2">' +
          '<div class="field"><label>Rol</label><select class="select" name="role"><option value="user">Usuario</option><option value="superadmin">Superadmin</option></select></div>' +
          '<div class="field"><label>Plan</label><select class="select" name="plan"><option value="basico">Básico</option><option value="pro" selected>Pro</option><option value="empresa">Empresa</option></select></div>' +
        '</div>' +
        '<label class="check"><input type="checkbox" name="owner"> <span class="small">Licencia de propietario (gratis para siempre)</span></label>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-modal-close>Cancelar</button><button class="btn btn-primary" type="submit">Crear usuario</button></div>' +
      '</form>',
      { focus: 'input[name=name]' }
    );
    document.getElementById('userForm').onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      const res = SC.auth.createUser({
        name: f.name.value, username: f.username.value, email: f.email.value,
        password: f.password.value, role: f.role.value, plan: f.plan.value, owner: f.owner.checked
      });
      if (!res.ok) { SC.ui.toast(res.error, 'bad'); return; }
      SC.ui.closeModal();
      SC.ui.toast('Usuario creado', 'ok');
      render();
    };
  }

  function resetPassModal(userId) {
    const u = (store().get().users || []).find((x) => x.id === userId);
    if (!u) return;
    SC.ui.modal(
      '<div class="modal-head"><h3>Cambiar contraseña · ' + esc(u.username) + '</h3><button class="icon-btn" data-modal-close>' + SC.ui.icon('x', 16) + '</button></div>' +
      '<form id="resetForm"><div class="modal-body">' +
        '<div class="field"><label>Nueva contraseña</label><input class="input" name="password" type="password" minlength="6" required></div>' +
        '<p class="hint">Se guarda con hash SHA-256 + salt. Mínimo 6 caracteres.</p>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-modal-close>Cancelar</button><button class="btn btn-primary" type="submit">Guardar</button></div>' +
      '</form>',
      { focus: 'input[name=password]' }
    );
    document.getElementById('resetForm').onsubmit = (e) => {
      e.preventDefault();
      const res = SC.auth.resetPassword(userId, e.target.password.value);
      if (!res.ok) { SC.ui.toast(res.error, 'bad'); return; }
      SC.ui.closeModal();
      SC.ui.toast('Contraseña actualizada', 'ok');
    };
  }

  /* ---------- Asistente ---------- */
  function sendChat(text) {
    const t = (text || '').trim();
    if (!t) return;
    const cs = views().chatState;
    cs.messages.push({ role: 'user', text: t });
    const res = SC.ai.chat(t);
    cs.messages.push({ role: 'ai', text: res.reply });
    if (res.plan) cs.lastPlan = res.plan;
    render();
  }

  /* ---------- PWA ---------- */
  let deferredPrompt = null;
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    refreshInstallButtons();
  });

  function refreshInstallButtons() {
    const btns = document.querySelectorAll('[data-act="install"]');
    btns.forEach((b) => {
      if (deferredPrompt && !isStandalone()) b.classList.remove('hidden');
      else b.classList.add('hidden');
    });
  }

  async function installApp() {
    if (!deferredPrompt) {
      SC.ui.toast('Para instalar: menú del navegador → “Instalar aplicación”.', '');
      return;
    }
    deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted') SC.ui.toast('App instalada', 'ok');
    deferredPrompt = null;
    refreshInstallButtons();
  }

  /* ---------- Delegación de clics ---------- */
  document.addEventListener('click', (e) => {
    const el = (sel) => e.target.closest(sel);

    const themeBtn = el('[data-theme-set]');
    if (themeBtn) {
      const mode = SC.ui.theme.set(themeBtn.getAttribute('data-theme-set'));
      document.querySelectorAll('[data-theme-set]').forEach((b) => {
        const on = b.getAttribute('data-theme-set') === mode;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      return;
    }

    const planPage = el('[data-plan-page]');
    if (planPage) {
      SC.project.loadPlanPage(planPage.getAttribute('data-plan-page'));
      return;
    }
    const planOpen = el('[data-plan-open]');
    if (planOpen) { SC.project.openPlanPdf(); return; }
    const photoOpen = el('[data-photo-open]');
    if (photoOpen) { SC.project.openPhoto(photoOpen.getAttribute('data-photo-open')); return; }
    const photoDel = el('[data-photo-del]');
    if (photoDel) {
      SC.project.deletePhoto(photoDel.getAttribute('data-photo-del'));
      return;
    }

    const cableTypeBtn = el('[data-cable-type]');
    if (cableTypeBtn) {
      const p = store().getProject(SC.project.ctx.id);
      const cb = p && (p.survey.cables || []).find((c) => c.id === cableTypeBtn.getAttribute('data-cable-type'));
      if (cb) {
        SC.project.pushUndo();
        cb.type = cb.type === 'fibra' ? 'utp' : 'fibra';
        store().save(); render();
        SC.ui.toast('Enlace cambiado a ' + (cb.type === 'fibra' ? 'fibra óptica' : 'UTP Cat6'), 'ok');
      }
      return;
    }

    const toolBtn = el('[data-tool], [data-fs-tool]');
    if (toolBtn) {
      const c = SC.project.ctx;
      const nt = toolBtn.getAttribute('data-tool') || toolBtn.getAttribute('data-fs-tool');
      if (c.draft && c.tool !== nt) c.draft = null;
      c.tool = nt;
      c.addMode = nt === 'camera';
      c.calibPts = [];
      c.planAdjust = false;
      render();
      return;
    }
    const zoomBtn = el('[data-view-zoom]');
    if (zoomBtn) {
      const c = SC.project.ctx;
      c.view = c.view || { z: 1, x: 0, y: 0 };
      const act2 = zoomBtn.getAttribute('data-view-zoom');
      if (act2 === 'in') c.view.z = Math.min(4, (c.view.z || 1) * 1.25);
      else if (act2 === 'out') c.view.z = Math.max(1, (c.view.z || 1) / 1.25);
      else { c.view.z = 1; c.view.x = 0; c.view.y = 0; }
      render();
      return;
    }

    const nav = el('[data-nav]');
    if (nav) {
      const n = nav.getAttribute('data-nav');
      if (n === 'landing') go('#/');
      else go('#/app/' + n);
      return;
    }

    const proj = el('[data-project]');
    if (proj && !el('button')) { go('#/app/project/' + proj.getAttribute('data-project')); return; }

    const tab = el('[data-tab]');
    if (tab) {
      SC.project.ctx.tab = tab.getAttribute('data-tab');
      go('#/app/project/' + SC.project.ctx.id + '/' + SC.project.ctx.tab);
      return;
    }

    const filter = el('[data-filter]');
    if (filter) { SC.state.projectFilter = filter.getAttribute('data-filter'); render(); return; }

    const cycle = el('[data-cycle]');
    if (cycle) {
      const c = cycle.getAttribute('data-cycle');
      document.querySelectorAll('#billingToggle button').forEach((b) => b.classList.toggle('active', b === cycle));
      document.getElementById('pricingGrid').innerHTML = views().pricingHTML(c);
      return;
    }

    const planBtn = el('[data-plan][data-act="signup"]');
    if (planBtn) { go('#/signup?plan=' + planBtn.getAttribute('data-plan')); return; }

    const nodeDel = el('[data-node-del]');
    if (nodeDel) {
      const p = store().getProject(SC.project.ctx.id);
      if (p && p.survey) {
        SC.project.pushUndo();
        const nid = nodeDel.getAttribute('data-node-del');
        p.survey.nodes = (p.survey.nodes || []).filter((n) => n.id !== nid);
        SC.project.ctx.selectedNode = null;
        store().save(); render();
        SC.ui.toast('Equipo eliminado', 'ok');
      }
      return;
    }

    const camDel = el('[data-cam-del]');
    if (camDel) {
      SC.project.deleteCamera(camDel.getAttribute('data-cam-del'));
      return;
    }

    const camSel = el('[data-cam-select]');
    if (camSel) {
      SC.project.ctx.selected = camSel.getAttribute('data-cam-select');
      SC.project.ctx.selectedNode = null;
      render();
      return;
    }

    const delClient = el('[data-del-client]');
    if (delClient) {
      const id = delClient.getAttribute('data-del-client');
      SC.ui.confirm('¿Eliminar este cliente? Sus proyectos quedarán sin cliente.', () => {
        store().deleteClient(id); render(); SC.ui.toast('Cliente eliminado', 'ok');
      });
      return;
    }

    const delItem = el('[data-del-item]');
    if (delItem) {
      store().deleteCatalogItem(delItem.getAttribute('data-del-item'));
      render();
      return;
    }

    const itemDel = el('[data-item-del]');
    if (itemDel) {
      const p = store().getProject(SC.project.ctx.id);
      p.quote.items = p.quote.items.filter((i) => i.id !== itemDel.getAttribute('data-item-del'));
      store().save(); render(); return;
    }

    const chkDel = el('[data-check-del]');
    if (chkDel) {
      const p = store().getProject(SC.project.ctx.id);
      p.checklist = p.checklist.filter((c) => c.id !== chkDel.getAttribute('data-check-del'));
      store().save(); render(); return;
    }

    const aiPrompt = el('[data-ai-prompt]');
    if (aiPrompt) { sendChat(aiPrompt.getAttribute('data-ai-prompt')); return; }

    const userReset = el('[data-user-reset]');
    if (userReset) { resetPassModal(userReset.getAttribute('data-user-reset')); return; }

    const userToggle = el('[data-user-toggle]');
    if (userToggle) {
      const res = SC.auth.toggleUser(userToggle.getAttribute('data-user-toggle'));
      if (!res.ok) SC.ui.toast(res.error, 'bad');
      render();
      return;
    }

    const userDel = el('[data-user-del]');
    if (userDel) {
      const id = userDel.getAttribute('data-user-del');
      const u = (store().get().users || []).find((x) => x.id === id);
      SC.ui.confirm('¿Eliminar al usuario ' + (u ? u.username : '') + '?', () => {
        const res = SC.auth.deleteUser(id);
        if (!res.ok) SC.ui.toast(res.error, 'bad');
        else SC.ui.toast('Usuario eliminado', 'ok');
        render();
      }, 'Eliminar usuario');
      return;
    }

    const act = el('[data-act]');
    if (!act) return;
    const a = act.getAttribute('data-act');

    switch (a) {
      case 'signup': go('#/signup?plan=' + (act.getAttribute('data-plan') || 'pro')); break;
      case 'login': go('#/login'); break;
      case 'logout': SC.auth.logout(); SC.ui.toast('Sesión cerrada', ''); go('#/login'); break;
      case 'new-user': newUserModal(); break;
      case 'demo': {
        const res = SC.auth.loginDemo();
        if (!res.ok) { SC.ui.toast(res.error, 'bad'); break; }
        if (!store().listProjects().length) store().seedDemo();
        SC.ui.toast('Demo cargada', 'ok');
        go('#/app/dashboard');
        break;
      }
      case 'install': installApp(); break;
      case 'new-project': newProjectModal(); break;
      case 'new-client': newClientModal(); break;
      case 'new-item': newItemModal(); break;
      case 'del-project': {
        const id = SC.project.ctx.id;
        SC.ui.confirm('¿Eliminar este proyecto y su cotización?', () => {
          store().deleteProject(id);
          SC.files.delPrefix('plan:' + id);
          SC.files.delPrefix('photo:' + id + ':');
          go('#/app/projects'); SC.ui.toast('Proyecto eliminado', 'ok');
        }, 'Eliminar proyecto');
        break;
      }
      case 'print-quote': SC.project.printQuote(SC.project.ctx.id); break;
      case 'print-dossier': SC.project.printDossier(SC.project.ctx.id); break;
      case 'survey-fullscreen': {
        const c = SC.project.ctx;
        c.fullscreen = !c.fullscreen;
        render();
        break;
      }
      case 'plan-adjust': {
        const c = SC.project.ctx;
        c.planAdjust = !c.planAdjust;
        if (c.planAdjust) { c.draft = null; c.tool = 'select'; c.selected = null; c.selectedNode = null; }
        render();
        break;
      }
      case 'plan-zoom-in': SC.project.planZoom(1.25); break;
      case 'plan-zoom-out': SC.project.planZoom(0.8); break;
      case 'plan-reset': SC.project.planReset(); break;
      case 'survey-add': {
        SC.project.ctx.tool = SC.project.ctx.tool === 'camera' ? 'select' : 'camera';
        SC.project.ctx.addMode = SC.project.ctx.tool === 'camera';
        render();
        break;
      }
      case 'draft-finish': SC.project.finishDraft(); break;
      case 'draft-cancel': SC.project.ctx.draft = null; SC.project.ctx.calibPts = []; render(); break;
      case 'survey-undo': SC.project.undo(); break;
      case 'cam-dup': {
        const p = store().getProject(SC.project.ctx.id);
        const src = p.survey.cameras.find((c) => c.id === SC.project.ctx.selected);
        if (!src) break;
        SC.project.pushUndo();
        const copy = Object.assign({}, src, {
          id: store().uid('cam'), label: src.label + 'B',
          x: Math.min(990, src.x + 28), y: Math.min(690, src.y + 28)
        });
        p.survey.cameras.push(copy);
        SC.project.ctx.selected = copy.id;
        SC.project.ctx.selectedNode = null;
        store().save(); render();
        SC.ui.toast('Cámara duplicada', 'ok');
        break;
      }
      case 'cam-del-sel': {
        if (SC.project.ctx.selected) SC.project.deleteCamera(SC.project.ctx.selected);
        break;
      }
      case 'design-to-quote': {
        const p = store().getProject(SC.project.ctx.id);
        const n = SC.project.designToQuote(p);
        if (n) {
          SC.ui.toast(n + ' ítems del diseño agregados a la cotización', 'ok');
          SC.project.ctx.tab = 'cotizacion';
          go('#/app/project/' + p.id + '/cotizacion');
        }
        break;
      }
      case 'plan-clear': {
        const p = store().getProject(SC.project.ctx.id);
        p.survey.image = null;
        delete p.survey.planDoc;
        store().save();
        SC.files.del('plan:' + p.id);
        render();
        break;
      }
      case 'add-item': {
        const sel = document.getElementById('addItemSelect');
        if (!sel || !sel.value) return;
        const c = store().listCatalog().find((x) => x.id === sel.value);
        const p = store().getProject(SC.project.ctx.id);
        p.quote.items.push({ id: store().uid('qi'), desc: c.desc, qty: 1, price: c.price, cost: c.cost });
        store().save(); render();
        break;
      }
      case 'add-custom': {
        const p = store().getProject(SC.project.ctx.id);
        p.quote.items.push({ id: store().uid('qi'), desc: 'Ítem libre', qty: 1, price: 0, cost: 0 });
        store().save(); render();
        break;
      }
      case 'check-add': {
        const inp = document.getElementById('newCheck');
        const txt = inp ? inp.value.trim() : '';
        if (!txt) return;
        const p = store().getProject(SC.project.ctx.id);
        p.checklist.push({ id: store().uid('chk'), text: txt, done: false });
        store().save(); render();
        break;
      }
      case 'check-reset': {
        const p = store().getProject(SC.project.ctx.id);
        p.checklist.forEach((c) => { c.done = false; });
        store().save(); render();
        break;
      }
      case 'ai-clear': {
        views().chatState.messages = [];
        views().chatState.lastPlan = null;
        render();
        break;
      }
      case 'ai-apply': {
        const plan = views().chatState.lastPlan;
        if (!plan) return;
        const target = document.getElementById('applyTarget');
        const pid = target ? target.value : '';
        const p = SC.ai.apply(plan, pid);
        SC.ui.toast('Plan aplicado al proyecto', 'ok');
        go('#/app/project/' + p.id);
        break;
      }
      case 'activate-owner': {
        store().activateOwner();
        SC.ui.toast('Licencia de propietario activada. Gratis para siempre.', 'ok');
        render();
        break;
      }
      case 'set-plan': {
        const pl = act.getAttribute('data-plan');
        store().setPlan(pl, 'monthly');
        SC.ui.toast('Plan activado (modo demo)', 'ok');
        render();
        break;
      }
      case 'export': {
        const json = store().exportJSON();
        SC.ui.download('systcam-' + new Date().toISOString().slice(0, 10) + '.json', json);
        SC.ui.toast('Respaldo descargado', 'ok');
        break;
      }
      case 'reset': {
        SC.ui.confirm('Esto borra TODOS los proyectos, clientes y ajustes de este navegador. ¿Continuar?', () => {
          store().resetAll(); SC.files.clear(); go('#/'); SC.ui.toast('Datos borrados', 'ok');
        }, 'Borrar todo');
        break;
      }
    }
  });

  /* ---------- Cambios en inputs ---------- */
  document.addEventListener('change', (e) => {
    const t = e.target;

    if (t.id === 'planFile' || t.id === 'importFile' || t.id === 'logoInput' || t.id === 'photoInput') return;

    const proj = t.getAttribute('data-proj');
    if (proj) {
      const p = store().getProject(SC.project.ctx.id);
      p[proj] = t.value;
      if (proj === 'type') {
        p.checklist = (store().CHECKLISTS[t.value] || []).map((x) => ({ id: store().uid('chk'), text: x, done: false }));
      }
      store().save();
      if (proj === 'type') render();
      return;
    }

    const survey = t.getAttribute('data-survey');
    if (survey) {
      const p = store().getProject(SC.project.ctx.id);
      SC.project.pushUndo();
      p.survey[survey] = Math.max(1, Math.min(2000, Number(t.value) || 20));
      store().save(); render(); return;
    }

    const surveyNum = t.getAttribute('data-survey-num');
    if (surveyNum) {
      const p = store().getProject(SC.project.ctx.id);
      SC.project.pushUndo();
      const v = Number(t.value) || 1;
      if (surveyNum === 'days') p.survey.days = Math.max(1, Math.min(365, Math.round(v)));
      else if (surveyNum === 'hours') p.survey.hours = Math.max(1, Math.min(24, Math.round(v)));
      else p.survey[surveyNum] = v;
      store().save(); render(); return;
    }

    const camField = t.getAttribute('data-cam-field');
    if (camField) {
      const p = store().getProject(SC.project.ctx.id);
      const cam = p.survey.cameras.find((c) => c.id === SC.project.ctx.selected);
      if (!cam) return;
      SC.project.pushUndo();
      if (camField === 'modelIdx') {
        if (t.value === '') {
          cam.model = ''; cam.brand = ''; delete cam.refPrice;
        } else {
          const m = ((SC.data && SC.data.cameras) || [])[Number(t.value)];
          if (m) {
            cam.model = m.brand + ' ' + m.model;
            cam.brand = m.brand;
            cam.type = m.type;
            cam.mp = m.mp;
            cam.fov = m.hfov;
            cam.rangeM = m.ir || (m.type === 'ptz' || m.type === 'box' ? 30 : 12);
            cam.w = m.w;
            cam.poe = m.poe;
            cam.lens = m.lens;
            cam.refPrice = m.price;
          }
        }
      } else if (camField === 'label' || camField === 'type') {
        cam[camField] = t.value;
      } else if (camField === 'mp') {
        cam.mp = Number(t.value) || 4;
      } else {
        const v = Number(t.value) || 0;
        if (camField === 'fov') cam.fov = Math.max(10, Math.min(180, v));
        else if (camField === 'angle') cam.angle = ((v % 360) + 360) % 360;
        else if (camField === 'rangeM') cam.rangeM = Math.max(1, Math.min(150, v));
        else if (camField === 'heightM') cam.heightM = Math.max(0.5, Math.min(20, v));
        else if (camField === 'w') cam.w = Math.max(0, Math.min(90, v));
        else if (camField === 'mbps') cam.mbps = Math.max(0.5, Math.min(60, v));
      }
      store().save(); render();
      return;
    }

    const nodeField = t.getAttribute('data-node-field');
    if (nodeField) {
      const p = store().getProject(SC.project.ctx.id);
      const n = (p.survey.nodes || []).find((x) => x.id === SC.project.ctx.selectedNode);
      if (n) {
        SC.project.pushUndo();
        if (nodeField === 'type') {
          const d = SC.project.nodeDefaults(t.value);
          n.type = d.type; n.w = d.w; n.h = d.h; n.ports = d.ports;
        } else if (nodeField === 'ports') {
          n.ports = Math.max(0, Math.min(48, Math.round(Number(t.value) || 0)));
        } else if (nodeField === 'w' || nodeField === 'h') {
          n[nodeField] = Math.max(nodeField === 'w' ? 50 : 34, Math.min(420, Number(t.value) || (nodeField === 'w' ? 150 : 88)));
        } else {
          n[nodeField] = t.value;
        }
        store().save(); render();
      }
      return;
    }

    const itemId = t.getAttribute('data-item');
    if (itemId) {
      const p = store().getProject(SC.project.ctx.id);
      const it = p.quote.items.find((i) => i.id === itemId);
      if (it) {
        const f = t.getAttribute('data-field');
        it[f] = f === 'desc' ? t.value : Number(t.value);
        store().save(); render();
      }
      return;
    }

    const q = t.getAttribute('data-quote');
    if (q) {
      const p = store().getProject(SC.project.ctx.id);
      p.quote[q] = Number(t.value);
      store().save(); render(); return;
    }

    if (t.hasAttribute('data-quote-notes')) {
      const p = store().getProject(SC.project.ctx.id);
      p.quote.notes = t.value; store().save(); return;
    }

    const chk = t.getAttribute('data-check');
    if (chk) {
      const p = store().getProject(SC.project.ctx.id);
      const c = p.checklist.find((x) => x.id === chk);
      if (c) { c.done = t.checked; store().save(); render(); }
      return;
    }

    const photoCap = t.getAttribute('data-photo-caption');
    if (photoCap) {
      const p = store().getProject(SC.project.ctx.id);
      const ph = (p.photos || []).find((x) => x.id === photoCap);
      if (ph) { ph.caption = t.value; store().save(); }
      return;
    }

    const price = t.getAttribute('data-cat-price');
    if (price) {
      store().updateCatalogItem(price, { price: Number(t.value) });
      SC.ui.toast('Precio actualizado', 'ok');
      return;
    }
  });

  /* ---------- Formularios ---------- */
  document.addEventListener('submit', (e) => {
    const f = e.target;

    if (f.id === 'loginForm') {
      e.preventDefault();
      const res = SC.auth.login(f.username.value, f.password.value);
      const err = document.getElementById('loginError');
      if (!res.ok) {
        if (err) { err.textContent = res.error; err.style.display = 'block'; }
        const pw = f.password;
        if (pw) pw.select();
        return;
      }
      SC.ui.toast('Bienvenido, ' + (res.user.name || res.user.username), 'ok');
      go('#/app/dashboard');
      return;
    }

    if (f.id === 'signupForm') {
      e.preventDefault();
      const owner = f.owner.checked;
      const company = f.company.value.trim();
      const email = f.email.value.trim();
      const password = f.password.value;
      const plan = f.plan.value;
      const res = SC.auth.createUser({ name: company, username: email, email, password, company, plan, owner });
      if (!res.ok) { SC.ui.toast(res.error, 'bad'); return; }
      const log = SC.auth.login(email, password);
      if (!log.ok) { SC.ui.toast(log.error, 'bad'); return; }
      SC.ui.toast(owner ? 'Cuenta creada con licencia de propietario' : 'Cuenta creada. Tienes 7 días gratis.', 'ok');
      go('#/app/dashboard');
      return;
    }

    if (f.id === 'settingsForm') {
      e.preventDefault();
      store().updateSettings({
        company: f.company.value, phone: f.phone.value, email: f.email.value,
        symbol: f.symbol.value || '$', tax: Number(f.tax.value) || 0
      });
      SC.ui.toast('Datos guardados', 'ok');
      render();
      return;
    }

    if (f.id === 'chatForm') {
      e.preventDefault();
      const inp = document.getElementById('chatInput');
      const v = inp.value;
      inp.value = '';
      sendChat(v);
      return;
    }
  });

  /* ---------- Archivos ---------- */
  document.addEventListener('change', (e) => {
    const t = e.target;

    if (t.id === 'importFile' && t.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          store().importJSON(reader.result);
          SC.ui.toast('Respaldo importado', 'ok');
          render();
        } catch (err) {
          SC.ui.toast('Archivo inválido', 'bad');
        }
      };
      reader.readAsText(t.files[0]);
    }

    if (t.id === 'logoInput' && t.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        store().updateSettings({ logo: reader.result });
        SC.ui.toast('Logo cargado', 'ok');
        render();
      };
      reader.readAsDataURL(t.files[0]);
    }
  });

  /* ---------- Enter en inputs sueltos ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'newCheck') {
      e.preventDefault();
      const btn = document.querySelector('[data-act="check-add"]');
      if (btn) btn.click();
    }
  });

  /* ---------- Init ---------- */
  function init() {
    store().load();
    render();
    window.addEventListener('hashchange', render);

    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    window.addEventListener('appinstalled', () => {
      SC.ui.toast('SystCam instalada en tu equipo', 'ok');
      refreshInstallButtons();
    });
  }

  SC.app = { render, go, sendChat, installApp };
  document.addEventListener('DOMContentLoaded', init);
  if (document.readyState !== 'loading') init();
})();
