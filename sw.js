// Funciona sin cobertura. IMPORTANTE: subir el número de CACHE en cada cambio que se publique,
// porque es lo que hace que los móviles descarguen la versión nueva, entera y de una vez.
const CACHE = 'apuntamela-59';
const FICHEROS = ['./', 'index.html', 'styles.css', 'estaciones.css', 'fiestas.css', 'catalogo.js', 'dibujos.js', 'estaciones.js', 'fiestas.js', 'app.js', 'mapa.js', 'momento.js', 'mundo.js', 'mundo.json', 'pasaporte.js', 'ciudades.json', 'precios.js', 'resumen.js', 'cartas.js', 'cartas-mas.js', 'lotes.js', 'juegos.js', 'nube.js', 'puerta.js', 'munecos.js', 'premios.js', 'medallas.js', 'amigos.js', 'grupos.js', 'chat.js', 'avisos.js', 'racha.js', 'terraza.js', 'guia.js', 'huevo.js', 'arranque.js', 'leaflet/leaflet.js', 'leaflet/leaflet.css', 'manifest.webmanifest', 'fonts/oleo.woff2', 'fonts/sofia.woff2', 'fonts/figtree.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHEROS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// github.io comparte almacén entre proyectos: solo se borran las cachés propias
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('apuntamela-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).catch(() => null).then(r => r || fetch(e.request)));
});
// Avisos (avisos.js y racha.js). El iPhone exige enseñar siempre algo por cada uno que llega
self.addEventListener('push', e => {
  let a = {}; try { a = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(a.t || 'Apúntamela', { body: a.b || '', tag: a.tag || 'apuntamela', icon: 'icons/icon-192.png', lang: 'es', data: { ir: a.ir || 'barra' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const c = await caches.open('aviso-apuntamela'); await c.put('ir', new Response(JSON.stringify({ ir: e.notification.data?.ir, cuando: Date.now() })));
    const v = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(x => x.url.startsWith(self.registration.scope));
    if (!v) return self.clients.openWindow('./');
    await v.focus().catch(() => {}); v.postMessage('aviso');
  })());
});
