'use strict';
/* ---------- Sitios: cada apunte puede llevar p:[lat,lng] y s:'nombre del sitio' ---------- */
const CERCA = 100; // metros: lo que cabe entre la barra y la terraza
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

/* ---------- Detección automática: aproximada. No se manda a ningún buscador; solo se guarda con los apuntes ---------- */
const SIN_PERMISO = 'Sin permiso no puedo detectarlo. Ponlo a mano, o da permiso en los Ajustes del iPhone y actívalo aquí.';
function ubicacion() {
  return new Promise((si, no) => {
    if (!navigator.geolocation) return no({ code: 2 });
    navigator.geolocation.getCurrentPosition(g => g.coords.accuracy > 1500 ? no({ code: 2 }) : si([+g.coords.latitude.toFixed(5), +g.coords.longitude.toFixed(5)]), no, { enableHighAccuracy: false, timeout: 15000, maximumAge: 180000 });
  });
}
// El apunte ya está guardado; el sitio se añade cuando llega
async function detectarSitio(ids) {
  if (!S.donde) return;
  try {
    const p = await ubicacion(), s = nombreCerca(p); let n = 0;
    for (const t of S.tragos) if (ids.includes(t.id) && !t.p && !t.s) { t.p = p; if (s) t.s = s; n++; }
    if (n) { guardar(); if (vista === 'mapa' || vista === 'cuenta') pintar(); }
  } catch (e) { if (e.code === 1) { S.donde = false; guardar(); avisar(SIN_PERMISO); } }
}
async function activarSitios() {
  S.donde = true; if (!guardar()) return 'No he podido guardarlo.'; let m = 'Hecho. Al apuntar, el sitio se guarda solo.';
  try { await ubicacion(); }
  catch (e) { if (e.code === 1) { S.donde = false; guardar(); m = SIN_PERMISO; } else m = 'Activado, aunque ahora mismo no encuentro dónde estás.'; }
  if (vista === 'mapa') pintarMapa();
  return m;
}

// Buscador de OpenStreetMap (Nominatim) y, si falla o no encuentra nada, Photon, que perdona erratas.
// Solo reciben el texto escrito, y solo al pulsar Buscar. Las normas de Nominatim prohíben buscar en cada tecla
// y piden como mucho una consulta por segundo: https://operations.osmfoundation.org/policies/nominatim/
const buscados = new Map(); let ultima = 0;
async function pedir(url) {
  const c = new AbortController(), r = setTimeout(() => c.abort(), 8000);
  try { const x = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' }); if (!x.ok) throw new Error(x.status); return await x.json(); }
  finally { clearTimeout(r); }
}
const BUSCADORES = [
  async q => (await pedir('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=15&accept-language=es&q=' + q)).map(z => {
    const a = z.address || {};
    return { n: z.name, calle: [a.road, a.house_number], zona: [a.city || a.town || a.village || a.municipality || a.county, a.state, a.country], p: [z.lat, z.lon] };
  }),
  async q => ((await pedir('https://photon.komoot.io/api?limit=15&q=' + q)).features || []).map(f => {
    const a = f.properties || {}, g = f.geometry?.coordinates || [];
    return { n: a.name, calle: [a.street, a.housenumber], zona: [a.city || a.county, a.state, a.country], p: [g[1], g[0]] };
  }),
];
async function buscarSitio(q) {
  const k = llano(q); if (buscados.has(k)) return buscados.get(k);
  const espera = ultima + 1100 - Date.now(); if (espera > 0) await new Promise(r => setTimeout(r, espera));
  ultima = Date.now();
  let l = null;
  for (const b of BUSCADORES) {
    try { l = limpiar(await b(encodeURIComponent(q))); if (l.length) break; } catch { /* se prueba el siguiente */ }
  }
  if (!l) throw new Error('sin buscador');
  buscados.set(k, l); return l;
}
function limpiar(bruto) {
  const vistos = new Set(), l = [];
  for (const z of bruto) {
    const p = z.p.map(v => +(+v).toFixed(5)); if (!esPunto(p)) continue;
    const calle = z.calle.filter(Boolean).join(' '), n = z.n || calle; if (!n) continue;
    const det = [...new Set([z.n ? calle : '', ...z.zona])].filter(v => v && v !== n).slice(0, 3).join(', ');
    if (vistos.has(n + det)) continue; vistos.add(n + det);
    l.push({ n: String(n).slice(0, 60), det, p });
  }
  // Lo que cae cerca de tus sitios de siempre va primero. Se ordena aquí, sin contárselo al buscador
  const mios = sitios(S.tragos).map(g => g.p), cerca = p => mios.some(m => metros(m, p) < 25000) ? 0 : 1;
  l.sort((a, b) => cerca(a.p) - cerca(b.p));
  return l.slice(0, 6);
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
  $('#mapa-pie').innerHTML = !l.length ? `<p><b>El mapa está seco</b>${S.donde ? 'Apunta algo y saldrá aquí.' : 'Deja que detecte dónde bebes, o pon el sitio a mano tocando una bebida en el historial.'}</p>${S.donde ? '' : '<button class="boton" data-activar>Detectar dónde bebo</button>'}` :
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
      else if (junta) abrirVarios(gs, l); else abrirSitio(gs[0]);
    });
  }
}
// Bares en el mismo punto exacto: ni con todo el zoom se separan
function abrirVarios(gs, l) {
  L.popup({ className: 'globo', minWidth: 210, maxWidth: 260 }).setLatLng(gs[0].p).setContent(gs.map(g => `<button class="enlace" style="display:block" data-sitio="${l.indexOf(g)}">${esc(g.s || 'Sin nombre')}, ${pl(g.ts.length, 'apunte', 'apuntes')}</button>`).join('')).openOn(mapa);
}
function abrirSitio(g) {
  const r = ranking(g.ts), u = g.ts.at(-1), id = esc(u.id);
  L.popup({ className: 'globo', minWidth: 210, maxWidth: 260 }).setLatLng(g.p).setContent(`<div class="globo-in">${dibuja(r[0].d)}<div><b>${esc(g.s || 'Sitio sin nombre')}</b><p>${pl(g.ts.length, 'apunte', 'apuntes')}. Lo que más cae: ${esc(r[0].d.n)}.</p><small>Última vez: ${new Date(diaDe(u.t)).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}</small></div></div><button class="enlace" data-nombrar="${id}">${g.s ? 'Cambiar nombre o sitio' : 'Ponerle nombre'}</button>`).openOn(mapa);
}
$('#mapa').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.anio) { anioVisto += +x.anio; mapa.closePopup(); pintarMapa(); }
  if ('activar' in x) activarSitios().then(m => avisar(m));
  if (x.sitio) { const g = sitios(delAnio(anioVisto))[+x.sitio]; if (g) { mapa.setView(g.p, Math.max(mapa.getZoom(), 16), { animate: false }); abrirSitio(g); } }
  if (x.nombrar) { mapa.closePopup(); abrirDonde(x.nombrar); }
});

