# SystCam — Proyectos CCTV · Redes · Infra

Web app **instalable (PWA)** y **offline** para instaladores de CCTV, redes e infraestructura:
diseña el levantamiento sobre plano, calcula DORI, lente, FOV, almacenamiento y PoE, cotiza en PDF y entrega con checklist.

Sin dependencias, sin build, sin backend. Todo corre en el navegador: estado en `localStorage` y archivos pesados (PDF de planos y fotos) en `IndexedDB`.

---

## Arrancar

```bash
cd SystCam
node server.js        # o: npm start
# abrir http://localhost:5173
```

También puedes abrir `index.html` directamente con doble clic (la PWA y el service worker requieren `http://` o `https://`).

## Instalar como app (PWA)

- **Chrome / Edge (PC):** botón de instalar en la barra de direcciones, o menú → *Instalar SystCam*.
- **Android:** Chrome → menú → *Agregar a la pantalla principal* / *Instalar app*.
- **iPhone / iPad:** Safari → Compartir → *Agregar a inicio*.
- Una vez instalada funciona **sin internet** (service worker con caché offline; red primero para no quedar desactualizada).

## Usuarios y acceso

| Usuario | Rol | Notas |
|---|---|---|
| `superadmin` | **SUPERADMIN** | Contraseña definida por el propietario (se guarda **hasheada** SHA-256 + salt + 10.000 iteraciones, nunca en texto plano). Acceso total, licencia de propietario gratuita y panel **Usuarios**. |
| `demo` / `demo1234` | Usuario demo | Se crea al pulsar *Ver demo*. |
| Cualquier cuenta nueva | Usuario | Se registra desde *Crear cuenta*; 7 días de prueba o licencia de propietario si marca la casilla. |

- El **SUPERADMIN** puede crear, desactivar, eliminar usuarios y cambiar contraseñas desde **Usuarios**.
- El superadmin no se puede eliminar ni desactivar.
- ⚠️ Al ser una app 100 % local (sin servidor), la autenticación se valida en el navegador. Sirve para uso personal/equipo; para publicarla como SaaS hay que moverla a un backend real (Supabase Auth, etc.).

### Si olvidas la contraseña del superadmin
El hash está en `js/auth.js` (`SUPER_SALT` / `SUPER_HASH`). Se puede regenerar con Node:

```bash
node -e "const c=require('crypto');const salt=c.randomBytes(16).toString('hex');const pass='NUEVA_CLAVE';let h=c.createHash('sha256').update(salt+':'+pass,'utf8').digest('hex');for(let i=1;i<10000;i++)h=c.createHash('sha256').update(h+salt,'utf8').digest('hex');console.log(salt);console.log(h);"
```

---

## Qué incluye

### Landing pública + planes
- **Básico** — $9/mes (anual $86): 3 proyectos, 1 usuario, levantamiento, calculadoras, PDF.
- **Pro** — $19/mes (anual $182): proyectos y clientes ilimitados, 5 usuarios, catálogo propio, logo en PDF, checklist. *(Más elegido)*
- **Empresa** — $39/mes (anual $374): usuarios ilimitados, multi-sucursal, reportes, API/exportación, soporte prioritario.
- **7 días de prueba** en todos los planes, sin tarjeta.
- Precios y features editables en `js/store.js` → `PLANS`.
- **Licencia de propietario:** desde *Plan y ajustes* el dueño activa uso gratis para siempre.

### Panel
- **Dashboard**: proyectos activos, cámaras diseñadas, total cotizado, días de prueba.
- **Proyectos** (CCTV / Redes / Infra) con filtros y estados: levantamiento → propuesta → instalación → entrega → cerrado.
- **Clientes**, **Catálogo** editable (costo y precio de venta).
- **Plan y ajustes**: suscripción simulada, **apariencia (tema claro / oscuro / automático)**, datos de empresa, logo, moneda, IVA, exportar/importar JSON y borrado total.

### Diseño y temas
- **Identidad técnica**: grafito/negro, hueso y naranja de seguridad; titulares en tipografía condensada (mayúsculas), radios pequeños y detalles de plano/cinta de peligro. Sin azul ni estética de plantilla.
- **Login y registro en negro total**: portada izquierda con fotos reales (CCTV, fibra óptica, domos, redes, infraestructura), titular condensado, tira de especificaciones (DORI, PoE, cableado, video) y panel negro a la derecha con cinta de peligro naranja y formulario de alto contraste.
- **Tema claro / oscuro / automático** con iconos de sol, luna y automático en la cabecera del sitio y en la barra superior de la app; se guarda en `localStorage` (`systcam.theme`) y "Automático" sigue la preferencia del sistema operativo. Un script en `index.html` aplica el tema antes de pintar para evitar parpadeos. El login siempre es oscuro.
- Icono, `theme-color` y manifest en grafito (`#0c0c0b`).

