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
  const FUENTES = [['prog', 'En vivo (con logo y textos)'], ['cam1', 'Cámara 1'], ['cam2', 'Cámara 2'], ['cam3', 'Cámara 3'], [LETRAS, 'Yupaletras']];
  const RAPIDAS = [
    ['Solo video', '1', ['prog']], ['Solo letras', '1', [LETRAS]], ['Video y letras', '2', ['prog', LETRAS]],
    ['2 cámaras', '2', ['cam1', 'cam2']], ['3 cámaras', '3c', ['cam1', 'cam2', 'cam3']], ['2 cám. y letras', '3', [LETRAS, 'cam1', 'cam2']]];
  let E = { dis: '1', pan: ['prog', LETRAS, 'cam1'], llenar: false, negro: false, son: false };
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (g && DIS[g.dis] && Array.isArray(g.pan) && new Set(g.pan).size === 3 && g.pan.every(p => FUENTES.some(f => f[0] === p))) E = { dis: g.dis, pan: g.pan, llenar: !!g.llenar, negro: false, son: false };
  } catch (e) { }
  let win = null, F = { prog: null, cams: [] }, paneles = [], vigia = 0;
  const abierta = () => { try { return !!(win && !win.closed); } catch (e) { return false; } };
  const visibles = () => E.pan.slice(0, DIS[E.dis]);
  const muestra = f => abierta() && !E.negro && visibles().includes(f);

  function aviso(t) { const f = window.ypAviso; if (f) f(t); }
  function estado() { return { dis: E.dis, pan: E.pan.slice(), llenar: E.llenar, negro: E.negro, son: E.son, fuentes: F }; }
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
    vigia = setInterval(() => { if (!abierta()) { win = null; clearInterval(vigia); E.negro = false; E.son = false; pintar(); } }, 1000);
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
  function cerrar() { try { if (abierta()) win.close(); } catch (e) { } win = null; E.negro = false; E.son = false; pintar(); }
  // La llama la propia ventana: al cargar, y si esta página se recargó mientras estaba abierta
  function conectar(w) { if (win !== w) { win = w; vigilar(); pintar(); } return estado(); }
  function completa() {
    if (!abierta()) return;
    // Chrome/Edge: el clic de aquí se «presta» a la otra ventana para que pueda ponerse a pantalla completa
    try { win.postMessage({ yp: 'completa' }, { targetOrigin: location.origin, delegate: 'fullscreen' }); }
    catch (e) { aviso('Dale doble clic a la ventana del proyector para ponerla a pantalla completa.'); }
  }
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
.yp .yp-l select{width:100%;font-weight:500}`;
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
    const ab = abierta(), f2 = JSON.stringify([E, ab, F.cams.map(c => c.num), paneles.length]);
    if (f2 === firma) return; firma = f2;
    paneles.forEach(caja => {
      const foco = caja.contains(document.activeElement) ? document.activeElement.dataset.k : null;
      caja.textContent = ''; const d = el('div', 'yp');
      const bt = (k, txt, fn, on, tip) => { const b = el('button', '', txt); b.type = 'button'; b.dataset.k = k; b.onclick = fn; if (on !== undefined) b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (tip) b.title = tip; return b; };
      const a = bt('abrir', ab ? 'Ver la ventana' : 'Abrir el proyector', () => abrir(null, true)); a.classList.add('yp-abrir'); d.appendChild(a);
      const hay = { letras: true, prog: true }; F.cams.forEach(c => { hay['cam' + c.num] = true; });
      const g1 = el('div', 'yp-2');
      RAPIDAS.forEach(([n, dis, pan], i) => { const b = bt('r' + i, n, () => poner(dis, pan), E.dis === dis && pan.every((x, j) => E.pan[j] === x)); if (pan.some(x => !hay[x])) { b.disabled = true; b.title = 'Faltan cámaras conectadas'; } g1.appendChild(b); });
      d.appendChild(el('div', 'yp-rot', 'Qué se ve')); d.appendChild(g1);
      const g2 = el('div', 'yp-5');
      Object.keys(DIS).forEach(k => { const b = bt('d' + k, '', () => { E.dis = k; cambio(); }, E.dis === k, NOMBRE_DIS[k]); b.setAttribute('aria-label', NOMBRE_DIS[k]); b.innerHTML = '<svg viewBox="0 0 26 18" fill="currentColor" aria-hidden="true">' + MINI[k] + '</svg>'; g2.appendChild(b); });
      d.appendChild(el('div', 'yp-rot', 'Distribución')); d.appendChild(g2);
      visibles().forEach((f, i) => {
        const l = el('label', 'yp-l'); l.appendChild(el('i', '', String(i + 1)));
        const s = el('select'); s.dataset.k = 's' + i; s.setAttribute('aria-label', 'Qué va en la parte ' + (i + 1));
        FUENTES.forEach(([id, n]) => { const o = el('option', '', n + (hay[id] ? '' : ' (sin conectar)')); o.value = id; s.appendChild(o); });
        s.value = f; s.onchange = () => elegir(i, s.value); l.appendChild(s); d.appendChild(l);
      });
      const g3 = el('div', 'yp-2');
      g3.appendChild(bt('ll', 'Llenar espacio', () => { E.llenar = !E.llenar; cambio(); }, E.llenar, 'Marcado: cada video ocupa todo su espacio y se recortan los bordes. Sin marcar: se ve completo'));
      const n = bt('ne', 'Pantalla negra', () => { E.negro = !E.negro; cambio(); }, E.negro); n.disabled = !ab; g3.appendChild(n);
      const s = bt('so', 'Con sonido', () => { E.son = !E.son; cambio(); }, E.son, 'Sonido de Yupavideo por el proyector. Cuidado: si los celulares están en la misma sala puede acoplar (pitido)'); s.disabled = !ab; g3.appendChild(s);
      const c = bt('co', 'Completa', completa, undefined, 'Pone el proyector a pantalla completa'); c.disabled = !ab; g3.appendChild(c);
      d.appendChild(g3);
      if (ab) d.appendChild(bt('ce', 'Cerrar el proyector', cerrar));
      caja.appendChild(d);
      if (foco) { const x = d.querySelector('[data-k="' + foco + '"]'); if (x) x.focus(); }
    });
    document.dispatchEvent(new CustomEvent('yproy'));
  }
  window.YProy = { abrir, cerrar, conectar, fuentes, panel, muestra, poner, completa, abierta, ventana: () => abierta() ? win : null, estado };
})();