/* ---------- Hoja «¿Dónde fue?»: sale sola al apuntar algo pasado, o al tocar una bebida del ticket ---------- */
let D, mini;
function abrirDonde(id, recien) {
  const t = S.tragos.find(x => x.id === id); if (!t) return;
  const todos = sitios(S.tragos), grupo = todos.find(g => g.ts.includes(t));
  D = { id, p: t.p || null, s: t.s || '', movido: false, hecho: t.s || '', res: null, grupo: recien || (grupo ? grupo.ts.map(x => x.id) : [id]),
    conocidos: todos.filter(g => g.s && g.s !== t.s).sort((a, b) => b.ts.at(-1).t - a.ts.at(-1).t) };
  $('#donde').innerHTML = `<div class="asa"><h2>¿Dónde fue?</h2><button class="cerrar" aria-label="Cerrar">✕</button></div>
  <input id="sitio-nombre" type="search" maxlength="60" placeholder="Bar, calle o ciudad" value="${esc(D.s)}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Nombre del sitio">
  <div id="conocidos"></div><div id="hallados" aria-live="polite"></div>
  <div id="mini"></div><p class="ley">Si no aparece, toca el mapa para colocarlo. Al buscar se envía solo lo que escribes al buscador de OpenStreetMap y, si hace falta, al de Photon.</p>
  <div class="acciones" style="margin-top:10px"><button class="boton" data-seguir></button><button class="enlace" data-buscar hidden>Buscarlo en el mapa</button><button class="enlace" data-sin-mapa hidden>Guardar solo el nombre, sin mapa</button>${t.p || t.s ? '<button class="enlace" data-quitar-sitio>Quitar el sitio de esta bebida</button>' : recien ? '<button class="enlace" data-luego>No hace falta</button>' : ''}</div>`;
  $('#donde').showModal();
  mini?.m.remove(); mini = { m: crearMapa('mini') };
  const ult = [...S.tragos].reverse().find(x => x.p);
  if (D.p || ult) mini.m.setView(D.p || ult.p, D.p ? 16 : 12, { animate: false });
  marcar(D.p); pintarDonde();
  mini.m.on('click', e => { D.movido = true; D.hecho = $('#sitio-nombre').value.trim(); marcar([+e.latlng.lat.toFixed(5), +e.latlng.wrap().lng.toFixed(5)]); pintarDonde(); });
}
function marcar(p) {
  D.p = p; mini.c?.remove(); mini.c = null;
  if (p) mini.c = L.marker(p, { icon: chincheta(0) }).addTo(mini.m);
}
// D.hecho es el texto ya resuelto: si cambia, el botón vuelve a ser Buscar
function pintarDonde() {
  const s = $('#sitio-nombre').value.trim(), q = llano(s), falta = s && s !== D.hecho, b = $('#donde [data-seguir]');
  const c = D.conocidos.map((g, i) => [g, i]).filter(([g]) => !falta || llano(g.s).includes(q)).slice(0, 10);
  $('#conocidos').innerHTML = c.length && !D.res ? `<div class="fila">${c.map(([g, i]) => `<button class="ficha-op" data-conocido="${i}">${esc(g.s)}</button>`).join('')}</div>` : '';
  $('#hallados').innerHTML = D.buscando ? '<p class="ley">Buscando…</p>' : D.fallo ? `<p class="ley">${D.fallo}</p>` : D.res ? D.res.map((r, i) => `<button class="hallado" data-hallado="${i}" aria-pressed="${D.p === r.p}"><b>${esc(r.n)}</b><small>${esc(r.det)}</small></button>`).join('') : '';
  b.disabled = !!D.buscando || (!s && !D.p);
  b.textContent = falta && !D.p ? 'Buscar' : D.grupo.length > 1 ? `Guardar para las ${D.grupo.length}` : 'Guardar';
  $('#donde [data-buscar]').hidden = !(falta && D.p) || !!D.buscando;
  $('#donde [data-sin-mapa]').hidden = !s || !!D.p || !!D.buscando || !(D.res || D.fallo);
}
async function reconocer() {
  const s = $('#sitio-nombre').value.trim(), d = D; if (!s || d.buscando) return;
  d.buscando = true; d.fallo = ''; d.res = null; pintarDonde();
  let r = null;
  try { r = await buscarSitio(s); } catch { r = null; }
  if (D !== d || !$('#donde').open) return;
  d.buscando = false;
  if ($('#sitio-nombre').value.trim() !== s) { pintarDonde(); return; }
  if (!r) d.fallo = 'No llego al buscador. Prueba otra vez, toca el mapa o guarda solo el nombre.';
  else if (!r.length) d.fallo = 'No lo encuentro. Añade la ciudad, por ejemplo «Bar Manolo Sevilla», o toca el mapa.';
  else { $('#sitio-nombre').value = d.hecho = r[0].n; d.res = r; d.movido = true; marcar(r[0].p); mini.m.setView(r[0].p, 16, { animate: false }); }
  pintarDonde();
}
$('#donde').addEventListener('input', e => { if (e.target.id === 'sitio-nombre') { D.res = null; D.fallo = ''; pintarDonde(); } });
$('#donde').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'sitio-nombre') { e.preventDefault(); e.target.blur(); if (e.target.value.trim() !== D.hecho && !D.p) reconocer(); } });
$('#donde').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset, inp = $('#sitio-nombre');
  const poner = (s, p) => { inp.value = s; D.hecho = s; D.movido = true; marcar(p); mini.m.setView(p, 16, { animate: false }); pintarDonde(); };
  if (x.conocido) { const g = D.conocidos[+x.conocido]; poner(g.s, g.p); }
  if (x.hallado) { const r = D.res[+x.hallado]; poner(r.n, r.p); }
  if ('seguir' in x) { const s = inp.value.trim(); if (s && s !== D.hecho && !D.p) reconocer(); else guardarSitio(s); }
  if ('buscar' in x) reconocer();
  if ('luego' in x) $('#donde').close();
  if ('sinMapa' in x) guardarSitio(inp.value.trim());
  if ('quitarSitio' in x) guardarSitio(null);
});
function guardarSitio(s) {
  const antes = new Map(S.tragos.map(t => [t.id, [t.p, t.s]])), quita = s === null;
  for (const t of S.tragos) {
    if (quita ? t.id !== D.id : !D.grupo.includes(t.id)) continue;
    if (quita) { delete t.p; delete t.s; continue; }
    if (s) t.s = s; else delete t.s;
    if (D.p && (D.movido || !t.p)) t.p = D.p;
  }
  $('#donde').close(); if (!guardar()) return;
  pintar(); avisar(quita ? 'Sitio quitado.' : 'Sitio apuntado.', () => {
    for (const t of S.tragos) if (antes.has(t.id)) { const [p, n] = antes.get(t.id); delete t.p; delete t.s; if (p) t.p = p; if (n) t.s = n; }
  });
}