### Proyecto (mesa de trabajo de ingeniería)
1. **Resumen**: datos, totales, margen bruto y notas del asistente.
2. **Levantamiento**: sube el plano en **PDF** (se renderiza con pdf.js la página que elijas, con navegación entre páginas y botón *Ver PDF*) o en **imagen** (JPG/PNG/WebP); el PDF original se guarda en IndexedDB. Barra de herramientas estilo CAD: **Seleccionar · Mover vista · Cámara · Cableado · Muro · Zona · NVR/Rack · Nota · Medir · Calibrar**, zoom (100–400 %, Ctrl+rueda), deshacer (Ctrl+Z) y atajos de teclado (`V H C K M Z N T D E`).
   - **Plano de fondo ajustable e independiente**: con **Ajustar plano** (o manteniendo **Alt** y arrastrando) se mueve solo la imagen de fondo; la rueda del mouse en ese modo (o Alt+rueda) la escala entre 35 % y 800 % sin alterar cámaras, rutas ni equipos. Tiene controles propios de zoom, botón **Ajustar** para volver a 100 % y **Listo** / `Esc` para salir. La imagen se guarda con su posición y escala por proyecto (`survey.planView`), así el plano queda alineado con el dibujo aunque muevas la vista.
   - **Zoom y paneo de la vista**: zoom al cursor con Ctrl+rueda (1–4×), botones − / % / + / 100 %, y herramienta **Mover vista** (`H`) o botón central/rueda del mouse para desplazar el lienzo sin mover objetos. `Esc` vuelve a Seleccionar.
   - **Pantalla completa de diseño**: botón en la barra (o tecla `F`) expande el plano a toda la pantalla con barra flotante de herramientas, zoom, ajuste de plano y botón **Salir**; `Esc` también sale. Ideal para trazar sobre planos grandes.
   - **Equipos activos realistas**: NVR/grabador, switch PoE, rack y access point se dibujan como dispositivos con frontal, bahía de puertos, LEDs, uplink y alimentación. Los **puertos PoE** se numeran y se dibujan según la cantidad configurada (4/8/16/32 en NVR; 8/16/24 en switch); el rack muestra patch panel y unidades. Cada equipo se **arrastra** para moverlo y se **redimensiona** desde el cuadradito naranja de la esquina o con los campos Ancho × Alto; también se cambia su tipo, etiqueta y puertos en el panel *Equipo activo*. Las rutas de cable que terminan en un equipo quedan **conectadas a él** y lo siguen al moverlo (los metros se recalculan); arrastrar el vértice final las desconecta.
   - **Colores inequívocos y leyenda**: UTP Cat6 en **naranja sólido**, fibra óptica en **amarillo discontinuo**, enlace que excede el límite en **rojo punteado**; puertos PoE naranja, uplink verde, patch panel amarillo, LAN gris y alimentación clara. La leyenda bajo el plano explica cada color y símbolo, y el dibujo del plano usa la misma paleta al imprimir.
   - **Cámaras**: se **seleccionan, arrastran y rotan** con el **tirador ◉ naranja** (mantén presionado y mueve; el ángulo se lee en vivo y no salta; con **Shift** encaja cada 15°), editan (marca/modelo real del catálogo, tipo, resolución, FOV, ángulo, alcance, altura, PoE, bitrate), **duplican y eliminan** (botón, lista, tecla Supr o clic derecho). Flechas mueven 0,5 m (Shift: 0,1 m); `R` gira +15° (Shift+R: −15°). El tirador responde aunque tengas otra herramienta activa.
   - **Cableado**: haz clic en una cámara y luego en cada quiebre de la ruta (doble clic, Enter o *Terminar*). El largo se calcula con la escala del plano: ruta + bajada de la cámara + 1,5 m de reserva, con 10 % de holgura. Los vértices se arrastran y la ruta/etiqueta de metros se actualiza en vivo mientras mueves la cámara. En el panel de la cámara se ve el total y se cambia el medio **UTP Cat6 ↔ fibra óptica** (también con clic derecho sobre el cable). Sobre 90 m avisa que el enlace de cobre excede el límite.
   - **Muros, zonas, notas y cotas** dibujables sobre el plano; **Calibrar** fija el ancho real con dos puntos de distancia conocida (o ajusta "Ancho real" en metros). Durante un trazo: **Retroceso** o **Ctrl+Z** borra el último punto, **Enter** o doble clic cierra, **Esc** cancela.
   - **Guía rápida de 5 pasos** sobre el plano (subir plano → colocar cámaras → mover/girar → cablear → calcular y cotizar) con el paso actual resaltado, **onboarding** en el lienzo vacío, barra de instrucciones contextual bajo la barra de herramientas y ayuda de gestos en el panel de la cámara.
   - **Clic derecho en todo el plano**: sobre una **cámara** (editar propiedades, trazar cableado desde aquí, girar ±15°, restablecer ángulo a 0°, duplicar, eliminar), un **NVR/equipo** (editar, renombrar, eliminar), un **cable** (cambiar UTP ↔ fibra, editar cámara de origen, eliminar), un **muro/zona/nota/cota** (editar etiqueta/texto, eliminar) o el **lienzo vacío** (colocar cámara/NVR/nota aquí, terminar o cancelar trazo, deshacer, zoom 100 %). También funciona sobre la lista de cámaras. `Esc` o clic fuera cierran el menú.
   - **Colocar sin duplicar**: tras colocar una cámara, NVR, nota o cerrar un trazo la herramienta vuelve sola a **Seleccionar**; si haces clic sobre algo existente con Cámara/NVR activo, se selecciona en vez de crear otro. Los re-render del levantamiento conservan la posición de lectura (la página ya no salta al inicio al mover o editar).
