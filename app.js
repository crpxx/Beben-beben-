'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const CLAVE = 'apuntamela-v1', DIA = 864e5;
const PREVIA = !!window.APUNTAMELA_PREVIA;
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const num = (n, d = 0) => n.toLocaleString('es-ES', { maximumFractionDigits: d });
const azar = a => a[Math.floor(Math.random() * a.length)];
const pl = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;

/* ---------- Estado ---------- */
// Los objetos con claves que vienen de fuera no heredan nada: una bebida llamada «constructor» no debe encontrar nada raro
const vacio = o => Object.assign(Object.create(null), o);
const NUEVO = () => ({ v: 1, tragos: [], agua: [], siempre: [...DE_SIEMPRE], formato: vacio(), mezcla: vacio(), propias: [], tope: 0, desde: Date.now(), copia: 0, donde: null, paso: 0, vistas: {}, mesa: [], notas: vacio(), limpios: [], humo: [] });
const MAX = 100, TIPOS = ['cerveza', 'cubata', 'otra', 'chupito'], HUMO = ['cigarro', 'vape', 'porro', 'puro'];
// guardado: lo que hay escrito en el móvil. bueno: el último estado sano, para volver a él si no se puede escribir
let guardado = null, bueno = '', danado = false;
function leer() { try { return localStorage.getItem(CLAVE); } catch { return null; } }
function cargar() {
  const crudo = guardado = leer(); let r = null, entero = false;
  try { const o = JSON.parse(crudo); if (o && Array.isArray(o.tragos)) { r = normal(o); entero = r.tragos.length === o.tragos.length; } } catch (e) { console.error(e); }
  // Si algo no se entiende, se aparta una copia tal cual (una sola vez) y se sigue con lo que sí vale: nunca se machaca
  // Con los datos rotos o sin ellos, lo que falta aquí no es que se haya borrado: se olvida la base y nube.js junta sin quitar nada
  if (!entero) try { localStorage.removeItem('apuntamela-nube'); } catch {}
  if (crudo && !entero) {
    danado = true;
    try { if (!rescates().some(k => localStorage.getItem(k) === crudo)) localStorage.setItem(CLAVE + '-rescate-' + Date.now(), crudo); } catch {}
  }
  r ||= window.APUNTAMELA_PREVIA ? { ...NUEVO(), ...window.APUNTAMELA_PREVIA() } : NUEVO();
  bueno = JSON.stringify(r); return r;
}
const rescates = () => Object.keys(localStorage).filter(k => k.startsWith(CLAVE + '-rescate-'));
function esPunto(p) { return Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180; }
const esTrago = t => !!t && typeof t.d === 'string' && Number.isFinite(t.t) && Math.abs(t.t) < 4e12 && Number.isFinite(t.cl);
const entre = (n, a, b, si) => Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : si;
// Rehace el estado campo a campo con los tipos y límites esperados. Vale para datos de versiones anteriores y para copias
// que vienen de fuera: lo que no se reconoce no entra. Todo campo nuevo de S o de un apunte tiene que añadirse aquí.
// paso: 0 = nuevo, 1 = ya ha elegido bebidas. donde: null = sin preguntar, true/false = detectar el sitio o no
function normal(o) {
  const r = NUEVO(), ids = new Set(), lista = l => Array.isArray(l) ? l : [], pares = q => Object.entries(q && typeof q === 'object' ? q : {});
  r.tragos = lista(o.tragos).filter(esTrago).map((t, i) => {
    let id = String(t.id || 'r' + i).slice(0, 60); while (ids.has(id)) id += '-' + i; ids.add(id);
    const x = { id, d: t.d.slice(0, 60), f: Object.hasOwn(FORMATOS, t.f) ? t.f : 'medida', cl: entre(t.cl, 1, 500), t: t.t };
    if (Object.hasOwn(REFRESCOS, t.m)) x.m = t.m;
    if (esPunto(t.p)) x.p = [...t.p];
    if (typeof t.s === 'string' && t.s) x.s = t.s.slice(0, 60);
    return x;
  }).sort((a, b) => a.t - b.t);
  r.agua = lista(o.agua).filter(Number.isFinite);
  // Los días en que se ha dicho que nada (racha.js): '2027-07-14'
  r.limpios = [...new Set(lista(o.limpios).filter(x => typeof x === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x)))].sort();
  // Lo de la terraza (terraza.js)
  const hs = new Set(); r.humo = lista(o.humo).filter(h => h && typeof h.id === 'string' && HUMO.includes(h.k) && Number.isFinite(h.t) && Math.abs(h.t) < 4e12 && !hs.has(h.id) && hs.add(h.id)).map(h => ({ id: h.id.slice(0, 60), k: h.k, t: h.t })).sort((a, b) => a.t - b.t);
  if (Array.isArray(o.siempre)) r.siempre = [...new Set(o.siempre.filter(x => typeof x === 'string'))].slice(0, MAX);
  for (const [k, g] of pares(o.formato)) if (g && Number.isFinite(g.cl) && (g.f === 'medida' || Object.hasOwn(FORMATOS, g.f))) r.formato[k] = { f: g.f, cl: entre(g.cl, 1, 500) };
  for (const [k, m] of pares(o.mezcla)) if (Object.hasOwn(REFRESCOS, m)) r.mezcla[k] = m;
  // La nota de cada bebida, de 1 a 5
  for (const [k, n] of pares(o.notas)) if (Number.isInteger(n) && n >= 1 && n <= 5 && k.length <= 60) r.notas[k] = n;
  const pr = new Set();
  for (const p of lista(o.propias)) if (p && typeof p.id === 'string' && typeof p.n === 'string' && TIPOS.includes(p.k) && !pr.has(p.id)) { pr.add(p.id); r.propias.push({ id: p.id, n: p.n.trim().slice(0, 40) || 'Sin nombre', k: p.k }); }
  r.tope = Math.round(entre(o.tope, 0, 50, 0)); r.desde = entre(o.desde, 0, Date.now(), r.desde); r.copia = entre(o.copia, 0, Date.now(), 0);
  if (typeof o.donde === 'boolean') r.donde = o.donde;
  r.paso = o.paso === undefined ? +(r.tragos.length > 0) : +(o.paso > 0);
  for (const [k, n] of pares(o.vistas)) if (/^\d{4}$/.test(k) && Number.isFinite(n)) r.vistas[k] = n;
  // Los nombres de quien juega en la mesa, sin repetir
  r.mesa = [...new Set(lista(o.mesa).filter(x => typeof x === 'string').map(x => x.trim().slice(0, 14)).filter(Boolean))].slice(0, 12);
  return r;
}
// Una copia con algún apunte ilegible se rechaza entera, en vez de recuperarla a medias sin decirlo
const valido = o => !!o && Array.isArray(o.tragos) && o.tragos.length <= 50000 && o.tragos.every(esTrago);
// Si no se puede escribir, se vuelve a lo último guardado: en pantalla nunca hay nada que se vaya a perder al cerrar
let trasGuardar = null; // lo pone nube.js
function guardar(deLaNube = false) {
  const j = JSON.stringify(S);
  try { localStorage.setItem(CLAVE, j); guardado = bueno = j; if (!deLaNube) trasGuardar?.(); return true; }
  catch { S = normal(JSON.parse(bueno)); pintar(); avisar('No he podido guardarlo: no queda sitio o el navegador no deja.'); return false; }
}
// Va después de todo lo que usa normal(): si se sube, falla al arrancar y parecería que los datos están rotos
let S = cargar();
// Con la app abierta en dos pestañas, cada una coge lo que apunta la otra en vez de pisarlo
function alDia() { const c = leer(); if (c && c !== guardado) S = cargar(); }
// Las bebidas propias se reconstruyen a partir de nombre y tipo, nunca de datos crudos
const COLORES = ['#F06C4F', '#2D7DC1', '#0F6B3C', '#7C1E22', '#E3A11C', '#5B3A8C'];
function propia(p) {
  const c = COLORES[[...p.n].reduce((a, x) => a + x.charCodeAt(0), 0) % COLORES.length];
  const l = p.n.trim().split(/\s+/).slice(0, 2).join('/').slice(0, 20);
  const base = { id: p.id, n: p.n, l, o: 'De tu cosecha', k: p.k, propia: 1 };
  if (p.k === 'cubata') return { ...base, b: '#DCEAEF', c, tx: '#fff', m: 'cola', f: JUEGOS.cub };
  if (p.k === 'chupito') return { ...base, liq: c, ad: 'nada', f: JUEGOS.chu };
  if (p.k === 'otra') return { ...base, liq: c, ad: 'hielo', v: 'vaso', f: JUEGOS.tin };
  return { ...base, g: 'm', c, tx: '#fff', ch: c, e: 'corona', tono: 'r', f: JUEGOS.es };
}
const todas = () => [...S.propias.map(propia), ...CATALOGO];
const DESCONOCIDA = id => ({ ...propia({ id, n: 'Misterio', k: 'cerveza' }) });
const bebida = id => CATALOGO.find(d => d.id === id) || (p => p && propia(p))(S.propias.find(p => p.id === id)) || DESCONOCIDA(id);
// De qué cuenta cada apunte. Un chupito es chupito aunque sea de ron o de ginebra: manda el vaso, no la botella
const deChupito = d => d.f.find(f => FORMATOS[f].n === 'Chupito');
const tipoDe = x => { const d = bebida(x.d); return FORMATOS[x.f]?.n === 'Chupito' || x.f === 'medida' && x.cl <= 6 && d.k === 'cubata' && !d.coctel ? 'chupito' : d.k; };
const conMezcla = (d, x) => d.k === 'cubata' && !d.coctel && tipoDe({ ...x, d: d.id }) === 'cubata';

