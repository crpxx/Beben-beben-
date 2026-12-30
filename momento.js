'use strict';
// Nota y foto. La nota es de la bebida (S.notas) y va con los apuntes. La foto es de un apunte concreto y se guarda aparte, en IndexedDB,
// para que ni ocupe el sitio de los apuntes ni pueda estropearlos: si algo falla con una foto, lo apuntado ni se entera.
// Las fotos no suben a la nube. Viajan solo en la copia de archivo, que con fotos es un .zip.
const ESTRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1 1-5.200 5 1.300 7.100L12 18l-6.300 3.400L7 14.300l-5.200-5 7.100-1z"/></svg>';
const CAMARA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.500a2 2 0 0 1 2-2h2.500L9 4h6l1.500 2.500H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.800"/></svg>';
const notaDe = id => S.notas[id] || 0;
const conNota = id => notaDe(id) ? `<span class="nota" role="img" aria-label="Nota: ${notaDe(id)} de 5">★ ${notaDe(id)}</span>` : '';

/* ---------- El cajón de las fotos ---------- */
// fotos: la grande. minis: la de las listas. Los dos, con el id del apunte y en bytes (Safari ha dado guerra guardando archivos sueltos)
const CAJON = 'apuntamela-fotos', SUELTAS = 'apuntamela-fotos-sueltas', LADO = 1280, LADO_MINI = 320;
let cajon = null, conFoto = new Set(); const vistasMini = new Map();
const abrirCajon = () => cajon ||= new Promise((si, no) => {
  const q = indexedDB.open(CAJON, 1);
  q.onupgradeneeded = () => { q.result.createObjectStore('fotos'); q.result.createObjectStore('minis'); };
  q.onsuccess = () => { const b = q.result; b.onclose = () => { cajon = null; }; b.onversionchange = () => { b.close(); cajon = null; }; si(b); };
  q.onerror = () => no(q.error); q.onblocked = () => no(new Error('ocupado'));
}).catch(e => { cajon = null; throw e; });
// Da por hecho lo escrito solo cuando la transacción acaba. iOS corta la conexión en segundo plano: se reabre y se repite una vez
async function enCajon(modo, fn, otra = true) {
  try {
    const b = await abrirCajon();
    return await new Promise((si, no) => {
      const t = b.transaction(['fotos', 'minis'], modo), r = fn(t.objectStore('fotos'), t.objectStore('minis'));
      t.oncomplete = () => si(r?.result); t.onabort = t.onerror = () => no(t.error || new Error('cortado'));
    });
  } catch (e) { if (!otra || e?.name === 'QuotaExceededError') throw e; cajon = null; return enCajon(modo, fn, false); }
}
const comoFoto = b => new Blob([b], { type: 'image/jpeg' });
const leerFoto = id => enCajon('readonly', f => f.get(id));
function olvidarMini(id) { const u = vistasMini.get(id); if (u) URL.revokeObjectURL(u); vistasMini.delete(id); }
async function ponerFoto(id, { foto, mini }) { await enCajon('readwrite', (f, m) => { f.put(foto, id); m.put(mini, id); }); olvidarMini(id); conFoto.add(id); }
async function quitarFotos(ids) { if (!ids.length) return; await enCajon('readwrite', (f, m) => { for (const id of ids) { f.delete(id); m.delete(id); } }); for (const id of ids) { olvidarMini(id); conFoto.delete(id); } }
// La foto de un apunte borrado se guarda un mes escondida, por si el apunte vuelve (deshacer, una copia, otro día de la nube)
const leerSueltas = () => { try { return JSON.parse(localStorage.getItem(SUELTAS)) || {}; } catch { return {}; } };
const ponerSueltas = o => { try { localStorage.setItem(SUELTAS, JSON.stringify(o)); } catch {} };
const soltarFotos = () => ponerSueltas(Object.fromEntries([...conFoto].map(id => [id, 0]))); // al borrarlo todo no hay mes de espera
async function limpiarFotos() {
  if (danado) return; // si faltan apuntes porque están rotos, no se toca ninguna foto
  const hay = new Set(S.tragos.map(t => t.id)), antes = leerSueltas(), quedan = {}, fuera = [];
  for (const id of conFoto) if (!hay.has(id)) { const d = Number.isFinite(antes[id]) ? antes[id] : Date.now(); if (Date.now() - d > 30 * DIA) fuera.push(id); else quedan[id] = d; }
  ponerSueltas(quedan);
  await quitarFotos(fuera);
}
async function cargarFotos() {
  if (PREVIA) return;
  try { conFoto = new Set(await enCajon('readonly', (f, m) => m.getAllKeys())); await limpiarFotos(); if (vista === 'cuenta') pintar(); } catch (e) { console.error(e); }
}
// Reducirla la deja en unos 200 KB y, al rehacerla, se van los datos ocultos de la cámara, también el lugar
async function encoger(archivo) {
  const u = URL.createObjectURL(archivo), im = new Image();
  try {
    im.src = u; await im.decode(); const w = im.naturalWidth, h = im.naturalHeight; if (!w || !h) throw new Error('vacía');
    const hacer = async (W, H, sx, sy, sw, sh, q) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, sx, sy, sw, sh, 0, 0, W, H);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); c.width = c.height = 0; if (!b) throw new Error('sin imagen'); return b.arrayBuffer();
    };
    const k = Math.min(1, LADO / Math.max(w, h)), l = Math.min(w, h), m = Math.min(LADO_MINI, l);
    return { foto: await hacer(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), 0, 0, w, h, .8), mini: await hacer(m, m, (w - l) / 2, (h - l) / 2, l, l, .75) };
  } finally { URL.revokeObjectURL(u); }
}
const huecoMini = id => `<img class="mini" data-mini="${esc(id)}" alt="Foto">`;
// Las pequeñas se piden después de pintar, y solo las que salen en pantalla
async function ponerMinis(dentro) {
  for (const im of dentro.querySelectorAll('img[data-mini]')) {
    const id = im.dataset.mini; if (im.closest('details:not([open])')) continue; // esos, al desplegar el mes
    try {
      if (!vistasMini.has(id)) { const b = await enCajon('readonly', (f, m) => m.get(id)); if (b && !vistasMini.has(id)) vistasMini.set(id, URL.createObjectURL(comoFoto(b))); }
      if (vistasMini.has(id)) im.src = vistasMini.get(id);
    } catch (e) { console.error(e); return; }
  }
}