3. **Fotos**: sube varias fotos del sitio (frontis, accesos, rack, cámaras existentes, croquis en papel); se optimizan en el navegador (máx. 1500 px, JPEG) y se guardan en IndexedDB con descripción editable y visor ampliado.
4. **Cotización**: ítems editables, descuento, IVA, margen y **PDF imprimible** con logo, cliente, totales, validez y firmas. Desde el resumen o la cotización, **Dossier PDF completo** arma un documento A4 con: datos del proyecto y cliente, plano de levantamiento (imagen, cámaras, rutas, equipos, zonas, muros, notas y cotas), tabla de cámaras y enlaces, cálculo de cableado, equipos y sus puertos, ingeniería (PoE, switching, ancho de banda, almacenamiento, retención), DORI por cámara, cotización con totales y firmas, checklist de instalación y registro fotográfico del sitio. Se imprime o guarda como PDF desde el diálogo del navegador.
5. **Checklist**: tareas por etapa con progreso (se adapta al tipo de proyecto).
6. **Diseño técnico**: tabla de **enlaces** (ruta, bajada, holgura, total, límite, exceso → fibra; cajas de 305 m), **PoE y switching** (consumo, holgura 25 %, switches 8/16/24 puertos con presupuesto 120/240/370 W), **ancho de banda** (caudal H.265, uplink +15 %, troncal 1 GbE), **almacenamiento** (días y horas/día editables, TB, discos 8 TB, NVR mínimo por canales) y **DORI** por cámara (px/m y distancias detectar/observar/reconocer/identificar EN 62676-4). Botón **Pasar diseño a cotización**: genera o reemplaza los ítems automáticos (marcados `autoDesign`) sin tocar los ítems manuales.

### Asistente (IA local, sin API key)
Escribes en español, por ejemplo:

> “Minimarket de 300 m², 12 cámaras, identificar caras en cajas y patente en el acceso, presupuesto 2500 USD, Hikvision, 30 días de grabación.”

Y el motor:
- Detecta **tipo de sitio** (minimarket, casa, oficina, bodega/industria, edificio, colegio, estacionamiento, restaurante, hotel, clínica, obra, rural).
- Detecta **cantidad de cámaras**, **marca**, **resolución**, **objetivo** (detectar/reconocer/identificar/patentes), **días de grabación**, interior/exterior y **presupuesto**.
- Elige modelos reales del catálogo respetando la marca (Hikvision, Dahua, Axis, Bosch, Hanwha, Uniview, Vivotek, Avigilon, Pelco, Tiandy, Intelbras, Reolink, TP-Link VIGI, Ubiquiti, etc.), y si la distancia no alcanza el objetivo **ajusta el lente** o sube a 8 MP.
- Calcula NVR, switch PoE con 25 % de margen, discos, cable, conectores, rack, UPS, canaletas, mano de obra y IVA.
- Genera BOM con precios referenciales (costo × margen), checklist, observaciones técnicas (PoE, ancho de banda, almacenamiento, altura, ciberseguridad) y avisa si el diseño supera el presupuesto.
- **Aplicar plan**: lo carga a un proyecto nuevo o existente (cámaras en el plano, cotización y checklist).

> Es un **motor experto local** (reglas de ingeniería + base de datos), no un LLM generativo. Funciona sin internet y sin costo. Para usar un LLM real más adelante, basta reemplazar `SC.ai.chat()` en `js/ai.js` por una llamada a la API.