/* ---------- Fechas: la noche acaba a las 6, salvo Nochevieja ---------- */
const anioDe = t => new Date(t).getFullYear();
function diaDe(t) {
  const d = new Date(t);
  if (d.getHours() < 6 && !(d.getMonth() === 0 && d.getDate() === 1)) d.setDate(d.getDate() - 1);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
// El día 1, «anoche» son dos años: lo de antes de las uvas y lo de después
const esAnioNuevo = () => { const d = new Date(diaDe(Date.now())); return d.getMonth() === 0 && d.getDate() === 1; };
const difDias = (a, b) => Math.round((b - a) / DIA);
const lunes = t => { const d = new Date(diaDe(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
const delAnio = a => S.tragos.filter(t => anioDe(t.t) === a);
const moja = t => !bebida(t.d).sin;
const formatoDe = t => FORMATOS[t.f] ? { ...FORMATOS[t.f], cl: t.cl } : { n: 'A medida', cl: t.cl, v: bebida(t.d).k === 'cerveza' ? 'pinta' : 'vaso' };
const elegido = d => { const g = S.formato[d.id]; return g && (d.f.includes(g.f) || g.f === 'medida') && Number.isFinite(g.cl) ? g : { f: d.f[0], cl: FORMATOS[d.f[0]].cl }; };

/* ---------- Apuntar ---------- */
const GRACIAS = {
  cerveza: ['Marchando.', 'Apuntada. Y una tapita, ¿no?', 'Esta la pago yo. Mentira.', 'Pa’ dentro.', 'Fresquita, fresquita.', 'Oído, barra.', '¡Bote!'],
  cubata: ['Cargadito, como te gusta.', 'Uy, la cosa se anima.', 'Uno y nos vamos, decías.', 'Apuntado. Mañana hablamos.'],
  chupito: ['Arriba, abajo, al centro… apuntado.', 'Este lo pone la casa. Ojalá.', 'Pequeño, pero cuenta.', 'Apuntado. El siguiente, de agua.'],
  otra: ['Con mucho hielo, por favor.', 'Elegancia líquida.', 'Buena elección, oye.', 'Apuntado con cariño.'],
};
const UNICAS = { 'tinto-verano': ['Verano es un estado mental.', 'Tinto apuntado. Falta la playa.'], 'mahou-verde': ['Una verde, un clásico.'], 'mahou-roja': ['Cinco estrellas, como tú.'], 'eg-especial': ['¡Vaise á Galicia!', 'Boa escolla.'], 'alhambra-verde': ['Sin etiqueta y con clase.'], 'soju': ['¡Geonbae! Salud, en coreano.', 'Entra suave. Ya avisará.'], 'garrafon': ['Que Dios nos pille confesados.'] };
function apuntar(d, { f, cl, m, n = 1, t = Date.now() }) {
  const ids = [], ahora = Date.now() - t < 6e4;
  const antes = new Set(medallas(anioDe(t)).filter(x => x.ok).map(x => x.id)), sello = estrena(d);
  for (let i = 0; i < n; i++) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    ids.push(id);
    S.tragos.push({ id, d: d.id, f, cl, t: t + i, ...(m ? { m } : {}) });
  }
  S.tragos.sort((a, b) => a.t - b.t);
  if (!guardar()) return;
  const nueva = medallas(anioDe(t)).find(x => x.ok && !antes.has(x.id));
  const hoy = S.tragos.filter(x => diaDe(x.t) === diaDe(Date.now()) && moja(x)).length;
  let msg = azar(UNICAS[d.id] && Math.random() < .5 ? UNICAS[d.id] : GRACIAS[tipoDe({ d: d.id, f, cl })]);
  if (d.sin) msg = azar(['Cero coma cero remordimientos.', 'Tu yo de mañana te lo agradece.']);
  if (hoy === 3 && !d.sin) msg = 'Hoy el coche duerme en la calle.';
  if (hoy >= 4 && !d.sin) { msg = azar(['Un vasito de agua entre medias, anda.', '¿Has cenado? Come algo.', 'El agua es gratis, aprovecha.']); const a = $('#agua'); a.classList.remove('pide'); void a.offsetWidth; a.classList.add('pide'); }
  // Lo que es de otro año no mueve el contador de la barra: se dice a dónde va
  if (anioDe(t) !== anioDe(Date.now())) msg = `Va a la cuenta de ${anioDe(t)}.`;
  else if (nueva) msg = `Medalla: ${nueva.n}`;
  else if (sello.length && (hoy < 3 || d.sin)) msg = `Sello nuevo: ${sello.join(' y ')}`; // los avisos de cuidarse van antes
  pintar();
  const b = $('.birra'); b.classList.remove('brinda'); void b.offsetWidth; b.classList.add('brinda'); salpicar();
  avisar(anioDe(t) === anioDe(Date.now()) ? `${azar(vestido().dice)} ${msg}` : msg, () => { S.tragos = S.tragos.filter(x => !ids.includes(x.id)); }, ahora && ids[0]);
  if (ahora) detectarSitio(ids); else abrirDonde(ids[0], ids);
}
let reloj;
// foto: el apunte al que se le puede poner nota y foto desde el propio aviso
function avisar(msg, deshacer, foto) {
  const a = $('#aviso'); a.hidden = true; void a.offsetWidth; a.hidden = false;
  a.firstElementChild.textContent = msg;
  const c = $('#a-foto'); c.hidden = !foto; c.onclick = () => abrirMomento(foto);
  const b = a.lastElementChild; b.hidden = !deshacer;
  b.onclick = () => { deshacer(); if (!guardar()) return; pintar(); a.hidden = true; };
  clearTimeout(reloj); reloj = setTimeout(() => a.hidden = true, 5000);
}

/* ---------- La barra ---------- */
function frase(n, a) {
  const hoy = new Date();
  if (hoy.getFullYear() === 2026) {
    const q = difDias(new Date(2026, hoy.getMonth(), hoy.getDate()).getTime(), new Date(2027, 0, 1).getTime());
    return `Pretemporada. ${q === 1 ? 'Mañana' : `En ${q} días`} empieza 2027 y el marcador se pone a cero.`;
  }
  const f = n === 0 ? ['Año nuevo, marcador a cero.'] : n === 1 ? ['La primera del año. Qué bonito es empezar.'] :
    n < 10 ? ['Calentando el codo.', 'Esto acaba de empezar.', 'Ritmo de aperitivo.'] : n < 50 ? ['En el bar ya saben tu nombre.', 'Constancia, lo llaman.', 'El camarero te guarda el sitio.'] :
    n < 100 ? ['Ya tienes taburete propio.', 'Tu médico prefiere no saberlo.', 'El camarero te pregunta por tu madre.'] : n < 200 ? ['Tres cifras. Toca reflexionar en la terraza.', 'Sales en la foto de la pared del bar.'] : ['Te van a poner una placa. Igual toca aflojar.', 'El bar te felicita la Navidad por escrito.'];
  return f[Math.floor(diaDe(Date.now()) / DIA + n) % f.length];
}
const palotes = n => {
  let h = '';
  for (let r = Math.min(n, 20); r > 0; r -= 5) {
    const k = Math.min(r, 5);
    h += `<svg viewBox="0 0 ${k === 5 ? 42 : k * 9 + 3} 30" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" fill="none">${[0, 1, 2, 3].slice(0, k).map(i => `<path d="M${5 + i * 9} ${3 + i % 2}L${4 + i * 9} ${27 - i % 3}"/>`).join('')}${k === 5 ? '<path d="M1 23L40 7"/>' : ''}</svg>`;
  }
  return h;
};
function pintarBarra() {
  pintarRacha();
  const ahora = Date.now(), a = anioDe(ahora), t = delAnio(a), hoy = S.tragos.filter(x => diaDe(x.t) === diaDe(ahora));
  const sem = S.tragos.filter(x => x.t >= lunes(ahora) && lunes(x.t) === lunes(ahora)).length;
  $('#anio').textContent = a; $('#total').textContent = num(t.length); $('#frase').textContent = vestido().frase || frase(t.length, a);
  $('#palotes').innerHTML = palotes(hoy.length);
  // El tope vigila el alcohol: las 0,0 no cuentan
  const mojadas = S.tragos.filter(x => moja(x) && x.t >= lunes(ahora) && lunes(x.t) === lunes(ahora)).length;
  const semana = S.tope ? `${mojadas} de ${S.tope}${mojadas < sem ? ' con alcohol' : ''} esta semana` : `${sem} esta semana`;
  $('#resumen').textContent = (hoy.length ? `Hoy ${hoy.length}, ` : 'Hoy nada, ') + semana + (S.tope && mojadas > S.tope ? '. Te has pasado.' : '');
  const est = anuncio(), be = $('#estreno'); be.hidden = !est; $('#frase').hidden = !!est; be.dataset.anio = est; be.textContent = `Tu ${est} ya está servido`;
  $('#aguas').textContent = S.agua.filter(x => diaDe(x) === diaDe(ahora)).length;
  $('#siempre').innerHTML = S.siempre.map(id => {
    const d = bebida(id), g = elegido(d), f = { ...(FORMATOS[g.f] || { n: 'A medida', v: 'pinta' }), cl: g.cl };
    return `<div class="trago"><button class="pon" data-pon="${esc(id)}" aria-label="Apuntar ${esc(d.n)}, ${num(g.cl)} centilitros">${dibuja(d, f, S.mezcla[id])}<b>${esc(d.n.replace(/ \(.*/, m => m === ' (verde)' || m === ' (roja)' ? m : ''))}</b></button><button class="cl" data-ficha="${esc(id)}" aria-label="Cambiar tamaño de ${esc(d.n)}">${esc(f.n)} ${num(g.cl)} cl</button></div>`;
  }).join('') + `<button class="otra${S.siempre.length > 8 ? ' ancha' : ''}" id="abrir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="7"/><path d="M16 16L21.500 21.500"/></svg>Otra cosa</button>`;
}

/* ---------- La carta ---------- */
const FILTROS = [['todo', 'Todo'], ['cerveza', 'Cervezas'], ['cubata', 'Cubatas y cócteles'], ['otra', 'Tintos y más'], ['chupito', 'Chupitos'], ['sin', 'Sin alcohol']];
let filtro = 'todo', E = null; // E: ids elegidos cuando la carta está en modo «elige las tuyas»
const llano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const ESPANA = /Madrid|Galicia|Granada|Sevilla|Barcelona|Málaga|Zaragoza|Murcia|San Sebastián|Bilbao|Valencia|Gran Canaria|Tenerife|Mallorca|Ibiza|Burgos|Ourense|Jaén|España/;
const TONOS = { r: 'rubia', t: 'tostada', n: 'negra', w: 'trigo' };
function abrirCarta(eleccion) {
  E = eleccion || null; $('#buscar').value = ''; filtro = 'todo';
  $('#carta-titulo').textContent = E ? 'Elige las tuyas' : '¿Qué va a ser?'; $('#eleccion').hidden = !E;
  pintarCarta(); $('#carta').showModal(); $('#lista').scrollTop = 0; $('#buscar').blur();
}
// Guiños a quien ha echado una mano en cada sección, como el de Jsanch en El draft (juegos.js)
const COLABOS = { Chupitos: 'Colaboración de Sali. Si pica, las quejas a su mesa.', 'Cócteles': 'Colaboración de Leyre. La sombrillita es cosa suya.' };
const ORDEN_CORTO = { chupito: 0, otra: 1, cubata: 2 };
function pintarCarta() {
  if (E) { const b = $('#eleccion button'); b.textContent = E.length ? `Listo, ${pl(E.length, 'elegida', 'elegidas')}` : 'Toca las que más bebes'; b.disabled = !E.length; }
  $('#filtros').innerHTML = FILTROS.map(([k, n]) => `<button class="ficha-op" data-filtro="${k}" aria-pressed="${filtro === k}">${n}</button>`).join('');
  const q = llano($('#buscar').value.trim()), pal = q.split(/\s+/).filter((p, i, l) => l.length === 1 || p !== 'de');
  const corto = !E && (filtro === 'chupito' || pal.some(p => /^chupitos?$/.test(p))); // se piden en chupito: cada una se abre ya con ese tamaño
  const r = todas().filter(d => (filtro === 'todo' || (filtro === 'sin' ? d.sin : filtro === 'chupito' && corto ? deChupito(d) : d.k === filtro)) &&
    (!q || pal.every(p => llano([d.n, d.o, d.k, TONOS[d.tono] || '', d.sin ? 'sin alcohol' : '', deChupito(d) ? 'chupitos' : '', d.coctel ? 'cócteles cocktails' : '', d.id].join(' ')).includes(p))));
  if (corto) r.sort((a, b) => ORDEN_CORTO[a.k] - ORDEN_CORTO[b.k]);
  const g = {};
  if (E && !q && filtro === 'todo') g['Para empezar'] = [...new Set([...S.siempre, ...ranking(S.tragos).slice(0, 6).map(x => x.d.id), ...DE_SIEMPRE, 'cruzcampo', 'estrella-damm', 'clara-limon', 'heineken', 'barcelo', 'beefeater', 'vermut-rojo'])].map(bebida);
  for (const d of r) (g[d.propia ? 'De tu cosecha' : d.coctel && !corto ? d.sin ? 'Cócteles sin alcohol' : 'Cócteles' : d.k === 'cubata' ? d.o : d.k === 'chupito' || corto ? 'Chupitos' : d.k === 'otra' ? 'Tintos y más' : ESPANA.test(d.o) || /^otra-|Mercadona|Lidl/.test(d.id + d.o) ? 'Cervezas de aquí' : 'Cervezas de fuera'] ||= []).push(d);
  const invento = q => `<div class="nada"><p>${r.length ? '¿No está la tuya?' : 'Esa no la tenemos. Ni en el almacén.'}</p>${q ? `<p>Apunta «${esc(q)}» como:</p><div class="fila">${[['cerveza', 'Cerveza'], ['cubata', 'Cubata'], ['chupito', 'Chupito'], ['otra', 'Otra cosa']].map(([k, n]) => `<button class="ficha-op" data-crear="${k}">${n}</button>`).join('')}</div>` : '<p>Escribe su nombre arriba y la creas en un segundo.</p>'}</div>`;
  $('#lista').innerHTML = Object.entries(g).map(([n, ds]) => `<h3>${esc(n)}${COLABOS[n] ? `<small>${COLABOS[n]}</small>` : ''}</h3>` + ds.map(d => `<div class="trago ${E?.includes(d.id) ? 'si' : ''}"><button class="pon" ${E ? `data-elige="${esc(d.id)}" aria-pressed="${E.includes(d.id)}"` : `data-ficha="${esc(d.id)}"${corto ? ` data-tam="${deChupito(d)}"` : ''}`}>${dibuja(d, corto ? FORMATOS[deChupito(d)] : undefined)}<b>${esc(d.n)}</b><small>${esc(d.o)}</small>${conNota(d.id)}</button></div>`).join('')).join('') + invento($('#buscar').value.trim());
}

/* ---------- La ficha ---------- */
let F;
const ELLAS = ['clara-limon', 'clara-casera', 'sangria', 'manzanilla', 'sidra'];
const esUn = (d, x) => tipoDe({ ...x, d: d.id }) === 'chupito' || d.k === 'cubata' && !d.una || d.k === 'otra' && !d.propia && !ELLAS.includes(d.id);
const fechaLocal = t => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
function abrirFicha(id, tam) {
  const d = bebida(id), g = FORMATOS[tam] ? { f: tam, cl: FORMATOS[tam].cl } : elegido(d);
  F = { d, f: g.f, cl: g.cl, m: d.k === 'cubata' && !d.coctel ? S.mezcla[id] || d.m : '', n: 1, cuando: 'ahora', t: 0 };
  pintarFicha(); $('#ficha').showModal(); $('#ficha').scrollTop = 0;
  const f = $('#ficha .fila'), on = f.querySelector('[aria-pressed=true]'); if (on) f.scrollLeft += on.getBoundingClientRect().right - f.getBoundingClientRect().right + 16; // que se vea el tamaño elegido

}
function pintarFicha() {
  const { d } = F, fija = S.siempre.includes(d.id), ft = { ...(FORMATOS[F.f] || { n: 'A medida', v: d.k === 'cerveza' ? 'pinta' : 'vaso' }), cl: F.cl };
  const pos = $$('#ficha .fila').map(x => x.scrollLeft);
  const op = (at, v, on, tx) => `<button class="ficha-op" data-${at}="${v}" aria-pressed="${on}">${tx}</button>`;
  $('#ficha').innerHTML = `<div class="asa"><h2>${esUn(d, F) ? 'Póngame un…' : 'Póngame una…'}</h2><button class="cerrar" aria-label="Cerrar">✕</button></div>
  <div class="cabeza">${dibuja(d, ft, F.m)}<div><h2>${esc(d.n)}</h2><p>${esc(d.o)}${d.sin ? ', sin alcohol' : ''}</p><button class="enlace" data-fijar>${fija ? 'Quitar de las de siempre' : 'Poner en las de siempre'}</button></div></div>
  <p class="campo">Tamaño</p><div class="fila">${d.f.map(k => op('tam', k, F.f === k, `${FORMATOS[k].n} <em>${FORMATOS[k].cl} cl</em>`)).join('')}${op('tam', 'medida', F.f === 'medida', 'A medida')}</div>
  ${F.f === 'medida' ? `<input id="medida" type="number" inputmode="numeric" min="1" max="500" value="${F.cl}" aria-label="Centilitros">` : ''}
  ${conMezcla(d, F) ? `<p class="campo">Con</p><div class="fila">${Object.entries(REFRESCOS).map(([k, r]) => op('mez', k, F.m === k, r.n)).join('')}</div>` : ''}
  <p class="campo">¿Cuándo?</p><div class="fila">${op('cuando', 'ahora', F.cuando === 'ahora', 'Ahora')}${op('cuando', 'ayer', F.cuando === 'ayer', esAnioNuevo() ? 'Antes de las uvas' : 'Anoche')}${esAnioNuevo() && Date.now() >= diaDe(Date.now()) + 6 * 36e5 ? op('cuando', 'uvas', F.cuando === 'uvas', 'Después de las uvas') : ''}${op('cuando', 'otro', F.cuando === 'otro', 'Otro día')}</div>
  ${F.cuando === 'otro' ? `<input id="fecha" type="datetime-local" min="2000-01-01T00:00" value="${fechaLocal(F.t || Date.now())}" max="${fechaLocal(Date.now())}" aria-label="Fecha y hora">` : ''}
  <div class="pie"><div class="paso"><button data-n="-1" aria-label="Una menos">−</button><span>${F.n}</span><button data-n="1" aria-label="Una más">+</button></div><button class="boton" data-dentro>${F.n > 1 ? `Apúntame ${F.n}` : esUn(d, F) ? 'Apúntamelo' : 'Apúntamela'}</button></div>
  ${d.propia ? '<button class="enlace" data-olvidar>Borrar esta bebida de la carta</button>' : ''}`;
  $$('#ficha .fila').forEach((x, i) => { x.scrollLeft = pos[i] || 0; });
}
$('#ficha').addEventListener('input', e => {
  if (e.target.id === 'medida') F.cl = Math.min(500, Math.max(0, Math.round(+e.target.value || 0)));
  if (e.target.id === 'fecha') F.t = new Date(e.target.value).getTime() || 0;
});
$('#ficha').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.tam) { F.f = x.tam; if (FORMATOS[x.tam]) F.cl = FORMATOS[x.tam].cl; }
  else if (x.mez) F.m = x.mez;
  else if (x.cuando) F.cuando = x.cuando;
  else if (x.n) F.n = Math.min(12, Math.max(1, F.n + +x.n));
  else if ('fijar' in x) {
    const i = S.siempre.indexOf(F.d.id);
    if (i >= 0) S.siempre.splice(i, 1); else if (S.siempre.length >= MAX) { b.textContent = `Ya hay ${MAX}. Quita alguna antes.`; return; } else S.siempre.push(F.d.id);
    guardar(); pintarBarra();
  }
  else if ('olvidar' in x) {
    if (S.tragos.some(t => t.d === F.d.id)) { b.textContent = 'No se puede: ya te has tomado alguna.'; return; }
    S.propias = S.propias.filter(p => p.id !== F.d.id); S.siempre = S.siempre.filter(i => i !== F.d.id); guardar(); pintar(); pintarCarta(); $('#ficha').close(); return;
  }
  else if ('dentro' in x) {
    if (!(F.cl > 0)) { $('#medida')?.focus(); return; }
    let t = Date.now();
    if (F.cuando === 'ayer') { const y = new Date(diaDe(t)); y.setDate(y.getDate() - 1); y.setHours(22); t = y.getTime(); }
    if (F.cuando === 'uvas') t = diaDe(t) + 36e5; // la una de la madrugada del día 1
    if (F.cuando === 'otro') t = Math.max(Math.min(F.t || t, t), new Date(2000, 0, 1).getTime());
    const m = conMezcla(F.d, F) ? F.m : '';
    S.formato[F.d.id] = { f: F.f, cl: F.cl }; if (m) S.mezcla[F.d.id] = F.m;
    $('#ficha').close(); $('#carta').close(); ir('barra');
    apuntar(F.d, { f: F.f, cl: F.cl, m, n: F.n, t }); return;
  } else return;
  pintarFicha();
  if (x.tam === 'medida') $('#medida').focus();
});

