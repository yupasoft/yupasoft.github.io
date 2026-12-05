/* YUPASOFT · Pixel enseña (reemplaza a los videos de instrucciones; pedido de Christian, 2026-12-05).
   Al hacer clic en Pixel sale la lista de temas. Al elegir uno, Pixel va hasta cada lugar de la pantalla y lo explica con una nube,
   sin voz. Termina sola, con ✕ o con Esc. La carga pixel.js solo cuando se pide.
   Los temas están en guias/<herramienta>.json, y guias/espacio.json (espacio de trabajo y Proyector Yupasoft):
     [{ id, titulo, pantallas: [...], donde?: 'espacio'|'proyector', pasos: [{ s: 'selector, otro', t: 'texto', ir?: 'selector' }] }]
   «s»: el primero de la lista que esté a la vista. Se busca en esta página y, dentro del espacio de trabajo, también en el panel de al lado.
   «ir»: una pestaña que se pulsa antes si el lugar no está a la vista (solo para moverse; mientras se transmite no se pulsa nada).
   Si el lugar no aparece, Pixel lo explica igual, sin señalar.
     YupaGuia.menu(herramienta, pantalla, vivo)   YupaGuia.cerrar()   YupaGuia.abierta()
     YupaGuia.revisar(id) → los pasos cuyo lugar no se encontró (lo usan las pruebas) */
