'use strict';
// La competición entre amigos (herramientas/supabase-4-amigos.sql y supabase-5-competicion.sql). Apagada hasta que cada uno entra.
// Del móvil solo salen los totales de marca() y rato(): ni marcas, ni horas, ni sitios. Un dato nuevo aquí es un dato que ven los demás.
// Nunca se compite por beber más: el total se enseña en el cara a cara, pero no da puntos ni puesto.
let amigos = null, rival = '', hablando = null, relojAmigos = 0, notaAmigos = '', dicho = null;
const comparto = () => !PREVIA && !!P?.comparte && P.estado === 'dentro', compito = () => comparto() && P.ratos === true;
// Lo que ve la app anterior: las cifras de un año
function marca(a) {
  const t = delAnio(a), s = secos(a), k = q => t.filter(x => bebida(x.d).k === q).length;
  return { n: t.length, cl: Math.round(t.reduce((m, x) => m + x.cl, 0)), cerveza: k('cerveza'), cubata: k('cubata'), otra: k('otra'),
    distintas: ranking(t).length, secos: s.secos, racha: s.mejor, medallas: medallas(a).filter(x => x.ok).length };
}
function marcas() {
  const act = anioDe(Date.now()), r = {};
  for (let a = act; a > act - 5; a--) if (a === act || delAnio(a).length) r[a] = marca(a);
  return r;
}

/* ---------- Semanas, meses y años ---------- */
let tipo = 's', atras = 0, prueba = 'puntos';
const TIPOS_RATO = [['s', 'Semana'], ['m', 'Mes'], ['a', 'Año']], dosCifras = n => String(n).padStart(2, '0');
// ini y fin: el primer día y el último, por diaDe(). Solo se guardan la semana y el mes en curso y los anteriores
function periodo(q = tipo, n = atras) {
  const h = new Date(diaDe(Date.now())), a = h.getFullYear();
  if (q === 's') {
    const l = new Date(lunes(Date.now())); l.setDate(l.getDate() - 7 * n); const f = new Date(l); f.setDate(f.getDate() + 6);
    return { clave: `s${l.getFullYear()}-${dosCifras(l.getMonth() + 1)}-${dosCifras(l.getDate())}`, n: n ? 'La semana pasada' : 'Esta semana', ini: l.getTime(), fin: f.getTime() };
  }
  if (q === 'm') { const m = new Date(a, h.getMonth() - n, 1); return { clave: `m${m.getFullYear()}-${dosCifras(m.getMonth() + 1)}`, n: MESES[m.getMonth()], ini: m.getTime(), fin: new Date(m.getFullYear(), m.getMonth() + 1, 0).getTime() }; }
  return { clave: String(a - n), n: String(a - n), anio: a - n, ini: new Date(a - n, 0, 1).getTime(), fin: new Date(a - n, 11, 31).getTime() };
}
// Puntos de cada día ya acabado: sin alcohol 3, una o dos copas 2, tres o cuatro 1, más 0. Y uno más si se ha bebido agua.
// Hoy no puntúa hasta que acaba: así nadie sube por tomarse la primera
const puntosDia = (copas, agua) => (copas === 0 ? 3 : copas < 3 ? 2 : copas < 5 ? 1 : 0) + (agua ? 1 : 0);
function rato({ ini, fin }) {
  const hoy = diaDe(Date.now()), t = S.tragos.filter(x => { const d = diaDe(x.t); return d >= ini && d <= fin; }), copas = {}, r = { n: t.length, distintas: ranking(t).length, secos: 0, agua: 0, puntos: 0 };
  for (const x of t) if (moja(x)) copas[diaDe(x.t)] = (copas[diaDe(x.t)] || 0) + 1;
  const agua = new Set(S.agua.map(diaDe)), desde = Math.min(diaDe(S.desde), ...S.tragos.map(x => diaDe(x.t)));
  for (const d = new Date(Math.max(ini, desde)); d.getTime() <= Math.min(fin, hoy); d.setDate(d.getDate() + 1)) {
    const k = d.getTime(), a = agua.has(k); if (a) r.agua++;
    if (k < hoy) { if (!copas[k]) r.secos++; r.puntos += puntosDia(copas[k] || 0, a); }
  }
  return r;
}
function ratos() {
  const l = [periodo('s', 0), periodo('s', 1), periodo('m', 0), periodo('m', 1)], act = anioDe(Date.now());
  for (let n = 0; n < 5; n++) if (!n || delAnio(act - n).length) l.push(periodo('a', n));
  return Object.fromEntries(l.map(p => [p.clave, rato(p)]));
}

