/* YUPASOFT · Pixel, la mascota, en la esquina inferior derecha del portal y de las herramientas.
     <script src="../portal/pixel.js" defer></script>
   Cambia de pose sola, parpadea y saluda. No recibe clics (pasan a lo que hay debajo), se corre si taparía un botón
   y se aclara al acercar el cursor. Mientras se transmite o se proyecta (ypOcupado) se queda quieta, para no distraer.
   No va en lo que ve el público: pantallas de proyección, celular que transmite ni letras compartidas.
   La imagen la dibuja entregables/2026-12-03_pixel-esquina/generar.mjs: una fila por pose y 4 cuadros por fila. */
(function () {
  'use strict';
  if (window.YupaPixel) return; window.YupaPixel = true;
  const yo = document.currentScript;
  const IMG = new URL('pixel.webp', yo ? yo.src : new URL('../portal/', location.href)).href;
  const POSES = ['saludo', 'senala', 'senalaizq', 'arriba', 'arribaizq', 'ok', 'piensa', 'celebra', 'quieto'];
  const ORDEN = ['quieto', 'piensa', 'ok', 'quieto', 'senalaizq', 'celebra', 'saludo', 'quieto', 'arriba', 'senala', 'ok', 'arribaizq'];
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const css = document.createElement('style');
  css.textContent = '#yupaPixel{position:fixed;right:12px;bottom:10px;z-index:24;width:88px;aspect-ratio:200/214;pointer-events:none;transition:translate .45s cubic-bezier(.3,1.2,.5,1),opacity .25s}' +
    '#yupaPixel[hidden]{display:none!important}#yupaPixel.lejos{opacity:.16}#yupaPixel.encima{opacity:.3}' +
    '#yupaPixel>i{display:block;width:100%;height:100%;background:url("' + IMG + '") 0 0/400% 900% no-repeat;transform-origin:50% 100%;animation:yupaFlota 3.2s ease-in-out infinite}' +
    '#yupaPixel.quieta>i{animation:none}' +
    '@keyframes yupaFlota{0%,100%{translate:0 0}50%{translate:0 -4px}}' +
    '@media(max-width:700px){#yupaPixel{width:58px;right:8px;bottom:8px}}' +
    '@media(prefers-reduced-motion:reduce){#yupaPixel,#yupaPixel>i{animation:none;transition:none}}@media print{#yupaPixel{display:none!important}}';
  const caja = document.createElement('div'); caja.id = 'yupaPixel'; caja.setAttribute('aria-hidden', 'true'); caja.hidden = true;
  const dib = document.createElement('i'); caja.appendChild(dib);
  let pose = 'saludo', n = 0, dx = 0, dy = 0, raton = null;

  const cuadro = k => { dib.style.backgroundPosition = (k * 100 / 3) + '% ' + (POSES.indexOf(pose) * 100 / 8) + '%'; };
  const enVivo = () => { try { return !!(window.ypOcupado && window.ypOcupado()); } catch (e) { return false; } };
  const seVe = s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; };
  // Celular que transmite o escanea, pantalla completa, o el espacio con una herramienta abierta (esa trae su propia Pixel)
  const noVa = () => !!document.fullscreenElement || seVe('#camara') || seVe('#escaner') || !!document.querySelector('#zona iframe.act');
  // Herramienta escondida en el espacio de trabajo
  const escondida = () => { try { const f = window.frameElement; return document.hidden || (!!f && getComputedStyle(f).visibility === 'hidden'); } catch (e) { return document.hidden; } };

  const TOCA = 'button,a[href],input,select,textarea,summary,[role="button"],[onclick],[data-a]';
  // Lo que queda fijo al pie (menú del celular, franja de control): Pixel se para encima
  function pie(x, ancho) {
    let alto = 0;
    for (const p of [x + 4, x + ancho / 2, x + ancho - 4]) for (const el of document.elementsFromPoint(p, innerHeight - 3)) {
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        const c = getComputedStyle(e).position; if (c !== 'fixed' && c !== 'sticky') continue;
        const r = e.getBoundingClientRect();
        if (r.bottom >= innerHeight - 4 && r.height < innerHeight * .5) alto = Math.max(alto, innerHeight - r.top);
      }
    }
    return alto;
  }
  function acomodar() {
    caja.hidden = noVa(); if (caja.hidden) return;
    const w = caja.offsetWidth, h = caja.offsetHeight, m = innerWidth <= 700 ? 8 : 12, x0 = innerWidth - w - m, y0 = innerHeight - h - (m - 2);
    const sube = pie(x0, w), chico = innerWidth <= 700;
    const bot = [...document.querySelectorAll(TOCA)].map(e => e.getBoundingClientRect())
      .filter(r => r.width && r.height && r.right > innerWidth - 420 && r.bottom > innerHeight - 420 - sube && r.width * r.height < innerWidth * innerHeight * .25);
    const tapa = (x, y) => bot.reduce((s, r) => s + Math.max(0, Math.min(x + w - 8, r.right) - Math.max(x + 8, r.left)) * Math.max(0, Math.min(y + h, r.bottom) - Math.max(y + 6, r.top)), 0);
    let mejor = null;
    for (const [a, b] of [[0, 0], [0, 40], [0, 80], [60, 0], [120, 0], [0, 130], [180, 0], [0, 190], [240, 0], [0, 250]]) {
      if (chico && a) continue;
      const t = tapa(x0 - a, y0 - sube - b); if (!mejor || t < mejor.t) mejor = { t, a, b };
      if (t < 1) break;
    }
    if (mejor.t) { const s = tapa(x0, y0 - sube); if (s <= mejor.t * 1.2) mejor = { t: s, a: 0, b: 0 }; }
    dx = -mejor.a; dy = -(sube + mejor.b); caja.style.translate = dx + 'px ' + dy + 'px';
    caja.classList.toggle('encima', mejor.t > 0); caja.classList.toggle('quieta', enVivo() || escondida()); cerca();
  }
  function cerca() {
    if (!raton || caja.hidden) return caja.classList.remove('lejos');
    const r = caja.getBoundingClientRect(), z = 14;
    caja.classList.toggle('lejos', raton.x > r.left - z && raton.x < r.right + z && raton.y > r.top - z && raton.y < r.bottom + z);
  }
  let pend = 0; const pronto = () => { clearTimeout(pend); pend = setTimeout(acomodar, 180); };
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const parada = () => caja.hidden || escondida() || enVivo();

  async function cambiar(p) {
    if (p === pose) return;
    if (!calma.matches) {
      dib.animate([{ transform: 'none' }, { transform: 'scale(1.08,.84)', offset: .25 }, { transform: 'translateY(-12px) scale(.95,1.07)', offset: .55 }, { transform: 'scale(1.04,.95)', offset: .85 }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out' });
      await espera(200);
    }
    pose = p; cuadro(0);
  }
  async function gesto() {
    await espera(500);
    const pasos = pose === 'saludo' ? [2, 3, 2, 3, 2, 0] : pose === 'celebra' ? [2, 1, 3, 1, 2, 0] : [2, 0, 1, 0, 3, 0];
    for (const k of pasos) { if (parada()) break; cuadro(k); await espera(k === 1 ? 130 : pose === 'saludo' || pose === 'celebra' ? 260 : 620); }
    cuadro(0);
  }
  async function vida() {
    for (;;) {
      if (parada()) { if (enVivo() && pose !== 'quieto') { pose = 'quieto'; cuadro(0); } acomodar(); await espera(1500); continue; }
      acomodar();
      if (!calma.matches) await gesto();
      await espera(1600 + Math.random() * 2200);
      if (!parada()) await cambiar(ORDEN[n++ % ORDEN.length]);
    }
  }
  function nacer() {
    document.head.appendChild(css); document.body.appendChild(caja); cuadro(0);
    addEventListener('resize', pronto); addEventListener('scroll', pronto, { passive: true, capture: true });
    document.addEventListener('click', pronto, { passive: true }); document.addEventListener('visibilitychange', pronto); document.addEventListener('fullscreenchange', pronto);
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; raton = { x: e.clientX, y: e.clientY }; cerca(); }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { raton = null; cerca(); });
    vida();
  }
  // Nada de esto puede estorbar a la herramienta: si la imagen no carga, Pixel no aparece
  const im = new Image(); im.onload = () => document.body ? nacer() : addEventListener('DOMContentLoaded', nacer); im.src = IMG;
})();