(function () {
  'use strict';
  if (window.YupaGuia) return;
  const BASE = new URL('./', document.currentScript.src).href, IMG = BASE + 'pixel.webp';
  const POSES = ['saludo', 'senala', 'senalaizq', 'arriba', 'arribaizq', 'ok', 'piensa', 'celebra', 'quieto'];
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PW = 116, PH = Math.round(PW * 214 / 200), SEP = 6;
  const NOMBRES = { yupavideo: 'Yupavideo', yupaletras: 'Yupaletras', finanzas: 'Finanzas', inventario: 'Inventario', 'probador-celular': 'Probador de celular', portal: 'Portal' };
  const CSS = `
#ygMenu{position:fixed;right:14px;bottom:118px;z-index:2147483001;width:min(340px,calc(100vw - 28px));max-height:min(72vh,580px);display:flex;flex-direction:column;background:#0C1A2E;color:#F3F5F7;border:2px solid #2ED3B7;border-radius:18px 18px 6px 18px;box-shadow:0 18px 50px rgba(0,0,0,.45);font:500 14px/1.4 Inter,system-ui,sans-serif;animation:ygEntra .25s ease-out;text-align:left}
#ygMenu .ygm-cab{display:flex;align-items:center;gap:8px;padding:12px 10px 6px 16px}
#ygMenu h2{flex:1;margin:0;font:700 16px/1.3 Sora,Inter,sans-serif;color:#fff}
#ygMenu .ygm-sub{margin:0 16px 8px;color:#9BB0C9;font-size:13px}
#ygMenu .ygm-l{overflow:auto;padding:0 10px 12px;display:flex;flex-direction:column;gap:6px}
#ygMenu .ygm-l b{font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.06em;text-transform:uppercase;color:#9BB0C9;margin:8px 4px 0}
#ygMenu .ygm-l button{text-align:left;padding:10px 12px;border-radius:10px;border:1px solid #2A3B55;background:#13233B;color:#F3F5F7;font:600 14px/1.3 Inter,system-ui,sans-serif;cursor:pointer;transition:border-color .15s,background .15s,translate .15s}
#ygMenu .ygm-l button:hover{border-color:#2ED3B7;background:#173052;translate:2px 0}
#ygMenu .ygm-l button.aqui{border-color:#2ED3B788}
#ygMenu .ygm-l p{margin:6px 4px;color:#9BB0C9}
.ygX{width:34px;height:34px;flex:none;border-radius:10px;border:1px solid #2A3B55;background:transparent;color:#F3F5F7;font:600 16px system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;padding:0}
.ygX:hover{background:rgba(255,255,255,.1)}
#ygMenu button:focus-visible,#ygNube button:focus-visible{outline:2px solid #F2A93B;outline-offset:2px}
#ygCapa{position:fixed;inset:0;z-index:2147483000;pointer-events:none}
#ygCapa.sin{background:rgba(5,10,20,.6);transition:background .3s}
#ygFoco{position:fixed;left:0;top:0;border-radius:12px;border:3px solid #2ED3B7;box-shadow:0 0 0 6px rgba(46,211,183,.22),0 0 0 200vmax rgba(5,10,20,.6);opacity:0;transition:left .55s cubic-bezier(.45,.05,.3,1),top .55s cubic-bezier(.45,.05,.3,1),width .55s,height .55s,opacity .3s;animation:ygLate 1.8s ease-in-out infinite}
#ygFoco.on{opacity:1}
#ygPix{position:fixed;left:0;top:0;width:${PW}px;height:${PH}px;transition:translate .9s cubic-bezier(.45,.05,.3,1);filter:drop-shadow(0 8px 14px rgba(0,0,0,.35))}
#ygPix>i{display:block;width:100%;height:100%;background:url("${IMG}") 0 0/400% 900% no-repeat;transform-origin:50% 100%}
#ygPix.vuela>i{animation:ygSalto .9s ease-in-out}
#ygNube{position:fixed;left:0;top:0;box-sizing:border-box;width:max-content;max-width:min(340px,calc(100vw - 24px));padding:12px 14px 10px 16px;border-radius:16px;background:#0C1A2E;color:#fff;border:2px solid #2ED3B7;box-shadow:0 12px 34px rgba(0,0,0,.45);font:500 15px/1.45 Inter,system-ui,sans-serif;pointer-events:auto;transition:translate .9s cubic-bezier(.45,.05,.3,1),opacity .25s;text-align:left}
#ygNube small{display:block;margin:0 30px 4px 0;font:600 11px/1.3 'IBM Plex Mono',monospace;letter-spacing:.05em;text-transform:uppercase;color:#2ED3B7}
#ygNube p{margin:0 6px 10px 0;max-width:300px}
#ygNube .ygX{position:absolute;top:5px;right:5px;width:30px;height:30px;font-size:14px;border:0}
#ygNube .ygn-pie{display:flex;align-items:center;gap:8px;font:600 12px Inter,system-ui,sans-serif;color:#9BB0C9}
#ygNube .ygn-pie span{flex:1;white-space:nowrap}
#ygNube .ygn-pie button{padding:6px 11px;border-radius:9px;border:1px solid #2A3B55;background:#13233B;color:#fff;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}
#ygNube .ygn-pie button:disabled{opacity:.35;cursor:default}
#ygNube .ygn-pie button.pri{background:#2ED3B7;border-color:#2ED3B7;color:#0C1A2E}
#ygNube .ygn-barra{height:3px;border-radius:3px;background:#1E3150;margin-top:9px;overflow:hidden}
#ygNube .ygn-barra i{display:block;height:100%;width:0;background:#2ED3B7}
#yupaPixel.guiando{visibility:hidden!important}
@keyframes ygLate{50%{box-shadow:0 0 0 11px rgba(46,211,183,.1),0 0 0 200vmax rgba(5,10,20,.6)}}
@keyframes ygEntra{from{opacity:0;transform:translateY(8px)}}
@keyframes ygSalto{0%,100%{transform:none}20%{transform:scale(1.06,.9)}50%{transform:translateY(-18px) scale(.96,1.05)}80%{transform:scale(1.03,.96)}}
@media(prefers-reduced-motion:reduce){#ygPix,#ygNube,#ygFoco,#ygMenu{transition:none!important;animation:none!important}#ygPix>i{animation:none!important}}
@media print{#ygMenu,#ygCapa{display:none!important}}`;

  const espera = ms => new Promise(r => setTimeout(r, ms));
  const el = (d, t, c, x) => { const e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  // El panel del espacio de trabajo, si esta herramienta está dentro de él (o si esta página es el espacio)
  function arriba() { try { if (window.frameElement && parent.document.querySelector('#lado')) return parent.document; } catch (e) { } return null; }
  const enEspacio = () => !!arriba() || !!document.querySelector('#lado #apps');
  const docs = () => { const a = arriba(); return a ? [document, a] : [document]; };
  function estilo(d) { if (d.getElementById('ygCss')) return; const s = el(d, 'style'); s.id = 'ygCss'; s.textContent = CSS; d.head.appendChild(s); }
  // Dónde empieza la página d, medido desde la ventana de arriba (para que Pixel no salte al pasar del panel a la herramienta)
  function origen(d) { if (d !== document || !arriba()) return { x: 0, y: 0 }; const r = window.frameElement.getBoundingClientRect(); return { x: r.left + window.frameElement.clientLeft, y: r.top + window.frameElement.clientTop }; }

  /* ---------- Buscar el lugar de un paso ---------- */
  // «a, b» en orden de preferencia (las comas dentro de paréntesis, corchetes o comillas no cuentan)
  function partes(s) {
    const l = []; let n = 0, q = '', i0 = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === q) q = ''; continue; }
      if (c === '"' || c === "'") q = c; else if (c === '(' || c === '[') n++; else if (c === ')' || c === ']') n--;
      else if (c === ',' && !n) { l.push(s.slice(i0, i).trim()); i0 = i + 1; }
    }
    l.push(s.slice(i0).trim()); return l.filter(Boolean);
  }
  function seVe(e) {
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const w = e.ownerDocument.defaultView, cs = w.getComputedStyle(e);
    if (cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    if (e.ownerDocument === document && window.frameElement) { try { if (getComputedStyle.call(parent, window.frameElement).visibility === 'hidden') return false; } catch (x) { } }
    return true;
  }
  function buscar(sel) {
    if (!sel) return null;
    for (const p of partes(sel)) for (const d of docs()) {
      let l = []; try { l = d.querySelectorAll(p); } catch (e) { continue; }
      for (const e of l) if (!e.closest('#ygMenu,#ygCapa,#yupaPixel') && seVe(e)) return e;
    }
    return null;
  }
  async function hallar(p, pulsar) {
    let e = buscar(p.s);
    if (!e && p.ir && pulsar) { const b = buscar(p.ir); if (b) { b.click(); await espera(500); e = buscar(p.s); } }
    return e;
  }

  /* ---------- Los temas ---------- */
  const cache = {};
  async function traer(f) {
    if (!cache[f]) cache[f] = fetch(BASE + 'guias/' + f + '.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).catch(() => { delete cache[f]; return null; });
    return cache[f];
  }
  async function temasDe(h) {
    const top = !!document.querySelector('#lado #apps'), dentro = !!arriba();
    const pide = top ? ['espacio'] : [h].concat(dentro || h === 'yupavideo' ? ['espacio'] : []);
    const l = await Promise.all(pide.map(traer));
    if (l.some(x => x === null)) throw new Error('red');
    return l.flatMap((x, i) => (x || []).map(t => ({ ...t, de: pide[i] })))
      .filter(t => t.de !== 'espacio' || top || (t.donde === 'espacio' ? dentro : dentro || h === 'yupavideo'));
  }

  /* ---------- La lista de temas, al lado de Pixel ---------- */
  let M = null, T = null, Htool = 'portal';
  function cerrarMenu() { if (M) { M.remove(); M = null; } }
  function aislar(n) { ['keydown', 'keyup', 'keypress'].forEach(k => n.addEventListener(k, e => { if (e.key !== 'Escape') e.stopPropagation(); })); }
  async function menu(h, pant, vivo) {
    if (M) { cerrarMenu(); return; }
    if (T) cerrar();
    Htool = h; estilo(document);
    const m = M = el(document, 'div'); m.id = 'ygMenu'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Pixel te enseña');
    const cab = el(document, 'div', 'ygm-cab'), x = el(document, 'button', 'ygX', '✕'); x.type = 'button'; x.title = 'Cerrar (Esc)'; x.setAttribute('aria-label', 'Cerrar');
    x.onclick = cerrarMenu; cab.append(el(document, 'h2', '', '¿Qué te enseño?'), x);
    const l = el(document, 'div', 'ygm-l'); l.appendChild(el(document, 'p', '', 'Un momento…'));
    m.append(cab, el(document, 'p', 'ygm-sub', 'Elige un tema: te muestro dónde está cada cosa.'), l);
    aislar(m); document.body.appendChild(m);
    // Que salga encima de Pixel, esté donde esté
    const px = document.getElementById('yupaPixel');
    if (px) { const r = px.getBoundingClientRect(); if (r.width) { m.style.right = Math.max(8, innerWidth - r.right) + 'px'; m.style.bottom = Math.max(8, innerHeight - r.top + 8) + 'px'; } }
    let temas;
    try { temas = await temasDe(h); } catch (e) { if (M === m) l.firstChild.textContent = 'No pude abrir los temas. Revisa tu internet e inténtalo otra vez.'; return; }
    if (M !== m) return;
    l.textContent = '';
    const top = !!document.querySelector('#lado #apps');
    const aqui = temas.filter(t => t.de === h && !top && (t.pantallas || []).includes(pant));
    const grupos = [['En esta pantalla', aqui], [top ? '' : 'Más de ' + (NOMBRES[h] || 'esta herramienta'), temas.filter(t => t.de === h && !top && !aqui.includes(t))], [top ? 'Espacio de trabajo' : 'Espacio de trabajo y proyector', temas.filter(t => t.de === 'espacio')]];
    grupos.forEach(([n, g]) => {
      if (!g.length) return; if (n) l.appendChild(el(document, 'b', '', n));
      g.forEach(t => { const b = el(document, 'button', aqui.includes(t) ? 'aqui' : '', t.titulo); b.type = 'button'; b.onclick = () => { cerrarMenu(); recorrer(t, vivo); }; l.appendChild(b); });
    });
    if (!l.children.length) l.appendChild(el(document, 'p', '', 'Todavía no hay temas para esta pantalla.'));
    const b1 = l.querySelector('button'); if (b1) b1.focus({ preventScroll: true });
  }

  /* ---------- El recorrido ---------- */
  function capa(d) {
    if (T.d === d) return;
    const antes = T.d ? origen(T.d) : null;
    if (T.capa) T.capa.remove();
    estilo(d); T.d = d;
    const c = T.capa = el(d, 'div'); c.id = 'ygCapa';
    const f = T.foco = el(d, 'div'); f.id = 'ygFoco';
    const p = T.pix = el(d, 'div'); p.id = 'ygPix'; p.appendChild(el(d, 'i'));
    const n = T.nube = el(d, 'div'); n.id = 'ygNube'; n.setAttribute('role', 'status'); n.setAttribute('aria-live', 'polite');
    const x = el(d, 'button', 'ygX', '✕'); x.type = 'button'; x.title = 'Terminar (Esc)'; x.setAttribute('aria-label', 'Terminar'); x.onclick = cerrar;
    const pie = el(d, 'div', 'ygn-pie'), cuenta = el(d, 'span'), atras = el(d, 'button', '', '‹ Atrás'), sig = el(d, 'button', 'pri', 'Siguiente ›');
    atras.type = sig.type = 'button'; atras.onclick = () => ir(T.i - 1); sig.onclick = () => ir(T.i + 1); pie.append(cuenta, atras, sig);
    const barra = el(d, 'div', 'ygn-barra'); barra.appendChild(el(d, 'i'));
    n.append(x, el(d, 'small'), el(d, 'p'), pie, barra);
    Object.assign(T, { cuenta, atras, sig, barra: barra.firstChild });
    n.addEventListener('mouseenter', pausar); n.addEventListener('mouseleave', seguir); aislar(n);
    c.append(f, p, n); d.body.appendChild(c);
    // Pixel sigue desde donde estaba (en la esquina, o en la otra página del espacio)
    const o = origen(d);
    if (antes && T.pos) T.pos = { x: T.pos.x + antes.x - o.x, y: T.pos.y + antes.y - o.y };
    else { const q = document.getElementById('yupaPixel'), r = q && q.getBoundingClientRect(), o0 = origen(document); T.pos = r && r.width ? { x: r.left + o0.x - o.x, y: r.top + o0.y - o.y } : { x: d.defaultView.innerWidth - PW - 14, y: d.defaultView.innerHeight - PH - 10 }; }
    p.style.transition = 'none'; p.style.translate = T.pos.x + 'px ' + T.pos.y + 'px'; p.offsetWidth; p.style.transition = '';
    n.style.opacity = '0';
    const w = d.defaultView; w.addEventListener('resize', reacomodar); w.addEventListener('scroll', reacomodar, true);
    T.suelta = () => { w.removeEventListener('resize', reacomodar); w.removeEventListener('scroll', reacomodar, true); };
  }
  function pose(p, k) { if (!T) return; T.pose = p; T.pix.firstChild.style.backgroundPosition = ((k || 0) * 100 / 3) + '% ' + (POSES.indexOf(p) * 100 / 8) + '%'; }
  const choca = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  // Dónde se paran Pixel y su nube: al lado de lo que se explica, sin taparlo y sin salirse de la pantalla
  function lugar(r, W, H, bw, bh) {
    const gw = PW + SEP + bw, gh = Math.max(PH, bh), m = 10, op = [];
    const armar = (gx, gy, izq) => {
      gx = Math.min(Math.max(m, gx), W - gw - m); gy = Math.min(Math.max(m, gy), H - gh - m);
      const px = izq ? gx + bw + SEP : gx, py = gy + gh - PH, nx = izq ? gx : gx + PW + SEP, ny = Math.min(gy + gh - bh, Math.max(gy, py - bh * .35));
      return { px, py, nx, ny };
    };
    if (!r) return armar((W - gw) / 2, (H - gh) / 2, false);
    const cy = r.top + r.height / 2 - gh / 2, cx = r.left + r.width / 2;
    op.push(armar(r.right + 14, cy, false), armar(r.left - 14 - gw, cy, true),
      armar(cx - PW / 2, r.bottom + 12, false), armar(cx - PW / 2 - bw - SEP, r.bottom + 12, true),
      armar(cx - PW / 2, r.top - 12 - gh, false), armar(cx - PW / 2 - bw - SEP, r.top - 12 - gh, true),
      armar(r.right - gw - 16, r.top + 16, true), armar(r.left + 16, r.bottom - gh - 16, false));
    const o = { l: r.left - 6, t: r.top - 6, r: r.right + 6, b: r.bottom + 6 };
    let mejor = null;
    for (const c of op) {
      const p = { l: c.px, t: c.py, r: c.px + PW, b: c.py + PH }, n = { l: c.nx, t: c.ny, r: c.nx + bw, b: c.ny + bh };
      const dx = Math.max(0, o.l - p.r, p.l - o.r), dy = Math.max(0, o.t - p.b, p.t - o.b);
      const v = choca(p, o) * 1.5 + choca(n, o) * 3 + (dx + dy) * 20;
      if (!mejor || v < mejor.v) mejor = { ...c, v };
    }
    return mejor;
  }
  function acomodar(salta) {
    if (!T || !T.d) return;
    const w = T.d.defaultView, W = w.innerWidth, H = w.innerHeight, e = T.el && T.el.isConnected && seVe(T.el) ? T.el : null;
    const r = e ? e.getBoundingClientRect() : null;
    T.capa.classList.toggle('sin', !r); T.foco.classList.toggle('on', !!r);
    if (r) Object.assign(T.foco.style, { left: (r.left - 6) + 'px', top: (r.top - 6) + 'px', width: (r.width + 12) + 'px', height: (r.height + 12) + 'px' });
    const n = T.nube, bw = n.offsetWidth, bh = n.offsetHeight, c = lugar(r, W, H, bw, bh);
    const lejos = Math.hypot(c.px - T.pos.x, c.py - T.pos.y) > 4;
    T.pos = { x: c.px, y: c.py };
    T.pix.style.translate = c.px + 'px ' + c.py + 'px'; n.style.translate = c.nx + 'px ' + c.ny + 'px'; n.style.opacity = '1';
    if (lejos && salta && !calma) { T.pix.classList.remove('vuela'); T.pix.offsetWidth; T.pix.classList.add('vuela'); }
    // Pixel mira hacia lo que explica
    let p = 'saludo';
    if (r) { const mx = c.px + PW / 2; p = mx > r.right ? 'senalaizq' : mx < r.left ? 'senala' : c.py > r.bottom - 10 ? (mx > r.left + r.width / 2 ? 'arribaizq' : 'arriba') : 'ok'; }
    else if (T.i > 0) p = 'piensa';
    if (T.fin) p = 'celebra';
    pose(p, 0);
  }
  let rq = 0; function reacomodar() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; acomodar(false); }); }
  // Cuadros de la animación: parpadea y mueve el brazo
  function latir() { let k = 0; return setInterval(() => { if (!T || calma) return; k++; pose(T.pose, k % 9 === 8 ? 1 : [0, 2, 0, 3][k % 4]); }, 420); }

  const duracion = t => Math.min(12000, Math.max(5000, 2600 + t.length * 52));
  function correr() {
    clearTimeout(T.to); const b = T.barra; T.ini = Date.now();
    b.style.transition = 'none'; b.style.width = (100 * (1 - T.queda / T.dur)) + '%'; b.offsetWidth;
    b.style.transition = 'width ' + T.queda + 'ms linear'; b.style.width = '100%';
    T.to = setTimeout(() => ir(T.i + 1), T.queda);
  }
  function pausar() { if (!T || T.pausa || T.fin) return; T.pausa = true; clearTimeout(T.to); T.queda = Math.max(800, T.queda - (Date.now() - T.ini)); const b = T.barra, w = b.getBoundingClientRect().width / b.parentNode.getBoundingClientRect().width; b.style.transition = 'none'; b.style.width = (w * 100) + '%'; }
  function seguir() { if (!T || !T.pausa || T.fin) return; T.pausa = false; correr(); }

  async function ir(i) {
    if (!T) return;
    const t = T.tema; if (i < 0) return;
    if (i >= t.pasos.length) return terminar();
    clearTimeout(T.to); T.i = i; const yo = ++T.vez, p = t.pasos[i];
    let e = await hallar(p, !T.vivo);
    if (!T || T.vez !== yo) return;
    if (e) {
      const r = e.getBoundingClientRect(), w = e.ownerDocument.defaultView;
      if (r.top < 0 || r.bottom > w.innerHeight || r.left < 0 || r.right > w.innerWidth) { e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: calma ? 'auto' : 'smooth' }); await espera(calma ? 60 : 450); if (!T || T.vez !== yo) return; }
    }
    capa(e ? e.ownerDocument : T.d || document);
    T.el = e;
    T.nube.querySelector('small').textContent = t.titulo;
    T.nube.querySelector('p').textContent = p.t;
    T.cuenta.textContent = (i + 1) + ' de ' + t.pasos.length;
    T.atras.disabled = i === 0; T.sig.textContent = i === t.pasos.length - 1 ? 'Terminar ✓' : 'Siguiente ›';
    T.barra.parentNode.hidden = false;
    acomodar(true);
    T.dur = T.queda = duracion(p.t); T.pausa = false;
    if (T.nube.matches(':hover')) pausar(); else correr();
  }
  async function terminar() {
    if (!T || T.fin) return cerrar();
    clearTimeout(T.to); T.fin = true; T.el = null; T.vez++;
    T.nube.querySelector('p').textContent = '¡Listo! Si quieres ver otro tema, haz clic en mí cuando quieras.';
    T.cuenta.textContent = ''; T.atras.disabled = true; T.sig.textContent = 'Cerrar'; T.sig.onclick = cerrar; T.barra.parentNode.hidden = true;
    acomodar(true); const yo = T;
    await espera(2600); if (T === yo) cerrar();
  }
  function recorrer(tema, vivo) {
    if (T) cerrar();
    T = { tema, vivo: !!vivo, i: 0, vez: 0, d: null, pos: null };
    estilo(document); const px = document.getElementById('yupaPixel'); if (px) px.classList.add('guiando');
    T.latido = latir();
    ir(0);
  }
  function cerrar() {
    cerrarMenu();
    if (!T) return;
    clearTimeout(T.to); clearInterval(T.latido); if (T.suelta) T.suelta(); if (T.capa) T.capa.remove(); T = null;
    const px = document.getElementById('yupaPixel'); if (px) px.classList.remove('guiando');
  }
  // Esc cierra la lista o el recorrido (antes de que la herramienta lo use), en esta página y en el panel del espacio
  function teclas(w) {
    if (w.__ygEsc) return; w.__ygEsc = true;
    w.addEventListener('keydown', e => { if (e.key === 'Escape' && (M || T)) { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); } }, true);
    // Un clic fuera de la lista la cierra
    w.document.addEventListener('pointerdown', e => { if (M && !M.contains(e.target) && !e.target.closest('#yupaPixel')) cerrarMenu(); }, true);
  }
  docs().forEach(d => teclas(d.defaultView));

  // Para las pruebas: ¿cada paso de un tema encuentra su lugar? (pulsa las pestañas «ir» como lo haría el recorrido)
  async function revisar(id, h) {
    const l = await temasDe(h || Htool); const t = l.find(x => x.id === id); if (!t) return ['no existe ' + id];
    const faltan = [];
    for (let i = 0; i < t.pasos.length; i++) if (!(await hallar(t.pasos[i], true))) faltan.push(i + 1 + ': ' + t.pasos[i].s);
    return faltan;
  }
  window.YupaGuia = { menu, cerrar, recorrer, revisar, temas: h => temasDe(h || Htool), abierta: () => !!(M || T) };
})();
