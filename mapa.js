'use strict';
/* ---------- Sitios: cada apunte puede llevar p:[lat,lng] y s:'nombre del sitio' ---------- */
const CERCA = 75; // metros: lo que cabe entre la barra y la terraza
function metros(a, b) {
  const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r;
  return Math.hypot(x, y) * 6371000;
}
// Agrupa los apuntes con ubicación en sitios
function sitios(tragos) {
  const l = [];
  for (const t of tragos) {
    if (!t.p) continue;
    let g = l.find(q => t.s ? q.s === t.s && metros(q.p, t.p) < CERCA * 4 : false) || l.find(q => (!t.s || !q.s) && metros(q.p, t.p) < CERCA);
    if (!g) l.push(g = { p: t.p, s: '', ts: [] });
    g.ts.push(t); if (t.s) g.s = t.s;
  }
  return l;
}
const nombreCerca = p => { let m = CERCA, n = ''; for (const t of S.tragos) if (t.p && t.s) { const d = metros(t.p, p); if (d < m) { m = d; n = t.s; } } return n; };

let avisadoGPS = false;
const FALLO_GPS = 'El iPhone no deja ver la ubicación. Mira en Ajustes, Privacidad, Localización, Sitios web de Safari.';
function dondeEstoy() {
  return new Promise((si, no) => {
    if (!navigator.geolocation) return no({ code: 2 });
    navigator.geolocation.getCurrentPosition(g => g.coords.accuracy > 1000 ? no({ code: 2 }) : si([+g.coords.latitude.toFixed(5), +g.coords.longitude.toFixed(5)]), no, { enableHighAccuracy: true, timeout: 15000, maximumAge: 120000 });
  });
}
// El apunte se guarda al instante; el sitio se añade cuando llega el GPS
async function ponerSitio(ids) {
  if (!S.donde) return;
  try {
    const p = await dondeEstoy(), s = nombreCerca(p);
    let n = 0;
    for (const t of S.tragos) if (ids.includes(t.id) && !t.p) { t.p = p; if (s && !t.s) t.s = s; n++; }
    if (n) { guardar(); if (vista !== 'barra') pintar(); }
  } catch (e) {
    if (e.code === 1 && !avisadoGPS) { avisadoGPS = true; avisar(FALLO_GPS); }
  }
}
async function activarSitios() {
  S.donde = true; guardar();
  try { await dondeEstoy(); avisar('Hecho. Desde ahora apunto también dónde.'); }
  catch (e) { if (e.code === 1) { S.donde = false; guardar(); avisar(FALLO_GPS); } else avisar('Activado, aunque ahora mismo no encuentro dónde estás.'); }
  if (vista === 'mapa') pintarMapa();
}

/* ---------- Mapa ---------- */
let mapa, chinchetas, encuadrado = '';
function crearMapa(el, op) {
  const m = L.map(el, { zoomControl: false, ...op }).setView([40.2, -3.7], 5);
  m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
  return m;
}
const chincheta = (n, cl = '') => { const w = Math.min(64, 36 + Math.sqrt(n) * 4); return L.divIcon({ className: 'chincheta ' + cl, html: `<b>${n || ''}</b>`, iconSize: [w, w] }); };
function pintarMapa() {
  const a = anioVisto, t = delAnio(a), l = sitios(t), act = anioDe(Date.now()), min = Math.min(act, ...S.tragos.map(x => anioDe(x.t)));
  const orden = [...l].sort((x, y) => y.ts.length - x.ts.length);
  $('#mapa-cab').innerHTML = `<h2>El mapa</h2><div class="anios"><button data-anio="-1" ${a <= min ? 'disabled' : ''} aria-label="Año anterior">‹</button>${a}<button data-anio="1" ${a >= act ? 'disabled' : ''} aria-label="Año siguiente">›</button></div>`;
  $('#mapa-pie').innerHTML = !S.donde ? '<p><b>¿Apunto también dónde?</b>Cada bebida se guarda con el sitio donde estás. Solo en tu móvil.</p><button class="boton" data-activar>Activar los sitios</button>' :
    !l.length ? '<p><b>El mapa está seco</b>Apunta algo y saldrá aquí. Para lo que ya tenías, toca la bebida en el ticket de La cuenta y ponle sitio.</p>' :
    `<div class="fila">${orden.slice(0, 20).map(g => `<button class="ficha-op" data-sitio="${l.indexOf(g)}">${esc(g.s || 'Sin nombre')} <em>${g.ts.length}</em></button>`).join('')}</div>`;
  if (!mapa) {
    mapa = crearMapa('lienzo'); chinchetas = L.layerGroup().addTo(mapa);
    mapa.on('zoomend', () => clavar(sitios(delAnio(anioVisto))));
  }
  mapa.invalidateSize();
  clavar(l);
  const clave = a + ':' + l.length;
  if (l.length && encuadrado !== clave) { encuadrado = clave; mapa.fitBounds(l.map(g => g.p), { padding: [50, 50], maxZoom: 16, animate: false }); }
}
// Junta las chinchetas que se pisarían en pantalla
function clavar(l) {
  chinchetas.clearLayers();
  const c = [];
  for (const g of l) {
    const q = mapa.project(g.p), k = c.find(z => z.q.distanceTo(q) < 42);
    if (k) k.gs.push(g); else c.push({ q, gs: [g] });
  }
  for (const { gs } of c) {
    const n = gs.reduce((s, g) => s + g.ts.length, 0), junta = gs.length > 1;
    const m = L.marker(gs[0].p, { icon: chincheta(n, junta ? 'junta' : ''), title: junta ? `${gs.length} sitios` : gs[0].s || 'Sin nombre' }).addTo(chinchetas);
    m.on('click', () => {
      if (junta && mapa.getZoom() < 19) mapa.fitBounds(gs.map(g => g.p), { padding: [60, 60], maxZoom: 19 });
      else abrirSitio(gs[0]);
    });
  }
}
function abrirSitio(g) {
  const r = ranking(g.ts), u = g.ts.at(-1), id = esc(u.id);
  L.popup({ className: 'globo', minWidth: 210, maxWidth: 260 }).setLatLng(g.p).setContent(`<div class="globo-in">${dibuja(r[0].d)}<div><b>${esc(g.s || 'Sitio sin nombre')}</b><p>${pl(g.ts.length, 'apunte', 'apuntes')}. Lo que más cae: ${esc(r[0].d.n)}.</p><small>Última vez: ${new Date(diaDe(u.t)).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}</small></div></div><button class="enlace" data-nombrar="${id}">${g.s ? 'Cambiar nombre o sitio' : 'Ponerle nombre'}</button>`).openOn(mapa);
}
$('#mapa').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.anio) { anioVisto += +x.anio; mapa.closePopup(); pintarMapa(); }
  if ('activar' in x) activarSitios();
  if (x.sitio) { const g = sitios(delAnio(anioVisto))[+x.sitio]; if (g) { mapa.setView(g.p, Math.max(mapa.getZoom(), 16), { animate: false }); abrirSitio(g); } }
  if (x.nombrar) { mapa.closePopup(); abrirDonde(x.nombrar); }
});