// Deja lo mío y trae lo de los demás. Sin pedirlo, solo habla si mis números han cambiado
function mandarNumeros(siempre = false) {
  if (!comparto()) return Promise.resolve();
  return hablando ||= (async () => {
    // Un móvil recién recuperado está vacío hasta que baja su copia: no debe publicar ceros
    if (conNube() && (subiendo || leerNube().falta || !leerNube().rev)) { await (subiendo || sincronizar()); if (!leerNube().rev) { notaAmigos = SIN_RED; return; } }
    // Quien compartía de antes y aún no ha entrado en la competición sigue enviando solo sus años
    const secreto = P.secreto, m = compito() ? { marcas: marcas(), periodos: ratos() } : { marcas: marcas() }, j = JSON.stringify(m);
    if (!siempre && j === P.enviado) return;
    const { r, mal } = await pedirle(m.periodos ? 'competir' : 'amigos', { secreto, ...m });
    if (P.secreto !== secreto || !comparto()) return;
    if (Array.isArray(r)) { amigos = r; notaAmigos = ''; sellar({ enviado: j }); }
    else if (mal === 'apagado') { amigos = null; sellar({ comparte: false, ratos: false }); } // lo ha apagado desde otro móvil
    else notaAmigos = SIN_RED;
  })().finally(() => { hablando = null; repintarAmigos(); });
}
const repintarAmigos = () => { if (vista === 'amigos') { const m = $('#amigos'), y = m.scrollTop; pintarAmigos(); m.scrollTop = y; } };
const trasGuardarNube = trasGuardar;
trasGuardar = () => { trasGuardarNube(); if (comparto()) { clearTimeout(relojAmigos); relojAmigos = setTimeout(mandarNumeros, 4000); } };

/* ---------- Los personajes ---------- */
const nombreDe = q => esc(String(q.nombre)), idDe = q => String(q.id);
const PIELES = ['#F9B71C', '#F58A6B', '#7CC6A4', '#7FB7E6', '#EE9BBE', '#C3A2E3', '#F2D06B'], TRAZO = '#2B1206';
// Cada nombre da siempre el mismo personaje: vaso, color y complemento
const numeroDe = s => [...s].reduce((a, x) => (a * 31 + x.codePointAt(0)) >>> 0, 7);
const CUERPOS = [
  { y: 30, d: 'M22 34H78L72 98Q71 104 65 104H35Q29 104 28 98Z', mas: '<g class="espumita" fill="#FFFAEC"><circle cx="30" cy="32" r="10"/><circle cx="44" cy="27" r="12"/><circle cx="59" cy="28" r="11"/><circle cx="71" cy="33" r="9"/></g>' },
  { y: 12, d: 'M42 14H58V32Q76 40 76 56V98Q76 104 70 104H30Q24 104 24 98V56Q24 40 42 32Z', mas: '<rect x="39" y="8" width="22" height="9" rx="3" fill="#FFFAEC"/>' },
  { y: 28, d: 'M30 30H70Q76 30 76 37V97Q76 104 69 104H31Q24 104 24 97V37Q24 30 30 30Z', mas: '<rect x="28" y="24" width="44" height="9" rx="4" fill="#D9DEE2"/>' }];
