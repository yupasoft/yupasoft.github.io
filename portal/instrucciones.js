/* YUPASOFT · Instrucciones: la ventana que se abre al hacer clic en Pixel (la carga pixel.js solo cuando se pide).
   Los videos y los pasos escritos están en instrucciones/ (lista.json lo arma el generador de videos del AD).
     YupaGuia.abrir(herramienta, pantalla, enVivo)   abre en la guía de esa pantalla; en vivo el video no arranca solo ni con sonido */
(function () {
  'use strict';
  const BASE = new URL('instrucciones/', document.currentScript.src).href;
  const CSS = `
#yupaGuia{position:fixed;inset:0;margin:auto;width:min(1180px,94vw);height:fit-content;max-height:94vh;border:1px solid #36445A;border-radius:18px;padding:0;background:#10151E;color:#F3F5F7;font-family:Inter,system-ui,sans-serif;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6)}
#yupaGuia::backdrop{background:rgba(5,10,20,.72)}
#yupaGuia .yg-cab{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid #243042}
#yupaGuia h2{margin:0;font:700 18px Sora,Inter,sans-serif;flex:1;min-width:0;color:#F3F5F7}
#yupaGuia button{font:600 14px Inter,system-ui,sans-serif;color:#F3F5F7;background:#1A222E;border:1px solid #36445A;border-radius:10px;padding:9px 12px;cursor:pointer;text-align:left}
#yupaGuia button:hover{border-color:#2ED3B7}
#yupaGuia button:focus-visible{outline:2px solid #F2A93B;outline-offset:2px}
#yupaGuia .yg-cu{display:grid;grid-template-columns:minmax(0,1fr) 290px;max-height:calc(94vh - 60px)}
#yupaGuia .yg-v{overflow:auto;padding:14px 16px 18px}
#yupaGuia video{display:block;width:100%;max-height:64vh;aspect-ratio:16/9;background:#0C1A2E;border-radius:12px}
#yupaGuia ol{margin:14px 0 0;padding-left:22px;font-size:15px;line-height:1.55;color:#D5DCE6}
#yupaGuia li{margin:3px 0}
#yupaGuia .yg-l{overflow:auto;border-left:1px solid #243042;padding:12px;display:flex;flex-direction:column;gap:7px}
#yupaGuia .yg-l b{font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.06em;text-transform:uppercase;color:#A9B4C3;margin:8px 2px 2px}
#yupaGuia .yg-l button[aria-current]{background:#2ED3B7;border-color:#2ED3B7;color:#0C1A2E}
@media(max-width:820px){#yupaGuia .yg-cu{grid-template-columns:1fr;overflow:auto}#yupaGuia .yg-v,#yupaGuia .yg-l{overflow:visible}#yupaGuia .yg-l{border-left:0;border-top:1px solid #243042}}`;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let d = null, lista = null;
  async function traer() { if (!lista) { const r = await fetch(BASE + 'lista.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('lista'); lista = await r.json(); } return lista; }
  function ver(caja, g, vivo) {
    const c = caja.querySelector('.yg-v'); c.textContent = ''; caja.querySelector('h2').textContent = g.titulo;
    const v = el('video'); v.controls = true; v.playsInline = true; v.preload = 'metadata'; v.disablePictureInPicture = true; v.src = BASE + g.id + '.mp4?v=' + g.v; v.autoplay = !vivo; v.muted = !!vivo;
    v.onerror = () => { const p = el('p', '', 'El video no se pudo cargar. Aquí están los pasos:'); v.replaceWith(p); };
    c.appendChild(v); const o = el('ol'); g.pasos.forEach(p => o.appendChild(el('li', '', p))); c.appendChild(o); c.scrollTop = 0;
    caja.querySelectorAll('.yg-l button').forEach(b => { if (b.dataset.id === g.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  function abrir(h, pant, vivo) {
    if (d) d.remove();
    if (!document.getElementById('yupaGuiaCss')) { const s = el('style'); s.id = 'yupaGuiaCss'; s.textContent = CSS; document.head.appendChild(s); }
    const caja = d = el('dialog'); caja.id = 'yupaGuia'; caja.setAttribute('aria-label', 'Instrucciones');
    const cab = el('div', 'yg-cab'), x = el('button', '', 'Cerrar ✕'); cab.append(el('h2', '', 'Instrucciones'), x);
    const cu = el('div', 'yg-cu'); cu.append(el('div', 'yg-v', 'Abriendo…'), el('div', 'yg-l')); caja.append(cab, cu); document.body.appendChild(caja);
    x.onclick = () => caja.close(); caja.addEventListener('click', e => { if (e.target === caja) caja.close(); });
    caja.addEventListener('close', () => { const v = caja.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } caja.remove(); if (d === caja) d = null; });
    // Las teclas de aquí (flechas, espacio) no deben pasar a la herramienta: en Yupaletras cambiarían la diapositiva proyectada
    ['keydown', 'keyup', 'keypress'].forEach(n => caja.addEventListener(n, e => e.stopPropagation()));
    caja.showModal();
    traer().then(L => {
      // Solo lo de la herramienta que se está usando (y el portal y el proyector, que se comparten)
      const orden = L.filter(g => g.h === h || g.h === 'portal' || (g.id === 'proyector' && h === 'yupaletras')).sort((a, b) => (b.h === h) - (a.h === h)), l = caja.querySelector('.yg-l'); let ult = '';
      orden.forEach(g => { if (g.grupo !== ult) { ult = g.grupo; l.appendChild(el('b', '', g.grupo)); } const b = el('button', '', g.titulo); b.dataset.id = g.id; b.onclick = () => ver(caja, g, vivo); l.appendChild(b); });
      const g = orden.find(g => g.h === h && g.pantallas.includes(pant)) || orden.find(g => g.h === h) || orden[0];
      if (g) ver(caja, g, vivo);
    }).catch(() => { caja.querySelector('.yg-v').textContent = 'No se pudieron abrir las instrucciones. Revisa tu internet e inténtalo otra vez.'; });
    return caja;
  }
  window.YupaGuia = { abrir };
})();
