/* =====================================================================
   YUPASOFT · Proyector Yupasoft (control). Una sola ventana de proyección para Yupavideo y Yupaletras.

   Vive en la página que abre la ventana: el espacio de trabajo (espacio.html) o Yupavideo abierto solo.
   Dentro del espacio, cada herramienta lo usa con parent.YProy.
     YProy.abrir(app, traer)       abre la ventana (dentro del clic). Devuelve la ventana, o null si el navegador la bloqueó
     YProy.fuentes(datos)          Yupavideo entrega sus videos: {prog, cams:[{num, stream}]}; null = ya no hay
     YProy.panel(elemento)         dibuja los controles (qué se ve) dentro de ese elemento
     YProy.muestra('letras')       ¿eso se está viendo ahora?
   Los videos pasan directo a la ventana (mismo navegador): no se vuelven a comprimir ni salen a internet.
   Las letras las pinta yupaletras/proyector.html, que va dentro de la ventana y habla con Yupaletras por su canal.
   ===================================================================== */
(function () {
  'use strict';
  const BASE = new URL('.', document.currentScript.src).href;      // …/portal/
  const CLAVE = 'yp_proyector', LETRAS = 'letras';
  const DIS = { '1': 1, '2': 2, '2g': 2, '3': 3, '3c': 3 };
  const NOMBRE_DIS = { '1': 'Una pantalla', '2': 'Dos iguales', '2g': 'Una grande y una chica', '3': 'Una grande y dos chicas', '3c': 'Tres columnas' };
  const FUENTES = [['prog', 'En vivo (con logo y textos)'], ['cam1', 'Cámara 1'], ['cam2', 'Cámara 2'], ['cam3', 'Cámara 3'], [LETRAS, 'Yupaletras'], ['espera', 'Pantalla de espera']];
  const CORTO = { prog: 'En vivo', cam1: 'Cám. 1', cam2: 'Cám. 2', cam3: 'Cám. 3', [LETRAS]: 'Letras', espera: 'Espera' };
  // Una sola cosa en toda la pantalla
  const SOLAS = [['prog', 'Video en vivo', 'Lo que sale en la transmisión, con logo y textos'], [LETRAS, 'Letras', 'Lo que se proyecta en Yupaletras'],
    ['cam1', 'Cámara 1'], ['cam2', 'Cámara 2'], ['cam3', 'Cámara 3'], ['espera', '☕ Pantalla de espera', 'Una pantalla bonita con el logo de tu organización, para antes de empezar o en los descansos']];
  // Varias cosas a la vez
  const RAPIDAS = [['Video y letras', '2', ['prog', LETRAS]], ['2 cámaras', '2', ['cam1', 'cam2']], ['3 cámaras', '3c', ['cam1', 'cam2', 'cam3']], ['2 cám. y letras', '3', [LETRAS, 'cam1', 'cam2']]];
  const PARTE = { '1': ['Toda la pantalla'], '2': ['Izquierda', 'Derecha'], '2g': ['Grande', 'Chica'], '3': ['Grande', 'Arriba', 'Abajo'], '3c': ['Izquierda', 'Centro', 'Derecha'] };
  let armar = false;      // «Armar a mi gusto» abierto
  let E = { dis: '1', pan: ['prog', LETRAS, 'cam1'], llenar: false, negro: false, son: false };
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (g && DIS[g.dis] && Array.isArray(g.pan) && new Set(g.pan).size === 3 && g.pan.every(p => FUENTES.some(f => f[0] === p))) E = { dis: g.dis, pan: g.pan, llenar: !!g.llenar, negro: false, son: false };
  } catch (e) { }
  /* Pantalla de espera: logo de la organización y dos textos. Se guarda en este equipo (el logo, reducido). */
  const CLAVE_ESP = 'yp_espera';
  let ESP = { logo: null, t1: 'Bienvenidos', t2: 'En breve comenzamos' };
  try { const g = JSON.parse(localStorage.getItem(CLAVE_ESP) || 'null'); if (g) ESP = { logo: /^data:image\/(png|jpeg|webp);base64,/.test(g.logo || '') ? g.logo : null, t1: String(g.t1 == null ? ESP.t1 : g.t1).slice(0, 60), t2: String(g.t2 == null ? ESP.t2 : g.t2).slice(0, 80) }; } catch (e) { }
  function guardarEsp() { try { localStorage.setItem(CLAVE_ESP, JSON.stringify(ESP)); } catch (e) { aviso('El logo es muy pesado para guardarlo en este equipo. Prueba con uno más liviano.'); } empujar(); }
  function subirLogo() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/png,image/jpeg,image/webp,image/svg+xml';
    i.onchange = () => {
      const f = i.files[0]; if (!f) return;
      const u = URL.createObjectURL(f), im = new Image();
      im.onerror = () => { URL.revokeObjectURL(u); aviso('No se pudo leer esa imagen. Prueba con un PNG o JPG.'); };
      im.onload = () => {
        URL.revokeObjectURL(u);
        const w = im.naturalWidth || 800, h = im.naturalHeight || 800, k = Math.min(1, 900 / Math.max(w, h)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        let d = c.toDataURL('image/png'); if (d.length > 1200000) d = c.toDataURL('image/webp', 0.9);      // PNG conserva el fondo transparente
        ESP.logo = d; guardarEsp(); firma = ''; pintar();
      };
      im.src = u;
    };
    i.click();
  }
  let vivo = null, avisado = false;      // «Una sola computadora»: la captura que mantiene pintando la ventana aunque otra la tape
  let win = null, F = { prog: null, cams: [] }, paneles = [], vigia = 0;
  const abierta = () => { try { return !!(win && !win.closed); } catch (e) { return false; } };
  const visibles = () => E.pan.slice(0, DIS[E.dis]);
  const muestra = f => abierta() && !E.negro && visibles().includes(f);

  function aviso(t) { const f = window.ypAviso; if (f) f(t); }
  function estado() { return { dis: E.dis, pan: E.pan.slice(), llenar: E.llenar, negro: E.negro, son: E.son, fuentes: F, espera: ESP }; }
  function empujar() { if (abierta()) { try { if (win.ypRecibir) win.ypRecibir(estado()); } catch (e) { } } }
  function cambio() {
    try { localStorage.setItem(CLAVE, JSON.stringify({ dis: E.dis, pan: E.pan, llenar: E.llenar })); } catch (e) { }
    empujar(); pintar();
  }
  // Si hay un segundo monitor y el navegador lo permite, la ventana se acomoda sola ahí
  async function acomodar(w) {
    try {
      if (!('getScreenDetails' in window)) return;
      const d = await window.getScreenDetails(), otra = d.screens.find(s => s !== d.currentScreen);
      if (!otra || w.closed) return;
      w.moveTo(otra.availLeft, otra.availTop); w.resizeTo(otra.availWidth, otra.availHeight);
    } catch (e) { }
  }
  function vigilar() {
    clearInterval(vigia);
    vigia = setInterval(() => { if (abierta()) return minimizada(); else { win = null; soltar(); clearInterval(vigia); E.negro = false; E.son = false; pintar(); } }, 500);
  }
  /* ---------- Una sola computadora ----------
     Medido en Chrome 158 (Windows): si otra ventana tapa el proyector, Chrome deja de pintarlo y quien captura esa ventana
     (la aplicación de Zoom, OBS…) se queda sin imagen. Mientras alguien captura su PESTAÑA, Chrome la sigue pintando siempre.
     Por eso la propia página la captura a 1 cuadro por segundo: no se guarda, no se graba y no sale de la computadora.
     Minimizada del todo, Windows no entrega imagen de ninguna ventana: se vuelve a levantar sola con el siguiente clic. */
  function soltar() { if (vivo) { const v = vivo; vivo = null; v.getTracks().forEach(t => t.stop()); pintar(); } }
  async function unaSola() {
    if (vivo) return soltar();
    if (!abierta() && !abrir(null)) return;
    const MD = navigator.mediaDevices;
    if (!MD || !MD.getDisplayMedia) { aviso('Este navegador no lo permite. Usa Chrome o Edge en computadora.'); return; }
    let s;
    try {
      const o = { video: { displaySurface: 'browser', width: 1280, height: 720, frameRate: 1 }, audio: false, monitorTypeSurfaces: 'exclude', selfBrowserSurface: 'exclude', surfaceSwitching: 'exclude', preferCurrentTab: false };
      try { o.controller = new CaptureController(); o.controller.setFocusBehavior('no-focus-change'); } catch (e) { delete o.controller; }
      aviso('En el cuadro que se abre elige la pestaña «Proyector Yupasoft» y presiona Compartir.');
      s = await MD.getDisplayMedia(o);
    } catch (e) { if (e && e.name !== 'NotAllowedError') aviso('No se pudo activar: ' + (e.message || e.name)); return; }
    const t = s.getVideoTracks()[0], h = t.getCaptureHandle ? t.getCaptureHandle() : null;
    if (t.getCaptureHandle && !(h && h.handle === 'yp-proyector')) { s.getTracks().forEach(x => x.stop()); aviso('Esa no era la ventana del proyector. Inténtalo otra vez y elige «Proyector Yupasoft».'); return; }
    vivo = s; t.addEventListener('ended', () => { if (vivo === s) { vivo = null; pintar(); } });
    aviso('Listo: ya puedes poner otras ventanas encima del proyector y se sigue transmitiendo. No lo minimices.'); pintar();
  }
  function minimizada() {
    try {
      if (win.screenX > -30000) return;
      if (vivo && navigator.userActivation && navigator.userActivation.isActive) { win.focus(); aviso('El proyector estaba minimizado y se volvió a abrir. Para esconderlo, haz clic en otra ventana: no lo minimices.'); }
      else if (!avisado) { avisado = true; aviso('Proyector minimizado: si lo compartes como ventana (Zoom), deja de verse. Ábrelo otra vez y activa «Una sola computadora».'); }
    } catch (e) { }
  }
  function abrir(app, traer) {
    if (abierta()) { if (traer) win.focus(); return win; }
    // Se abre mostrando lo de la herramienta desde la que se abrió, si lo último elegido no lo incluye
    const f = app === 'yupaletras' ? LETRAS : app === 'yupavideo' ? 'prog' : null;
    if (f && !visibles().some(x => x === f || (f === 'prog' && x !== LETRAS))) { E.dis = '1'; E.pan = [f].concat(E.pan.filter(x => x !== f)).slice(0, 3); }
    const w = window.open(BASE + 'proyector.html', 'yp_proyector', 'popup,width=960,height=540');
    if (!w) { aviso('El navegador bloqueó la ventana del proyector. Permite las ventanas emergentes de este sitio e inténtalo otra vez.'); return null; }
    win = w; acomodar(w); vigilar(); cambio();
    aviso('Arrastra la ventana nueva a la pantalla del proyector y dale doble clic (o F11) para ponerla a pantalla completa. Con Esc sales.');
    return w;
  }
  function cerrar() { try { if (abierta()) win.close(); } catch (e) { } win = null; soltar(); E.negro = false; E.son = false; pintar(); }
  // La llama la propia ventana: al cargar, y si esta página se recargó mientras estaba abierta
  function conectar(w) { if (win !== w) { win = w; soltar(); vigilar(); pintar(); } return estado(); }
  function completa() {
    if (!abierta()) return;
    // Chrome/Edge: el clic de aquí se «presta» a la otra ventana para que pueda ponerse a pantalla completa
    if (vivo) { aviso('Con «Una sola computadora» encendida, la pantalla completa se pone con F11 en la ventana del proyector.'); return; }
    try { win.postMessage({ yp: 'completa' }, { targetOrigin: location.origin, delegate: 'fullscreen' }); }
    catch (e) { aviso('Dale doble clic a la ventana del proyector para ponerla a pantalla completa.'); }
  }
  /* Chrome saca de pantalla completa al proyector cada vez que esta página (o una herramienta dentro del espacio) muestra un aviso,
     abre otra ventana o un selector (archivo, carpeta, «Mostrar una ventana»): es una regla de seguridad del navegador.
     Si la persona no salió a propósito, se vuelve a poner sola con el siguiente clic o tecla en el control. */
  function reponer() {
    setTimeout(() => {
      if (!abierta() || vivo) return;
      let f = false; try { f = !!(win.ypFalta && win.ypFalta()); } catch (e) { }
      if (!f) return;
      try { win.postMessage({ yp: 'completa' }, { targetOrigin: location.origin, delegate: 'fullscreen' }); } catch (e) { }
    }, 60);
  }
  let toque = 0;      // último clic o tecla en el control: si Chrome saca al proyector justo después, fue por un aviso de aquí, no por la persona
  // Marca propia de esta página: una herramienta que carga su propia copia de este archivo (Yupavideo) marca su documento con la suya
  const MARCA = '__ypRep_' + Math.random().toString(36).slice(2);
  function vigilarDoc(doc) {
    const k = MARCA;
    try {
      if (!doc || doc[k]) return; doc[k] = true;
      if (doc === document) {
        doc.addEventListener('pointerdown', () => { toque = Date.now(); }, true);
        doc.addEventListener('click', () => { toque = Date.now(); reponer(); }, true);
        doc.addEventListener('keydown', e => { if (e.key !== 'Escape') { toque = Date.now(); reponer(); } }, true);
        return;
      }
      // Dentro de una herramienta del espacio, el permiso del clic es de la herramienta: el pedido tiene que salir de su propio código
      // (se arma con el Function de la herramienta, así las funciones son suyas)
      new doc.defaultView.Function(`
        const Y = () => { try { return parent.YProy || null; } catch (e) { return null; } };
        const marcar = () => { const y = Y(); if (y) y.marcar(); };
        const reponer = () => setTimeout(() => { const y = Y(); if (!y || y.viva()) return; const w = y.ventana(); let f = false; try { f = !!(w && w.ypFalta && w.ypFalta()); } catch (e) { }
          if (f) try { w.postMessage({ yp: 'completa' }, { targetOrigin: location.origin, delegate: 'fullscreen' }); } catch (e) { } }, 60);
        document.addEventListener('pointerdown', marcar, true);
        document.addEventListener('click', () => { marcar(); reponer(); }, true);
        document.addEventListener('keydown', e => { if (e.key !== 'Escape') { marcar(); reponer(); } }, true);`)();
    } catch (e) { try { doc[k] = false; } catch (x) { } }
  }
  vigilarDoc(document);
  function fuentes(d) {
    F = d ? { prog: d.prog || null, cams: (d.cams || []).slice() } : { prog: null, cams: [] };
    empujar(); pintar();
  }
  function poner(dis, pan) {
    const p = pan.slice(); for (const f of E.pan.concat(FUENTES.map(x => x[0]))) if (p.length < 3 && !p.includes(f)) p.push(f);
    E.dis = dis; E.pan = p; E.negro = false; cambio();
  }
  function elegir(i, f) {      // si ya estaba en otro lugar, se intercambian
    const j = E.pan.indexOf(f); if (j >= 0) E.pan[j] = E.pan[i];
    E.pan[i] = f; cambio();
  }

  /* ---------- Controles ---------- */
  const CSS = `
.yp{display:flex;flex-direction:column;gap:9px;font-family:Inter,system-ui,sans-serif;font-size:13px;color:inherit}
.yp button,.yp select{font:inherit;font-weight:600;border-radius:9px;border:1px solid var(--borde);background:var(--panel2);color:inherit;padding:8px 6px;cursor:pointer;min-width:0}
.yp button[aria-pressed="true"]{background:#2ED3B7;border-color:#2ED3B7;color:#0C1A2E}
.yp button.yp-abrir{background:#2ED3B7;border-color:#2ED3B7;color:#0C1A2E;padding:11px;font-size:14px;font-weight:700}
.yp button:disabled{opacity:.45;cursor:default}
.yp button:focus-visible,.yp select:focus-visible{outline:2px solid #F2A93B;outline-offset:2px}
.yp .yp-2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.yp .yp-5{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
.yp .yp-5 button{padding:5px;height:34px;display:grid;place-items:center}
.yp .yp-5 svg{width:26px;height:18px;display:block}
.yp .yp-rot{font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.06em;text-transform:uppercase;opacity:.8;margin-top:3px}
.yp .yp-l{display:grid;grid-template-columns:18px minmax(0,1fr);gap:6px;align-items:center;color:inherit}
.yp .yp-l i{font:600 12px 'IBM Plex Mono',monospace;text-align:center;opacity:.8}
.yp .yp-l select{width:100%;font-weight:500}
.yp input{font:inherit;font-weight:500;border-radius:9px;border:1px solid var(--borde);background:var(--panel2);color:inherit;padding:8px 9px;min-width:0;width:100%}
.yp input:focus-visible{outline:2px solid #F2A93B;outline-offset:2px}
.yp .yp-esp{display:grid;grid-template-columns:96px minmax(0,1fr);gap:8px;align-items:center}
.yp .yp-logo{height:64px;border-radius:9px;border:1px dashed var(--borde);display:grid;place-items:center;font-size:11px;opacity:.9;overflow:hidden;background:repeating-conic-gradient(#ffffff10 0 25%,transparent 0 50%) 0 0/12px 12px}
.yp .yp-logo img{max-width:90%;max-height:56px;object-fit:contain}
.yp .yp-col{display:flex;flex-direction:column;gap:6px}
.yp .yp-3{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
.yp .yp-3 button{padding:6px 2px;font-size:12px}
.yp .yp-ancho{grid-column:1 / -1}
.yp details{border:1px solid var(--borde);border-radius:10px;padding:0 8px}
.yp details[open]{padding-bottom:8px}
.yp summary{cursor:pointer;font-weight:600;padding:8px 0;list-style:none}
.yp summary::-webkit-details-marker{display:none}
.yp summary::before{content:'▸ ';display:inline-block;transition:rotate .15s}
.yp details[open] summary::before{rotate:90deg}
.yp details>.yp-col{gap:8px}
.yp .yp-parte{font-size:12px;font-weight:600;opacity:.85}
.yp .yp-nota{font-size:11.5px;line-height:1.4;opacity:.75;margin-top:-3px}`;
  const MINI = {
    '1': '<rect x="1" y="1" width="24" height="16" rx="2"/>', '2': '<rect x="1" y="3" width="11.4" height="12" rx="2"/><rect x="13.6" y="3" width="11.4" height="12" rx="2"/>',
    '2g': '<rect x="1" y="1" width="15.5" height="16" rx="2"/><rect x="17.7" y="5.5" width="7.3" height="7" rx="1.5"/>',
    '3': '<rect x="1" y="1" width="15.5" height="16" rx="2"/><rect x="17.7" y="1" width="7.3" height="7.4" rx="1.5"/><rect x="17.7" y="9.6" width="7.3" height="7.4" rx="1.5"/>',
    '3c': '<rect x="1" y="1" width="7.3" height="16" rx="1.5"/><rect x="9.4" y="1" width="7.3" height="16" rx="1.5"/><rect x="17.7" y="1" width="7.3" height="16" rx="1.5"/>'
  };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let firma = '';
  function panel(caja) {
    if (!document.getElementById('ypCss')) { const s = el('style'); s.id = 'ypCss'; s.textContent = CSS; document.head.appendChild(s); }
    if (!paneles.includes(caja)) paneles.push(caja);
    firma = ''; pintar();
  }
  function pintar() {
    const ab = abierta(), f2 = JSON.stringify([E, ab, !!vivo, F.cams.map(c => c.num), paneles.length]);
    if (f2 === firma) return; firma = f2;
    paneles.forEach(caja => {
      const foco = caja.contains(document.activeElement) ? document.activeElement.dataset.k : null;
      caja.textContent = ''; const d = el('div', 'yp');
      const bt = (k, txt, fn, on, tip) => { const b = el('button', '', txt); b.type = 'button'; b.dataset.k = k; b.onclick = fn; if (on !== undefined) b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (tip) b.title = tip; return b; };
      const a = bt('abrir', ab ? 'Ver la ventana' : 'Abrir el proyector', () => abrir(null, true)); a.classList.add('yp-abrir'); d.appendChild(a);
      const hay = { letras: true, prog: true, espera: true }; F.cams.forEach(c => { hay['cam' + c.num] = true; });
      const falta = (b, pan) => { if (pan.some(x => !hay[x])) { b.disabled = true; b.title = 'Esa cámara no está conectada'; } };
      // 1) Una sola cosa en toda la pantalla
      d.appendChild(el('div', 'yp-rot', 'Qué se ve'));
      const fila = (cls, ids) => { const g = el('div', cls); SOLAS.filter(x => ids.includes(x[0])).forEach(([id, n, tip]) => { const b = bt('f-' + id, n, () => poner('1', [id]), E.dis === '1' && E.pan[0] === id, tip); falta(b, [id]); g.appendChild(b); }); d.appendChild(g); };
      fila('yp-2', ['prog', LETRAS]); fila('yp-3', ['cam1', 'cam2', 'cam3']); fila('yp-col', ['espera']);
      // 2) Varias a la vez
      d.appendChild(el('div', 'yp-rot', 'Varias a la vez'));
      const g2 = el('div', 'yp-2');
      RAPIDAS.forEach(([n, dis, pan], i) => { const b = bt('r' + i, n, () => poner(dis, pan), E.dis === dis && pan.every((x, j) => E.pan[j] === x)); falta(b, pan); g2.appendChild(b); });
      d.appendChild(g2);
      // 3) Armar a mi gusto: la forma de la pantalla y qué va en cada parte, con botones
      const esRapida = (E.dis === '1') || RAPIDAS.some(([, dis, pan]) => E.dis === dis && pan.every((x, j) => E.pan[j] === x));
      const det = el('details'); det.open = armar || !esRapida;
      const sm = el('summary', '', 'Armar a mi gusto'); sm.dataset.k = 'armar'; det.appendChild(sm);
      sm.onclick = () => { det.dataset.mano = '1'; }; det.ontoggle = () => { if (det.dataset.mano) armar = det.open; };      // solo cuenta lo que abre o cierra la persona
      const cc = el('div', 'yp-col');
      cc.appendChild(el('div', 'yp-parte', 'Forma de la pantalla'));
      const g3 = el('div', 'yp-5');
      Object.keys(DIS).forEach(k => { const b = bt('d' + k, '', () => { E.dis = k; armar = true; cambio(); }, E.dis === k, NOMBRE_DIS[k]); b.setAttribute('aria-label', NOMBRE_DIS[k]); b.innerHTML = '<svg viewBox="0 0 26 18" fill="currentColor" aria-hidden="true">' + MINI[k] + '</svg>'; g3.appendChild(b); });
      cc.appendChild(g3);
      visibles().forEach((f, i) => {
        cc.appendChild(el('div', 'yp-parte', DIS[E.dis] > 1 ? 'Parte ' + (i + 1) + ' · ' + PARTE[E.dis][i] : 'Qué va'));
        const g = el('div', 'yp-3');
        FUENTES.forEach(([id, n]) => { const b = bt('p' + i + '-' + id, CORTO[id], () => { armar = true; elegir(i, id); }, f === id, n + (hay[id] ? '' : ' (sin conectar)')); if (!hay[id]) b.style.opacity = '.55'; g.appendChild(b); });
        cc.appendChild(g);
      });
      det.appendChild(cc); d.appendChild(det);
      // 4) Cómo se ve
      d.appendChild(el('div', 'yp-rot', 'En la pantalla'));
      const g4 = el('div', 'yp-2');
      g4.appendChild(bt('ll', 'Sin bordes negros', () => { E.llenar = !E.llenar; cambio(); }, E.llenar, 'Encendido: cada video se agranda hasta llenar su parte y se recorta un poco por los costados. Apagado: el video se ve completo, con franjas negras si no encaja'));
      // «En espera» reemplaza a la pantalla negra (pedido de Christian, 2026-12-05): tapa todo con la pantalla de espera mientras oran o
      // cambian de momento; otro clic y vuelve lo de antes. (Por dentro sigue llamándose «negro»: así lo entienden las ventanas ya abiertas)
      const n = bt('ne', '⏸ En espera', () => { E.negro = !E.negro; cambio(); }, E.negro, 'Tapa todo con la pantalla de espera (logo y textos) mientras oran o cambian de momento. Otro clic y vuelve lo de antes'); n.disabled = !ab; g4.appendChild(n);
      const s = bt('so', 'Con sonido', () => { E.son = !E.son; cambio(); }, E.son, 'Sonido de Yupavideo por el proyector. Cuidado: si los celulares están en la misma sala puede acoplar (pitido)'); s.disabled = !ab; g4.appendChild(s);
      const c = bt('co', 'Pantalla completa', completa, undefined, 'Pone el proyector a pantalla completa'); c.disabled = !ab; g4.appendChild(c);
      d.appendChild(g4);
      d.appendChild(bt('us', vivo ? 'Una sola computadora: sí' : 'Una sola computadora', unaSola, !!vivo, 'Para transmitir esta ventana (Zoom, Meet, OBS…) desde esta misma computadora: se sigue viendo aunque le pongas otras ventanas encima'));
      d.appendChild(el('div', 'yp-nota', 'Solo si mandas el proyector por Zoom, Meet u OBS desde esta misma computadora. Con proyector o TV por cable no hace falta.'));
      // Pantalla de espera: logo y textos
      d.appendChild(el('div', 'yp-rot', 'Pantalla de espera'));
      const ce = el('div', 'yp-esp');
      const lg = el('div', 'yp-logo'); if (ESP.logo) { const im = el('img'); im.src = ESP.logo; im.alt = 'Logo de la organización'; lg.appendChild(im); } else lg.textContent = 'Sin logo';
      ce.appendChild(lg);
      const cb = el('div', 'yp-col');
      cb.appendChild(bt('lg', ESP.logo ? 'Cambiar logo' : '＋ Subir logo', subirLogo, undefined, 'PNG con fondo transparente se ve mejor'));
      if (ESP.logo) cb.appendChild(bt('lq', 'Quitar logo', () => { ESP.logo = null; guardarEsp(); firma = ''; pintar(); }));
      ce.appendChild(cb); d.appendChild(ce);
      const campo = (k, ph, max) => { const x = el('input'); x.dataset.k = k; x.maxLength = max; x.placeholder = ph; x.value = ESP[k]; x.setAttribute('aria-label', ph); x.oninput = () => { ESP[k] = x.value; guardarEsp(); }; return x; };
      d.appendChild(campo('t1', 'Texto grande · Ej.: Bienvenidos', 60)); d.appendChild(campo('t2', 'Texto pequeño · Ej.: En breve comenzamos', 80));
      if (ab) d.appendChild(bt('ce', 'Cerrar el proyector', cerrar));
      caja.appendChild(d);
      if (foco) { const x = d.querySelector('[data-k="' + foco + '"]'); if (x) { x.focus(); if (x.tagName === 'INPUT') x.setSelectionRange(x.value.length, x.value.length); } }
    });
    document.dispatchEvent(new CustomEvent('yproy'));
  }
  window.YProy = { vigilarDoc, toque: () => toque, marcar: () => { toque = Date.now(); }, abrir, cerrar, conectar, fuentes, panel, muestra, poner, completa, abierta, viva: () => !!vivo, ventana: () => abierta() ? win : null, estado };
})();