/* ---------- La cuenta ---------- */
// hoja: '' es la portada de La cuenta; 'historial', 'fotos' y 'numeros', sus páginas. meses: los desplegados en el historial (null = el último)
let anioVisto = anioDe(Date.now()), hoja = '', abiertos = null;
function secos(a) {
  // Días del año ya acabados (desde que se usa la app) y días con alcohol. Hoy solo cuenta si ya se ha bebido: seco no es hasta que acabe
  const hoy = diaDe(Date.now()), ini = Math.max(new Date(a, 0, 1).getTime(), Math.min(diaDe(S.desde), ...S.tragos.map(t => diaDe(t.t))));
  const mojados = [...new Set(delAnio(a).filter(moja).map(t => diaDe(t.t)))].sort((x, y) => x - y);
  const ayer = new Date(hoy); ayer.setDate(ayer.getDate() - 1);
  const fin = Math.min(mojados.includes(hoy) ? hoy : ayer.getTime(), new Date(a, 11, 31).getTime());
  if (fin < ini) return { total: 0, mojados, secos: 0, racha: 0, mejor: 0 };
  const total = difDias(ini, fin) + 1;
  const mejor = [ini - DIA, ...mojados].reduce((m, d, i, l) => Math.max(m, difDias(d, l[i + 1] ?? fin + DIA) - 1), 0);
  return { total, mojados, secos: Math.max(0, total - mojados.length), racha: mojados.length ? Math.max(0, difDias(mojados.at(-1), fin)) : total, mejor };
}
function comparar(l) {
  const c = [[0, 'Aún no da ni para fregar un vaso.'], [1, `Como ${num(l / .33)} tercios en fila india.`], [5, `Una garrafa de agua de las gordas, pero sin agua.`], [10, `Llenas ${num(l / 10, 1)} cubos de fregar.`], [30, `Es un barril de bar de 30 litros${l >= 60 ? ` por ${num(Math.floor(l / 30))}` : ''}.`], [150, `Llenas ${num(l / 150, 1)} bañeras. Cleopatra lo hacía con leche.`]];
  return c.filter(x => l >= x[0]).at(-1)[1];
}
function altura(n) {
  const m = n * .2, c = [[0, 'una silla'], [1.7, 'una persona'], [3.05, 'una canasta de baloncesto'], [5.5, 'una jirafa'], [19.5, 'la Puerta de Alcalá'], [55, 'la Torre de Hércules']];
  const x = c.filter(y => m >= y[0]).at(-1);
  return x[0] ? `Un vaso encima de otro: ${num(m, 1)} metros, más que ${x[1]}.` : `Un vaso encima de otro: ${num(m, 1)} metros. De momento no molesta a los aviones.`;
}
function ranking(t) {
  const c = vacio(); for (const x of t) c[x.d] = (c[x.d] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ d: bebida(id), n }));
}
const flechas = () => {
  const a = anioVisto, act = anioDe(Date.now()), min = Math.min(act, ...S.tragos.map(x => anioDe(x.t)));
  return `<div class="anios"><button data-anio="-1" ${a <= min ? 'disabled' : ''} aria-label="Año anterior">‹</button>${a}<button data-anio="1" ${a >= act ? 'disabled' : ''} aria-label="Año siguiente">›</button></div>`;
};
const cabCuenta = titulo => {
  return `<div class="cab">${hoja ? `<button class="atras" data-hoja="" aria-label="Volver a La cuenta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button>` : ''}<h2>${titulo}</h2>${flechas()}</div>`;
};
const opcion = (dato, texto, valor = '') => `<button class="opcion" ${dato}><b>${texto}</b><span>${valor}</span></button>`;
function pintarCuenta() {
  if (hoja === 'historial') return pintarHistorial();
  if (hoja === 'fotos') return pintarFotos();
  if (hoja === 'numeros') return pintarNumeros();
  const a = anioVisto, t = delAnio(a), litros = t.reduce((s, x) => s + x.cl, 0) / 100, k = q => t.filter(x => tipoDe(x) === q).length;
  const ios = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !PREVIA ? '<div class="instala"><b>Ponla en la pantalla de inicio</b>En Safari, Compartir y «Añadir a pantalla de inicio». El icono lleva su propia cuenta.</div>' : '';
  const cifra = (n, uno, varios) => `<div><b>${num(n)}</b><span>${n === 1 ? uno : varios}</span></div>`;
  const falta = MINIMO - t.length;
  $('#cuenta').innerHTML = cabCuenta('La cuenta') + ios + (t.length ? `<div class="litros cifras"><div><strong>${num(litros, litros < 100 ? 1 : 0)}</strong><span>litros</span></div>${cifra(k('cerveza'), 'cerveza', 'cervezas')}${cifra(k('cubata'), 'cubata', 'cubatas')}${cifra(k('otra'), 'tintos y más', 'tintos y más')}${k('chupito') ? cifra(k('chupito'), 'chupito', 'chupitos') : ''}</div>
  ${graficos(a, t)}
  <button class="cartel" data-penultima ${falta > 0 ? 'disabled' : ''}><b>La penúltima</b><span>${falta > 0 ? `Apunta ${falta} más` : `Tu ${a}`}</span></button>` : `<div class="vacio">${dibuja(bebida('mahou-roja'), FORMATOS.cana)}<h2>Aquí no debes nada</h2></div>`)
  + `<div class="opciones">${t.length ? opcion('data-hoja="historial"', 'Historial', num(t.length)) + (fotosDe(a).length ? opcion('data-hoja="fotos"', 'Fotos', num(fotosDe(a).length)) : '') + opcion('data-hoja="numeros"', 'Estadísticas') + opcion('data-compartir', 'Compartir imagen') + opcion('data-csv', 'Exportar a Excel') : ''}${mandoYo() ? opcion('data-gente', 'Quién entra', enPuerta()) : ''}${opcion('data-ajustes', 'Ajustes y copia de seguridad', avisoCopia())}${PREVIA ? '' : opcion('data-guia', 'Cómo funciona')}</div>`;
}
const nada = () => `<p class="nada">Nada apuntado en ${anioVisto}.</p>`;
function pintarHistorial() {
  const t = [...delAnio(anioVisto)].reverse(), hoy = diaDe(Date.now()), mesDe = x => new Date(x.t).getMonth();
  const meses = [...new Set(t.map(mesDe))]; abiertos ??= new Set(meses.slice(0, 1));
  $('#cuenta').innerHTML = cabCuenta('Historial') + (meses.map(m => {
    const l = t.filter(x => mesDe(x) === m); let dia = 0;
    return `<details data-mes="${m}" ${abiertos.has(m) ? 'open' : ''}><summary><b>${MESES[m]}</b><span>${num(l.length)}</span></summary>${l.map(x => {
      const d = bebida(x.d), f = formatoDe(x), q = diaDe(x.t), n = difDias(q, hoy);
      const cabd = q !== dia ? `<p class="dia">${n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : new Date(q).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', ...(new Date(q).getMonth() !== m && { month: 'long' }) })}</p>` : ''; dia = q;
      return cabd + `<div class="linea">${conFoto.has(x.id) ? huecoMini(x.id) : dibuja(d, f, x.m)}<button class="que" data-momento="${esc(x.id)}"><b>${esc(d.n)}</b><small>${esc(f.n)} ${num(x.cl)} cl${REFRESCOS[x.m] ? ', ' + REFRESCOS[x.m].n.toLowerCase() : ''}${x.s ? ' · ' + esc(x.s) : ''}</small>${conNota(d.id)}</button><time>${new Date(x.t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</time><button data-quitar="${esc(x.id)}" aria-label="Borrar ${esc(d.n)}">✕</button></div>`;
    }).join('')}</details>`;
  }).join('') || nada());
  ponerMinis($('#cuenta'));
}
// A la vista en La cuenta: las barras de cada mes y un cuadradito por día del año
function graficos(a, t) {
  const mes = MESES.map((_, i) => t.filter(x => new Date(x.t).getMonth() === i).length), mm = Math.max(...mes);
  const porDia = {}; for (const x of t) porDia[diaDe(x.t)] = (porDia[diaDe(x.t)] || 0) + 1;
  let calor = ''; const p = new Date(a, 0, 1), hueco = (p.getDay() + 6) % 7, hoy = diaDe(Date.now());
  for (let i = 0; i < hueco; i++) calor += '<i class="no"></i>';
  for (let d = new Date(p); d.getFullYear() === a; d.setDate(d.getDate() + 1)) { const n = porDia[d.getTime()] || 0; calor += `<i class="${n ? 'n' + (n > 4 ? 3 : n > 2 ? 2 : 1) : d.getTime() > hoy ? 'fut' : ''}"></i>`; }
  const sem = [0, 0, 0, 0, 0, 0, 0]; for (const x of t) sem[new Date(diaDe(x.t)).getDay()]++;
  const fuerte = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'][sem.indexOf(Math.max(...sem))];
  return `<section class="bloque"><h3>Mes a mes</h3><div class="meses">${mes.map((n, i) => `<div><b>${n || ''}</b><i style="height:${mm ? 90 * n / mm : 0}px"></i>${MESES[i][0].toUpperCase()}</div>`).join('')}</div></section>
  <section class="bloque"><h3>Lo tuyo son los ${fuerte}</h3><div class="calor" role="img" aria-label="Calendario del año: ${pl(Object.keys(porDia).length, 'día', 'días')} con algo apuntado">${calor}</div></section>`;
}
function pintarNumeros() {
  const a = anioVisto, t = delAnio(a);
  if (!t.length) { $('#cuenta').innerHTML = cabCuenta('Estadísticas') + nada(); return; }
  const r = ranking(t), dias = secos(a);
  $('#cuenta').innerHTML = cabCuenta('Estadísticas') + `<div class="cifras"><div><b>${num(dias.secos)}</b><span>días sin beber</span></div><div><b>${num(dias.mejor)}</b><span>mejor racha seca</span></div><div><b>${num(r.length)}</b><span>${r.length === 1 ? 'bebida distinta' : 'bebidas distintas'}</span></div></div>
  <section class="bloque"><h3>Las más queridas</h3>${r.slice(0, 5).map(x => `<div class="top">${dibuja(x.d)}<div><b>${esc(x.d.n)}</b><i style="width:${100 * x.n / r[0].n}%"></i></div><strong>${num(x.n)}</strong></div>`).join('')}</section>${mejores(t)}`;
}
$('#cuenta').addEventListener('toggle', e => { const m = e.target.dataset?.mes; if (m === undefined) return; if (abiertos) e.target.open ? abiertos.add(+m) : abiertos.delete(+m); if (e.target.open) ponerMinis(e.target); }, true);
$('#cuenta').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.anio) { anioVisto += +x.anio; abiertos = null; pintarCuenta(); if (!hoja) prepararTarjeta(); }
  if ('hoja' in x) { const de = hoja; hoja = x.hoja; abiertos = null; pintar(); $('#cuenta').scrollTop = 0; $(hoja ? '#cuenta .atras' : `#cuenta [data-hoja=${de}]`)?.focus({ preventScroll: true }); }
  if (x.quitar) { const q = S.tragos.find(t => t.id === x.quitar); S.tragos = S.tragos.filter(t => t !== q); if (!guardar()) return; pintar(); avisar('Borrada. Aquí no ha pasado nada.', () => { S.tragos.push(q); S.tragos.sort((m, n) => m.t - n.t); }); }
  if ('ajustes' in x) { pintarAjustes(); $('#ajustes').showModal(); sincronizar().then(() => { const n = $('#al-dia'); if (n) n.textContent = textoNube(); }); }
  if ('compartir' in x) compartir();
  if ('penultima' in x) abrirPenultima(anioVisto);
  if ('csv' in x) entregar(hojaCSV(anioVisto));
  if (x.momento) abrirMomento(x.momento);
});