### Base de datos técnica (`js/data.js`)
- ~30 marcas y ~60 modelos de cámaras con tipo, MP, lente, FOV, IR, WDR, PoE, consumo (W), uso interior/exterior, precio referencial y enlace de búsqueda.
- NVRs, switches PoE (puertos, presupuesto en W), discos de vigilancia, cableado y conectores/accesorios.
- Plantillas de zonas por tipo de sitio (objetivo y distancia típicos por zona).

⚠️ **Precios referenciales en USD (2026) y especificaciones de referencia.** Varían por país, distribuidor, volumen y versión de firmware. Verifica siempre con tu proveedor antes de cotizar.

---

## Estructura

```
SystCam/
├── index.html              # shell de la SPA
├── styles.css              # temas claro/oscuro/automático + responsive + print (PDF)
├── manifest.webmanifest    # PWA
├── sw.js                   # service worker (offline)
├── server.js               # servidor estático local sin dependencias
├── icons/                  # iconos 192, 512 y maskable
├── assets/img/             # fotos reales del login (Unsplash / Wikimedia Commons)
├── vendor/                 # pdf.js 3.11.174 (visor/render de planos PDF, licencia Apache-2.0)
└── js/
    ├── store.js            # estado, planes, proyectos, clientes, catálogo, respaldo
    ├── auth.js             # SHA-256, login, roles, SUPERADMIN, usuarios
    ├── files.js            # almacenamiento de PDFs y fotos en IndexedDB
    ├── calc.js             # DORI, lente, almacenamiento, enlaces/PoE/switching, diseño, totales, dinero
    ├── data.js             # marcas, cámaras, NVR, switches, almacenamiento, accesorios
    ├── ai.js               # parseo de texto + generador de proyecto + aplicar
    ├── ui.js               # iconos, modales, toasts, cambio de tema, helpers
    ├── views.js            # landing, login, panel, proyectos, clientes, catálogo, usuarios, plan
    ├── project.js          # levantamiento SVG tipo CAD, PDF, fotos, diseño técnico, cotización, checklist, PDF
    └── app.js              # router, eventos, PWA
```

## Publicación en GitHub Pages (gratis)

El proyecto es 100 % estático y usa rutas relativas, por lo que se publica sin servidor propio:

- Repositorio: <https://github.com/Emanuel-cpu-dev/SystCam> (público, rama `main`).
- App en línea: <https://emanuel-cpu-dev.github.io/SystCam/>.
- Para actualizar: `git push origin main` y esperar 1–2 minutos a que GitHub Pages reconstruya. El service worker (`sw.js`) usa *red primero* y versión de caché, así que los cambios llegan sin quedarse pegados.
- También se puede abrir localmente con `node server.js` en <http://localhost:5173>.

## Datos y respaldo

- El estado (proyectos, clientes, catálogo, usuarios, ajustes) se guarda en `localStorage` (`systcam.v1`); la sesión en `systcam.session`; el tema en `systcam.theme`.
- Los archivos pesados (PDF de planos y fotos del sitio) se guardan en **IndexedDB** (`systcam-files`), fuera de la cuota de `localStorage`. Las imágenes se comprimen antes de guardar.
- **Plan y ajustes → Exportar JSON** descarga un respaldo de los datos; **Importar JSON** lo restaura; **Borrar todos los datos** limpia `localStorage` e IndexedDB del navegador.
- Los proyectos son locales al navegador/dispositivo; no se sincronizan entre equipos.

## Créditos de fotografías

Las fotos del login provienen de Unsplash (uso gratuito bajo la licencia de Unsplash) y de Wikimedia Commons (dominio público / CC0). Se usan solo como ilustración de las especialidades (CCTV, fibra óptica, domos, redes, infraestructura). Ver detalle en el pie del login y en `assets/img/`.

## Próximos pasos sugeridos (para convertirlo en SaaS real)
1. Backend con Supabase (Auth, Postgres, Storage para planos/logo) y RLS por usuario/empresa.
2. Pagos reales: Stripe o MercadoPago con los 3 planes y prueba de 7 días.
3. Roles por empresa (admin, vendedor, técnico) y multi-sucursal.
4. Conectar un LLM real al asistente (API key del lado servidor).
5. Fotos en checklist y firma táctil en el acta de entrega (las fotos del sitio ya están disponibles en la pestaña Fotos).
6. Multi-dispositivo / sincronización y modo cuadrilla.

## Aviso legal
App independiente, sin relación con Netflix, Hikvision, Dahua, Axis, Bosch ni las demás marcas mencionadas. Las marcas y especificaciones pertenecen a sus dueños; el proyecto solo las usa como referencia técnica y comercial.