// gesto: 'gana', 'bien' o 'duerme' (aún no ha pasado por la app en ese periodo)
function personaje(q, gesto = 'bien') {
  const s = String(q.nombre), h = numeroDe(s), c = CUERPOS[h % 3], piel = PIELES[(h >>> 3) % PIELES.length], extra = (h >>> 7) % 5, i = (s.match(/[\p{L}\p{N}]/u)?.[0] || '?').toUpperCase();
  const raya = `fill="none" stroke="${TRAZO}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`, dormido = gesto === 'duerme', gana = gesto === 'gana';
  const ojos = dormido ? `<path d="M34 60q6 5 12 0M54 60q6 5 12 0" ${raya}/>`
    : extra === 1 ? `<path d="M30 54H70" ${raya}/><path d="M31 54h17v6q0 7-8 7t-9-7zM52 54h17v6q0 7-8 7t-9-7z" fill="${TRAZO}"/>`
    : `<g class="ojos"><circle cx="40" cy="60" r="8" fill="#fff"/><circle cx="60" cy="60" r="8" fill="#fff"/><circle cx="41" cy="61" r="3.600" fill="${TRAZO}"/><circle cx="59" cy="61" r="3.600" fill="${TRAZO}"/></g>`;
  const boca = dormido ? `<circle cx="50" cy="76" r="4" fill="${TRAZO}"/>` : gana ? `<path d="M38 73H62Q60 86 50 86T38 73Z" fill="${TRAZO}"/><path d="M45 83q5-5 10 0q-5 4-10 0" fill="#F06C4F"/>` : `<path d="M41 75Q50 83 59 75" ${raya}/>`;
  const lleva = extra === 2 ? `<path d="M50 72q-6-6-15 1q8 3 15 0q7 3 15 0q-9-7-15-1" fill="${TRAZO}"/>` : extra === 3 ? `<path d="M50 ${c.y - 2}q-20 0-22 13h44q-2-13-22-13" fill="#C8102E"/><path d="M68 ${c.y + 11}h16" ${raya} style="stroke:#C8102E;stroke-width:6"/>` : extra === 4 ? '<path d="M50 104l-13-7v14zM50 104l13-7v14z" fill="#C8102E"/>' : '';
  return `<svg class="muneco-a ${gesto}" viewBox="0 -24 100 146" aria-hidden="true"><g class="patas"><path d="M40 102V116H33M60 102V116H67" ${raya}/><path d="${gana ? 'M25 72Q6 62 8 42M75 72Q94 62 92 42' : 'M25 70Q12 76 14 90M75 70Q88 76 86 90'}" ${raya}/></g><path d="${c.d}" fill="${piel}"/>${c.mas}${ojos}${boca}<text x="50" y="100" text-anchor="middle" font-size="13" font-weight="800" fill="${TRAZO}" font-family="Sofia,sans-serif">${esc(i)}</text>${lleva}${gana ? `<text x="50" y="${c.y - (extra === 3 ? 4 : 6)}" text-anchor="middle" font-size="26">👑</text>` : ''}${dormido ? `<text x="78" y="${c.y + 2}" font-size="18">💤</text>` : ''}</svg>`;
}

/* ---------- Las pruebas ---------- */
// en: en qué periodos se juega. El paladar no va por semanas, para que nadie corra a probarlo todo en siete días
const PRUEBAS = [
  { id: 'puntos', e: '😇', n: 'Con cabeza', en: 'sma', u: ['punto', 'puntos'], que: 'Gana quien mejor se cuida, no quien más bebe.' },
  { id: 'secos', e: '🌵', n: 'Secano', en: 'sma', u: ['día', 'días'], que: 'Días enteros sin alcohol.' },
  { id: 'agua', e: '🐪', n: 'Camello', en: 'sma', u: ['día', 'días'], que: 'Días en los que ha caído algún vaso de agua.' },
  { id: 'distintas', e: '👅', n: 'Paladar', en: 'ma', u: ['bebida', 'bebidas'], que: 'Bebidas distintas. Las 0,0 también cuentan.' },
  { id: 'medallas', e: '🏅', n: 'Medallas', en: 'a', u: ['medalla', 'medallas'], que: 'Las de su vitrina de este año.' }];
const pruebasDe = () => PRUEBAS.filter(x => x.en.includes(tipo));
// Los números de alguien en el periodo que se mira. null: no ha pasado por la app desde que empezó
function datosDe(q, p = periodo()) {
  if (q.yo) return { ...(p.anio && marca(p.anio)), ...rato(p) };
  const r = q.ratos?.[p.clave], a = p.anio && q.anios?.[p.anio]; return r || a ? { ...a, ...r } : null;
}
const cifra = (o, k) => o && Number.isFinite(Number(o[k] ?? NaN)) ? Math.max(0, Number(o[k])) : null;
// De mayor a menor, los empates con el mismo puesto y al final quien duerme
function tablaDe(p = periodo(), k = prueba) {
  const l = (amigos || []).map(q => ({ q, v: cifra(datosDe(q, p), k) })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1) || String(a.q.nombre).localeCompare(b.q.nombre, 'es'));
  l.forEach((x, i) => { x.puesto = i && x.v === l[i - 1].v ? l[i - 1].puesto : i + 1; }); return l;
}
const FRASES = {
  gana: ['Cuando quieras te firmo un posavasos.', 'Esto es talento y agua del grifo.', 'Disimulo, pero llevo la cuenta.', 'La corona pesa, pero pega con todo.'],
  medio: ['Voy a mi ritmo, como el hielo.', 'Estoy calentando. Desde enero.', 'A falta de puntos, simpatía.', 'Guardo fuerzas para el sprint.'],
  cola: ['El farolillo rojo también alumbra.', 'Alguien tenía que sujetar la puerta.', 'En tapas voy en cabeza.', 'Remonto en cuanto encuentre las zapatillas.'],
  duerme: ['Zzz… Aún no he abierto la app.', 'Cinco minutitos más…'],
  secos: ['Mi copa cría telarañas y yo, encantado de la vida.', 'Pido agua y me ponen la mejor mesa.'], agua: ['He bebido tanta agua que hago olas.', 'Si salto, sueno.'],
  distintas: ['Yo no repito ni en las bodas.', 'Me sé la carta de memoria.'], medallas: ['Hago ruido al andar, son las medallas.'], puntos: ['Una, un agua y a casa. Infalible.', 'Mi hígado me ha dado un abrazo.'],
};
function queDice({ q, v, puesto }, l) {
  if (v === null) return azar(FRASES.duerme);
  if (v > 0 && puesto === 1) return azar([...FRASES.gana, ...FRASES[prueba]]);
  return azar(puesto > 2 && v === l.filter(x => x.v !== null).at(-1).v ? FRASES.cola : FRASES.medio);
}