/* ---------- Medallas: premian variedad y descanso, nunca beber más en un día ---------- */
function medallas(a) {
  const t = delAnio(a), b = t.map(x => bebida(x.d)), ds = new Set(t.map(x => x.d)), s = secos(a), hoy = Date.now(), r = ranking(t);
  const f = (fn) => t.some(x => fn(new Date(x.t), bebida(x.d)));
  const zonas = new Set(b.filter(d => d.k === 'cerveza' && ESPANA.test(d.o) && d.o !== 'España').map(d => d.o));
  const paises = new Set(b.filter(d => d.k === 'cerveza' && !d.propia && !ESPANA.test(d.o) && !/Mercadona|Lidl|Vete|súper|bar/.test(d.o)).map(d => d.o));
  const agua = S.agua.filter(x => anioDe(x) === a).length, meses = new Set(t.map(x => new Date(x.t).getMonth()));
  const eneroSeco = hoy >= new Date(a, 1, 1).getTime() && Math.min(S.desde, ...S.tragos.map(x => x.t)) < new Date(a, 0, 8).getTime() && !t.some(x => new Date(x.t).getMonth() === 0 && moja(x));
  const veces = (n, m) => `${Math.min(n, m)} de ${m}`;
  return [
    ['primera', 'La primera', 'Estrenar el año', t.length > 0, 'estrella', '#C8102E'],
    ['uvas', 'Doce uvas y una caña', 'Apuntar algo antes de las 6 el 1 de enero', f(d => d.getMonth() === 0 && d.getDate() === 1 && d.getHours() < 6), 'corona', '#1B2F7A'],
    ['catador', 'Paladar curioso', `Bebidas distintas: ${veces(ds.size, 10)}`, ds.size >= 10, 'lupulo', '#2C8A4A'],
    ['enciclopedia', 'Enciclopedia líquida', `Bebidas distintas: ${veces(ds.size, 30)}`, ds.size >= 30, 'escudo', '#5B3A8C'],
    ['fiel', 'Amor verdadero', `Veces la misma: ${veces(r[0]?.n || 0, 20)}`, (r[0]?.n || 0) >= 20, 'flor', '#E26A8D'],
    ['vuelta', 'La vuelta a España', `Cervezas de sitios: ${veces(zonas.size, 8)}`, zonas.size >= 8, 'sol', '#E07A1F'],
    ['guiri', 'La vuelta al mundo', `Cervezas de países: ${veces(paises.size, 6)}`, paises.size >= 6, 'barco', '#16407E'],
    ['verano', 'Ha llegado el verano', 'Un tinto de verano entre junio y septiembre', f((d, x) => /^tinto-/.test(x.id) && d.getMonth() > 4 && d.getMonth() < 9), 'limon', '#A3183A'],
    ['invierno', 'Negacionista del frío', 'Un tinto de verano en pleno invierno', f((d, x) => /^tinto-/.test(x.id) && (d.getMonth() < 2 || d.getMonth() === 11)), 'estrella8', '#3E8FB5'],
    ['patricio', 'Irlandés por un día', 'Una cerveza negra el 17 de marzo', f((d, x) => x.tono === 'n' && d.getMonth() === 2 && d.getDate() === 17), 'arpa', '#0F6B3C'],
    ['martes', 'Un martes cualquiera', 'Una caña en martes. Sin motivo', t.some(x => x.f === 'cana' && new Date(diaDe(x.t)).getDay() === 2), 'espiga', '#C99A2E'],
    ['sin', 'Cero coma cero', `Cervezas sin: ${veces(b.filter(d => d.sin && d.k === 'cerveza').length, 5)}`, b.filter(d => d.sin && d.k === 'cerveza').length >= 5, 'cruz', '#1D74C4'],
    ['camello', 'Camello honorífico', `Vasos de agua: ${veces(agua, 25)}`, agua >= 25, 'lupulo', '#28A0A8'],
    ['semana', 'Semana de retiro', `Días seguidos sin beber: ${veces(s.mejor, 7)}`, s.mejor >= 7, 'sol', '#7E9B3A'],
    ['mes', 'Monje de clausura', `Días seguidos sin beber: ${veces(s.mejor, 30)}`, s.mejor >= 30, 'cruz', '#6B4A2B'],
    ['enero', 'Enero seco', 'Enero entero sin alcohol', eneroSeco, 'escudo', '#4C7F99'],
    ['meses', 'Abono anual', `Meses con algo: ${veces(meses.size, 12)}`, meses.size >= 12, 'corona', '#B70F26'],
    ['ruta', 'De ruta', `Sitios distintos: ${veces(sitios(t).length, 10)}`, sitios(t).length >= 10, 'barco', '#C2581B'],
    ['misterio', 'Valiente', 'Sobrevivir a un garrafón', ds.has('garrafon'), 'estrella8', '#4A4A4A'],
  ].map(([id, n, d, ok, e, c]) => ({ id, n, d, ok, e, c }));
}
const chapa = m => `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${puntas(21, 50, 50, 48, 43)}" fill="${m.c}"/><circle cx="50" cy="50" r="34" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/><text x="50" y="50" font-size="36" text-anchor="middle" dominant-baseline="central">${EMOJI_MEDALLA[m.id] || '⭐'}</text></svg>`;
function pintarMedallas() {
  viajar(); if (hoja === 'pasaporte') return pintarPasaporte();
  const a = anioVisto, pasado = a < anioDe(Date.now()), m = medallas(a), si = m.filter(x => x.ok), no = m.filter(x => !x.ok);
  const h = l => `<div class="chapas">${l.map(x => `<div class="chapa ${x.ok ? '' : 'no'}">${chapa(x)}<b>${x.n}</b>${x.d}</div>`).join('')}</div>`;
  $('#medallas').innerHTML = `<div class="cab"><h2>Medallas</h2>${flechas()}</div>` + portada() + (si.length ? `<h3>Conseguidas, ${si.length} de ${m.length}</h3>${h(si)}` : pasado ? `<p>Ninguna en ${a}.</p>` : '<p>Ninguna todavía. La primera es fácil.</p>') + (no.length ? `<h3 style="margin-top:30px">${pasado ? 'Se quedaron sin conseguir' : 'Por conseguir'}</h3>${h(no)}` : '');
}

