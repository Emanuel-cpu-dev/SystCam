/* ============================================================
   SystCam — Base de datos de marcas, cámaras, NVR, switches,
   cableado y accesorios.
   Precios en USD REFERENCIALES (2026). Verificar con proveedor.
   ============================================================ */
window.SC = window.SC || {};
(function () {
  'use strict';

  const q = (s) => 'https://www.google.com/search?q=' + encodeURIComponent(s);

  const brands = [
    { id: 'hikvision', name: 'Hikvision', site: 'https://www.hikvision.com', country: 'China', tier: 'económica', note: 'Líder mundial en volumen. Ecosistema enorme, muy económico. Submarcas: HiLook, Ezviz.' },
    { id: 'dahua', name: 'Dahua', site: 'https://www.dahuasecurity.com', country: 'China', tier: 'económica', note: 'Competidor directo de Hikvision. Buena relación precio/calidad. Submarcas: Imou, Lechange.' },
    { id: 'axis', name: 'Axis', site: 'https://www.axis.com', country: 'Suecia', tier: 'premium', note: 'Estándar de oro en calidad de imagen, ciberseguridad y soporte. Precio alto.' },
    { id: 'bosch', name: 'Bosch Security', site: 'https://www.boschsecurity.com', country: 'Alemania', tier: 'premium', note: 'Robusto, enfocado en proyectos e integración. Muy usado en industria.' },
    { id: 'hanwha', name: 'Hanwha Vision', site: 'https://hanwhavision.com', country: 'Corea del Sur', tier: 'media-alta', note: 'Ex-Samsung Techwin. Excelente calidad y ciberseguridad.' },
    { id: 'uniview', name: 'Uniview', site: 'https://en.uniview.com', country: 'China', tier: 'económica', note: 'Precio agresivo, buena calidad. Fuerte en LatAm.' },
    { id: 'vivotek', name: 'Vivotek', site: 'https://www.vivotek.com', country: 'Taiwán', tier: 'media', note: 'Fabricante taiwanés, buena ciberseguridad y soporte.' },
    { id: 'avigilon', name: 'Avigilon (Motorola)', site: 'https://www.avigilon.com', country: 'Canadá', tier: 'premium', note: 'Analítica avanzada y ecosistema Motorola. Costo alto.' },
    { id: 'pelco', name: 'Pelco', site: 'https://www.pelco.com', country: 'EE.UU.', tier: 'premium', note: 'Clásico en PTZ y proyectos grandes.' },
    { id: 'mobotix', name: 'Mobotix', site: 'https://www.mobotix.com', country: 'Alemania', tier: 'premium', note: 'Cámaras descentralizadas, sin NVR. Nicho.' },
    { id: 'tiandy', name: 'Tiandy', site: 'https://www.tiandy.com', country: 'China', tier: 'económica', note: 'Muy económico, común en proyectos de volumen.' },
    { id: 'zkteco', name: 'ZKTeco', site: 'https://www.zkteco.com', country: 'China', tier: 'económica', note: 'Fuerte en control de acceso; CCTV económico.' },
    { id: 'intelbras', name: 'Intelbras', site: 'https://www.intelbras.com', country: 'Brasil', tier: 'económica', note: 'Líder en Brasil. Buen soporte local.' },
    { id: 'reolink', name: 'Reolink', site: 'https://reolink.com', country: 'China', tier: 'económica', note: 'Muy popular en casas y pymes. Fácil de instalar.' },
    { id: 'amcrest', name: 'Amcrest', site: 'https://amcrest.com', country: 'EE.UU.', tier: 'económica', note: 'Rebranding con buen soporte en Norteamérica.' },
    { id: 'swann', name: 'Swann', site: 'https://www.swann.com', country: 'Australia', tier: 'económica', note: 'Kits para hogar y retail pequeño.' },
    { id: 'annke', name: 'Annke', site: 'https://www.annke.com', country: 'China', tier: 'económica', note: 'Kits económicos, buena app.' },
    { id: 'ezviz', name: 'Ezviz', site: 'https://www.ezviz.com', country: 'China', tier: 'económica', note: 'Submarca de Hikvision para hogar/DIY.' },
    { id: 'imou', name: 'Imou', site: 'https://www.imou.com', country: 'China', tier: 'económica', note: 'Submarca de Dahua para hogar/DIY.' },
    { id: 'tp-link', name: 'TP-Link VIGI', site: 'https://www.tp-link.com/vigi', country: 'China', tier: 'económica', note: 'Ecosistema VIGI + Omada. Muy buena relación precio/gestión.' },
    { id: 'ubiquiti', name: 'Ubiquiti UniFi', site: 'https://ui.com', country: 'EE.UU.', tier: 'media', note: 'Gestión centralizada excelente, sin licencias. Ideal redes + CCTV.' },
    { id: 'xiaomi', name: 'Xiaomi', site: 'https://www.mi.com', country: 'China', tier: 'económica', note: 'Hogar/DIY. No recomendado para proyectos profesionales.' },
    { id: 'milesight', name: 'Milesight', site: 'https://www.milesight.com', country: 'China', tier: 'media', note: 'Buenas cámaras AI y sensores IoT.' },
    { id: 'geovision', name: 'GeoVision', site: 'https://www.geovision.com.tw', country: 'Taiwán', tier: 'media', note: 'Software VMS propio y hardware confiable.' },
    { id: 'arecont', name: 'Arecont Vision', site: 'https://www.arecontvision.com', country: 'EE.UU.', tier: 'premium', note: 'Multisensor y panoramic. Proyectos grandes.' },
    { id: 'panasonic', name: 'Panasonic i-PRO', site: 'https://security.panasonic.com', country: 'Japón', tier: 'premium', note: 'Muy buena imagen y durabilidad.' },
    { id: 'cisco', name: 'Cisco Meraki', site: 'https://meraki.cisco.com', country: 'EE.UU.', tier: 'premium', note: 'Cloud gestionado, licencia anual. Simple pero caro.' },
    { id: 'idis', name: 'IDIS', site: 'https://www.idisglobal.com', country: 'Corea del Sur', tier: 'media', note: 'Coreano, ecosistema completo y confiable.' },
    { id: 'honeywell', name: 'Honeywell', site: 'https://www.honeywell.com', country: 'EE.UU.', tier: 'media-alta', note: 'Integración con alarmas y edificios.' },
    { id: 'hikvision-hilook', name: 'HiLook (Hikvision)', site: 'https://www.hikvision.com', country: 'China', tier: 'económica', note: 'Línea económica de Hikvision.' },
    { id: 'dahua-lechange', name: 'Lechange (Dahua)', site: 'https://www.dahuasecurity.com', country: 'China', tier: 'económica', note: 'Línea económica de Dahua.' }
  ];

  /* ---------- Cámaras ---------- */
  // type: domo | bala | turret | ptz | fisheye | box
  // hfov: FOV horizontal con lente base (grados)
  // w: consumo PoE aproximado (W)
  const cameras = [
    // Hikvision
    { brand: 'Hikvision', model: 'DS-2CD1023G0E-I', type: 'bala', mp: 2, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 6, price: 55, tier: 'económica', use: 'exterior', url: q('Hikvision DS-2CD1023G0E-I'), note: 'Bala básica 2MP, IR 30 m.' },
    { brand: 'Hikvision', model: 'DS-2CD1043G0E-I', type: 'bala', mp: 4, lens: '2.8 mm', hfov: 103, ir: 40, wdr: '120 dB', poe: '802.3af', w: 7, price: 72, tier: 'económica', use: 'exterior', url: q('Hikvision DS-2CD1043G0E-I'), note: 'Bala 4MP IR 40 m, muy vendida.' },
    { brand: 'Hikvision', model: 'DS-2CD1123G0E-I', type: 'domo', mp: 2, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 6, price: 60, tier: 'económica', use: 'interior', url: q('Hikvision DS-2CD1123G0E-I'), note: 'Domo 2MP para interior.' },
    { brand: 'Hikvision', model: 'DS-2CD1143G0E-I', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 80, tier: 'económica', use: 'interior', url: q('Hikvision DS-2CD1143G0E-I'), note: 'Domo 4MP interior.' },
    { brand: 'Hikvision', model: 'DS-2CD2143G2-IS', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 8, price: 110, tier: 'media', use: 'exterior', url: q('Hikvision DS-2CD2143G2-IS'), note: 'AcuSense: clasifica personas/vehículos.' },
    { brand: 'Hikvision', model: 'DS-2CD2347G2-LU', type: 'turret', mp: 4, lens: '2.8 mm', hfov: 103, ir: 0, wdr: '130 dB', poe: '802.3af', w: 9, price: 150, tier: 'media', use: 'exterior', url: q('Hikvision DS-2CD2347G2-LU'), note: 'ColorVu: imagen a color de noche.' },
    { brand: 'Hikvision', model: 'DS-2CD2T47G2-L', type: 'bala', mp: 4, lens: '4 mm', hfov: 87, ir: 0, wdr: '130 dB', poe: '802.3af', w: 10, price: 165, tier: 'media', use: 'exterior', url: q('Hikvision DS-2CD2T47G2-L'), note: 'ColorVu bala, ideal patios y accesos.' },
    { brand: 'Hikvision', model: 'DS-2CD2T86G2-ISU/SL', type: 'bala', mp: 8, lens: '4 mm', hfov: 87, ir: 60, wdr: '120 dB', poe: '802.3af', w: 11, price: 190, tier: 'media', use: 'exterior', url: q('Hikvision DS-2CD2T86G2-ISU/SL'), note: '4K bala con sirena y luz.' },
    { brand: 'Hikvision', model: 'DS-2DE4425IW-DE', type: 'ptz', mp: 4, lens: '4.8-120 mm', hfov: 55, ir: 100, wdr: '120 dB', poe: '802.3at', w: 18, price: 480, tier: 'media', use: 'exterior', url: q('Hikvision DS-2DE4425IW-DE'), note: 'PTZ 25x, seguimiento automático.' },
    { brand: 'Hikvision', model: 'DS-2CD6365G0E-IS', type: 'fisheye', mp: 6, lens: '1.16 mm', hfov: 180, ir: 0, wdr: '120 dB', poe: '802.3af', w: 8, price: 260, tier: 'media', use: 'interior', url: q('Hikvision DS-2CD6365G0E-IS'), note: 'Fisheye 360°, una cámara cubre toda la sala.' },

    // Dahua
    { brand: 'Dahua', model: 'IPC-HFW1230S', type: 'bala', mp: 2, lens: '3.6 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 6, price: 55, tier: 'económica', use: 'exterior', url: q('Dahua IPC-HFW1230S'), note: 'Bala 2MP económica.' },
    { brand: 'Dahua', model: 'IPC-HDW1230S', type: 'domo', mp: 2, lens: '3.6 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 6, price: 58, tier: 'económica', use: 'interior', url: q('Dahua IPC-HDW1230S'), note: 'Domo 2MP económica.' },
    { brand: 'Dahua', model: 'IPC-HFW2431T-AS', type: 'bala', mp: 4, lens: '3.6 mm', hfov: 87, ir: 50, wdr: '120 dB', poe: '802.3af', w: 8, price: 85, tier: 'económica', use: 'exterior', url: q('Dahua IPC-HFW2431T-AS'), note: 'Bala 4MP IR 50 m, audio.' },
    { brand: 'Dahua', model: 'IPC-HDW2431T-AS', type: 'domo', mp: 4, lens: '3.6 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 82, tier: 'económica', use: 'interior', url: q('Dahua IPC-HDW2431T-AS'), note: 'Domo 4MP, micrófono integrado.' },
    { brand: 'Dahua', model: 'IPC-HDW5442TM-AS', type: 'turret', mp: 4, lens: '2.8 mm', hfov: 106, ir: 30, wdr: '140 dB', poe: '802.3af', w: 8, price: 140, tier: 'media', use: 'exterior', url: q('Dahua IPC-HDW5442TM-AS'), note: 'WizMind: AI perimetral, personas/vehículos.' },
    { brand: 'Dahua', model: 'IPC-HFW5442E-ZE', type: 'bala', mp: 4, lens: '2.7-12 mm', hfov: 100, ir: 60, wdr: '140 dB', poe: '802.3af', w: 10, price: 190, tier: 'media', use: 'exterior', url: q('Dahua IPC-HFW5442E-ZE'), note: 'Varifocal motorizada, ajustas el FOV.' },
    { brand: 'Dahua', model: 'IPC-HDBW5442E-ZE', type: 'domo', mp: 4, lens: '2.7-12 mm', hfov: 100, ir: 40, wdr: '140 dB', poe: '802.3af', w: 9, price: 200, tier: 'media', use: 'exterior', url: q('Dahua IPC-HDBW5442E-ZE'), note: 'Domo varifocal para accesos.' },
    { brand: 'Dahua', model: 'SD49225XA-HNR', type: 'ptz', mp: 2, lens: '4.8-120 mm', hfov: 55, ir: 100, wdr: '120 dB', poe: '802.3at', w: 20, price: 430, tier: 'media', use: 'exterior', url: q('Dahua SD49225XA-HNR'), note: 'PTZ 25x con auto-tracking.' },
    { brand: 'Dahua', model: 'IPC-HF5442E-ZE', type: 'box', mp: 4, lens: '2.7-12 mm', hfov: 100, ir: 0, wdr: '140 dB', poe: '802.3af', w: 8, price: 210, tier: 'media', use: 'exterior', url: q('Dahua IPC-HF5442E-ZE'), note: 'Box para lentes especiales o patentes.' },

    // Axis
    { brand: 'Axis', model: 'M3116-LVE', type: 'bala', mp: 4, lens: '2.4 mm', hfov: 115, ir: 20, wdr: '120 dB', poe: '802.3af', w: 6, price: 330, tier: 'premium', use: 'exterior', url: q('Axis M3116-LVE'), note: 'Bala compacta premium, ciberseguridad Axis.' },
    { brand: 'Axis', model: 'M3115-LVE', type: 'bala', mp: 2, lens: '2.8 mm', hfov: 100, ir: 20, wdr: '120 dB', poe: '802.3af', w: 5, price: 290, tier: 'premium', use: 'exterior', url: q('Axis M3115-LVE'), note: '2MP premium para perímetro.' },
    { brand: 'Axis', model: 'P3265-LVE', type: 'domo', mp: 2, lens: '3-9 mm', hfov: 95, ir: 40, wdr: '120 dB', poe: '802.3af', w: 8, price: 520, tier: 'premium', use: 'exterior', url: q('Axis P3265-LVE'), note: 'Domo varifocal con IR, muy robusto.' },
    { brand: 'Axis', model: 'M3066-V', type: 'domo', mp: 2, lens: '2.8 mm', hfov: 100, ir: 0, wdr: '120 dB', poe: '802.3af', w: 4, price: 260, tier: 'premium', use: 'interior', url: q('Axis M3066-V'), note: 'Mini domo interior discreto.' },
    { brand: 'Axis', model: 'P1455-LE', type: 'bala', mp: 2, lens: '3-9 mm', hfov: 95, ir: 40, wdr: '120 dB', poe: '802.3af', w: 9, price: 640, tier: 'premium', use: 'exterior', url: q('Axis P1455-LE'), note: 'Bala con analítica ARTPEC-8.' },
    { brand: 'Axis', model: 'Q6135-LE', type: 'ptz', mp: 2, lens: '4.3-138 mm', hfov: 55, ir: 200, wdr: '120 dB', poe: '802.3at', w: 22, price: 2300, tier: 'premium', use: 'exterior', url: q('Axis Q6135-LE'), note: 'PTZ 32x de largo alcance.' },

    // Bosch
    { brand: 'Bosch', model: 'FLEXIDOME IP 3000i', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 280, tier: 'premium', use: 'exterior', url: q('Bosch FLEXIDOME IP 3000i'), note: 'Domo 4MP, construcción robusta.' },
    { brand: 'Bosch', model: 'DINION IP 4000i', type: 'bala', mp: 4, lens: '2.8-12 mm', hfov: 100, ir: 50, wdr: '120 dB', poe: '802.3af', w: 8, price: 330, tier: 'premium', use: 'exterior', url: q('Bosch DINION IP 4000i'), note: 'Bala varifocal con IR.' },
    { brand: 'Bosch', model: 'FLEXIDOME IP 5000i', type: 'domo', mp: 5, lens: '3.7-7.7 mm', hfov: 95, ir: 30, wdr: '120 dB', poe: '802.3af', w: 8, price: 520, tier: 'premium', use: 'exterior', url: q('Bosch FLEXIDOME IP 5000i'), note: 'Domo 5MP con analítica.' },
    { brand: 'Bosch', model: 'AUTODOME IP 4000i', type: 'ptz', mp: 2, lens: '4.3-129 mm', hfov: 55, ir: 150, wdr: '120 dB', poe: '802.3at', w: 24, price: 1100, tier: 'premium', use: 'exterior', url: q('Bosch AUTODOME IP 4000i'), note: 'PTZ 30x para proyectos grandes.' },

    // Hanwha
    { brand: 'Hanwha', model: 'QNV-7080R', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '150 dB', poe: '802.3af', w: 7, price: 260, tier: 'media-alta', use: 'exterior', url: q('Hanwha QNV-7080R'), note: 'Domo 4MP Wisenet, muy buena imagen.' },
    { brand: 'Hanwha', model: 'QNO-7080R', type: 'bala', mp: 4, lens: '4 mm', hfov: 87, ir: 40, wdr: '150 dB', poe: '802.3af', w: 8, price: 270, tier: 'media-alta', use: 'exterior', url: q('Hanwha QNO-7080R'), note: 'Bala 4MP con IR.' },
    { brand: 'Hanwha', model: 'XNV-8080R', type: 'domo', mp: 5, lens: '3-9 mm', hfov: 95, ir: 40, wdr: '150 dB', poe: '802.3af', w: 9, price: 430, tier: 'media-alta', use: 'exterior', url: q('Hanwha XNV-8080R'), note: 'Domo 5MP varifocal, AI.' },
    { brand: 'Hanwha', model: 'XNP-C9310R', type: 'ptz', mp: 4, lens: '5-155 mm', hfov: 55, ir: 200, wdr: '150 dB', poe: '802.3at', w: 25, price: 1800, tier: 'premium', use: 'exterior', url: q('Hanwha XNP-C9310R'), note: 'PTZ 30x de alta gama.' },

    // Uniview
    { brand: 'Uniview', model: 'IPC2124LE-ADF28K', type: 'bala', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 70, tier: 'económica', use: 'exterior', url: q('Uniview IPC2124LE-ADF28K'), note: 'Bala 4MP económica.' },
    { brand: 'Uniview', model: 'IPC3224LE-ADF28K', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 72, tier: 'económica', use: 'interior', url: q('Uniview IPC3224LE-ADF28K'), note: 'Domo 4MP económica.' },
    { brand: 'Uniview', model: 'IPC3614SB-ADF28K', type: 'turret', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 8, price: 78, tier: 'económica', use: 'exterior', url: q('Uniview IPC3614SB-ADF28K'), note: 'Turret 4MP, buena para muros.' },
    { brand: 'Uniview', model: 'IPC9414SR-X25', type: 'ptz', mp: 4, lens: '4.8-120 mm', hfov: 55, ir: 100, wdr: '120 dB', poe: '802.3at', w: 18, price: 420, tier: 'media', use: 'exterior', url: q('Uniview IPC9414SR-X25'), note: 'PTZ 25x.' },

    // Vivotek
    { brand: 'Vivotek', model: 'FD9167-H', type: 'domo', mp: 2, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 6, price: 240, tier: 'media', use: 'interior', url: q('Vivotek FD9167-H'), note: 'Domo 2MP taiwanés.' },
    { brand: 'Vivotek', model: 'IB9367-H', type: 'bala', mp: 2, lens: '4 mm', hfov: 87, ir: 50, wdr: '120 dB', poe: '802.3af', w: 8, price: 230, tier: 'media', use: 'exterior', url: q('Vivotek IB9367-H'), note: 'Bala 2MP IR 50 m.' },
    { brand: 'Vivotek', model: 'SD9366-EH', type: 'ptz', mp: 2, lens: '4.5-135 mm', hfov: 55, ir: 150, wdr: '120 dB', poe: '802.3at', w: 24, price: 1300, tier: 'premium', use: 'exterior', url: q('Vivotek SD9366-EH'), note: 'PTZ 30x.' },

    // Avigilon
    { brand: 'Avigilon', model: 'H4A Domo 4MP', type: 'domo', mp: 4, lens: '3-9 mm', hfov: 95, ir: 40, wdr: '120 dB', poe: '802.3af', w: 9, price: 700, tier: 'premium', use: 'exterior', url: q('Avigilon H4A dome 4MP'), note: 'Analítica Avigilon, ecosistema Motorola.' },
    { brand: 'Avigilon', model: 'H5A Bala 5MP', type: 'bala', mp: 5, lens: '3.5-10 mm', hfov: 90, ir: 60, wdr: '120 dB', poe: '802.3af', w: 10, price: 900, tier: 'premium', use: 'exterior', url: q('Avigilon H5A bullet 5MP'), note: '5MP con IA de borde.' },

    // Pelco
    { brand: 'Pelco', model: 'Sarix IME 2MP', type: 'domo', mp: 2, lens: '2.8-8.5 mm', hfov: 95, ir: 30, wdr: '120 dB', poe: '802.3af', w: 8, price: 600, tier: 'premium', use: 'exterior', url: q('Pelco Sarix IME 2MP'), note: 'Domo robusto para industria.' },
    { brand: 'Pelco', model: 'Spectra IV PTZ', type: 'ptz', mp: 2, lens: '4.3-129 mm', hfov: 55, ir: 150, wdr: '120 dB', poe: '802.3at', w: 25, price: 1800, tier: 'premium', use: 'exterior', url: q('Pelco Spectra IV PTZ'), note: 'PTZ clásico de gran alcance.' },

    // Mobotix
    { brand: 'Mobotix', model: 'M16 6MP', type: 'box', mp: 6, lens: '4-90 mm', hfov: 90, ir: 0, wdr: '120 dB', poe: '802.3af', w: 8, price: 1100, tier: 'premium', use: 'exterior', url: q('Mobotix M16 6MP'), note: 'Descentralizada, graba en tarjeta, sin NVR.' },

    // Tiandy
    { brand: 'Tiandy', model: 'TC-C34GN', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 55, tier: 'económica', use: 'interior', url: q('Tiandy TC-C34GN'), note: 'Domo 4MP de bajo costo.' },
    { brand: 'Tiandy', model: 'TC-C32GN', type: 'bala', mp: 2, lens: '4 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 6, price: 40, tier: 'económica', use: 'exterior', url: q('Tiandy TC-C32GN'), note: 'Bala 2MP muy económica.' },

    // ZKTeco
    { brand: 'ZKTeco', model: 'ZK-DB04', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 60, tier: 'económica', use: 'interior', url: q('ZKTeco ZK-DB04'), note: 'Domo 4MP.' },

    // Intelbras
    { brand: 'Intelbras', model: 'VIP 1230 B', type: 'bala', mp: 2, lens: '3.6 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 6, price: 50, tier: 'económica', use: 'exterior', url: q('Intelbras VIP 1230 B'), note: 'Bala 2MP, fuerte en Brasil.' },
    { brand: 'Intelbras', model: 'VIP 3230 D', type: 'domo', mp: 2, lens: '3.6 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 6, price: 55, tier: 'económica', use: 'interior', url: q('Intelbras VIP 3230 D'), note: 'Domo 2MP.' },
    { brand: 'Intelbras', model: 'VIP 5230 D', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 75, tier: 'económica', use: 'interior', url: q('Intelbras VIP 5230 D'), note: 'Domo 4MP.' },

    // Reolink
    { brand: 'Reolink', model: 'RLC-810A', type: 'bala', mp: 4, lens: '4 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 70, tier: 'económica', use: 'exterior', url: q('Reolink RLC-810A'), note: '4MP con detección de personas/vehículos.' },
    { brand: 'Reolink', model: 'RLC-820A', type: 'bala', mp: 8, lens: '4 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 9, price: 95, tier: 'económica', use: 'exterior', url: q('Reolink RLC-820A'), note: '4K económica.' },
    { brand: 'Reolink', model: 'RLC-520A', type: 'domo', mp: 5, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 60, tier: 'económica', use: 'interior', url: q('Reolink RLC-520A'), note: 'Domo 5MP.' },
    { brand: 'Reolink', model: 'RLC-823A', type: 'ptz', mp: 8, lens: '4.5-90 mm', hfov: 55, ir: 100, wdr: '120 dB', poe: '802.3at', w: 18, price: 180, tier: 'económica', use: 'exterior', url: q('Reolink RLC-823A'), note: 'PTZ 4K con auto-tracking.' },

    // Amcrest
    { brand: 'Amcrest', model: 'IP5M-T1179EW', type: 'turret', mp: 5, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 65, tier: 'económica', use: 'exterior', url: q('Amcrest IP5M-T1179EW'), note: 'Turret 5MP.' },

    // Swann
    { brand: 'Swann', model: 'NHD-887MSB', type: 'bala', mp: 8, lens: '4 mm', hfov: 87, ir: 40, wdr: '120 dB', poe: '802.3af', w: 9, price: 120, tier: 'económica', use: 'exterior', url: q('Swann NHD-887MSB'), note: '4K para kits de hogar.' },

    // Annke
    { brand: 'Annke', model: 'C800', type: 'bala', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 60, tier: 'económica', use: 'exterior', url: q('Annke C800'), note: '4MP económica.' },

    // Ezviz
    { brand: 'Ezviz', model: 'C3N', type: 'bala', mp: 2, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: 'WiFi', w: 5, price: 40, tier: 'económica', use: 'exterior', url: q('Ezviz C3N'), note: 'WiFi, hogar/DIY.' },
    { brand: 'Ezviz', model: 'C6N', type: 'ptz', mp: 2, lens: '4 mm', hfov: 87, ir: 10, wdr: '120 dB', poe: 'WiFi', w: 5, price: 60, tier: 'económica', use: 'interior', url: q('Ezviz C6N'), note: 'PTZ WiFi interior.' },

    // Imou
    { brand: 'Imou', model: 'IPC-A22', type: 'bala', mp: 2, lens: '3.6 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: 'WiFi', w: 5, price: 35, tier: 'económica', use: 'exterior', url: q('Imou IPC-A22'), note: 'WiFi económica.' },
    { brand: 'Imou', model: 'IPC-S42', type: 'ptz', mp: 4, lens: '3.6 mm', hfov: 87, ir: 15, wdr: '120 dB', poe: 'WiFi', w: 6, price: 70, tier: 'económica', use: 'interior', url: q('Imou IPC-S42'), note: 'PTZ WiFi 4MP.' },

    // TP-Link VIGI
    { brand: 'TP-Link', model: 'VIGI C320', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 55, tier: 'económica', use: 'interior', url: q('TP-Link VIGI C320'), note: 'Domo 4MP, gestión Omada.' },
    { brand: 'TP-Link', model: 'VIGI C330', type: 'bala', mp: 4, lens: '4 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 60, tier: 'económica', use: 'exterior', url: q('TP-Link VIGI C330'), note: 'Bala 4MP.' },
    { brand: 'TP-Link', model: 'VIGI C420', type: 'turret', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 58, tier: 'económica', use: 'exterior', url: q('TP-Link VIGI C420'), note: 'Turret 4MP.' },
    { brand: 'TP-Link', model: 'VIGI C540', type: 'ptz', mp: 4, lens: '4-120 mm', hfov: 55, ir: 100, wdr: '120 dB', poe: '802.3at', w: 16, price: 120, tier: 'económica', use: 'exterior', url: q('TP-Link VIGI C540'), note: 'PTZ 4MP 25x.' },

    // Ubiquiti
    { brand: 'Ubiquiti', model: 'G5 Bullet', type: 'bala', mp: 4, lens: '2.8 mm', hfov: 103, ir: 20, wdr: '120 dB', poe: '802.3af', w: 5, price: 180, tier: 'media', use: 'exterior', url: q('Ubiquiti G5 Bullet'), note: 'UniFi Protect, ecosistema completo.' },
    { brand: 'Ubiquiti', model: 'G5 Dome', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 20, wdr: '120 dB', poe: '802.3af', w: 5, price: 180, tier: 'media', use: 'interior', url: q('Ubiquiti G5 Dome'), note: 'Domo UniFi.' },
    { brand: 'Ubiquiti', model: 'AI Pro', type: 'bala', mp: 8, lens: '4 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3at', w: 9, price: 500, tier: 'premium', use: 'exterior', url: q('Ubiquiti AI Pro'), note: '4K con IA de borde.' },
    { brand: 'Ubiquiti', model: 'G4 PTZ', type: 'ptz', mp: 4, lens: '4.5-135 mm', hfov: 55, ir: 100, wdr: '120 dB', poe: '802.3at', w: 20, price: 1200, tier: 'premium', use: 'exterior', url: q('Ubiquiti G4 PTZ'), note: 'PTZ 30x UniFi.' },

    // Xiaomi
    { brand: 'Xiaomi', model: 'C300', type: 'domo', mp: 2, lens: '3.6 mm', hfov: 87, ir: 10, wdr: '120 dB', poe: 'WiFi', w: 4, price: 35, tier: 'económica', use: 'interior', url: q('Xiaomi C300'), note: 'Hogar/DIY, no profesional.' },
    { brand: 'Xiaomi', model: 'C400', type: 'domo', mp: 2, lens: '3.6 mm', hfov: 87, ir: 10, wdr: '120 dB', poe: 'WiFi', w: 4, price: 50, tier: 'económica', use: 'interior', url: q('Xiaomi C400'), note: '2.5K, hogar.' },

    // Milesight
    { brand: 'Milesight', model: 'MS-C2964', type: 'bala', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 180, tier: 'media', use: 'exterior', url: q('Milesight MS-C2964'), note: 'AI de borde, buena para analítica.' },

    // GeoVision
    { brand: 'GeoVision', model: 'GV-EBD4700', type: 'domo', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 150, tier: 'media', use: 'interior', url: q('GeoVision GV-EBD4700'), note: 'Domo 4MP, VMS GeoVision.' },

    // Arecont
    { brand: 'Arecont', model: 'AV4655', type: 'box', mp: 4, lens: '3.6 mm', hfov: 87, ir: 0, wdr: '120 dB', poe: '802.3af', w: 7, price: 600, tier: 'premium', use: 'exterior', url: q('Arecont AV4655'), note: 'Multisensor/panorámica.' },

    // Panasonic
    { brand: 'Panasonic', model: 'WV-S2136', type: 'domo', mp: 2, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 500, tier: 'premium', use: 'exterior', url: q('Panasonic WV-S2136'), note: 'Domo premium i-PRO.' },
    { brand: 'Panasonic', model: 'WV-S1536L', type: 'bala', mp: 8, lens: '4 mm', hfov: 87, ir: 40, wdr: '120 dB', poe: '802.3af', w: 9, price: 900, tier: 'premium', use: 'exterior', url: q('Panasonic WV-S1536L'), note: '4K premium.' },

    // Cisco Meraki
    { brand: 'Cisco', model: 'Meraki MV2', type: 'domo', mp: 2, lens: '3 mm', hfov: 100, ir: 0, wdr: '120 dB', poe: '802.3af', w: 5, price: 400, tier: 'premium', use: 'interior', url: q('Cisco Meraki MV2'), note: 'Cloud gestionado, licencia anual.' },
    { brand: 'Cisco', model: 'Meraki MV12', type: 'domo', mp: 4, lens: '3 mm', hfov: 100, ir: 0, wdr: '120 dB', poe: '802.3af', w: 6, price: 700, tier: 'premium', use: 'interior', url: q('Cisco Meraki MV12'), note: '4MP cloud.' },

    // IDIS
    { brand: 'IDIS', model: 'DC-D4212R', type: 'domo', mp: 2, lens: '3.6 mm', hfov: 87, ir: 30, wdr: '120 dB', poe: '802.3af', w: 6, price: 140, tier: 'media', use: 'interior', url: q('IDIS DC-D4212R'), note: 'Domo 2MP coreano.' },

    // Honeywell
    { brand: 'Honeywell', model: 'HC4W4GR1', type: 'bala', mp: 4, lens: '2.8 mm', hfov: 103, ir: 30, wdr: '120 dB', poe: '802.3af', w: 7, price: 160, tier: 'media', use: 'exterior', url: q('Honeywell HC4W4GR1'), note: 'Integración con edificios.' }
  ];

  /* ---------- NVR ---------- */
  const nvrs = [
    { brand: 'Hikvision', model: 'DS-7608NI-K2/8P', ch: 8, poePorts: 8, poeBudget: 80, price: 180, note: '8 canales, 8 PoE, 2 bahías.' },
    { brand: 'Hikvision', model: 'DS-7616NI-K2/16P', ch: 16, poePorts: 16, poeBudget: 150, price: 330, note: '16 canales, 16 PoE.' },
    { brand: 'Hikvision', model: 'DS-7732NI-K4', ch: 32, poePorts: 0, poeBudget: 0, price: 600, note: '32 canales, 4 bahías.' },
    { brand: 'Dahua', model: 'NVR4108HS-8P-4KS2', ch: 8, poePorts: 8, poeBudget: 80, price: 150, note: '8 canales, 8 PoE.' },
    { brand: 'Dahua', model: 'NVR5216-16P-4KS2E', ch: 16, poePorts: 16, poeBudget: 160, price: 380, note: '16 canales, 16 PoE.' },
    { brand: 'Uniview', model: 'NVR301-08X-P8', ch: 8, poePorts: 8, poeBudget: 80, price: 120, note: '8 canales, 8 PoE.' },
    { brand: 'Uniview', model: 'NVR302-16E-P16', ch: 16, poePorts: 16, poeBudget: 160, price: 290, note: '16 canales, 16 PoE.' },
    { brand: 'TP-Link', model: 'VIGI NVR1008H', ch: 8, poePorts: 0, poeBudget: 0, price: 90, note: '8 canales, sin PoE.' },
    { brand: 'TP-Link', model: 'VIGI NVR2016H', ch: 16, poePorts: 0, poeBudget: 0, price: 160, note: '16 canales, sin PoE.' },
    { brand: 'Reolink', model: 'RLN8-410', ch: 8, poePorts: 8, poeBudget: 80, price: 120, note: '8 canales, 8 PoE.' },
    { brand: 'Reolink', model: 'RLN16-410', ch: 16, poePorts: 16, poeBudget: 160, price: 220, note: '16 canales, 16 PoE.' },
    { brand: 'Axis', model: 'S3008', ch: 8, poePorts: 8, poeBudget: 80, price: 700, note: 'NVR premium Axis.' },
    { brand: 'Synology', model: 'NVR1218 + licencias', ch: 12, poePorts: 0, poeBudget: 0, price: 600, note: 'Software Surveillance Station.' },
    { brand: 'Ubiquiti', model: 'UNVR', ch: 50, poePorts: 0, poeBudget: 0, price: 380, note: 'UniFi Protect, 4 bahías.' }
  ];

  /* ---------- Switches PoE ---------- */
  const switches = [
    { brand: 'TP-Link', model: 'TL-SG1008P', ports: 8, poePorts: 4, poeBudget: 64, price: 55, note: 'No gestionable, 4 PoE.' },
    { brand: 'TP-Link', model: 'TL-SG1016PE', ports: 16, poePorts: 8, poeBudget: 150, price: 130, note: 'Gestionable, 8 PoE.' },
    { brand: 'TP-Link', model: 'TL-SG2428P', ports: 28, poePorts: 24, poeBudget: 250, price: 330, note: '24 PoE + 4 SFP.' },
    { brand: 'TP-Link', model: 'TL-SG3428XMP', ports: 28, poePorts: 24, poeBudget: 384, price: 480, note: '24 PoE+, 10G uplinks.' },
    { brand: 'Ubiquiti', model: 'USW-Lite-8-PoE', ports: 8, poePorts: 4, poeBudget: 52, price: 109, note: 'UniFi, 4 PoE+.' },
    { brand: 'Ubiquiti', model: 'USW-16-PoE', ports: 16, poePorts: 8, poeBudget: 45, price: 299, note: 'UniFi, 8 PoE.' },
    { brand: 'Ubiquiti', model: 'USW-Pro-24-PoE', ports: 24, poePorts: 24, poeBudget: 400, price: 699, note: 'UniFi Pro, 24 PoE+.' },
    { brand: 'Cisco', model: 'CBS250-8P-E-2G', ports: 10, poePorts: 4, poeBudget: 62, price: 180, note: 'Cisco Business, 4 PoE.' },
    { brand: 'Cisco', model: 'CBS350-24P-4G', ports: 28, poePorts: 24, poeBudget: 195, price: 650, note: 'Cisco Business 24 PoE.' },
    { brand: 'MikroTik', model: 'CRS328-24P-4S+RM', ports: 28, poePorts: 24, poeBudget: 500, price: 450, note: '24 PoE, 4 SFP+.' },
    { brand: 'Netgear', model: 'GS308EP', ports: 8, poePorts: 8, poeBudget: 62, price: 80, note: '8 PoE+.' },
    { brand: 'Netgear', model: 'GS724TP', ports: 24, poePorts: 24, poeBudget: 190, price: 330, note: '24 PoE+.' },
    { brand: 'HPE Aruba', model: 'Instant On 1830 8G PoE', ports: 10, poePorts: 8, poeBudget: 65, price: 160, note: '8 PoE.' },
    { brand: 'HPE Aruba', model: 'Instant On 1930 24G PoE', ports: 28, poePorts: 24, poeBudget: 370, price: 520, note: '24 PoE.' },
    { brand: 'D-Link', model: 'DGS-1026MP', ports: 26, poePorts: 24, poeBudget: 370, price: 280, note: '24 PoE.' },
    { brand: 'Ruijie', model: 'RG-NBS3100-8GT4SFP-P', ports: 12, poePorts: 8, poeBudget: 120, price: 130, note: '8 PoE, 4 SFP.' },
    { brand: 'Grandstream', model: 'GWN7702P', ports: 10, poePorts: 8, poeBudget: 120, price: 110, note: '8 PoE+.' },
    { brand: 'Hikvision', model: 'DS-3E0318P-E', ports: 18, poePorts: 16, poeBudget: 130, price: 120, note: '16 PoE.' },
    { brand: 'Dahua', model: 'PFS3218-16ET-135', ports: 18, poePorts: 16, poeBudget: 135, price: 110, note: '16 PoE.' },
    { brand: 'Huawei', model: 'S310-24P4X', ports: 28, poePorts: 24, poeBudget: 400, price: 600, note: '24 PoE+, 4x10G.' }
  ];

  /* ---------- Almacenamiento ---------- */
  const storage = [
    { brand: 'WD', model: 'Purple 2TB', tb: 2, price: 70, note: 'Vigilancia 24/7.' },
    { brand: 'WD', model: 'Purple 4TB', tb: 4, price: 110, note: 'Vigilancia 24/7.' },
    { brand: 'WD', model: 'Purple 6TB', tb: 6, price: 150, note: 'Vigilancia 24/7.' },
    { brand: 'WD', model: 'Purple 8TB', tb: 8, price: 200, note: 'Vigilancia 24/7.' },
    { brand: 'WD', model: 'Purple 10TB', tb: 10, price: 260, note: 'Vigilancia 24/7.' },
    { brand: 'Seagate', model: 'SkyHawk 4TB', tb: 4, price: 105, note: 'Vigilancia 24/7.' },
    { brand: 'Seagate', model: 'SkyHawk 8TB', tb: 8, price: 190, note: 'Vigilancia 24/7.' },
    { brand: 'Toshiba', model: 'S300 4TB', tb: 4, price: 95, note: 'Vigilancia 24/7.' }
  ];

  /* ---------- Cableado ---------- */
  const cabling = [
    { brand: 'Furukawa', model: 'UTP Cat6 exterior 305 m', type: 'utp6', price: 190, unit: 'rollo', note: 'Gel, UV, para exterior.' },
    { brand: 'Furukawa', model: 'UTP Cat5e exterior 305 m', type: 'utp5', price: 120, unit: 'rollo', note: 'Económico para CCTV.' },
    { brand: 'Panduit', model: 'UTP Cat6 305 m', type: 'utp6', price: 230, unit: 'rollo', note: 'Premium, certificable.' },
    { brand: 'Belden', model: 'Cat6 305 m', type: 'utp6', price: 260, unit: 'rollo', note: 'Industrial.' },
    { brand: 'Nexxt', model: 'UTP Cat6 305 m', type: 'utp6', price: 130, unit: 'rollo', note: 'Económico.' },
    { brand: 'Genérico', model: 'UTP Cat5e 305 m', type: 'utp5', price: 85, unit: 'rollo', note: 'Ojo con la calidad del cobre.' },
    { brand: 'Genérico', model: 'Fibra óptica monomodo 1 km', type: 'fibra', price: 250, unit: 'km', note: 'Para distancias > 100 m.' },
    { brand: 'Genérico', model: 'Cable siamés 2x18 AWG', type: 'alim', price: 0.45, unit: 'm', note: 'Alimentación para cámaras analógicas.' }
  ];

  /* ---------- Conectores y accesorios ---------- */
  const accessories = [
    { cat: 'Conectores', desc: 'RJ45 Cat6 (pack 100)', unit: 'pack', price: 22, note: 'Conectores de campo.' },
    { cat: 'Conectores', desc: 'RJ45 blindado Cat6A (pack 50)', unit: 'pack', price: 30, note: 'Para ambientes con interferencia.' },
    { cat: 'Conectores', desc: 'Keystone jack Cat6', unit: 'un', price: 3.5, note: 'Rosetas y patch panel.' },
    { cat: 'Conectores', desc: 'Patch panel 24 puertos Cat6', unit: 'un', price: 45, note: 'Organización del rack.' },
    { cat: 'Conectores', desc: 'Faceplate / roseta 2 puertos', unit: 'un', price: 2.5, note: 'Terminación en muro.' },
    { cat: 'Conectores', desc: 'Patch cord Cat6 1 m', unit: 'un', price: 3, note: 'Rack y equipos.' },
    { cat: 'Conectores', desc: 'Pigtail fibra SC/APC', unit: 'un', price: 5, note: 'Terminación de fibra.' },
    { cat: 'Conectores', desc: 'Media converter 1G SFP', unit: 'un', price: 35, note: 'Cobre a fibra.' },
    { cat: 'Energía', desc: 'Inyector PoE 802.3af 15W', unit: 'un', price: 15, note: 'Para cámaras sin switch PoE.' },
    { cat: 'Energía', desc: 'Inyector PoE 802.3at 30W', unit: 'un', price: 22, note: 'PTZ y cámaras con calefactor.' },
    { cat: 'Energía', desc: 'Splitter PoE 12V', unit: 'un', price: 12, note: 'Alimentar equipos no PoE.' },
    { cat: 'Energía', desc: 'Fuente 12V 10A', unit: 'un', price: 25, note: 'Cámaras analógicas.' },
    { cat: 'Energía', desc: 'UPS 1000VA', unit: 'un', price: 120, note: 'Respaldo de NVR y switch.' },
    { cat: 'Energía', desc: 'UPS 1500VA', unit: 'un', price: 200, note: 'Proyectos medianos.' },
    { cat: 'Energía', desc: 'Supresor de picos 6 tomas', unit: 'un', price: 25, note: 'Protección básica.' },
    { cat: 'Estructura', desc: 'Rack de pared 12U', unit: 'un', price: 120, note: 'NVR + switch + patch panel.' },
    { cat: 'Estructura', desc: 'Rack de piso 24U', unit: 'un', price: 350, note: 'Proyectos grandes.' },
    { cat: 'Estructura', desc: 'Organizador horizontal 1U', unit: 'un', price: 18, note: 'Orden de cableado.' },
    { cat: 'Estructura', desc: 'Bandeja fija 1U', unit: 'un', price: 25, note: 'Equipos no rackeables.' },
    { cat: 'Estructura', desc: 'Canaleta 40x25 (tramo 2 m)', unit: 'un', price: 6, note: 'Canalización interior.' },
    { cat: 'Estructura', desc: 'Tubería conduit 3/4" (tramo 3 m)', unit: 'un', price: 5, note: 'Exterior.' },
    { cat: 'Estructura', desc: 'Caja de paso IP65', unit: 'un', price: 8, note: 'Empalmes exteriores.' },
    { cat: 'Estructura', desc: 'Abrazadera / tarugo (pack 50)', unit: 'pack', price: 10, note: 'Fijaciones.' },
    { cat: 'Estructura', desc: 'Sello de silicona / pasacable', unit: 'un', price: 4, note: 'Estanqueidad.' },
    { cat: 'Software', desc: 'Licencia VMS por canal', unit: 'canal', price: 25, note: 'Milestone/Nx si aplica.' },
    { cat: 'Servicios', desc: 'Instalación por cámara', unit: 'un', price: 45, note: 'Mano de obra referencial.' },
    { cat: 'Servicios', desc: 'Configuración y puesta en marcha', unit: 'servicio', price: 120, note: 'Por proyecto.' },
    { cat: 'Servicios', desc: 'Certificación de puntos', unit: 'punto', price: 8, note: 'Redes.' }
  ];

  /* ---------- Plantillas de sitio ---------- */
  const siteTemplates = {
    retail: {
      label: 'Retail / minimarket',
      zones: [
        { name: 'Acceso principal', kind: 'acceso', qty: 2, objective: 'identify', distance: 6, indoor: false },
        { name: 'Cajas / punto de venta', kind: 'caja', qty: 2, objective: 'identify', distance: 4, indoor: true },
        { name: 'Sala de ventas', kind: 'sala', qty: 4, objective: 'recognize', distance: 10, indoor: true },
        { name: 'Bodega', kind: 'bodega', qty: 1, objective: 'recognize', distance: 8, indoor: true },
        { name: 'Perímetro exterior', kind: 'perimetro', qty: 2, objective: 'detect', distance: 20, indoor: false }
      ]
    },
    home: {
      label: 'Casa / vivienda',
      zones: [
        { name: 'Puerta principal', kind: 'acceso', qty: 1, objective: 'identify', distance: 4, indoor: false },
        { name: 'Patio / jardín', kind: 'perimetro', qty: 2, objective: 'recognize', distance: 12, indoor: false },
        { name: 'Living / interior', kind: 'sala', qty: 1, objective: 'recognize', distance: 7, indoor: true },
        { name: 'Garaje', kind: 'acceso', qty: 1, objective: 'recognize', distance: 6, indoor: false }
      ]
    },
    office: {
      label: 'Oficina',
      zones: [
        { name: 'Recepción', kind: 'acceso', qty: 1, objective: 'identify', distance: 5, indoor: true },
        { name: 'Pasillos', kind: 'circulacion', qty: 3, objective: 'recognize', distance: 12, indoor: true },
        { name: 'Sala de servidores', kind: 'critico', qty: 1, objective: 'identify', distance: 4, indoor: true },
        { name: 'Estacionamiento', kind: 'perimetro', qty: 2, objective: 'detect', distance: 25, indoor: false }
      ]
    },
    industrial: {
      label: 'Bodega / industria',
      zones: [
        { name: 'Portón de carga', kind: 'acceso', qty: 2, objective: 'identify', distance: 10, indoor: false },
        { name: 'Naves / pasillos', kind: 'sala', qty: 6, objective: 'recognize', distance: 20, indoor: true },
        { name: 'Perímetro', kind: 'perimetro', qty: 4, objective: 'detect', distance: 40, indoor: false },
        { name: 'Oficinas', kind: 'oficina', qty: 2, objective: 'recognize', distance: 8, indoor: true }
      ]
    },
    building: {
      label: 'Edificio / condominio',
      zones: [
        { name: 'Acceso peatonal', kind: 'acceso', qty: 2, objective: 'identify', distance: 5, indoor: false },
        { name: 'Lobby', kind: 'acceso', qty: 2, objective: 'identify', distance: 6, indoor: true },
        { name: 'Ascensores / pasillos', kind: 'circulacion', qty: 4, objective: 'recognize', distance: 10, indoor: true },
        { name: 'Estacionamiento', kind: 'perimetro', qty: 4, objective: 'detect', distance: 25, indoor: true },
        { name: 'Perímetro', kind: 'perimetro', qty: 4, objective: 'detect', distance: 30, indoor: false }
      ]
    },
    school: {
      label: 'Colegio / campus',
      zones: [
        { name: 'Accesos', kind: 'acceso', qty: 3, objective: 'identify', distance: 6, indoor: false },
        { name: 'Patios', kind: 'perimetro', qty: 4, objective: 'recognize', distance: 25, indoor: false },
        { name: 'Pasillos', kind: 'circulacion', qty: 6, objective: 'recognize', distance: 15, indoor: true },
        { name: 'Biblioteca / laboratorios', kind: 'critico', qty: 2, objective: 'recognize', distance: 8, indoor: true }
      ]
    },
    parking: {
      label: 'Estacionamiento',
      zones: [
        { name: 'Entrada / salida', kind: 'acceso', qty: 2, objective: 'identify', distance: 8, indoor: false },
        { name: 'Niveles', kind: 'perimetro', qty: 6, objective: 'detect', distance: 30, indoor: true },
        { name: 'Caja / pago', kind: 'caja', qty: 1, objective: 'identify', distance: 4, indoor: true }
      ]
    },
    restaurant: {
      label: 'Restaurante',
      zones: [
        { name: 'Acceso', kind: 'acceso', qty: 1, objective: 'identify', distance: 5, indoor: false },
        { name: 'Salón', kind: 'sala', qty: 3, objective: 'recognize', distance: 10, indoor: true },
        { name: 'Caja', kind: 'caja', qty: 1, objective: 'identify', distance: 3, indoor: true },
        { name: 'Cocina / bodega', kind: 'bodega', qty: 2, objective: 'recognize', distance: 7, indoor: true }
      ]
    },
    hotel: {
      label: 'Hotel',
      zones: [
        { name: 'Recepción', kind: 'acceso', qty: 2, objective: 'identify', distance: 5, indoor: true },
        { name: 'Pasillos', kind: 'circulacion', qty: 8, objective: 'recognize', distance: 15, indoor: true },
        { name: 'Estacionamiento', kind: 'perimetro', qty: 3, objective: 'detect', distance: 25, indoor: false },
        { name: 'Áreas comunes', kind: 'sala', qty: 3, objective: 'recognize', distance: 12, indoor: true }
      ]
    },
    clinic: {
      label: 'Clínica / hospital',
      zones: [
        { name: 'Acceso / urgencias', kind: 'acceso', qty: 3, objective: 'identify', distance: 6, indoor: false },
        { name: 'Pasillos', kind: 'circulacion', qty: 8, objective: 'recognize', distance: 15, indoor: true },
        { name: 'Farmacia / bodega', kind: 'critico', qty: 2, objective: 'identify', distance: 5, indoor: true },
        { name: 'Estacionamiento', kind: 'perimetro', qty: 3, objective: 'detect', distance: 25, indoor: false }
      ]
    },
    construction: {
      label: 'Obra / construcción',
      zones: [
        { name: 'Acceso de personal', kind: 'acceso', qty: 1, objective: 'identify', distance: 6, indoor: false },
        { name: 'Perímetro de obra', kind: 'perimetro', qty: 4, objective: 'detect', distance: 40, indoor: false },
        { name: 'Bodega de materiales', kind: 'bodega', qty: 2, objective: 'recognize', distance: 12, indoor: true },
        { name: 'Maquinaria', kind: 'critico', qty: 2, objective: 'recognize', distance: 15, indoor: false }
      ]
    },
    rural: {
      label: 'Campo / finca',
      zones: [
        { name: 'Acceso', kind: 'acceso', qty: 1, objective: 'identify', distance: 8, indoor: false },
        { name: 'Perímetro', kind: 'perimetro', qty: 4, objective: 'detect', distance: 60, indoor: false },
        { name: 'Bodega / galpón', kind: 'bodega', qty: 2, objective: 'recognize', distance: 15, indoor: true }
      ]
    }
  };

  SC.data = {
    brands, cameras, nvrs, switches, storage, cabling, accessories, siteTemplates,
    findCam: (brand, mp, indoor) => cameras.filter((c) => c.brand === brand && c.mp === mp),
    search: (txt) => {
      const t = (txt || '').toLowerCase();
      return cameras.filter((c) => (c.brand + ' ' + c.model + ' ' + c.type + ' ' + c.note).toLowerCase().includes(t));
    }
  };
})();
