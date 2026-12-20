/* ============================================================
   SystCam — vistas de la aplicación
   ============================================================ */
window.SC = window.SC || {};
(function () {
  'use strict';

  const ui = () => SC.ui;
  const store = () => SC.store;
  const calc = () => SC.calc;
  const esc = (s) => SC.ui.esc(s);

  /* ============================================================
     LANDING
     ============================================================ */
  function heroMock() {
    return '' +
      '<div class="mock">' +
        '<div class="mock-bar"><i></i><i></i><i></i><span>systcam.app / proyecto / levantamiento</span></div>' +
        '<div class="mock-body">' +
          '<svg class="mock-svg" viewBox="0 0 640 448" xmlns="http://www.w3.org/2000/svg">' +
            '<defs><pattern id="g" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0v32" fill="none" stroke="#1c1a17" stroke-width="1"/></pattern></defs>' +
            '<rect width="640" height="448" fill="url(#g)"/>' +
            '<rect x="40" y="40" width="560" height="368" fill="#111110" stroke="#34302a" stroke-width="2"/>' +
            '<rect x="70" y="150" width="180" height="120" fill="#171614" stroke="#3d3830"/>' +
            '<rect x="300" y="150" width="270" height="120" fill="#171614" stroke="#3d3830"/>' +
            '<rect x="70" y="300" width="500" height="128" fill="#171614" stroke="#3d3830"/>' +
            '<text x="88" y="140" fill="#8d8679" font-size="10" font-family="Consolas, monospace" letter-spacing="1.5">RECEPCIÓN</text>' +
            '<text x="318" y="140" fill="#8d8679" font-size="10" font-family="Consolas, monospace" letter-spacing="1.5">SALA DE VENTAS</text>' +
            '<text x="88" y="290" fill="#8d8679" font-size="10" font-family="Consolas, monospace" letter-spacing="1.5">BODEGA</text>' +
            // conos de cobertura
            '<path d="M120 250 L40 290 A104 104 0 0 1 200 290 Z" fill="#f26a1b" opacity=".24" stroke="#f26a1b" stroke-opacity=".75"/>' +
            '<path d="M470 250 L360 300 A140 140 0 0 1 580 300 Z" fill="#f26a1b" opacity=".22" stroke="#f26a1b" stroke-opacity=".75"/>' +
            '<path d="M420 380 L320 420 A128 128 0 0 1 520 420 Z" fill="#f26a1b" opacity=".17" stroke="#f26a1b" stroke-opacity=".6"/>' +
            // ruta de cableado
            '<polyline points="120,250 120,272 330,272 330,330 540,330 540,380 600,380" fill="none" stroke="#f26a1b" stroke-width="2" stroke-dasharray="7 5" opacity=".85"/>' +
            // cámaras
            '<g><circle cx="120" cy="250" r="9" fill="#efeae0" stroke="#0c0c0b" stroke-width="2"/><circle cx="120" cy="250" r="3.5" fill="#0c0c0b"/></g>' +
            '<g><circle cx="470" cy="250" r="9" fill="#efeae0" stroke="#0c0c0b" stroke-width="2"/><circle cx="470" cy="250" r="3.5" fill="#0c0c0b"/></g>' +
            '<g><circle cx="420" cy="380" r="9" fill="#efeae0" stroke="#0c0c0b" stroke-width="2"/><circle cx="420" cy="380" r="3.5" fill="#0c0c0b"/></g>' +
            '<g><rect x="586" y="366" width="28" height="28" rx="3" fill="#f26a1b"/><text x="600" y="385" fill="#140a04" font-size="10" font-weight="700" font-family="Consolas, monospace" text-anchor="middle">NVR</text></g>' +
            '<rect x="56" y="56" width="128" height="20" rx="2" fill="#0c0c0b" stroke="#3d3830"/>' +
            '<text x="66" y="70" fill="#f59a5e" font-size="9" font-family="Consolas, monospace" letter-spacing="1">3 CÁMARAS · 20 m</text>' +
          '</svg>' +
          '<div class="mock-side">' +
            '<div class="mock-kpi"><b>24</b><span>Cámaras</span></div>' +
            '<div class="mock-kpi"><b>8.4 TB</b><span>Almacenaje</span></div>' +
            '<div class="mock-kpi"><b>186 W</b><span>PoE</span></div>' +
            '<div class="mock-kpi"><b>312 m</b><span>Cableado</span></div>' +
            '<div class="mock-kpi"><b>$4.280</b><span>Cotizado</span></div>' +
            '<div class="mock-kpi"><b class="mock-ok">92%</b><span>Checklist</span></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function pricingHTML(cycle) {
    const plans = store().PLANS;
    return Object.values(plans).map((p) => {
      const price = cycle === 'annual' ? Math.round(p.annual / 12) : p.monthly;
      return '' +
        '<div class="price-card ' + (p.popular ? 'popular' : '') + '">' +
          (p.popular ? '<div class="pop-tag">MÁS ELEGIDO</div>' : '') +
          '<h3>' + esc(p.name) + '</h3>' +
          '<div class="tagline">' + esc(p.tagline) + '</div>' +
          '<div class="price"><span class="num">$' + price + '</span><span class="per">/mes</span></div>' +
          '<div class="price-note">' + (cycle === 'annual' ? 'Facturado $' + p.annual + ' al año · ahorras ' + Math.round((1 - p.annual / (p.monthly * 12)) * 100) + '%' : 'Sin contrato. Cancela cuando quieras.') + '</div>' +
          '<ul>' + p.features.map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
          '<button class="btn ' + (p.popular ? 'btn-primary' : '') + ' btn-block" data-act="signup" data-plan="' + p.id + '">Probar 7 días gratis</button>' +
        '</div>';
    }).join('');
  }

  function landing() {
    const user = window.SC && SC.auth ? SC.auth.currentUser() : null;
    const acc = store().getAccount();
    const owner = store().isOwner();
    return '' +
      '<header class="l-header"><div class="wrap">' +
        '<a class="brand" href="#/">' + ui().logo() + '</a>' +
        '<nav class="l-nav">' +
          '<a href="#funciones">Funciones</a>' +
          '<a href="#precios">Precios</a>' +
          '<a href="#como">Cómo funciona</a>' +
          '<a href="#faq">Preguntas</a>' +
        '</nav>' +
        '<div class="row">' +
          ui().themeSwitch() +
          (user
            ? '<button class="btn btn-primary" data-nav="dashboard">Ir al panel</button>'
            : '<button class="btn btn-ghost hide-sm" data-act="login">Iniciar sesión</button>' +
              '<button class="btn btn-primary" data-act="signup" data-plan="pro">Probar gratis</button>') +
          '<button class="icon-btn hidden" data-act="install" id="installBtn" title="Instalar app">' + ui().icon('install', 17) + '</button>' +
        '</div>' +
      '</div></header>' +

      '<section class="l-hero"><div class="wrap">' +
        '<div>' +
          '<div class="eyebrow"><span class="dot"></span> 7 días gratis · sin tarjeta · instálala como app</div>' +
          '<h1>Del plano a la entrega:<br><span class="grad">CCTV, redes e infra</span><br>en un solo lugar.</h1>' +
          '<p class="lead">Dibuja las cámaras sobre el plano, calcula lente, FOV, DORI, disco y switches PoE. Cotiza en PDF y entrega con checklist firmado. Diseñado para instaladores de Latinoamérica.</p>' +
          '<div class="cta">' +
            '<button class="btn btn-primary btn-lg" data-act="signup" data-plan="pro">Empezar prueba de 7 días</button>' +
            '<button class="btn btn-lg" data-act="demo">Ver demo con datos</button>' +
          '</div>' +
          '<div class="hero-facts">' +
            '<div class="hero-fact"><strong>$9 /mes</strong><span>Plan inicial</span></div>' +
            '<div class="hero-fact"><strong>3 planes</strong><span>Desde 1 usuario</span></div>' +
            '<div class="hero-fact"><strong>100% local</strong><span>Tus datos en tu equipo</span></div>' +
          '</div>' +
        '</div>' +
        '<div>' + heroMock() + '</div>' +
      '</div></section>' +

      '<section class="section alt" id="funciones"><div class="wrap">' +
        '<div class="section-head"><h2>Todo el proyecto, no solo la cotización</h2><p>Las herramientas de CCTV sueltas cuestan cientos de dólares y no hablan entre sí. SystCam une diseño, cálculo, cotización y entrega.</p></div>' +
        '<div class="features">' +
          feature('camera', 'Levantamiento sobre plano', 'Sube la imagen del plano y arrastra las cámaras. Ves el cono de cobertura real según lente y ángulo.') +
          feature('ruler', 'Cálculo DORI y lente', '¿A qué distancia identificas una cara? SystCam te dice píxeles por metro, FOV y la lente necesaria.') +
          feature('disk', 'Disco y ancho de banda', 'Calcula TB reales según cámaras, bitrate, horas y días de grabación, con margen de seguridad.') +
          feature('bolt', 'PoE y switches', 'Suma el consumo de las cámaras y elige el switch con presupuesto suficiente y margen del 25%.') +
          feature('box', 'Catálogo de marcas', 'Hikvision, Dahua, Axis, Bosch, Hanwha, Uniview, TP-Link, Ubiquiti y más, con especificaciones y precios referenciales.') +
          feature('shield', 'Cotización y entrega', 'PDF con tu logo, checklist por etapa, fotos y acta de entrega. Todo listo para el cliente.') +
        '</div>' +
      '</div></section>' +

      '<section class="section"><div class="wrap split">' +
        '<div>' +
          '<div class="eyebrow">Asistente de proyecto</div>' +
          '<h2 class="mt-16" style="font-size:clamp(26px,3vw,34px)">Escribe el proyecto y SystCam lo arma</h2>' +
          '<p class="muted mt-16">“Minimarket, 12 cámaras, identificar caras en cajas, patente en el acceso, 30 días de grabación, Hikvision.”</p>' +
          '<ul class="checks">' +
            '<li>Elige modelos reales según marca, resolución y si es interior o exterior</li>' +
            '<li>Verifica que la distancia alcance para el objetivo (DORI)</li>' +
            '<li>Calcula NVR, switch PoE, discos, cable, conectores y mano de obra</li>' +
            '<li>Genera la cotización y el checklist listos para editar</li>' +
          '</ul>' +
          '<div class="cta"><button class="btn btn-primary" data-act="signup" data-plan="pro">Probar el asistente</button></div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><h2>Vista previa del asistente</h2><span class="badge badge-accent">Motor local</span></div>' +
          '<div class="card-body col" style="gap:12px">' +
            '<div class="preview-prompt">“Necesito 16 cámaras para una bodega, perímetro de 40 m, identificar patentes en el portón y 45 días de grabación.”</div>' +
            '<div class="preview-plan">' +
              '<b>Plan generado</b><br>16 cámaras · 2× NVR 16ch · switch 24 PoE 250W<br>8.9 TB · 420 m de cable · 34 conectores<br><span class="amt">$6.840 + IVA</span>' +
            '</div>' +
            '<div class="hint">Motor experto local: funciona sin internet ni API keys. Se puede conectar un LLM real más adelante.</div>' +
          '</div>' +
        '</div>' +
      '</div></section>' +

      '<section class="section alt" id="precios"><div class="wrap">' +
        '<div class="section-head"><h2>Precios honestos, en dólares</h2><p>Menos que una cámara al mes. Sin contratos ni letra chica. 7 días de prueba en todos los planes.</p></div>' +
        '<div class="row between wrap"><div class="billing-toggle" id="billingToggle">' +
          '<button data-cycle="monthly" class="active">Mensual</button>' +
          '<button data-cycle="annual">Anual <span class="save">-20%</span></button>' +
        '</div><span class="hint">Precios en USD. Impuestos locales no incluidos.</span></div>' +
        '<div class="pricing" id="pricingGrid">' + pricingHTML('monthly') + '</div>' +
        '<p class="hint mt-16">¿Eres el dueño del proyecto? Puedes activar la <b>licencia de propietario</b> gratis para siempre desde el panel, en Plan.</p>' +
      '</div></section>' +

      '<section class="section" id="como"><div class="wrap">' +
        '<div class="section-head"><h2>Cómo funciona</h2><p>De la visita al acta firmada en cuatro pasos.</p></div>' +
        '<div class="steps">' +
          step('Describe el sitio', 'Escribe tipo de sitio, cantidad de cámaras y qué necesitas ver. El asistente arma el diseño base.') +
          step('Ajusta el levantamiento', 'Sube el plano, mueve las cámaras y corrige lentes, ángulos y distancias.') +
          step('Cotiza', 'Revisa el BOM, pon tu margen, descuento e IVA. Exporta el PDF con tu logo.') +
          step('Ejecuta y entrega', 'Checklist por etapa, fotos y acta de entrega. Todo queda en el proyecto.') +
        '</div>' +
      '</div></section>' +

      '<section class="section alt" id="faq"><div class="wrap">' +
        '<div class="section-head"><h2>Preguntas frecuentes</h2></div>' +
        '<div class="faq">' +
          faq('¿Los precios de las cámaras son reales?', 'Son precios referenciales en USD para dimensionar el proyecto. Varían por país, distribuidor y volumen. Puedes editar cada precio en el catálogo y en la cotización.') +
          faq('¿La IA necesita internet o una API key?', 'No. El asistente es un motor experto local que corre en tu equipo. Si más adelante quieres un LLM real, se conecta cambiando una función.') +
          faq('¿Funciona sin internet?', 'Sí. Es una PWA: se instala y funciona offline. Los datos se guardan en tu navegador (localStorage) y puedes exportarlos a JSON.') +
          faq('¿Puedo usarlo gratis?', 'Sí, el dueño puede activar la licencia de propietario desde Plan → Licencia. Los planes de pago son para otros instaladores que usen la app.') +
          faq('¿Sirve para redes e infraestructura?', 'Sí. El mismo proyecto maneja CCTV, redes e infraestructura, con checklist y cotización propios para cada tipo.') +
        '</div>' +
      '</div></section>' +

      '<section class="section"><div class="wrap"><div class="cta-band">' +
        '<h2>Tu próximo proyecto, armado en 5 minutos</h2>' +
        '<p>Prueba 7 días sin tarjeta. Si te sirve, el plan más barato cuesta menos que un conector mal puesto.</p>' +
        '<button class="btn btn-primary btn-lg" data-act="signup" data-plan="pro">Empezar ahora</button>' +
        (owner ? '' : '<button class="btn btn-lg" data-act="demo" style="margin-left:8px">Ver demo</button>') +
      '</div></div></section>' +

      '<footer class="l-footer"><div class="wrap">' +
        '<div class="row">' + ui().logo() + '</div>' +
        '<div>Proyectos CCTV · Redes · Infraestructura · Hecho para instaladores</div>' +
        '<div class="row"><a href="#precios">Precios</a><a href="#faq">Ayuda</a></div>' +
      '</div></footer>';
  }

  function feature(icon, title, text) {
    return '<div class="feature"><div class="fi">' + ui().icon(icon, 19) + '</div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></div>';
  }
  function step(t, d) {
    return '<div class="step"><h3>' + esc(t) + '</h3><p>' + esc(d) + '</p></div>';
  }
  function faq(q, a) {
    return '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>';
  }

  /* ============================================================
     ACCESO — composición editorial (izquierda blanca con fotos,
     derecha panel oscuro con el formulario)
     ============================================================ */
  function authTile(cls, img, title, desc) {
    return '<figure class="lg-tile ' + cls + '">' +
      '<img src="assets/img/' + img + '" alt="' + esc(title) + '" loading="lazy">' +
      '<figcaption class="lg-cap"><b>' + esc(title) + '</b><span>' + esc(desc) + '</span></figcaption>' +
    '</figure>';
  }

  function authShowcase(kind) {
    const isLogin = kind === 'login';
    return '' +
      '<section class="login-showcase">' +
        '<div class="login-top">' +
          '<a class="brand" href="#/">' + ui().logo() + '</a>' +
          '<a class="back-link" href="#/">← Volver al sitio</a>' +
        '</div>' +
        '<div class="login-copy">' +
          '<span class="kicker">' + (isLogin ? 'Sistemas de seguridad electrónica · CCTV · Redes · Infraestructura' : 'Prueba de 7 días · Sin tarjeta') + '</span>' +
          '<h1>' + (isLogin ? 'Del plano al <em>rack</em>, con números que se sostienen.' : 'Arma tu próximo proyecto <em>en terreno</em>.') + '</h1>' +
          '<p>' + (isLogin
            ? 'Levantamiento sobre el plano real, rutas de cableado medidas, DORI, PoE, switches, discos y cotización con tu margen. Todo en una sola mesa de trabajo.'
            : 'Crea tu cuenta, sube el plano en PDF o la foto del croquis, dibuja la cobertura y el cableado, y entrega una propuesta técnica y una cotización en regla.') + '</p>' +
          '<div class="login-specs">' +
            '<span><b>DORI</b>EN 62676-4</span>' +
            '<span><b>PoE</b>802.3af / at</span>' +
            '<span><b>Cableado</b>UTP Cat6 · Fibra</span>' +
            '<span><b>Video</b>H.264 / H.265</span>' +
          '</div>' +
        '</div>' +
        '<div class="login-gallery" aria-label="Especialidades de SystCam">' +
          authTile('lg-1', 'login-camaras.jpg', '01 · CCTV', 'Cobertura, lentes y cálculo DORI por zona') +
          authTile('lg-2', 'login-fibra.jpg', '02 · Fibra óptica', 'Backbone, enlaces y cableado estructurado') +
          authTile('lg-3', 'login-domo.jpg', '03 · Domos', 'Ángulo, altura de montaje y alcance real') +
          authTile('lg-4', 'login-red.jpg', '04 · Redes', 'Switches PoE, puertos y ancho de banda') +
          authTile('lg-5', 'login-rack.jpg', '05 · Infraestructura', 'Racks, energía, canalizaciones y certificación') +
        '</div>' +
        '<p class="login-foot">Fotografías de referencia: Unsplash (CCTV, red, rack) y Wikimedia Commons (fibra óptica CC0; domo CC BY-SA, autor por confirmar). SystCam es una app independiente; las marcas se usan solo como referencia técnica.</p>' +
      '</section>';
  }

  /* ============================================================
     SIGNUP
     ============================================================ */
  function signup(plan) {
    const plans = store().PLANS;
    const sel = plan || 'pro';
    return '' +
      '<div class="login-page">' +
        authShowcase('signup') +
        '<section class="login-panel">' +
          '<div class="login-card">' +
            '<span class="card-kicker">Cuenta nueva</span>' +
            '<h2>Empieza tus 7 días gratis</h2>' +
            '<p class="sub">Sin tarjeta. Instala la app, arma un proyecto de prueba y decide después.</p>' +
            '<form id="signupForm" class="col" style="gap:14px;margin-top:22px">' +
              '<div class="field"><label>Empresa o tu nombre</label><input class="input" name="company" placeholder="Andes Seguridad SpA" required></div>' +
              '<div class="field"><label>Email</label><input class="input" name="email" type="email" placeholder="tu@empresa.cl" required></div>' +
              '<div class="field"><label>Contraseña</label><input class="input" name="password" type="password" placeholder="Mínimo 6 caracteres" minlength="6" required></div>' +
              '<div class="field"><label>Plan</label><select class="select" name="plan">' +
                Object.values(plans).map((p) => '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.name) + ' — $' + p.monthly + '/mes</option>').join('') +
              '</select></div>' +
              '<label class="check"><input type="checkbox" name="owner" id="ownerChk"> <span>Soy el propietario: activar licencia <b>gratis para siempre</b></span></label>' +
              '<button class="btn btn-primary btn-lg btn-block" type="submit">Crear cuenta y entrar</button>' +
              '<p class="hint center">Al crear la cuenta aceptas usar precios referenciales y verificar las especificaciones con tu proveedor.</p>' +
              '<div class="actions-row">' +
                '<a href="#/login" class="link-quiet">Ya tengo cuenta</a>' +
                '<button type="button" class="btn btn-ghost btn-sm" data-act="demo">Ver demo con datos</button>' +
              '</div>' +
            '</form>' +
            '<div class="login-meta">' + ui().icon('shield', 14) + '<span>7 días de acceso completo. Tus datos quedan en tu equipo.</span></div>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  /* ============================================================
     SHELL
     ============================================================ */
  const NAV = [
    { id: 'dashboard', label: 'Panel', icon: 'grid' },
    { id: 'projects', label: 'Proyectos', icon: 'folder' },
    { id: 'clients', label: 'Clientes', icon: 'users' },
    { id: 'catalog', label: 'Catálogo', icon: 'box' },
    { id: 'assistant', label: 'Asistente IA', icon: 'bolt' },
    { id: 'plan', label: 'Plan y ajustes', icon: 'card' }
  ];

  function trialCard() {
    const acc = store().getAccount();
    if (!acc) return '';
    if (store().isOwner()) {
      return '<div class="trial-card"><div class="row between"><b>Licencia de propietario</b><span class="badge badge-ok">Gratis</span></div>' +
        '<p class="muted small mt-8">Acceso completo, sin vencimiento.</p></div>';
    }
    if (acc.status === 'active') {
      return '<div class="trial-card"><div class="row between"><b>Plan ' + esc(store().PLANS[acc.plan] ? store().PLANS[acc.plan].name : acc.plan) + '</b><span class="badge badge-ok">Activo</span></div>' +
        '<p class="muted small mt-8">Gracias por confiar en SystCam.</p></div>';
    }
    const left = store().trialDaysLeft();
    const pct = Math.round((left / store().TRIAL_DAYS) * 100);
    return '<div class="trial-card ' + (left <= 0 ? 'expired' : '') + '">' +
      '<div class="row between"><b>Prueba gratis</b><span class="badge ' + (left <= 0 ? 'badge-bad' : 'badge-accent') + '">' + left + ' días</span></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<p class="muted small">' + (left <= 0 ? 'La prueba terminó. Activa un plan o la licencia de propietario.' : 'Quedan ' + left + ' días de acceso completo.') + '</p>' +
      '<button class="btn btn-primary btn-sm btn-block mt-8" data-nav="plan">' + (left <= 0 ? 'Activar plan' : 'Ver planes') + '</button>' +
    '</div>';
  }

  function navItems() {
    const items = NAV.slice();
    if (window.SC && SC.auth && SC.auth.isSuperadmin()) {
      items.push({ id: 'users', label: 'Usuarios', icon: 'shield' });
    }
    return items;
  }

  function shell(active, content) {
    const acc = store().getAccount() || { company: 'Mi empresa' };
    const user = window.SC && SC.auth ? SC.auth.currentUser() : null;
    const display = user ? (user.name || user.username) : acc.company;
    const initials = (display || 'SC').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    return '' +
      '<div class="app">' +
        '<aside class="sidebar">' +
          '<a class="brand" href="#/app/dashboard">' + ui().logo() + '</a>' +
          '<nav class="nav">' +
            navItems().map((n) => '<button class="nav-item ' + (active === n.id ? 'active' : '') + '" data-nav="' + n.id + '"><span class="ni">' + ui().icon(n.icon, 17) + '</span>' + n.label + '</button>').join('') +
            '<div class="nav-sep"></div>' +
            '<button class="nav-item" data-nav="landing"><span class="ni">' + ui().icon('back', 17) + '</span>Sitio público</button>' +
          '</nav>' +
          trialCard() +
          (user
            ? '<div class="user-box">' +
                '<div class="avatar">' + esc(initials) + '</div>' +
                '<div class="grow" style="min-width:0">' +
                  '<b class="ellipsis" style="display:block;font-size:12.5px">' + esc(user.name || user.username) + '</b>' +
                  '<span class="tiny ' + (user.role === 'superadmin' ? 'role-super' : 'muted') + '">' + (user.role === 'superadmin' ? '★ SUPERADMIN' : 'Usuario') + '</span>' +
                '</div>' +
                '<button class="icon-btn" data-act="logout" title="Cerrar sesión">' + ui().icon('x', 15) + '</button>' +
              '</div>'
            : '') +
        '</aside>' +
        '<div class="main">' +
          '<header class="topbar">' +
            '<div class="crumb">SystCam <span>/</span> <b>' + esc(activeLabel(active)) + '</b>' +
              (user && user.role === 'superadmin' ? ' <span class="badge badge-accent" style="margin-left:6px">SUPERADMIN</span>' : '') +
            '</div>' +
            '<div class="row">' +
              ui().themeSwitch() +
              '<button class="icon-btn hidden" data-act="install" id="installBtn2" title="Instalar app">' + ui().icon('install', 17) + '</button>' +
              '<div class="avatar" title="' + esc(display) + '">' + esc(initials) + '</div>' +
            '</div>' +
          '</header>' +
          '<main class="content">' + content + '</main>' +
        '</div>' +
      '</div>';
  }

  function activeLabel(id) {
    if (id === 'users') return 'Usuarios';
    const n = NAV.find((x) => x.id === id);
    return n ? n.label : 'Proyecto';
  }

  /* ============================================================
     DASHBOARD
     ============================================================ */
  function dashboard() {
    const projects = store().listProjects();
    const cams = projects.reduce((a, p) => a + (p.survey ? p.survey.cameras.length : 0), 0);
    const quoted = projects.reduce((a, p) => a + calc().projectTotals(p).total, 0);
    const active = projects.filter((p) => p.status !== 'cerrado').length;

    const rows = projects.slice(0, 6).map((p) => {
      const t = calc().projectTotals(p);
      return '<tr data-project="' + p.id + '">' +
        '<td><b>' + esc(p.name) + '</b><div class="tiny muted">' + esc(store().clientName(p.clientId)) + '</div></td>' +
        '<td>' + ui().badgeType(p.type) + '</td>' +
        '<td>' + (p.survey ? p.survey.cameras.length : 0) + '</td>' +
        '<td class="num">' + calc().money(t.total) + '</td>' +
        '<td>' + esc(ui().statusLabel(p.status)) + '</td>' +
      '</tr>';
    }).join('');

    return shell('dashboard', '' +
      '<div class="page-head"><div><h1>Hola de nuevo</h1><p>Esto es lo que tienes en marcha hoy.</p></div>' +
        '<div class="row"><button class="btn" data-nav="assistant">' + ui().icon('bolt', 16) + ' Armar con IA</button>' +
        '<button class="btn btn-primary" data-act="new-project">' + ui().icon('plus', 16) + ' Nuevo proyecto</button></div></div>' +
      '<div class="stats">' +
        '<div class="stat"><span>Proyectos activos</span><b>' + active + '</b><small>' + projects.length + ' en total</small></div>' +
        '<div class="stat"><span>Cámaras diseñadas</span><b>' + cams + '</b><small>en levantamientos</small></div>' +
        '<div class="stat"><span>Cotizado</span><b>' + calc().money(quoted) + '</b><small>suma de proyectos</small></div>' +
        '<div class="stat"><span>Prueba</span><b>' + (store().isOwner() ? '∞' : store().trialDaysLeft() + ' d') + '</b><small>' + (store().isOwner() ? 'licencia de propietario' : 'restantes') + '</small></div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><h2>Proyectos recientes</h2><button class="btn btn-sm" data-nav="projects">Ver todos</button></div>' +
        (projects.length
          ? '<div class="card-body tight"><table class="table"><thead><tr><th>Proyecto</th><th>Tipo</th><th>Cámaras</th><th class="num">Total</th><th>Estado</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          : '<div class="empty"><div class="e-icon">📁</div><h3>Aún no hay proyectos</h3><p>Crea uno a mano o deja que el asistente lo arme por ti.</p><div class="row" style="justify-content:center;margin-top:14px"><button class="btn btn-primary" data-act="new-project">Nuevo proyecto</button><button class="btn" data-nav="assistant">Usar el asistente</button></div></div>') +
      '</div>' +
      '<div class="grid-2 mt-24">' +
        '<div class="card"><div class="card-head"><h2>Atajos</h2></div><div class="card-body col">' +
          '<button class="btn btn-block" data-act="new-project">' + ui().icon('plus', 15) + ' Crear proyecto</button>' +
          '<button class="btn btn-block" data-act="new-client">' + ui().icon('users', 15) + ' Agregar cliente</button>' +
          '<button class="btn btn-block" data-nav="catalog">' + ui().icon('box', 15) + ' Revisar catálogo y precios</button>' +
        '</div></div>' +
        '<div class="card"><div class="card-head"><h2>Asistente</h2><span class="badge badge-accent">Local</span></div><div class="card-body">' +
          '<p class="muted small">Describe el sitio y SystCam propone cámaras, NVR, switch PoE, discos y cotización.</p>' +
          '<button class="btn btn-primary btn-block mt-16" data-nav="assistant">Abrir asistente</button>' +
        '</div></div>' +
      '</div>');
  }

  /* ============================================================
     PROYECTOS
     ============================================================ */
  function projects() {
    const all = store().listProjects();
    const filter = SC.state.projectFilter || 'todos';
    const list = filter === 'todos' ? all : all.filter((p) => p.type === filter);

    const rows = list.map((p) => {
      const t = calc().projectTotals(p);
      return '<tr data-project="' + p.id + '">' +
        '<td><b>' + esc(p.name) + '</b><div class="tiny muted">' + esc(p.address || 'Sin dirección') + '</div></td>' +
        '<td>' + esc(store().clientName(p.clientId)) + '</td>' +
        '<td>' + ui().badgeType(p.type) + '</td>' +
        '<td>' + (p.survey ? p.survey.cameras.length : 0) + '</td>' +
        '<td class="num">' + calc().money(t.total) + '</td>' +
        '<td>' + esc(ui().statusLabel(p.status)) + '</td>' +
      '</tr>';
    }).join('');

    return shell('projects', '' +
      '<div class="page-head"><div><h1>Proyectos</h1><p>' + all.length + ' proyectos · CCTV, redes e infraestructura.</p></div>' +
        '<div class="row"><button class="btn" data-nav="assistant">' + ui().icon('bolt', 16) + ' Armar con IA</button>' +
        '<button class="btn btn-primary" data-act="new-project">' + ui().icon('plus', 16) + ' Nuevo proyecto</button></div></div>' +
      '<div class="chips" style="margin-bottom:16px">' +
        ['todos', 'cctv', 'redes', 'infra'].map((f) => '<button class="chip ' + (filter === f ? 'active' : '') + '" data-filter="' + f + '">' + (f === 'todos' ? 'Todos' : f.toUpperCase()) + '</button>').join('') +
      '</div>' +
      '<div class="card">' +
        (list.length
          ? '<div class="card-body tight"><table class="table"><thead><tr><th>Proyecto</th><th>Cliente</th><th>Tipo</th><th>Cámaras</th><th class="num">Total</th><th>Estado</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          : '<div class="empty"><div class="e-icon">📁</div><h3>Sin proyectos en este filtro</h3><p>Crea uno nuevo para empezar.</p><button class="btn btn-primary mt-16" data-act="new-project">Nuevo proyecto</button></div>') +
      '</div>');
  }

  /* ============================================================
     CLIENTES
     ============================================================ */
  function clients() {
    const list = store().listClients();
    const rows = list.map((c) => {
      const n = store().listProjects().filter((p) => p.clientId === c.id).length;
      return '<tr data-client="' + c.id + '">' +
        '<td><b>' + esc(c.name) + '</b><div class="tiny muted">' + esc(c.contact || '—') + '</div></td>' +
        '<td>' + esc(c.phone || '—') + '</td>' +
        '<td>' + esc(c.email || '—') + '</td>' +
        '<td>' + n + '</td>' +
        '<td class="num"><button class="icon-btn" data-del-client="' + c.id + '" title="Eliminar">' + ui().icon('trash', 15) + '</button></td>' +
      '</tr>';
    }).join('');

    return shell('clients', '' +
      '<div class="page-head"><div><h1>Clientes</h1><p>Contactos y proyectos asociados.</p></div>' +
        '<button class="btn btn-primary" data-act="new-client">' + ui().icon('plus', 16) + ' Nuevo cliente</button></div>' +
      '<div class="card">' +
        (list.length
          ? '<div class="card-body tight"><table class="table"><thead><tr><th>Cliente</th><th>Teléfono</th><th>Email</th><th>Proyectos</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          : '<div class="empty"><div class="e-icon">👥</div><h3>Sin clientes</h3><p>Agrega el primero para asociarlo a un proyecto.</p><button class="btn btn-primary mt-16" data-act="new-client">Nuevo cliente</button></div>') +
      '</div>');
  }

  /* ============================================================
     CATÁLOGO
     ============================================================ */
  function catalog() {
    const list = store().listCatalog();
    const cats = [...new Set(list.map((i) => i.cat))];
    const rows = list.map((i) => '<tr>' +
      '<td><b>' + esc(i.desc) + '</b></td>' +
      '<td>' + esc(i.cat) + '</td>' +
      '<td>' + esc(i.unit) + '</td>' +
      '<td class="num">' + calc().money(i.cost) + '</td>' +
      '<td class="num"><input class="input" style="width:90px;text-align:right;padding:5px 8px" data-cat-price="' + i.id + '" type="number" min="0" step="0.5" value="' + i.price + '"></td>' +
      '<td class="num"><button class="icon-btn" data-del-item="' + i.id + '">' + ui().icon('trash', 15) + '</button></td>' +
    '</tr>').join('');

    return shell('catalog', '' +
      '<div class="page-head"><div><h1>Catálogo de equipos</h1><p>' + list.length + ' ítems · ' + cats.length + ' categorías. Edita el precio de venta.</p></div>' +
        '<button class="btn btn-primary" data-act="new-item">' + ui().icon('plus', 16) + ' Nuevo ítem</button></div>' +
      '<div class="card"><div class="card-body tight"><table class="table">' +
        '<thead><tr><th>Ítem</th><th>Categoría</th><th>Unidad</th><th class="num">Costo</th><th class="num">Venta</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></div>' +
      '<p class="hint mt-16">Los precios son referenciales en USD. Ajústalos a tu proveedor local.</p>');
  }

  /* ============================================================
     ASISTENTE
     ============================================================ */
  const chatState = { messages: [], lastPlan: null, busy: false };

  function assistant() {
    const projects = store().listProjects();
    return shell('assistant', '' +
      '<div class="page-head"><div><h1>Asistente de proyectos</h1><p>Describe el sitio en español y armo cámaras, red, disco y cotización.</p></div>' +
        '<span class="badge badge-accent">Motor local · sin API</span></div>' +
      '<div class="grid-2" style="grid-template-columns:1fr 340px;align-items:start">' +
        '<div class="card" style="display:flex;flex-direction:column;min-height:520px">' +
          '<div class="card-head"><h2>Conversación</h2><button class="btn btn-sm" data-act="ai-clear">Limpiar</button></div>' +
          '<div id="chatLog" style="flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:12px;max-height:440px">' + chatLogHTML() + '</div>' +
          '<div style="border-top:1px solid var(--border);padding:12px">' +
            '<form id="chatForm" class="row" style="gap:8px">' +
              '<input class="input grow" id="chatInput" placeholder="Ej: minimarket 12 cámaras, identificar caras en cajas, Hikvision, 30 días" autocomplete="off">' +
              '<button class="btn btn-primary" type="submit">' + ui().icon('bolt', 16) + ' Armar</button>' +
            '</form>' +
            '<div class="chips mt-8">' +
              ['Minimarket 12 cámaras, identificar caras en cajas, Hikvision', 'Bodega 20 cámaras, perímetro 40 m, detectar, 45 días', 'Casa 6 cámaras, reconocer, presupuesto 900 USD', 'Edificio 30 cámaras, identificar accesos, Dahua'].map((t) =>
                '<button class="chip" data-ai-prompt="' + esc(t) + '">' + esc(t.length > 38 ? t.slice(0, 38) + '…' : t) + '</button>').join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="col">' +
          '<div class="card"><div class="card-head"><h2>Plan generado</h2></div><div class="card-body" id="planPanel">' + planPanelHTML() + '</div></div>' +
          '<div class="card"><div class="card-head"><h2>Qué entiende</h2></div><div class="card-body small muted col" style="gap:8px">' +
            '<div>• Tipo de sitio (minimarket, casa, bodega, edificio…)</div>' +
            '<div>• Cantidad de cámaras</div>' +
            '<div>• Objetivo: detectar / reconocer / identificar / patentes</div>' +
            '<div>• Marca preferida y resolución</div>' +
            '<div>• Días de grabación y presupuesto</div>' +
            '<div class="hint">Si falta algo, usa valores típicos y te lo avisa.</div>' +
          '</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="modal-root"></div>' +
      (projects.length ? '' : ''));
  }

  function chatLogHTML() {
    if (!chatState.messages.length) {
      return '<div class="chat-intro">Hola. Cuéntame el proyecto y lo armo completo.<br><br>' +
        'Ejemplo: <i>“Minimarket de 300 m², 12 cámaras, identificar caras en cajas y patente en el acceso, presupuesto 2.500 USD, Hikvision, 30 días de grabación.”</i></div>';
    }
    return chatState.messages.map((m) => {
      const mine = m.role === 'user';
      return '<div class="chat-row ' + (mine ? 'mine' : 'ai') + '">' +
        '<div class="chat-bubble">' + m.text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</div>' +
      '</div>';
    }).join('');
  }

  function planPanelHTML() {
    const p = chatState.lastPlan;
    if (!p) return '<p class="muted small">Aún no hay plan. Escribe el proyecto y aparecerá aquí.</p>';
    return '' +
      '<div class="col" style="gap:10px">' +
        '<div><b>' + esc(p.siteLabel) + '</b><div class="tiny muted">' + p.totalCams + ' cámaras · ' + p.camRows.length + ' zonas</div></div>' +
        '<div class="grid-2" style="gap:8px">' +
          '<div class="stat" style="padding:10px"><span>Equipos</span><b style="font-size:18px">' + calc().money(p.subtotal) + '</b></div>' +
          '<div class="stat" style="padding:10px"><span>Con IVA</span><b style="font-size:18px">' + calc().money(p.total) + '</b></div>' +
        '</div>' +
        '<div class="small muted">NVR ' + esc(p.nvr.model) + '<br>Switch ' + esc(p.switch.model) + '<br>' + p.storage.tb.toFixed(1) + ' TB · ' + p.poeWatts + ' W PoE</div>' +
        '<div class="field"><label>Aplicar a</label>' +
          '<select class="select" id="applyTarget"><option value="">— Proyecto nuevo —</option>' +
            store().listProjects().map((pr) => '<option value="' + pr.id + '">' + esc(pr.name) + '</option>').join('') +
          '</select>' +
        '</div>' +
        '<button class="btn btn-primary btn-block" data-act="ai-apply">Aplicar plan</button>' +
        '<div class="hint">Se cargan cámaras, cotización y checklist. Todo editable.</div>' +
      '</div>';
  }

  /* ============================================================
     PLAN Y AJUSTES
     ============================================================ */
  function plan() {
    const acc = store().getAccount();
    const s = store().getSettings();
    const plans = store().PLANS;
    const cycle = acc ? acc.cycle : 'monthly';
    const current = acc ? acc.plan : null;

    return shell('plan', '' +
      '<div class="page-head"><div><h1>Plan y ajustes</h1><p>Tu suscripción, datos de empresa y respaldos.</p></div></div>' +

      (store().isOwner()
        ? '<div class="card" style="border-color:var(--ok-border);background:var(--ok-soft);margin-bottom:20px"><div class="card-body row between wrap"><div><b>Licencia de propietario activa</b><div class="small muted">Acceso completo y gratis para siempre en este equipo.</div></div><span class="badge badge-ok">Activa</span></div></div>'
        : '<div class="card" style="margin-bottom:20px"><div class="card-head"><h2>Licencia de propietario</h2><span class="badge badge-accent">Gratis</span></div><div class="card-body row between wrap"><div style="max-width:60ch"><b>¿Esta app es tuya?</b><div class="small muted">Activa la licencia de propietario y usa SystCam gratis para siempre, sin prueba ni cobro. Los planes de pago quedan para otros instaladores.</div></div><button class="btn btn-primary" data-act="activate-owner">Activar gratis para siempre</button></div></div>') +

      '<div class="card" style="margin-bottom:20px"><div class="card-head"><h2>Tu suscripción</h2>' +
        (acc ? '<span class="badge ' + (acc.status === 'active' || acc.owner ? 'badge-ok' : 'badge-warn') + '">' + (acc.owner ? 'Propietario' : acc.status === 'active' ? 'Activo' : 'Prueba') + '</span>' : '') +
      '</div><div class="card-body">' +
        (acc
          ? '<div class="row between wrap"><div><b>' + esc(acc.company) + '</b><div class="small muted">' + esc(acc.email) + '</div></div>' +
            '<div class="small">Plan actual: <b>' + esc(plans[acc.plan] ? plans[acc.plan].name : acc.plan) + '</b>' +
            (store().isOwner() ? '' : ' · ' + (acc.status === 'active' ? 'activo' : store().trialDaysLeft() + ' días de prueba')) + '</div></div>'
          : '<p class="muted">Sin cuenta. Crea una desde el sitio público.</p>') +
      '</div></div>' +

      '<div class="plan-grid">' +
        Object.values(plans).map((p) => '' +
          '<div class="plan-mini ' + (current === p.id ? 'current' : '') + '">' +
            '<div class="row between"><b>' + esc(p.name) + '</b>' + (p.popular ? '<span class="badge badge-accent">Popular</span>' : '') + '</div>' +
            '<div class="p-price">$' + p.monthly + '<span class="small muted" style="font-weight:400"> /mes</span></div>' +
            '<div class="small muted">' + p.features.slice(0, 3).map((f) => '• ' + esc(f)).join('<br>') + '</div>' +
            '<button class="btn btn-sm btn-block mt-8" data-act="set-plan" data-plan="' + p.id + '">' + (current === p.id ? 'Plan actual' : 'Elegir') + '</button>' +
          '</div>').join('') +
      '</div>' +
      '<p class="hint mt-16">Cobro real (Stripe/MercadoPago) se conecta después. Hoy los planes se activan en modo demo.</p>' +

      '<div class="card mt-24"><div class="card-head"><h2>Apariencia</h2><span class="hint">Claro · Oscuro · Automático</span></div>' +
        '<div class="card-body row between wrap" style="gap:14px">' +
          '<div style="max-width:52ch"><b class="small">Tema de la interfaz</b><div class="hint">Elige claro, oscuro o automático (sigue la configuración de tu sistema operativo).</div></div>' +
          ui().themeSwitch() +
        '</div></div>' +

      '<div class="card mt-24"><div class="card-head"><h2>Datos de empresa</h2></div><div class="card-body">' +
        '<form id="settingsForm" class="grid-2">' +
          '<div class="field"><label>Empresa</label><input class="input" name="company" value="' + esc(s.company || '') + '"></div>' +
          '<div class="field"><label>Teléfono</label><input class="input" name="phone" value="' + esc(s.phone || '') + '"></div>' +
          '<div class="field"><label>Email</label><input class="input" name="email" value="' + esc(s.email || '') + '"></div>' +
          '<div class="field"><label>Símbolo de moneda</label><input class="input" name="symbol" value="' + esc(s.symbol || '$') + '"></div>' +
          '<div class="field"><label>IVA / impuesto (%)</label><input class="input" name="tax" type="number" min="0" max="50" value="' + esc(s.tax) + '"></div>' +
          '<div class="field"><label>Logo (opcional)</label><input class="input" type="file" accept="image/*" id="logoInput"></div>' +
          '<div class="field" style="grid-column:1/-1"><button class="btn btn-primary" type="submit">Guardar datos</button></div>' +
        '</form>' +
      '</div></div>' +

      '<div class="card mt-24"><div class="card-head"><h2>Datos y respaldo</h2></div><div class="card-body row wrap" style="gap:10px">' +
        '<button class="btn" data-act="export">' + ui().icon('download', 15) + ' Exportar JSON</button>' +
        '<label class="btn" style="cursor:pointer">' + ui().icon('upload', 15) + ' Importar JSON<input type="file" id="importFile" accept="application/json" class="hidden"></label>' +
        '<button class="btn btn-danger" data-act="reset">Borrar todos los datos</button>' +
        '<span class="hint">Los datos viven en este navegador. Exporta seguido.</span>' +
      '</div></div>');
  }

  /* ============================================================
     LOGIN
     ============================================================ */
  function login() {
    return '' +
      '<div class="login-page">' +
        authShowcase('login') +
        '<section class="login-panel">' +
          '<div class="login-card">' +
            '<span class="card-kicker">Acceso privado</span>' +
            '<h2>Iniciar sesión</h2>' +
            '<p class="sub">Entra a tu panel de proyectos, levantamientos y cotizaciones.</p>' +
            '<form id="loginForm" class="col" style="gap:14px;margin-top:22px">' +
              '<div class="field"><label>Usuario o email</label><input class="input" name="username" autocomplete="username" placeholder="superadmin" required></div>' +
              '<div class="field"><label>Contraseña</label><input class="input" name="password" type="password" autocomplete="current-password" required></div>' +
              '<div id="loginError" class="login-error" style="display:none"></div>' +
              '<button class="btn btn-primary btn-lg btn-block" type="submit">Entrar al panel</button>' +
              '<div class="actions-row">' +
                '<a href="#/signup" class="link-quiet">Crear cuenta nueva</a>' +
                '<button type="button" class="btn btn-ghost btn-sm" data-act="demo">Ver demo con datos</button>' +
              '</div>' +
            '</form>' +
            '<div class="login-meta">' + ui().icon('lock', 14) + '<span>Las contraseñas se guardan con hash SHA-256 y salt, solo en este navegador.</span></div>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  /* ============================================================
     USUARIOS (solo SUPERADMIN)
     ============================================================ */
  function users() {
    const list = (store().get().users || []).slice();
    const rows = list.map((u) => '' +
      '<tr>' +
        '<td><b>' + esc(u.username) + '</b>' + (u.role === 'superadmin' ? ' <span class="badge badge-accent">SUPERADMIN</span>' : '') +
          '<div class="tiny muted">' + esc(u.email || '') + '</div></td>' +
        '<td>' + esc(u.name || '—') + '</td>' +
        '<td>' + (u.role === 'superadmin' ? 'Superadmin' : 'Usuario') + '</td>' +
        '<td>' + (u.owner ? '<span class="badge badge-ok">Propietario</span> ' : '') +
          (u.active ? '<span class="badge badge-ok">Activo</span>' : '<span class="badge badge-bad">Inactivo</span>') + '</td>' +
        '<td>' + esc(ui().date(u.createdAt)) + '</td>' +
        '<td class="num nowrap">' +
          '<button class="btn btn-sm" data-user-reset="' + u.id + '">Cambiar clave</button>' +
          (u.role !== 'superadmin'
            ? ' <button class="btn btn-sm" data-user-toggle="' + u.id + '">' + (u.active ? 'Desactivar' : 'Activar') + '</button>' +
              ' <button class="icon-btn" data-user-del="' + u.id + '" title="Eliminar">' + ui().icon('trash', 15) + '</button>'
            : '') +
        '</td>' +
      '</tr>').join('');

    return shell('users', '' +
      '<div class="page-head"><div><h1>Usuarios</h1><p>' + list.length + ' usuarios en este navegador · panel exclusivo del SUPERADMIN.</p></div>' +
        '<button class="btn btn-primary" data-act="new-user">' + ui().icon('plus', 16) + ' Nuevo usuario</button></div>' +
      '<div class="card"><div class="card-body tight"><table class="table">' +
        '<thead><tr><th>Usuario</th><th>Nombre</th><th>Rol</th><th>Estado</th><th>Creado</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></div>' +
      '<p class="hint mt-16">El SUPERADMIN tiene acceso total, licencia de propietario gratuita y puede crear, desactivar o eliminar usuarios. El superadmin no se puede eliminar.</p>');
  }

  SC.views = {
    landing, signup, login, users, shell, dashboard, projects, clients, catalog, plan, assistant,
    pricingHTML, chatState, chatLogHTML, planPanelHTML
  };
})();