$('#medallas').addEventListener('click', e => { const x = e.target.closest('[data-anio]')?.dataset; if (x) { anioVisto += +x.anio; pintarMedallas(); } });

/* ---------- Ajustes ---------- */
let seguro = false, porRestaurar = null;
function pintarAjustes() {
  $('#ajustes').innerHTML = `<div class="asa"><h2>Ajustes</h2><button class="cerrar" aria-label="Cerrar">✕</button></div>
  <div class="ajuste"><div><b>Tope semanal</b><small>${S.tope ? 'Te aviso en la barra si te pasas. Las 0,0 no cuentan.' : 'Sin tope. Ponlo si quieres vigilarte.'}</small></div><div class="paso"><button data-tope="-1" aria-label="Bajar tope">−</button><span>${S.tope || 'No'}</span><button data-tope="1" aria-label="Subir tope">+</button></div></div>
  <div class="ajuste"><div><b>Detectar dónde bebo</b><small>${S.donde ? 'Al apuntar algo en el momento se guarda el sitio solo.' : 'Apagado. Puedes poner el sitio a mano desde el historial.'}</small></div><button class="ficha-op" data-gps aria-pressed="${!!S.donde}">${S.donde ? 'Sí' : 'No'}</button></div>
  ${PREVIA ? '' : filaRacha() + `<div class="ajuste"><div><b>Copia en la nube</b><small id="al-dia">${textoNube()}</small></div><button class="ficha-op" data-nube="${P?.nube ? 'apagar' : 'activar'}" aria-pressed="${!!P?.nube}">${P?.nube ? 'Sí' : 'No'}</button></div>${P?.nube ? opcion('data-versiones', 'Volver a un día anterior') + opcion('data-nube="cambiar"', 'Cambiar el PIN') : P?.jefe ? '' : opcion('data-nube="recuperar"', 'Recuperar mi copia')}`}
  <p style="margin:18px 0 10px">También puedes guardar la copia tú, en un archivo.${conFoto.size ? ' Es la única que lleva tus fotos.' : ''} Ese archivo y el Excel llevan tus sitios, y el archivo, los nombres de los juegos${S.humo.length ? ', lo de la terraza' : ''}${conFoto.size ? ' y las fotos' : ''}: cuidado a quién se los pasas.${S.copia ? ` Última copia: ${new Date(S.copia).toLocaleDateString('es-ES')}.` : ''}</p>
  <div class="acciones" style="margin-top:0"><button class="boton" data-copia>Guardar un archivo</button><label class="boton flojo" style="display:grid;place-items:center;cursor:pointer">Restaurar un archivo<input id="restaurar" type="file" accept=".json,.zip,application/json,application/zip" hidden></label><button class="boton flojo" data-amigos>Pasar la app a alguien</button><button class="enlace" data-borrar>${seguro ? 'Pulsa otra vez para borrarlo TODO' : 'Borrar todos mis apuntes'}</button></div><p id="nota" role="status" style="margin-top:12px;font-weight:600"></p>`;
}
const nota = m => { const n = $('#nota'); if (n) n.textContent = m; };
// dice: dónde se cuenta lo que ha pasado si no hay hoja de compartir
async function pasarApp(dice) {
  const url = location.origin + location.pathname;
  try { if (navigator.share) await navigator.share({ title: 'Apúntamela', text: 'Apúntate las cañas del año. Ábrelo en Safari y añádelo a la pantalla de inicio. Pon tu nombre y ' + (mandoYo() ? 'te dejo pasar.' : 'espera a que te den paso.'), url }); else { await navigator.clipboard.writeText(url); dice('Enlace copiado.'); } }
  catch (er) { if (er.name !== 'AbortError') dice(url); }
}
$('#ajustes').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.tope) { S.tope = Math.min(50, Math.max(0, S.tope + +x.tope)); guardar(); pintar(); pintarAjustes(); }
  if ('gps' in x) { let m = ''; if (S.donde) { S.donde = false; guardar(); } else m = await activarSitios(); pintarAjustes(); nota(m); }
  if ('amigos' in x) pasarApp(nota);
  if ('copia' in x) {
    if (b.disabled) return; b.disabled = true; const va = await llevarCopia(nota); b.disabled = false;
    if (va) { S.copia = Date.now(); guardar(); const m = $('#nota')?.textContent || ''; pintarAjustes(); nota(m); }
  }
  if (x.nube) abrirClave(x.nube);
  if ('versiones' in x) mirarVersiones();
  if (x.version) volverA(x.version);
  if ('sustituir' in x && porRestaurar) restaurar(...porRestaurar);
  if ('borrar' in x) { if (!seguro) { seguro = true; pintarAjustes(); nota([conFoto.size ? 'Se borran también tus fotos.' : '', P?.nube ? 'En tu copia quedarán versiones anteriores. Para borrarlas también, apaga la copia.' : ''].filter(Boolean).join(' ')); return; } const v = S; S = { ...S, tragos: [], agua: [], limpios: [], humo: [], notas: vacio(), desde: Date.now() }; seguro = false; if (!guardar()) return; try { rescates().forEach(k => localStorage.removeItem(k)); } catch {} pintar(); $('#ajustes').close(); soltarFotos(); avisar('Borrón y cuenta nueva.', () => { S = v; }); setTimeout(() => limpiarFotos().catch(e => console.error(e)), 6000); }
});
$('#ajustes').addEventListener('close', () => { seguro = false; porRestaurar = null; });
$('#ajustes').addEventListener('change', async e => {
  if (e.target.id !== 'restaurar' || !e.target.files[0]) return;
  const c = await leerCopia(e.target.files[0]), o = c?.o;
  e.target.value = ''; // para poder elegir otra vez el mismo archivo
  if (!valido(o)) { nota('Ese archivo no es una copia de Apúntamela.'); return; }
  proponer(normal(o), true, c.fotos);
});
// Lo que hay aquí y no viene en la copia, en palabras. '' si no se pierde nada
function sePierde(n) {
  const suyos = new Map(n.tragos.map(t => [t.id, t])), aguas = new Set(n.agua), propias = new Set(n.propias.map(p => p.id));
  const sinSitio = t => { const c = suyos.get(t.id); return c && (t.s && t.s !== c.s || t.p && !c.p); };
  const l = [[S.tragos.filter(t => !suyos.has(t.id)).length, 'apunte', 'apuntes'], [S.tragos.filter(sinSitio).length, 'sitio', 'sitios'],
    [S.agua.filter(x => !aguas.has(x)).length, 'vaso de agua', 'vasos de agua'], [S.propias.filter(p => !propias.has(p.id)).length, 'bebida tuya', 'bebidas tuyas'], [S.limpios.filter(x => !n.limpios.includes(x)).length, 'día sin nada', 'días sin nada'], [Object.keys(S.notas).filter(k => !n.notas[k]).length, 'nota', 'notas']].filter(x => x[0]).map(x => pl(...x));
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] || '';
}
// archivo: viene de un archivo guardado, y no de una versión de la nube
function proponer(n, archivo = false, fotos = []) {
  const falta = sePierde(n);
  if (!falta) { restaurar(n, archivo, fotos); return; }
  // La copia sustituye a lo que hay: si se va a perder algo, se pregunta antes
  porRestaurar = [n, archivo, fotos];
  $('#nota').innerHTML = `Ahí hay ${pl(n.tragos.length, 'apunte', 'apuntes')}. De aquí se perdería esto: ${falta}. <button class="enlace" data-sustituir>Sustituir de todas formas</button>`;
  $('#nota').scrollIntoView({ block: 'nearest' });
}
async function restaurar(n, archivo, fotos = []) {
  // Primero las fotos, que si no caben o se cierra la app a medias no se llevan nada por delante
  porRestaurar = null; const f = fotos.length ? await traerFotos(fotos, n) : { van: 0, faltan: 0 };
  // Lo de la terraza se junta y no se pierde nada: las versiones de la nube no lo traen. El permiso de ubicación es de cada móvil: una copia no lo enciende. Quien restaura un archivo tiene ya su copia, que es ese archivo
  const v = S; S = { ...n, donde: v.donde, paso: 1, mesa: n.mesa.length ? n.mesa : v.mesa, humo: juntarLista([], v.humo, n.humo, x => x.id).sort((a, b) => a.t - b.t), copia: archivo ? Date.now() : v.copia };
  if (!guardar()) return;
  pintar(); $('#ajustes').close(); avisar(`Recuperados ${pl(S.tragos.length, 'apunte', 'apuntes')}${f.van ? ' y ' + pl(f.van, 'foto', 'fotos') : ''}.${f.faltan ? ` No he podido con ${pl(f.faltan, 'foto', 'fotos')}.` : ''}`, () => { S = v; });
}
// CSV para Excel en español: punto y coma, coma decimal y marca UTF-8 para los acentos
function hojaCSV(a) {
  // Un texto que empiece por = + - @ se ejecutaría como fórmula en Excel
  const c = v => { let s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? ''); if (typeof v !== 'number' && /^\s*[=+\-@＝＋－＠]|^[\t\r\n]/.test(s)) s = "'" + s; return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const dos = n => String(n).padStart(2, '0'), tipo = { cerveza: 'Cerveza', cubata: 'Cubata', otra: 'Tintos y más', chupito: 'Chupito' };
  const filas = delAnio(a).map(t => { const d = bebida(t.d), f = new Date(t.t); return [`${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()}`, `${dos(f.getHours())}:${dos(f.getMinutes())}`, tipo[tipoDe(t)], d.n, d.o, formatoDe(t).n, t.cl, REFRESCOS[t.m]?.n || '', d.sin ? 'Sí' : 'No', t.s || '', t.p?.[0] ?? '', t.p?.[1] ?? '', notaDe(t.d) || '']; });
  const cab = ['Fecha', 'Hora', 'Tipo', 'Bebida', 'Origen', 'Formato', 'Centilitros', 'Refresco', 'Sin alcohol', 'Sitio', 'Latitud', 'Longitud', 'Nota'];
  return new File(['\ufeff' + [cab, ...filas].map(r => r.map(c).join(';')).join('\r\n') + '\r\n'], `apuntamela-${a}.csv`, { type: 'text/csv' });
}
// Hoja de compartir del iPhone; en ordenador, descarga
async function entregar(f) {
  if (PREVIA) { avisar('En la vista previa no se puede. En la app instalada, sí.'); nota('En la vista previa no se puede. En la app instalada, sí.'); return false; }
  try {
    if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return true; }
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); return true;
  } catch (e) { if (e.name !== 'AbortError') avisar('No se ha podido compartir. Prueba otra vez.'); return false; }
}
async function tarjeta(a) {
  const t = delAnio(a), r = ranking(t), c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d');
  await Promise.all(['700 90px Oleo', '900 90px Sofia', '600 40px Figtree'].map(f => document.fonts.load(f)));
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F9B71C'); g.addColorStop(1, '#F09A0A'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#FFFAEC'; x.fillRect(0, 0, W, 150); for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(i * 120, 150, i % 2 ? 52 : 74, 0, 7); x.fill(); }
  const tx = (s, px, py, f, col = '#2B1206', al = 'left') => { x.font = f; x.fillStyle = col; x.textAlign = al; x.fillText(s, px, py); };
  tx('Apúntamela', 60, 125, '700 88px Oleo', '#B70F26'); tx(String(a), W - 60, 122, '800 70px Sofia', '#2B1206', 'right');
  tx(num(t.length), W / 2, 590, '900 400px Sofia', '#2B1206', 'center');
  const k = q => t.filter(z => tipoDe(z) === q).length, chu = k('chupito'), otros = pl(k('otra'), 'tinto o similar', 'tintos y demás');
  tx(`${pl(k('cerveza'), 'cerveza', 'cervezas')}, ${pl(k('cubata'), 'cubata', 'cubatas')}${chu ? `, ${otros} y ${pl(chu, 'chupito', 'chupitos')}` : ` y ${otros}`}`, W / 2, 690, `600 ${chu ? 36 : 42}px Figtree`, '#2B1206', 'center');
  tx(`${num(t.reduce((s, z) => s + z.cl, 0) / 100, 1)} litros y ${pl(secos(a).secos, 'día', 'días')} sin beber`, W / 2, 750, '600 42px Figtree', '#2B1206', 'center');
  x.fillStyle = '#FFFAEC'; x.beginPath(); x.roundRect(50, 820, W - 100, 480, 50); x.fill();
  const top = r.slice(0, 3);
  for (let i = 0; i < top.length; i++) {
    const s = dibuja(top[i].d).replace('<svg ', '<svg width="200" height="320" '), im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await im.decode();
    const cx = W / 2 + (i - (top.length - 1) / 2) * 320;
    x.drawImage(im, cx - 90, 845, 180, 288);
    const n = top[i].d.n.replace(/ \(.*/, ''); let z = 42; do x.font = `800 ${z}px Sofia`; while (x.measureText(n).width > 300 && --z > 20);
    tx(n, cx, 1190, x.font, '#2B1206', 'center'); tx(`${top[i].n}`, cx, 1262, '900 66px Sofia', '#C8102E', 'center');
  }
  return new Promise((si, no) => c.toBlob(b => b ? si(new File([b], `mi-${a}-en-cervezas.png`, { type: 'image/png' })) : no(new Error('sin imagen')), 'image/png'));
}
// Se prepara al abrir La cuenta: iOS exige compartir justo al pulsar
let lista = null;
async function compartir() {
  const clave = anioVisto + ':' + S.tragos.map(t => t.id).join();
  try { entregar(lista?.clave === clave ? await lista.p : await tarjeta(anioVisto)); }
  catch (e) { console.error(e); avisar('No he podido hacer la imagen. Prueba otra vez.'); }
}
function prepararTarjeta() { if (delAnio(anioVisto).length) { const p = tarjeta(anioVisto); p.catch(() => { lista = null; }); lista = { clave: anioVisto + ':' + S.tragos.map(t => t.id).join(), p }; } }

/* ---------- Navegación ---------- */
let vista = 'barra';
function ir(v) { vista = v; $$('.vista').forEach(m => { m.hidden = m.id !== v; }); $$('nav button').forEach(b => b.dataset.ir === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); $('#' + v).scrollTop = 0; pintar(); }
function pintar() { vestir(); pintarBarra(); if (vista === 'cuenta') { pintarCuenta(); if (!hoja) prepararTarjeta(); } if (vista === 'amigos') pintarAmigos(); if (vista === 'mapa') pintarMapa(); if (vista === 'medallas') pintarMedallas(); if (vista === 'juegos') pintarJuegos(); window.repasarTerraza?.(); }
$('nav').addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) { if (['amigos', 'cuenta', 'mapa', 'medallas'].includes(b.dataset.ir)) { anioVisto = anioDe(Date.now()); hoja = ''; abiertos = null; } ir(b.dataset.ir); } });
$('#agua').addEventListener('click', () => { const t = Date.now(); S.agua.push(t); if (!guardar()) return; pintar(); avisar(azar(['Agüita. Qué madurez.', 'Tu hígado manda un beso.', 'Hidratación nivel camello.']), () => { S.agua = S.agua.filter(x => x !== t); }); });
$('#siempre').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'abrir') { abrirCarta(); return; }
  if (b.dataset.pon) { const d = bebida(b.dataset.pon), g = elegido(d); apuntar(d, { ...g, m: conMezcla(d, g) ? S.mezcla[d.id] || d.m : '' }); }
  if (b.dataset.ficha) abrirFicha(b.dataset.ficha);
});
$('#buscar').addEventListener('input', () => { pintarCarta(); $('#lista').scrollTop = 0; });
$('#carta').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.filtro) { filtro = x.filtro; pintarCarta(); $('#lista').scrollTop = 0; }
  if (x.ficha) abrirFicha(x.ficha, x.tam);
  if (x.crear) { const n = $('#buscar').value.trim().slice(0, 40); if (!n) return; const p = { id: 'p-' + Date.now().toString(36), n, k: x.crear }; S.propias.push(p); guardar(); if (E) { if (E.length < MAX) E.push(p.id); $('#buscar').value = ''; pintarCarta(); $('#lista').scrollTop = 0; } else { pintarCarta(); abrirFicha(p.id); } }
  if (x.elige) { const i = E.indexOf(x.elige), y = $('#lista').scrollTop; if (i >= 0) E.splice(i, 1); else if (E.length < MAX) E.push(x.elige); pintarCarta(); $('#lista').scrollTop = y; if (i < 0 && !E.includes(x.elige)) $('#eleccion button').textContent = `Caben ${MAX}. Quita alguna antes`; }
  if ('listo' in x && E.length) { S.siempre = E; guardar(); pintar(); $('#carta').close(); }
});
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d && e.clientY < d.getBoundingClientRect().top || e.target.closest('.cerrar')) d.close(); }));
document.addEventListener('visibilitychange', () => { if (!document.hidden) { alDia(); pintar(); } });
addEventListener('storage', e => { if (e.key === CLAVE) { alDia(); pintar(); } });
$('.burbujas').innerHTML = Array.from({ length: 14 }, (_, i) => { const r = 4 + i * 5 % 9; return `<i style="left:${(i * 37 + 9) % 100}%;width:${r}px;height:${r}px;animation-duration:${5 + i * 3 % 7}s;animation-delay:-${i * 1.7 % 9}s"></i>`; }).join('');
$('#elegir').addEventListener('click', () => abrirCarta([...S.siempre]));

