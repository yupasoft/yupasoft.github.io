// Portal Yupasoft · service worker
// Siempre intenta traer la versión nueva; si no hay internet, usa la guardada.
// Las llamadas a Supabase NO pasan por aquí (son de otro dominio).
const CACHE = 'yupasoft-portal-v33';
const ARCHIVOS = ['./', './index.html', './exportar-excel.js', './vivo.css', './tema.css', './vivo.js', './apps.js', './espacio.html', './proyector.js', './pixel.js', './guia.js', './pixel.webp', './proyector.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("yupasoft-portal-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (/\/guias\//.test(e.request.url)) return;      // los temas de Pixel se piden siempre frescos
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return;
  // Pregunta siempre a GitHub si hay versión nueva (si no cambió, responde «igual» y no se descarga nada); sin internet, la copia guardada (2026-12-05)
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
