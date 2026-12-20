/* ============================================================
   SystCam — cálculos técnicos (DORI, lente, almacenamiento)
   ============================================================ */
window.SC = window.SC || {};
(function () {
  'use strict';

  // Criterios DORI (EN 62676-4): píxeles por metro sobre el sujeto
  const DORI = [
    { key: 'detect', label: 'Detectar', pxm: 25, desc: 'Presencia de una persona' },
    { key: 'observe', label: 'Observar', pxm: 62.5, desc: 'Detalle general, ropa y complexión' },
    { key: 'recognize', label: 'Reconocer', pxm: 125, desc: 'Reconocer a alguien conocido' },
    { key: 'identify', label: 'Identificar', pxm: 250, desc: 'Identificar a un desconocido (cara)' }
  ];

  const H_RES = { 2: 1920, 4: 2688, 5: 2592, 6: 3072, 8: 3840 };
  const BITRATE = { 2: 4, 4: 6, 5: 7, 6: 8, 8: 12 }; // Mbps aproximados H.265 + audio

  const calc = {
    DORI,
    H_RES,
    BITRATE,

    hres(mp) { return H_RES[mp] || H_RES[4]; },

    /** Píxeles por metro a una distancia dada (FOV horizontal en grados). */
    pxPerMeter(hres, distanceM, fovDeg) {
      const d = Number(distanceM) || 1;
      const fov = Number(fovDeg) || 90;
      const widthM = 2 * d * Math.tan((fov * Math.PI) / 360);
      return hres / widthM;
    },

    /** Distancia máxima a la que se cumple un criterio DORI. */
    maxDistance(hres, pxm, fovDeg) {
      const fov = Number(fovDeg) || 90;
      const widthM = hres / pxm;
      return widthM / (2 * Math.tan((fov * Math.PI) / 360));
    },

    /** Nivel DORI alcanzado con X píxeles por metro. */
    level(pxm) {
      if (pxm >= 250) return { key: 'identify', label: 'Identificar', cls: 'ok' };
      if (pxm >= 125) return { key: 'recognize', label: 'Reconocer', cls: 'ok' };
      if (pxm >= 62.5) return { key: 'observe', label: 'Observar', cls: 'warn' };
      if (pxm >= 25) return { key: 'detect', label: 'Detectar', cls: 'warn' };
      return { key: 'none', label: 'Insuficiente', cls: 'bad' };
    },

    /** Lente aproximada (mm) para cubrir un ancho de escena a una distancia. */
    lens(sensorWmm, distanceM, sceneWidthM) {
      const w = Number(sceneWidthM) || 1;
      return (Number(sensorWmm) * Number(distanceM)) / w;
    },

    /** Almacenamiento total en TB. */
    storageTB({ cams, mbps, hours, days, overhead }) {
      const n = Math.max(0, Number(cams) || 0);
      const b = Math.max(0, Number(mbps) || 0);
      const h = Math.min(24, Math.max(0, Number(hours) || 24));
      const d = Math.max(0, Number(days) || 0);
      const ov = overhead == null ? 0.1 : Number(overhead);
      const gb = (n * b * 3600 * h * d) / 8 / 1000;
      return (gb * (1 + ov)) / 1000;
    },

    /* ---------- Enlaces, PoE y almacenamiento ---------- */

    /** Consumo PoE de la cámara (W). */
    cameraWatts(c) {
      if (!c) return 0;
      return Number(c.w) || (c.type === 'ptz' ? 20 : 7);
    },

    /** Caudal de video estimado (Mbps) H.265. */
    cameraBitrate(c) {
      if (!c) return 0;
      return Number(c.mbps) || BITRATE[c.mp] || 6;
    },

    /** Largo en metros de una polilínea dibujada sobre el plano (escala: 1000 u = widthM). */
    polylineM(points, widthM) {
      const pts = points || [];
      let px = 0;
      for (let i = 1; i < pts.length; i++) {
        px += Math.hypot((Number(pts[i].x) - Number(pts[i - 1].x)) || 0, (Number(pts[i].y) - Number(pts[i - 1].y)) || 0);
      }
      return px * ((Number(widthM) || 20) / 1000);
    },

    /** Cálculo completo de un enlace de cámara: ruta + bajada + reserva. */
    cableInfo(cable, survey, cam) {
      const s = survey || {};
      const pts = ((cable && cable.points) || []).slice();
      if (cam && pts.length) pts[0] = { x: cam.x, y: cam.y };
      const routeM = this.polylineM(pts, s.widthM || 20);
      const heightM = cam ? Math.max(0, Number(cam.heightM) || 0) : 0;
      const loopM = 1.5; // reserva en rack / terminaciones
      const slackPct = Number(cable && cable.slack != null ? cable.slack : 10);
      const baseM = routeM + heightM + loopM;
      const totalM = baseM * (1 + slackPct / 100);
      const type = (cable && cable.type === 'fibra') ? 'fibra' : 'utp';
      const limitM = type === 'fibra' ? 1000 : 90; // 90 m enlace permanente cobre + 10 m patch cords
      return {
        routeM, heightM, loopM, slackPct, baseM, totalM, type, limitM,
        over: totalM > limitM,
        camId: cable && cable.camId || ''
      };
    },

    /** Todos los enlaces del levantamiento y faltantes por trazar. */
    surveyLinks(survey) {
      const s = survey || {};
      const cams = s.cameras || [];
      const cables = s.cables || [];
      const rows = cables.map((cb) => {
        const cam = cams.find((c) => c.id === cb.camId) || null;
        const info = this.cableInfo(cb, s, cam);
        return Object.assign({ id: cb.id, cam: cam, label: cam ? cam.label : 'Sin cámara' }, info);
      });
      const traced = {};
      rows.forEach((r) => { if (r.camId) traced[r.camId] = true; });
      const missing = cams.filter((c) => !traced[c.id]);
      const sum = (pred) => rows.filter(pred).reduce((a, r) => a + r.totalM, 0);
      const utpM = sum((r) => r.type === 'utp');
      const fibraM = sum((r) => r.type === 'fibra');
      return {
        rows, missing,
        count: rows.length,
        totalM: utpM + fibraM,
        utpM, fibraM,
        boxes305: utpM > 0 ? Math.ceil(utpM / 305) : 0,
        overCount: rows.filter((r) => r.over).length,
        byCam: (camId) => rows.find((r) => r.camId === camId) || null
      };
    },

    /** Resumen de ingeniería del proyecto: enlaces, PoE, switches, NVR, discos y DORI. */
    designSummary(p) {
      const s = (p && p.survey) || {};
      const cams = s.cameras || [];
      const links = this.surveyLinks(s);
      const bwMbps = cams.reduce((a, c) => a + this.cameraBitrate(c), 0);
      const poeW = cams.reduce((a, c) => a + this.cameraWatts(c), 0);
      const days = Math.max(1, Number(s.days) || 30);
      const hours = Math.min(24, Math.max(1, Number(s.hours) || 24));
      const tb = this.storageTB({ cams: cams.length, mbps: cams.length ? bwMbps / cams.length : 0, hours, days });
      const hddCount = tb > 0 ? Math.ceil(tb / (8 * 0.9)) : 0;

      const nvrSizes = [4, 8, 16, 32, 64];
      const nvrChannels = cams.length ? (nvrSizes.find((n) => n >= cams.length) || 64) : 0;

      // Switches PoE: opciones típicas con presupuesto PoE conservador
      const swOpts = [
        { ports: 8, poe: 8, budgetW: 120 },
        { ports: 16, poe: 16, budgetW: 240 },
        { ports: 24, poe: 24, budgetW: 370 }
      ];
      const needW = poeW * 1.25; // 25 % de holgura
      let sw = null;
      if (cams.length) {
        for (let count = 1; count <= 32 && !sw; count++) {
          for (const o of swOpts) {
            if (o.poe * count >= cams.length && o.budgetW * count >= needW) {
              sw = { count, ports: o.ports, poePorts: o.poe, portsTotal: o.ports * count, budgetW: o.budgetW * count, neededW: needW };
              break;
            }
          }
        }
      }
      const uplinkMbps = bwMbps * 1.15; // + overhead de protocolo
      const trunkGbps = Math.max(1, Math.ceil(uplinkMbps / 800)); // 80 % de utilización de 1 GbE
      const dio = cams.map((c) => {
        const hres = this.hres(c.mp);
        return {
          id: c.id,
          pxm: this.pxPerMeter(hres, c.rangeM || 8, c.fov || 90),
          detect: this.maxDistance(hres, 25, c.fov || 90),
          observe: this.maxDistance(hres, 62.5, c.fov || 90),
          recognize: this.maxDistance(hres, 125, c.fov || 90),
          identify: this.maxDistance(hres, 250, c.fov || 90)
        };
      });

      return {
        cams: cams.length, links, bwMbps, poeW, needW, days, hours, tb, hddCount,
        nvrChannels, switch: sw, uplinkMbps, trunkGbps, dori: dio,
        totalDistanceM: links.totalM, missingLinks: links.missing.length
      };
    },

    /** Totales de una cotización. */
    projectTotals(p) {
      const q = (p && p.quote) || { items: [], discount: 0, tax: 0 };
      const items = q.items || [];
      const subtotal = items.reduce((a, i) => a + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
      const cost = items.reduce((a, i) => a + (Number(i.qty) || 0) * (Number(i.cost) || 0), 0);
      const discPct = Number(q.discount) || 0;
      const discount = subtotal * (discPct / 100);
      const base = subtotal - discount;
      const taxPct = Number(q.tax) || 0;
      const tax = base * (taxPct / 100);
      const total = base + tax;
      return { subtotal, discount, discPct, base, tax, taxPct, total, cost, margin: base - cost };
    },

    /** Formato de dinero con la configuración activa. */
    money(n) {
      const s = (SC.store && SC.store.getSettings()) || { symbol: '$' };
      const v = Number(n) || 0;
      const hasDec = Math.abs(v % 1) > 0.001;
      const str = v.toLocaleString('es-CL', {
        minimumFractionDigits: hasDec ? 2 : 0,
        maximumFractionDigits: hasDec ? 2 : 0
      });
      return (s.symbol || '$') + str;
    },

    /** Número corto para tarjetas (12.4k). */
    short(n) {
      const v = Number(n) || 0;
      if (Math.abs(v) >= 1000000) return (v / 1000000).toFixed(1) + 'M';
      if (Math.abs(v) >= 1000) return (v / 1000).toFixed(1) + 'k';
      return String(Math.round(v));
    }
  };

  SC.calc = calc;
})();