/* ---------- Hoja «¿Dónde fue?» ---------- */
let D, mini;
function abrirDonde(id) {
  const t = S.tragos.find(x => x.id === id); if (!t) return;
  D = { id, p: t.p || null, s: t.s || '', movido: false };
  const grupo = sitios(S.tragos).find(g => g.ts.includes(t));
  const conocidos = sitios(S.tragos).filter(g => g.s && g.s !== t.s).sort((a, b) => b.ts.length - a.ts.length).slice(0, 12);
  D.conocidos = conocidos; D.grupo = grupo ? grupo.ts.map(x => x.id) : [id];
  $('#donde').innerHTML = `<div class="asa"><h2>¿Dónde fue?</h2><button class="cerrar" aria-label="Cerrar">✕</button></div>
  <input id="sitio-nombre" maxlength="60" placeholder="Bar Manolo, casa de Ana…" value="${esc(D.s)}" autocomplete="off" aria-label="Nombre del sitio">
  ${conocidos.length ? `<div class="fila">${conocidos.map((g, i) => `<button class="ficha-op" data-conocido="${i}">${esc(g.s)}</button>`).join('')}</div>` : ''}
  <p class="campo">Toca el mapa para colocarlo</p><div id="mini"></div>
  <button class="enlace" data-aqui>Estoy ahí ahora mismo</button><p id="nota-sitio" role="status"></p>
  <div class="acciones" style="margin-top:6px"><button class="boton" data-guardar>${D.grupo.length > 1 ? `Guardar para las ${D.grupo.length} de este sitio` : 'Guardar'}</button>${t.p || t.s ? '<button class="enlace" data-quitar-sitio>Quitar el sitio de esta bebida</button>' : ''}</div>`;
  $('#donde').showModal();
  mini?.m.remove();
  mini = { m: crearMapa('mini') };
  const ult = [...S.tragos].reverse().find(x => x.p);
  if (D.p || ult) mini.m.setView(D.p || ult.p, D.p ? 16 : 13, { animate: false });
  marcar(D.p);
  mini.m.on('click', e => { D.movido = true; marcar([+e.latlng.lat.toFixed(5), +e.latlng.wrap().lng.toFixed(5)]); });
}
function marcar(p) {
  D.p = p; mini.c?.remove(); mini.c = null;
  if (p) mini.c = L.marker(p, { icon: chincheta(0) }).addTo(mini.m);
}
$('#donde').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.conocido) { const g = D.conocidos[+x.conocido]; $('#sitio-nombre').value = g.s; D.movido = true; marcar(g.p); mini.m.setView(g.p, 16, { animate: false }); }
  if ('aqui' in x) {
    $('#nota-sitio').textContent = 'Buscándote…'; const d = D;
    try { const p = await dondeEstoy(); if (D !== d || !$('#donde').open) return; D.movido = true; marcar(p); mini.m.setView(p, 16, { animate: false }); $('#nota-sitio').textContent = ''; }
    catch (er) { const n = $('#nota-sitio'); if (n) n.textContent = er.code === 1 ? FALLO_GPS : 'No te encuentro. Toca el mapa.'; }
  }
  if ('guardar' in x || 'quitarSitio' in x) {
    const antes = S.tragos.map(t => ({ ...t })), quita = 'quitarSitio' in x, s = $('#sitio-nombre').value.trim();
    for (const t of S.tragos) {
      if (quita ? t.id !== D.id : !D.grupo.includes(t.id)) continue;
      if (quita) { delete t.p; delete t.s; continue; }
      if (s) t.s = s; else delete t.s;
      if (D.p && (D.movido || !t.p)) t.p = D.p;
    }
    guardar(); $('#donde').close(); pintar(); avisar(quita ? 'Sitio quitado.' : 'Sitio apuntado.', () => { S.tragos = antes; });
  }
});
