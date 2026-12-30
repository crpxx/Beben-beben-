'use strict';
/* ---------- El pasaporte: un sello por cada marca, ciudad y país. No guarda nada: se deduce de los apuntes de todos los años ---------- */
// Marca de cada cerveza: lo que va antes del primer guion, si es de una familia, o su propio nombre
const FAMILIAS = { mahou: 'Mahou', eg: 'Estrella Galicia', 1906: '1906', alhambra: 'Alhambra', cruzcampo: 'Cruzcampo', damm: 'Damm', moritz: 'Moritz', sm: 'San Miguel', victoria: 'Victoria', ambar: 'Ambar', levante: 'Estrella de Levante', amstel: 'Amstel', dorada: 'Dorada', aguila: 'El Águila', virgen: 'La Virgen', heineken: 'Heineken', modelo: 'Modelo', kronenbourg: 'Kronenbourg', leffe: 'Leffe', chimay: 'Chimay' };
const PARIENTES = { 'estrella-damm': 'damm', 'voll-damm': 'damm', 'free-damm': 'damm', 'free-damm-tostada': 'damm', 'bock-damm': 'damm', 'ak-damm': 'damm', 'estrella-levante': 'levante', 'levante-punta': 'levante', 'el-aguila': 'aguila', 'el-aguila-sinfiltrar': 'aguila', 'la-virgen': 'virgen', 'la-virgen-jamonera': 'virgen', 'negra-modelo': 'modelo', '1664-blanc': 'kronenbourg' };
const A_SECAS = { turia: 'Turia', 'la-cibeles': 'Cibeles', mica: 'Mica', 'san-martin': 'San Martín', complot: 'Complot', 'la-trappe': 'La Trappe', coronita: 'Coronita', budvar: 'Budvar', miller: 'Miller', brooklyn: 'Brooklyn', lagunitas: 'Lagunitas', founders: 'Founders', grimbergen: 'Grimbergen', westmalle: 'Westmalle', delirium: 'Delirium', paulaner: 'Paulaner', erdinger: 'Erdinger', augustiner: 'Augustiner', krombacher: 'Krombacher', guinness: 'Guinness', murphys: "Murphy's", peroni: 'Peroni', moretti: 'Moretti', asahi: 'Asahi', kirin: 'Kirin', sapporo: 'Sapporo', 'punk-ipa': 'BrewDog', newcastle: 'Newcastle', polar: 'Polar' };
function marcaDe(d) {
  if (d.k !== 'cerveza' || /^otra-/.test(d.id) || d.n === 'Misterio' && d.propia) return null;
  if (d.propia) return { id: 'propia:' + llano(d.n), n: d.n };
  const f = PARIENTES[d.id] || d.id.split('-')[0];
  return Object.hasOwn(FAMILIAS, f) ? { id: f, n: FAMILIAS[f] } : { id: d.id, n: A_SECAS[d.id] || d.n.replace(/ \(.*/, '') };
}
const ORIGEN = { 'Países Bajos': 'NL', 'México': 'MX', Francia: 'FR', 'EE. UU.': 'US', Chequia: 'CZ', 'Bélgica': 'BE', Alemania: 'DE', Irlanda: 'IE', Dinamarca: 'DK', Italia: 'IT', Portugal: 'PT', 'Japón': 'JP', Tailandia: 'TH', China: 'CN', 'Reino Unido': 'GB', Argentina: 'AR', Venezuela: 'VE', 'R. Dominicana': 'DO' };
const origenDe = d => d.k !== 'cerveza' || d.propia ? '' : Object.hasOwn(ORIGEN, d.o) ? ORIGEN[d.o] : ESPANA.test(d.o) ? 'ES' : '';

/* ---------- Ciudades: se reconocen en el móvil con ciudades.json. La ubicación no se manda a nadie ---------- */
let CIUDADES = null, viajando = null; const yaVistas = new Map();
function prepararViaje() {
  return viajando ||= Promise.all([cargarMundo(), fetch('ciudades.json').then(r => r.json())]).then(([, x]) => {
    CIUDADES = Object.entries(x).flatMap(([c, l]) => l.split(';').map(z => { const [n, a, b, h] = z.split('|'); return { c, n, p: [a / 100, b / 100], r: 1.5 + Math.sqrt(h * 1000) / 180 }; }));
  }).catch(e => { viajando = null; throw e; });
}
// La más cercana según su tamaño: Madrid llega más lejos que un pueblo. En mitad del campo no hay ciudad
function ciudadDe(p) {
  const k = p.join(); if (yaVistas.has(k)) return yaVistas.get(k);
  let m = null, d = 2.2; const cos = Math.cos(p[0] * Math.PI / 180);
  for (const z of CIUDADES) {
    if (Math.abs(z.p[0] - p[0]) > .6) continue;
    const q = Math.hypot((z.p[1] - p[1]) * cos, z.p[0] - p[0]) * 111.2 / z.r; if (q < d) { d = q; m = z; }
  }
  const r = { ciudad: m, pais: m ? m.c : paisDe(p) }; yaVistas.set(k, r); return r;
}

/* ---------- Los sellos ---------- */
function sellos(tragos = S.tragos) {
  const l = { marca: new Map(), ciudad: new Map(), pais: new Map() };
  const pon = (k, id, n, t, mas) => { let s = l[k].get(id); if (!s) l[k].set(id, s = { k, id, n, t: t.t, d: bebida(t.d), ts: [], ...mas }); s.ts.push(t); return s; };
  for (const t of tragos) { // vienen por orden de fecha: el primero es el que sella
    const d = bebida(t.d), m = marcaDe(d), o = origenDe(d), v = t.p && CIUDADES ? ciudadDe(t.p) : null;
    if (m) pon('marca', m.id, m.n, t);
    if (v?.ciudad) pon('ciudad', v.ciudad.c + v.ciudad.n + v.ciudad.p, v.ciudad.n, t, { c: v.ciudad.c });
    for (const c of new Set([o, v?.pais])) if (c) { const s = pon('pais', c, nombrePais(c), t, { c }); if (c === v?.pais) s.alli = true; }
  }
  return l;
}
// Lo que estrena esta bebida, para decirlo al apuntarla. Se mira antes de añadirla
function estrena(d) {
  const m = marcaDe(d), o = origenDe(d), r = [];
  if (m && !S.tragos.some(t => marcaDe(bebida(t.d))?.id === m.id)) r.push(m.n);
  if (o && o !== 'ES' && !S.tragos.some(t => origenDe(bebida(t.d)) === o)) r.push(nombrePais(o));
  return r;
}
const TINTAS = ['#1B2F7A', '#8E1230', '#0F5B36', '#5B3A8C', '#9A3A12', '#0B5A73'];
const suma = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
// Oscurece un color hasta que se lea sobre el papel
function tinta(c) {
  let v = (c.length === 4 ? [...c.slice(1)].map(x => x + x) : c.slice(1).match(/../g)).map(x => parseInt(x, 16));
  const luz = a => a.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0);
  while (luz(v) > .085) v = v.map(x => x * .92);
  return `rgb(${v.map(Math.round)})`;
}
// El color de la etiqueta, o el de la chapa si la etiqueta es blanca o crema
const colorDe = d => tinta([d.c, d.ch, d.tx].find(c => { const v = (c.length === 4 ? [...c.slice(1)].map(x => x + x) : c.slice(1).match(/../g)).map(x => parseInt(x, 16)); return Math.max(...v) - Math.min(...v) > 70 && Math.min(...v) < 150; }) || d.tx);
// Reparte el nombre en renglones parejos, como los quiere texto()
function enRenglones(n, max) {
  const p = n.replace(/\//g, ' ').split(/\s+/), largo = l => Math.max(...l.map(x => x.length)); let mejor = [p.join(' ')];
  const prueba = (i, l) => { if (i === p.length) { if (largo(l) + l.length * 2.5 < largo(mejor) + mejor.length * 2.5) mejor = l; return; } if (l.length) prueba(i + 1, [...l.slice(0, -1), l.at(-1) + ' ' + p[i]]); if (l.length < max) prueba(i + 1, [...l, p[i]]); };
  if (p.length < 9) prueba(0, []);
  return mejor.join('/');
}
const fechaSello = t => new Date(diaDe(t)).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '').toUpperCase();
function silueta(c, x, y, w, h, color) {
  const l = MUNDO?.[c]; if (!l) return emblema('barco', x + w / 2, y + h / 2, 13, color);
  const m = l.reduce((a, z) => z.area > a.area ? z : a), hueco = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
  const ve = l.filter(z => z === m || hueco(z.b, m.b) < 2.5);
  return `<path d="${trazo(ve, encajar(caja(ve.map(z => z.b)), x, y, w, h), .4)}" fill="${color}"/>`;
}
function dibujaSello(s) {
  const h = suma(s.id), c = s.k === 'marca' ? colorDe(s.d) : TINTAS[h % TINTAS.length], n = s.k !== 'marca' && s.n.length < 13 ? s.n.replace(/\//g, ' ') : enRenglones(s.n, s.k === 'marca' ? 3 : 2);
  const raya = (d, g = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linejoin="round"/>`, aro = (r, g) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${c}" stroke-width="${g}"/>`;
  const fecha = (y, t = 9) => `<text x="50" y="${y}" font-size="${t}" fill="${c}" text-anchor="middle" font-family="Sofia,sans-serif" font-weight="800" letter-spacing=".4">${fechaSello(s.t)}</text>`;
  let r;
  if (s.k === 'marca') {
    const marco = [() => aro(47, 3) + aro(42.5, 1), () => `<polygon points="${puntas(24, 50, 50, 48.5, 44.5)}" fill="none" stroke="${c}" stroke-width="2.500" stroke-linejoin="round"/>` + aro(41, 1),
      () => raya('M29 4H71L96 29V71L71 96H29L4 71V29Z') + raya('M31 9H69L91 31V69L69 91H31L9 69V31Z', 1), () => raya('M16 4H84Q84 16 96 16V84Q84 84 84 96H16Q16 84 4 84V16Q16 16 16 4Z')][h % 4]();
    r = marco + emblema(s.d.e, 50, 25, 9, c) + texto(n, 50, 53, 78, 21, c) + fecha(83);
  } else if (s.k === 'ciudad') {
    // Matasellos: aro partido por una banda con el nombre
    r = `<path d="M7 34A46 46 0 0 1 93 34M7 66A46 46 0 0 0 93 66" fill="none" stroke="${c}" stroke-width="3"/><path d="M18 30A38 38 0 0 1 82 30M18 70A38 38 0 0 0 82 70" fill="none" stroke="${c}" stroke-width="1"/>` + raya('M1.500 34H98.500V66H1.500Z', 2.5) + texto(n, 50, 50, 88, n.includes('/') ? 14 : 22, c) + emblema('estrella', 50, 22, 7, c) + fecha(80, 8);
  } else r = raya('M8 9H92Q96 9 96 13V87Q96 91 92 91H8Q4 91 4 87V13Q4 9 8 9Z') + silueta(s.c, 14, 15, 72, 36, c) + texto(n, 50, 64, 82, n.includes('/') ? 12 : 17, c) + fecha(84) + (s.alli ? `<path d="M88 13A6 6 0 0 1 94 19C94 23 88 28 88 28C88 28 82 23 82 19A6 6 0 0 1 88 13Z" transform="translate(-2 1)" fill="${c}"/>` : '');
  return `<svg viewBox="0 0 100 100" aria-hidden="true" style="transform:rotate(${h % 15 - 7}deg)">${r}</svg>`;
}

/* ---------- La página, dentro de Medallas ---------- */
const HOJAS = [['marca', 'Marcas'], ['ciudad', 'Ciudades'], ['pais', 'Países']];
let pagina = 'marca';
const portada = () => { const l = sellos(), n = l.marca.size + l.ciudad.size + l.pais.size; return `<button class="cartel pase" data-hoja="pasaporte"><b>Pasaporte</b><span>${n ? pl(n, 'sello', 'sellos') : 'Sin estrenar'}</span></button>`; };
// Las ciudades y los contornos llegan después: se pinta lo que hay y se repinta al tenerlos
function viajar() { if (!CIUDADES) prepararViaje().then(() => { if (vista === 'medallas') pintarMedallas(); }).catch(e => console.error(e)); }
function pintarPasaporte() {
  const l = sellos(), s = [...l[pagina].values()].reverse();
  const faltan = pagina === 'ciudad' ? [] : [...new Map(CATALOGO.map(d => pagina === 'marca' ? marcaDe(d) : origenDe(d) && { id: origenDe(d), n: nombrePais(origenDe(d)) }).filter(m => m && !l[pagina].has(m.id)).map(m => [m.id, m.n])).values()].sort((a, b) => a.localeCompare(b, 'es'));
  const vacia = { marca: 'Apunta una cerveza y te lo sello.', ciudad: S.donde ? 'Apunta algo en un sitio y sello su ciudad.' : 'Se sellan solas si detecto dónde bebes, o si pones el sitio desde el historial.', pais: 'Vale con beber allí o con probar una cerveza de allí.' }[pagina];
  const abierto = $('#medallas details')?.open;
  $('#medallas').innerHTML = `<div class="cab"><button class="atras" data-hoja="" aria-label="Volver a Medallas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button><h2>Pasaporte</h2></div>
  <div class="fila">${HOJAS.map(([k, n]) => `<button class="ficha-op" data-pagina="${k}" aria-pressed="${k === pagina}">${n} <em>${l[k].size}</em></button>`).join('')}</div>
  <div class="visados">${s.length ? s.map(x => `<button data-sello="${esc(x.id)}" aria-label="${esc(x.n)}, ${new Date(diaDe(x.t)).toLocaleDateString('es-ES')}">${dibujaSello(x)}</button>`).join('') : `<div class="nada"><b>Página en blanco</b><p>${vacia}</p>${pagina === 'ciudad' && !S.donde ? '<button class="boton" data-activar>Detectar dónde bebo</button>' : ''}</div>`}</div>
  ${faltan.length ? `<details ${abierto ? 'open' : ''}><summary><b>Por sellar</b><span>${faltan.length}</span></summary><p class="faltan">${faltan.map(esc).join(' · ')}</p></details>` : ''}`;
}
function abrirSello(id) {
  const s = sellos()[pagina].get(id); if (!s) return;
  const nombres = ds => { const u = [...new Set(ds.map(d => d.n.replace(/ \(.*/, '')))]; return new Intl.ListFormat('es').format(u.length > 4 ? [...u.slice(0, 3), `${u.length - 3} más`] : u); };
  const de = s.ts.map(t => bebida(t.d)), suyas = de.filter(d => origenDe(d) === s.id), l = sitios(s.ts).length;
  const linea = s.k === 'marca' ? `${pl(s.ts.length, 'apunte', 'apuntes')}: ${nombres(de)}.` : s.k === 'ciudad' ? `${pl(s.ts.length, 'apunte', 'apuntes')} en ${pl(l, 'sitio', 'sitios')}. ${nombrePais(s.c)}.`
    : [s.alli && 'Has bebido allí.', suyas.length && `Has probado ${nombres(suyas)}.`].filter(Boolean).join(' ');
  $('#sello').innerHTML = `<div class="asa"><h2>${esc(s.n)}</h2><button class="cerrar" aria-label="Cerrar">✕</button></div><div class="visados uno">${dibujaSello(s)}</div><p><b>Sellado el ${new Date(diaDe(s.t)).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</b></p><p>${esc(linea)}</p>`;
  $('#sello').showModal();
}
$('#medallas').addEventListener('click', e => {
  const x = e.target.closest('button')?.dataset; if (!x) return;
  if ('hoja' in x) { hoja = x.hoja; pintarMedallas(); $('#medallas').scrollTop = 0; $(hoja ? '#medallas .atras' : '#medallas .pase')?.focus({ preventScroll: true }); }
  if (x.pagina) { pagina = x.pagina; pintarPasaporte(); $(`#medallas [data-pagina=${pagina}]`).focus({ preventScroll: true }); }
  if (x.sello) abrirSello(x.sello);
  if ('activar' in x) activarSitios().then(m => { avisar(m); if (vista === 'medallas') pintarMedallas(); });
});
