/* YUPASOFT · Qué herramientas se abren juntas en el espacio de trabajo (espacio.html).
   Los softwares completos para una empresa se abren solos, a toda la pantalla, y no entran al panel izquierdo:
   al crear uno nuevo de ese tipo, agregar su id a COMPLETAS. */
(function () {
  'use strict';
  const COMPLETAS = ['inventario'];
  const ICONOS = {
    "video": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"6\" width=\"13\" height=\"12\" rx=\"3\"/><path d=\"M15.5 10.5l6-3.5v10l-6-3.5\"/></svg>",
    "caja": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 8l-9-5-9 5v8l9 5 9-5z\"/><path d=\"M3 8l9 5 9-5M12 13v8\"/></svg>",
    "celular": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"6.5\" y=\"2.5\" width=\"11\" height=\"19\" rx=\"2.6\"/><path d=\"M10.5 5.5h3M11 18.5h2\"/></svg>",
    "dinero": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"6\" width=\"19\" height=\"13\" rx=\"2.6\"/><path d=\"M2.5 10.5h19M6.5 15h4\"/><circle cx=\"17\" cy=\"15\" r=\"1.3\"/></svg>",
    "tool": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14.7 6.3a4 4 0 005 5L21 12.6 12.6 21a2.1 2.1 0 01-3-3L18 9.6\"/><path d=\"M12 8l-1-1\"/></svg>"
  };
  const computadora = () => !(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)));
  function usable(h, adm) {
    const l = h.licencia; if (!l) return adm;
    return !!l.activa && !!l.vigente && (adm || l.dispositivos === 'todos' || l.dispositivos === 'computadora');
  }
  const delEspacio = P => ((P && P.herramientas) || []).filter(h => !COMPLETAS.includes(h.id) && usable(h, P.es_super && !P.como));
  const enMarco = () => { try { return window.parent !== window && /espacio\.html$/.test(window.parent.location.pathname); } catch (e) { return false; } };
  // ¿Esta herramienta se abre en el espacio? Solo en computadora, y si hay al menos otra con la que acompañarla
  function vaAlEspacio(P, id) { const l = delEspacio(P); return computadora() && !enMarco() && l.length > 1 && l.some(h => h.id === id); }
  window.YupaApps = { COMPLETAS, computadora, delEspacio, vaAlEspacio, enMarco, icono: k => ICONOS[k] || ICONOS.tool };
})();