/* ---------- La hoja de un apunte: nota, foto y sitio ---------- */
let M = null; // { id, url: la foto abierta, seguro, ocupado }
const deM = () => M && S.tragos.find(t => t.id === M.id);
const botonFoto = (texto, clase) => `<label class="${clase}">${texto}<input type="file" accept="image/*" data-foto aria-label="${M.url ? 'Cambiar la foto' : 'Poner foto'}"></label>`;
async function abrirMomento(id) {
  if (!S.tragos.some(t => t.id === id)) return;
  soltarM(); const m = M = { id, url: '', seguro: false, ocupado: false };
  $('#aviso').hidden = true; pintarMomento(); $('#momento').showModal(); $('#momento').scrollTop = 0;
  if (!conFoto.has(id)) return;
  try { const b = await leerFoto(id); if (M !== m || !b) return; m.url = URL.createObjectURL(comoFoto(b)); pintarMomento(); } catch (e) { console.error(e); if (M === m) decirM('No he podido abrir la foto. Prueba otra vez.'); }
}
function soltarM() { if (M?.url) URL.revokeObjectURL(M.url); M = null; }
const decirM = t => { const n = $('#nota-foto'); if (n) n.textContent = t; };
function pintarMomento() {
  const t = deM(); if (!t) return; const d = bebida(t.d), n = notaDe(d.id), f = formatoDe(t);
  $('#momento').innerHTML = `<div class="asa"><h2>${esc(d.n)}</h2><button class="cerrar" aria-label="Cerrar">✕</button></div>
  <p class="cuando">${new Date(t.t).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}, ${new Date(t.t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}. ${esc(f.n)} ${num(t.cl)} cl</p>
  ${M.url ? `<img class="grande" src="${M.url}" alt="Foto del momento"><div class="fila-foto">${botonFoto('Cambiar foto', 'enlace')}<button class="enlace" data-sin-foto>${M.seguro ? 'Pulsa otra vez para quitarla' : 'Quitar foto'}</button></div>` : conFoto.has(t.id) ? '<div class="marco"></div>' : botonFoto(`${CAMARA}<b>Poner foto</b>`, 'marco')}
  <p id="nota-foto" role="status"></p>
  <div class="estrellas" role="group" aria-label="Tu nota">${[1, 2, 3, 4, 5].map(i => `<button data-estrella="${i}" class="${i <= n ? 'si' : ''}" aria-pressed="${i === n}" aria-label="${pl(i, 'estrella', 'estrellas')}">${ESTRELLA}</button>`).join('')}</div>
  <p class="ley">${n ? ['', 'Ni regalada.', 'Si no hay otra…', 'Se deja querer.', 'Repetirías.', 'La de tu vida.'][n] : 'Ponle nota. Vale para siempre que la pidas.'}</p>
  ${opcion(`data-donde="${esc(t.id)}"`, 'Sitio', esc(t.s || (t.p ? 'Sin nombre' : 'Poner')))}`;
}
$('#momento').addEventListener('click', e => {
  const x = e.target.closest('button')?.dataset, t = deM(); if (!x || !t) return;
  if (x.estrella) {
    const n = +x.estrella; if (notaDe(t.d) === n) delete S.notas[t.d]; else S.notas[t.d] = n; // tocar la misma la quita
    if (!guardar()) { decirM('No he podido guardarlo: no queda sitio.'); return; }
    pintarMomento(); $(`#momento [data-estrella="${n}"]`).focus({ preventScroll: true }); pintar();
  }
  if (x.donde) { $('#momento').close(); abrirDonde(x.donde); }
  if ('sinFoto' in x && !M.ocupado) {
    if (!M.seguro) { M.seguro = true; pintarMomento(); return; }
    const m = M; m.ocupado = true;
    quitarFotos([t.id]).then(() => { if (M === m) { URL.revokeObjectURL(m.url); m.url = ''; } pintar(); }, er => { console.error(er); return 'mal'; })
      .then(mal => { m.seguro = m.ocupado = false; if (M === m) { pintarMomento(); if (mal) decirM('No he podido quitarla. Prueba otra vez.'); } });
  }
});
$('#momento').addEventListener('change', async e => {
  const a = e.target.files?.[0], m = M; if (!a || !m || m.ocupado) return;
  m.ocupado = true; decirM('Guardando la foto…'); let mal = '', f;
  try { f = await encoger(a); } catch (er) { console.error(er); mal = 'Esa foto no la entiendo. Prueba con otra.'; }
  if (f) try { await ponerFoto(m.id, f); } catch (er) { console.error(er); mal = er?.name === 'QuotaExceededError' ? 'No cabe: al móvil no le queda sitio.' : 'No he podido guardar la foto. Prueba otra vez.'; }
  m.ocupado = false; if (!mal) pintar();
  if (M !== m) { if (mal) avisar(mal); return; }
  if (!mal) { if (m.url) URL.revokeObjectURL(m.url); m.url = URL.createObjectURL(comoFoto(f.foto)); m.seguro = false; }
  pintarMomento(); decirM(mal);
});
$('#momento').addEventListener('close', soltarM);

