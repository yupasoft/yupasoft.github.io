/* YUPASOFT · Pixel en la página pública: saluda unos segundos y, al hacer clic, ayuda a pedir una propuesta.
     <script src="portal/pixel-visita.js" defer></script>
   No es un chatbot: tres opciones fijas. No sale en celulares. No va en el portal ni en las herramientas (ahí va pixel.js).
   Dibujo: pixel.webp, una fila por pose y 4 cuadros por fila. */
(function () {
  'use strict';
  const yo = document.currentScript;
  if (!yo || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))) return;
  const IMG = new URL('pixel.webp', yo.src).href, WA = 'https://wa.me/51967292374?text=' + encodeURIComponent('Hola Christian, vi la página de Yupasoft y quiero hacer una consulta.');
  const POSES = ['saludo', 'senala', 'senalaizq', 'arriba', 'arribaizq', 'ok', 'piensa', 'celebra', 'quieto'], ORDEN = ['quieto', 'piensa', 'ok', 'quieto', 'saludo'];
  const FRASES = ['¡Hola! Soy Pixel. ¿Qué necesitas resolver?', '¿Tienes una idea? Haz clic en mí y la pedimos juntos.', '¿No sabes por dónde empezar? Haz clic en mí.'];
  const calma = matchMedia('(prefers-reduced-motion: reduce)'), espera = ms => new Promise(r => setTimeout(r, ms));
  const css = document.createElement('style');
  css.textContent = '#pxV{position:fixed;right:16px;bottom:12px;z-index:40;width:100px;transition:opacity .25s;font-family:Inter,system-ui,sans-serif}' +
    '#pxV .px{display:block;width:100%;aspect-ratio:200/214;border:0;padding:0;margin:0;background:none;cursor:pointer}#pxV .px:focus-visible{outline:3px solid #F2A93B;outline-offset:2px;border-radius:14px}' +
    '#pxV .px i{display:block;width:100%;height:100%;background:url("' + IMG + '") 0 0/400% 900% no-repeat;transform-origin:50% 100%;animation:pxV 3.2s ease-in-out infinite}@keyframes pxV{0%,100%{translate:0 0}50%{translate:0 -4px}}' +
    '#pxV.encima{opacity:.25;pointer-events:none}' +
    '#pxV .gl,#pxV .mn{position:absolute;right:4px;bottom:calc(100% + 8px);background:#0C1A2E;color:#fff;border:2px solid #2ED3B7;border-radius:14px 14px 4px 14px;box-shadow:0 10px 30px rgba(12,26,46,.4);text-align:left}' +
    '#pxV .gl{width:max-content;max-width:250px;padding:11px 15px;font-weight:600;font-size:15px;line-height:1.35;pointer-events:none;opacity:0;visibility:hidden;translate:0 8px;transition:opacity .3s,translate .3s,visibility .3s}#pxV .gl.on{opacity:1;visibility:visible;translate:0 0}' +
    '#pxV .mn{width:270px;padding:14px;display:grid;gap:8px}#pxV .mn[hidden]{display:none}#pxV .mn b{font-size:16px;margin:0 0 2px}' +
    '#pxV .mn a{display:block;padding:11px 13px;border-radius:10px;border:1px solid #36506F;background:#152741;color:#fff;font-weight:600;font-size:15px;text-decoration:none}#pxV .mn a:hover{border-color:#2ED3B7}#pxV .mn a:first-of-type{background:#2ED3B7;border-color:#2ED3B7;color:#0C1A2E}#pxV .mn a:focus-visible{outline:2px solid #F2A93B;outline-offset:2px}' +
    '@media(max-width:900px){#pxV{display:none}}@media(prefers-reduced-motion:reduce){#pxV *{animation:none!important;transition:none!important}}@media print{#pxV{display:none}}';
  const caja = document.createElement('div'); caja.id = 'pxV';
  caja.innerHTML = '<div class="gl" role="status"></div><div class="mn" id="pxVm" hidden><b>¿En qué te ayudo?</b><a href="#contacto" data-o="pedir">Pedir una propuesta</a><a href="#soluciones" data-o="ver">Ver las soluciones</a><a href="' + WA + '" target="_blank" rel="noopener">Escribir por WhatsApp</a></div>' +
    '<button type="button" class="px" aria-label="Pixel: ¿en qué te ayudo?" aria-expanded="false" aria-controls="pxVm"><i></i></button>';
  const [gl, mn, bt] = caja.children, dib = bt.firstChild;
  let pose = 'saludo', n = 0, gt = 0, ocupada = false;
  const cuadro = k => { dib.style.backgroundPosition = (k * 100 / 3) + '% ' + (POSES.indexOf(pose) * 100 / 8) + '%'; };
  const callar = () => { clearTimeout(gt); gl.classList.remove('on'); };
  function decir(x, ms) { clearTimeout(gt); gl.textContent = x; gl.classList.add('on'); gt = setTimeout(callar, ms); }
  function menu(v) { mn.hidden = !v; bt.setAttribute('aria-expanded', v); if (v) callar(); else acomodar(); }
  // Si taparía un botón o un campo, se hace tenue y deja pasar los clics
  function acomodar() {
    if (!mn.hidden) return; const p = bt.getBoundingClientRect();
    caja.classList.toggle('encima', [...document.querySelectorAll('a[href],button,input,select,textarea')].some(e => { if (caja.contains(e)) return false; const r = e.getBoundingClientRect(); return r.width && r.left < p.right - 8 && r.right > p.left + 8 && r.top < p.bottom && r.bottom > p.top + 6; }));
    if (caja.classList.contains('encima')) callar();
  }
  async function gesto(p) {
    if (p !== pose) { pose = p; cuadro(0); if (!calma.matches) dib.animate([{ transform: 'none' }, { transform: 'scale(1.08,.84)', offset: .25 }, { transform: 'translateY(-12px) scale(.95,1.07)', offset: .55 }, { transform: 'none' }], { duration: 480 }); await espera(500); }
    if (calma.matches) return;
    for (const k of p === 'saludo' || p === 'celebra' ? [2, 3, 2, 3, 2, 0] : [2, 0, 1, 0, 3, 0]) { if (pose !== p) return; cuadro(k); await espera(k === 1 ? 130 : 300); }
  }
  async function vida() { for (;;) { if (!document.hidden && !ocupada) await gesto(ORDEN[n++ % ORDEN.length]); await espera(2200 + Math.random() * 2200); } }
  function nacer() {
    document.head.appendChild(css); document.body.appendChild(caja); cuadro(0);
    bt.onclick = () => menu(mn.hidden);
    mn.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; menu(false); if (a.dataset.o === 'pedir') setTimeout(() => { const f = document.getElementById('f-nombre'); if (f) f.focus({ preventScroll: true }); }, 900); });
    document.addEventListener('click', e => { if (!caja.contains(e.target)) menu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mn.hidden) { menu(false); bt.focus(); } });
    let t = 0; const pronto = () => { clearTimeout(t); t = setTimeout(acomodar, 150); };
    addEventListener('scroll', pronto, { passive: true }); addEventListener('resize', pronto); acomodar();
    // Saludo una vez por visita; las siguientes veces cambia la frase
    let v = 0; try { v = +localStorage.getItem('pxv') || 0; localStorage.setItem('pxv', v + 1); } catch (e) { }
    setTimeout(() => { if (mn.hidden && !caja.classList.contains('encima')) decir(FRASES[v % FRASES.length], 4500); }, 1200);
    // Al llegar al formulario, una ayuda corta; al registrarse la solicitud, celebra
    const form = document.getElementById('contacto'), est = document.getElementById('f-estado');
    if (form && 'IntersectionObserver' in window) { const ob = new IntersectionObserver(x => { if (x[0].isIntersecting) { ob.disconnect(); setTimeout(() => { if (mn.hidden && !caja.classList.contains('encima')) decir('Cuéntanos qué necesitas. Te respondemos en 48 horas.', 4500); }, 700); } }, { rootMargin: '0px 0px -55% 0px' }); ob.observe(form); }
    if (est) new MutationObserver(async () => { if (!/^Registrado/.test(est.textContent) || ocupada) return; ocupada = true; menu(false); caja.classList.remove('encima'); decir('¡Gracias! Ya recibimos tu solicitud.', 6000); for (let i = 0; i < 3; i++) await gesto('celebra'); ocupada = false; }).observe(est, { childList: true, characterData: true, subtree: true });
    vida();
  }
  const cargar = () => { const im = new Image(); im.onload = nacer; im.src = IMG; };
  if (document.readyState === 'complete') cargar(); else addEventListener('load', cargar);
})();