/* ---------- Bienvenida: elegir bebidas ---------- */
function bienvenida() {
  const h = $('#hola');
  h.innerHTML = `<div class="vacio">${dibuja(bebida('mahou-roja'), FORMATOS.jarra)}<h2>¡Hola! Esta es tu barra</h2><p>Elige lo que sueles beber y lo tendrás a un toque. Se puede cambiar cuando quieras.</p>${danado ? '<p>Los datos que había aquí estaban dañados. Los he apartado sin borrarlos.</p>' : ''}</div><div class="acciones" style="margin:0"><button class="boton" data-mias>Elegir mis bebidas</button><button class="boton flojo" data-tipicas>Empezar con las típicas</button></div>`;
  h.showModal();
}
function preguntarSitio() {
  if (S.donde !== null || PREVIA) return;
  $('#hola').innerHTML = `<div class="vacio"><svg viewBox="0 0 100 130" aria-hidden="true"><ellipse cx="50" cy="122" rx="20" ry="4" opacity=".15"/><path d="M50 120C30 88 12 70 12 46A38 38 0 0 1 88 46C88 70 70 88 50 120Z" fill="#C8102E"/><circle cx="50" cy="46" r="24" fill="#FFFAEC"/>${emblema('estrella', 50, 46, 16, '#C8102E')}</svg><h2>¿Detecto dónde bebes?</h2><p>Al apuntar una, guardo el sitio yo solo y luego lo ves en el mapa. ${P?.nube ? 'El sitio se guarda con tus apuntes, también en tu copia en la nube.' : 'El sitio se queda en este móvil, con tus apuntes.'} Al abrir un mapa, OpenStreetMap ve qué zona miras, pero no tus apuntes. Si dices que sí, el iPhone te pedirá permiso.</p></div><div class="acciones" style="margin:0"><button class="boton" data-si>Sí, detectar</button><button class="boton flojo" data-no>No, ya lo pongo a mano</button></div>`;
  $('#hola').showModal();
}
$('#hola').addEventListener('click', e => {
  const x = e.target.closest('button')?.dataset; if (!x) return;
  if ('mias' in x) { S.paso = 1; guardar(); $('#hola').close(); abrirCarta([]); }
  if ('tipicas' in x) $('#hola').close();
  if ('si' in x) { S.donde = true; $('#hola').close(); activarSitios().then(m => { avisar(m); if ($('#guia').open) pintarGuia(m); }); }
  if ('no' in x) $('#hola').close();
});
$('#hola').addEventListener('close', () => {
  if ($('#carta').open) return;
  if (S.paso < 1) { S.paso = 1; guardar(); preguntarSitio(); } else if (S.donde === null) { S.donde = false; guardar(); }
});
$('#carta').addEventListener('close', () => { const e = E; E = null; if (e) preguntarSitio(); });

function arrancar() {
  ir('barra'); if (S.paso < 1) bienvenida(); else { preguntarSitio(); if (danado) avisar('Había apuntes dañados. Los he apartado sin borrarlos.'); }
  navigator.storage?.persist?.().catch(() => {}); cargarFotos();
  if (PREVIA || !('serviceWorker' in navigator) || !isSecureContext) return;
  // Al llegar una versión nueva se recarga sola, salvo que haya algo abierto. Los apuntes no se tocan.
  const habia = !!navigator.serviceWorker.controller; let pendiente = false;
  const recargar = () => { if (pendiente && !$$('dialog').some(d => d.open)) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) { pendiente = true; recargar(); } });
  $$('dialog').forEach(d => d.addEventListener('close', () => setTimeout(recargar, 400)));
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
}