/* ---------- Las páginas de La cuenta ---------- */
const fotosDe = a => delAnio(a).filter(t => conFoto.has(t.id));
function pintarFotos() {
  const l = fotosDe(anioVisto).reverse();
  $('#cuenta').innerHTML = cabCuenta('Fotos') + (l.length ? `<div class="album">${l.map(t => `<button data-momento="${esc(t.id)}" aria-label="${esc(bebida(t.d).n)}, ${new Date(t.t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}">${huecoMini(t.id)}</button>`).join('')}</div>` : `<p class="nada">Sin fotos en ${anioVisto}.</p>`);
  ponerMinis($('#cuenta'));
}
function mejores(t) {
  const l = ranking(t).filter(x => notaDe(x.d.id)).sort((a, b) => notaDe(b.d.id) - notaDe(a.d.id) || b.n - a.n).slice(0, 5);
  return l.length ? `<section class="bloque"><h3>Las mejores, según tú</h3>${l.map(x => `<div class="top">${dibuja(x.d)}<div><b>${esc(x.d.n)}</b></div>${conNota(x.d.id)}</div>`).join('')}</section>` : '';
}

/* ---------- La copia de archivo ---------- */
// Sin fotos es el .json de siempre. Con fotos, un .zip sin comprimir: apuntes.json (con la lista de qué foto es de qué apunte) y las fotos, que se pueden abrir sin la app
const TABLA = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? i >>> 1 ^ 0xEDB88320 : i >>> 1; return i; });
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = c >>> 8 ^ TABLA[(c ^ b[i]) & 255]; return ~c >>> 0; };
function cremallera(entradas) {
  const partes = [], indice = [], T = new TextEncoder(); let pos = 0, largo = 0;
  for (const { n, b, crc: c, tam } of entradas) {
    const nom = T.encode(n), h = new DataView(new ArrayBuffer(30)), g = new DataView(new ArrayBuffer(46));
    [[h, 0, 0x04034b50, 4], [g, 0, 0x02014b50, 6]].forEach(([v, o, firma, d]) => {
      v.setUint32(o, firma, true); if (d === 6) v.setUint16(4, 20, true);
      v.setUint16(d, 20, true); v.setUint16(d + 2, 0x800, true); v.setUint16(d + 8, 0x21, true); // nombres en UTF-8 y sin fecha
      v.setUint32(d + 10, c, true); v.setUint32(d + 14, tam, true); v.setUint32(d + 18, tam, true); v.setUint16(d + 22, nom.length, true);
    });
    g.setUint32(42, pos, true); partes.push(h, nom, b); indice.push(g, nom); pos += 30 + nom.length + tam; largo += 46 + nom.length;
  }
  const f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, entradas.length, true); f.setUint16(10, entradas.length, true); f.setUint32(12, largo, true); f.setUint32(16, pos, true);
  return [...partes, ...indice, f];
}
// Lee solo los .zip que hace la app. Devuelve nombre → trozo del archivo, sin cargar las fotos en memoria. null si no lo es
async function descremallera(a) {
  const ver = async (d, n) => new DataView(await a.slice(d, d + n).arrayBuffer());
  if (a.size < 22) return null; const f = await ver(a.size - 22, 22); if (f.getUint32(0, true) !== 0x06054b50) return null;
  const n = f.getUint16(10, true), largo = f.getUint32(12, true), en = f.getUint32(16, true); if (en + largo + 22 !== a.size) return null;
  const g = await ver(en, largo), r = new Map(), D = new TextDecoder(); let o = 0;
  for (let i = 0; i < n; i++) {
    if (o + 46 > largo || g.getUint32(o, true) !== 0x02014b50) return null;
    const tam = g.getUint32(o + 24, true), nl = g.getUint16(o + 28, true), pos = g.getUint32(o + 42, true); if (g.getUint16(o + 10, true) || o + 46 + nl > largo) return null;
    const ini = pos + 30 + nl; if (ini + tam > en) return null; // la app no pone nada más en la cabecera
    r.set(D.decode(new Uint8Array(g.buffer, o + 46, nl)), a.slice(ini, ini + tam)); o += 46 + nl + g.getUint16(o + 30, true) + g.getUint16(o + 32, true);
  }
  return r;
}
const nombreCopia = () => `apuntamela-${fechaLocal(Date.now()).slice(0, 10)}`;
const soloApuntes = () => new File([JSON.stringify(S)], nombreCopia() + '.json', { type: 'application/json' });
async function archivoCopia() {
  const l = S.tragos.filter(t => conFoto.has(t.id)), fotos = {}, e = [];
  for (const [i, t] of l.entries()) {
    const b = await leerFoto(t.id); if (!b) continue;
    const n = `fotos/${fechaLocal(t.t).slice(0, 10)}-${llano(bebida(t.d).n).replace(/[^a-z0-9]+/g, '-').slice(0, 30)}-${i + 1}.jpg`;
    fotos[t.id] = n; e.push({ n, b: comoFoto(b), crc: crc(new Uint8Array(b)), tam: b.byteLength });
  }
  if (!e.length) return soloApuntes();
  const j = new TextEncoder().encode(JSON.stringify({ ...S, fotos }));
  return new File(cremallera([{ n: 'apuntes.json', b: j, crc: crc(j), tam: j.length }, ...e]), nombreCopia() + '.zip', { type: 'application/zip' });
}
// Con muchas fotos se tarda en prepararla y el iPhone solo deja compartir justo al pulsar: entonces se pide otro toque. Devuelve true si se ha entregado
let hecha = null;
async function llevarCopia(decir) {
  let sin = '';
  // Quien está en la puerta no ha pasado por arrancar(): se mira aquí qué fotos hay
  if (!PREVIA) try { conFoto = new Set(await enCajon('readonly', (q, m) => m.getAllKeys())); } catch (e) { console.error(e); }
  const clave = JSON.stringify(S) + [...conFoto].join(); let f = hecha?.clave === clave ? hecha.f : null; hecha = null;
  if (!f) {
    if (conFoto.size) decir('Preparando la copia con tus fotos…');
    // Si fallan las fotos, los apuntes se tienen que poder salvar igual
    try { f = await archivoCopia(); } catch (e) { console.error(e); f = soloApuntes(); sin = 'No he podido leer las fotos: la copia va sin ellas.'; }
    decir(sin);
    if (navigator.userActivation && !navigator.userActivation.isActive) { hecha = { clave, f }; decir(`${sin} Copia lista. Toca otra vez para guardarla.`.trim()); return false; }
  }
  return entregar(f);
}
// Lee una copia, con fotos o sin ellas. { o: los apuntes sin repasar, fotos: [[id, trozo]] } o null si no se entiende
async function leerCopia(a) {
  try {
    const z = await descremallera(a), j = z ? z.get('apuntes.json') : a; if (!j || j.size >= 2e7) return null;
    const o = JSON.parse(await j.text()), fotos = [];
    if (z && o?.fotos && typeof o.fotos === 'object') for (const [id, n] of Object.entries(o.fotos)) { const b = z.get(n); if (b && b.size < 2e7) fotos.push([id, b]); }
    return { o, fotos };
  } catch { return null; }
}
// Trae las que faltan; las que ya hay aquí no se tocan. Se abren una a una para comprobar que son fotos
async function traerFotos(fotos, n) {
  const ids = new Set(n.tragos.map(t => t.id)), l = fotos.filter(([id]) => ids.has(id) && !conFoto.has(id)); let van = 0;
  for (const [i, [id, b]] of l.entries()) {
    nota(`Recuperando fotos: ${i + 1} de ${l.length}…`);
    try { const { mini } = await encoger(b); await ponerFoto(id, { foto: await b.arrayBuffer(), mini }); van++; } catch (e) { console.error(e); if (e?.name === 'QuotaExceededError') break; }
  }
  return { van, faltan: l.length - van };
}