/* ---------- Pantallas ---------- */
const FLECHA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>';
function mandos() {
  const p = periodo(), mas = tipo === 'a' ? 4 : 1;
  return `<div class="ratos" role="group" aria-label="Periodo">${TIPOS_RATO.map(([k, n]) => `<button data-tipo="${k}" aria-pressed="${k === tipo}">${n}</button>`).join('')}</div>
  <div class="anios cual"><button data-atras="1" ${atras >= mas ? 'disabled' : ''} aria-label="Anterior">‹</button><span>${p.n}</span><button data-atras="-1" ${atras ? '' : 'disabled'} aria-label="Siguiente">›</button></div>`;
}
function pintarAmigos() {
  const m = $('#amigos'), cab = '<div class="cab"><h2>Amigos</h2></div>';
  if (!compito()) {
    const ya = comparto(), coro = ['Marta', 'Nacho', 'Lucía'].map((nombre, i) => personaje({ nombre }, i === 1 ? 'gana' : 'bien')).join('');
    m.innerHTML = cab + `<div class="vacio coro">${coro}<h2>${ya ? 'Ahora es una competición' : '¿Quién bebe con más cabeza?'}</h2><p>Podios de la semana, del mes y del año con tus amigos. Aquí no gana quien más bebe.</p></div>
    <button class="boton" data-comparte="si">Entrar en la competición</button><p id="nota-amigos" role="status">${notaAmigos}</p>
    <p class="pista">${ya ? 'Hasta ahora compartías tus cifras de cada año. Si entras, también verán los totales de tu semana y de tu mes: ' : 'Quienes compiten verán tu nombre y tus totales de la semana, del mes y del año: '}cuántas apuntas, bebidas distintas, días sin beber, días con agua y puntos. Del año, también litros, cervezas, cubatas y tintos, la mejor racha y medallas. Nunca las marcas, las horas, los sitios ni las fotos. Si lo dejas, se borran.</p>${ya ? '<button class="enlace otro" data-comparte="no">Dejar de compartir</button>' : ''}`;
    return;
  }
  const r = rival && amigos?.find(x => idDe(x) === rival && !x.yo); if (r) return pintarCara(r);
  rival = ''; if (!pruebasDe().some(x => x.id === prueba)) prueba = 'puntos';
  const x = PRUEBAS.find(y => y.id === prueba), l = tablaDe(), yo = l.find(y => y.q.yo), tu = y => y.q.yo ? 'Tú' : nombreDe(y.q);
  const arriba = l.filter(y => y.v > 0).slice(0, 3), resto = l.filter(y => !arriba.includes(y)), vivos = l.filter(y => y.v !== null).length;
  const boton = (y, clase, dentro, gesto) => `<button class="${clase}" data-amigo="${esc(idDe(y.q))}" aria-label="${y.v === null ? `${tu(y)}, sin estrenar` : `${y.puesto}.º, ${tu(y)}, ${pl(y.v, ...x.u)}`}">${personaje(y.q, gesto)}<b>${tu(y)}</b>${dentro}</button>`;
  const antes = !atras && prueba === 'puntos' && tipo !== 'a' ? tablaDe(periodo(tipo, 1)).filter(y => y.v > 0 && y.puesto === 1) : [];
  const voy = !amigos ? '' : !arriba.length ? (prueba === 'puntos' && !atras ? 'Todos a cero. Los puntos salen al acabar el día.' : 'Todos a cero. Esto se arregla.') : !yo?.v ? 'Aún no has puntuado. Queda partido.'
    : `${atras ? 'Quedaste' : 'Vas'} ${yo.puesto}.º de ${vivos}${yo.puesto === 1 && vivos > 1 ? '. Que no se te suba.' : ''}`;
  m.innerHTML = cab + mandos() + `<div class="fila pruebas">${pruebasDe().map(y => `<button class="prueba" data-prueba="${y.id}" aria-pressed="${y.id === prueba}"><i aria-hidden="true">${y.e}</i>${y.n}</button>`).join('')}</div><p class="que-es">${x.que}</p>`
    + (arriba.length ? `<div class="podio">${arriba.map((y, i) => boton(y, `p${i + 1} h${y.puesto}`, `<span><strong>${num(y.v)}</strong><em>${y.puesto}.º</em></span>`, y.puesto === 1 ? 'gana' : 'bien')).join('')}</div>` : '')
    + (amigos ? `<div class="voy" role="status">${dicho ? `<p><b>${dicho.quien}</b>«${dicho.frase}»</p>${dicho.id ? `<button class="ficha-op" data-reto="${esc(dicho.id)}">Cara a cara</button>` : ''}` : `<p>${voy}</p>`}</div>` : '')
    + (resto.length ? `<div class="barra-a">${resto.map(y => boton(y, 'banqueta', `<small>${y.v === null ? 'Sin estrenar' : `${y.puesto}.º · ${num(y.v)}`}</small>`, y.v === null ? 'duerme' : 'bien')).join('')}</div>` : '')
    + (antes.length ? `<p class="corona">👑 ${tipo === 's' ? 'La semana pasada' : `En ${periodo('m', 1).n}`} ${antes.length > 1 ? 'ganaron' : antes[0].q.yo ? 'ganaste' : 'ganó'} ${antes.length > 1 ? antes.map(tu).join(', ').replace(/, ([^,]*)$/, ' y $1') : antes[0].q.yo ? 'tú' : tu(antes[0])}.</p>` : '')
    + (amigos && l.length < 2 ? '<p class="nada">De momento juegas en solitario. Invita a alguien, que así no tiene mérito.</p>' : '')
    + `<p id="nota-amigos" role="status">${notaAmigos || (amigos ? '' : 'Mirando quién ha venido…')}</p>
    <details class="reglas" ${pintarAmigos.reglas ? 'open' : ''}><summary><b>Cómo se puntúa</b></summary><p>Cada día acabado suma:</p><ul><li><b>3</b>sin alcohol</li><li><b>2</b>con una o dos</li><li><b>1</b>con tres o cuatro</li><li><b>0</b>con cinco o más</li><li><b>+1</b>si bebes agua</li></ul><p>Las 0,0 no cuentan como alcohol. Hoy no puntúa hasta que acaba. Y vale fiarse: aquí nadie mira el tique.</p></details>
    <div class="acciones"><button class="boton flojo" data-invita>Invitar a alguien</button><button class="enlace" data-comparte="no">Dejar de compartir</button></div>`;
}
// Tú contra otro, prueba a prueba
function pintarCara(q) {
  const yo = amigos.find(x => x.yo) || { yo: true, nombre: P.nombre || 'Tú' }, a = datosDe(yo), b = datosDe(q); let mias = 0, suyas = 0;
  const filas = b ? pruebasDe().map(x => {
    const m = cifra(a, x.id) ?? 0, s = cifra(b, x.id) ?? 0, t = m + s; if (m > s) mias++; if (s > m) suyas++;
    return `<div class="tira"><strong class="${m > s ? 'si' : ''}">${num(m)}</strong><p>${x.e} ${x.n}</p><strong class="${s > m ? 'si' : ''}">${num(s)}</strong><i aria-hidden="true"><b style="width:${t ? 100 * m / t : 50}%"></b></i></div>`;
  }).join('') : '';
  const fin = !b ? `${nombreDe(q)} aún no ha pasado por aquí. Dale un toque.` : mias === suyas ? `Empate a ${mias}. A compartir tapa.` : mias > suyas ? `Ganas ${mias} a ${suyas}. Invita a un agua.` : `${nombreDe(q)} gana ${suyas} a ${mias}. Pide revancha.`;
  const litros = (cifra(b, 'cl') || 0) / 100, caja = (k, uno, varios) => { const n = cifra(b, k) || 0; return `<div><b>${num(n)}</b><span>${n === 1 ? uno : varios}</span></div>`; };
  $('#amigos').innerHTML = `<div class="cab"><button class="atras" data-lista aria-label="Volver a Amigos">${FLECHA}</button><h2>Cara a cara</h2></div>${mandos()}
  <div class="ring"><div>${personaje(yo, b && mias > suyas ? 'gana' : 'bien')}<b>Tú</b></div><em>VS</em><div>${personaje(q, !b ? 'duerme' : suyas > mias ? 'gana' : 'bien')}<b>${nombreDe(q)}</b></div></div>
  <div class="voy" role="status"><p>${fin}</p></div>${filas}`
  + (b ? `<p class="que-es">Apuntadas: tú ${num(cifra(a, 'n') || 0)}, ${nombreDe(q)} ${num(cifra(b, 'n') || 0)}. Esto no puntúa.</p>` : '')
  + (b && tipo === 'a' && cifra(b, 'cl') !== null ? `<h3>Su año</h3><div class="litros cifras"><div><strong>${num(litros, litros < 100 ? 1 : 0)}</strong><span>litros</span></div>${caja('cerveza', 'cerveza', 'cervezas')}${caja('cubata', 'cubata', 'cubatas')}${caja('otra', 'tintos y más', 'tintos y más')}</div><p class="que-es">Mejor racha sin beber: ${pl(cifra(b, 'racha') || 0, 'día', 'días')}.</p>` : '');
}
async function compartirNumeros(si, b) {
  b.disabled = true; $('#nota-amigos').textContent = 'Un momento…';
  await hablando; // que lo que esté en marcha no llegue después de apagarlo
  const { r, mal } = await pedirle(si ? 'entrar_competicion' : 'compartir', { secreto: P.secreto, ...(!si && { si }) });
  notaAmigos = r ? '' : mal === 'permiso' ? 'Podrás entrar cuando te dejen pasar.' : SIN_RED;
  if (r) { amigos = null; dicho = null; sellar({ enviado: '' }); apuntarEstado(r); }
  repintarAmigos(); if (r && si) mandarNumeros(true);
}
$('#amigos').addEventListener('click', e => {
  const b = e.target.closest('button'), x = b?.dataset; if (!x) return;
  const volver = s => { repintarAmigos(); $$('#amigos ' + s)[0]?.focus({ preventScroll: true }); };
  if (x.tipo) { tipo = x.tipo; atras = 0; dicho = null; volver(`[data-tipo=${x.tipo}]`); }
  if (x.atras) { atras += +x.atras; dicho = null; volver(`[data-atras="${x.atras}"]`); }
  if (x.prueba) { prueba = x.prueba; dicho = null; const f = $('#amigos .pruebas').scrollLeft; volver(`[data-prueba=${x.prueba}]`); $('#amigos .pruebas').scrollLeft = f; }
  if (x.amigo) {
    const l = tablaDe(), y = l.find(z => idDe(z.q) === x.amigo);
    dicho = y.q.yo ? { quien: 'Tú', frase: azar(['Qué buena cara llevas.', 'El espejo no miente.', 'Vienes a ganar, se te nota.']) } : { quien: nombreDe(y.q), frase: queDice(y, l), id: x.amigo };
    repintarAmigos(); const n = $$('#amigos [data-amigo]').find(z => z.dataset.amigo === x.amigo); n.classList.add('salta'); n.focus({ preventScroll: true }); $('#amigos .voy').scrollIntoView({ block: 'nearest' });
  }
  if (x.reto) { rival = x.reto; pintarAmigos(); $('#amigos').scrollTop = 0; $('#amigos .atras').focus({ preventScroll: true }); }
  if ('lista' in x) { rival = ''; pintarAmigos(); $('#amigos [data-reto]')?.focus(); }
  if ('invita' in x) pasarApp(m => { $('#nota-amigos').textContent = m; });
  if (x.comparte) compartirNumeros(x.comparte === 'si', b);
});
$('#amigos').addEventListener('toggle', e => { if (e.target.matches('.reglas')) pintarAmigos.reglas = e.target.open; }, true);
// Al tocar la pestaña se piden los números de los demás. El ir() de app.js ya la ha abierto
$('nav').addEventListener('click', e => { if (e.target.closest('[data-ir=amigos]')) { rival = ''; dicho = null; atras = 0; notaAmigos = ''; pintarAmigos(); mandarNumeros(true); } });
if (PREVIA) $('nav [data-ir=amigos]').hidden = true;
