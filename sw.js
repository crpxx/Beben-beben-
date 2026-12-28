// Funciona sin cobertura. Con red, trae siempre la última versión.
const CACHE = 'apuntamela-1';
const FICHEROS = ['./', 'index.html', 'styles.css', 'catalogo.js', 'dibujos.js', 'app.js', 'manifest.webmanifest', 'fonts/oleo.woff2', 'fonts/sofia.woff2', 'fonts/figtree.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHEROS)).then(() => self.skipWaiting())));
// github.io comparte almacén entre proyectos: solo se borran las cachés propias
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('apuntamela-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), guardada = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!guardada) return red;
    red.catch(() => {});
    // En el bar suele haber mala cobertura: a los 2 segundos se tira de lo guardado
    return Promise.race([red, new Promise(r => setTimeout(r, 2000, guardada))]).catch(() => guardada);
  })());
});
