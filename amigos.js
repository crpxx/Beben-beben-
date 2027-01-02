'use strict';
// El ranking de amigos (herramientas/supabase-4-amigos.sql, supabase-5-competicion.sql, supabase-6-tipos.sql, supabase-8-chupitos.sql y supabase-10-personajes.sql). Apagada hasta que cada uno entra.
// Del móvil solo salen los totales de marca() y rato(): ni marcas, ni horas, ni sitios. Un dato nuevo aquí es un dato que ven los demás. Aparte va el personaje de cada uno (munecos.js).
// Solo por consumiciones apuntadas, 0,0 incluidas: en total y por cervezas, tintos y más, cubatas y chupitos (decisión de pepe). Las frases no deben animar a beber más para subir.
let amigos = null, rival = '', hablando = null, relojAmigos = 0, notaAmigos = '', dicho = null, bailan = '', relojBaile = 0;
const comparto = () => !PREVIA && !!P?.comparte && P.estado === 'dentro', compito = () => comparto() && P.ratos === true;
// Lo que ve la app anterior: las cifras de un año
function marca(a) {
  const t = delAnio(a), s = secos(a), k = q => t.filter(x => tipoDe(x) === q).length;
  return { n: t.length, cl: Math.round(t.reduce((m, x) => m + x.cl, 0)), cerveza: k('cerveza'), cubata: k('cubata'), otra: k('otra'),
    distintas: ranking(t).length, secos: s.secos, racha: s.mejor, medallas: medallas(a).filter(x => x.ok).length };
}
function marcas() {
  const act = anioDe(Date.now()), r = {};
  for (let a = act; a > act - 5; a--) if (a === act || delAnio(a).length) r[a] = marca(a);
  return r;
}

/* ---------- Semanas, meses y años ---------- */
let tipo = 's', atras = 0;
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
function rato({ ini, fin }) {
  const r = { n: 0, cerveza: 0, cubata: 0, otra: 0, chupito: 0 };
  for (const x of S.tragos) { const d = diaDe(x.t); if (d >= ini && d <= fin) { r.n++; r[tipoDe(x)]++; } }
  return r;
}
function ratos() {
  const l = [periodo('s', 0), periodo('s', 1), periodo('m', 0), periodo('m', 1)], act = anioDe(Date.now());
  for (let n = 0; n < 5; n++) if (!n || delAnio(act - n).length) l.push(periodo('a', n));
  return Object.fromEntries(l.map(p => [p.clave, { ...rato(p), distintas: 0, secos: 0, agua: 0, puntos: 0 }])); // la tabla de Supabase tiene más columnas, que ya no se usan
}

// Deja lo mío y trae lo de los demás. Sin pedirlo, solo habla si mis números han cambiado
function mandarNumeros(siempre = false) {
  if (!comparto()) return Promise.resolve();
  return hablando ||= (async () => {
    // Un móvil recién recuperado está vacío hasta que baja su copia: no debe publicar ceros
    if (conNube() && (subiendo || leerNube().falta || !leerNube().rev)) { await (subiendo || sincronizar()); if (!leerNube().rev) { notaAmigos = SIN_RED; return; } }
    // Quien compartía de antes y aún no ha entrado en la competición sigue enviando solo sus años
    const secreto = P.secreto, m = compito() ? { marcas: marcas(), periodos: ratos() } : { marcas: marcas() }, j = JSON.stringify(m);
    if (!siempre && j === P.enviado && !(m.periodos && P.caraSinMandar)) return;
    // Los personajes van por su lado: si fallan, cada uno sale con el de su nombre y el ranking sigue
    const mia = P.caraSinMandar ? P.cara : null;
    const [{ r, mal }, caras] = await Promise.all([pedirle(m.periodos ? 'competir' : 'amigos', { secreto, ...m }), m.periodos ? pedirle('personajes', { secreto, cara: mia }) : {}, m.periodos && traerGrupos()]);
    if (P.secreto !== secreto || !comparto()) return;
    if (Array.isArray(r)) {
      const c = caras.r && typeof caras.r === 'object' ? caras.r : null, yo = r.find(q => q.yo);
      for (const q of r) q.cara = c ? c[q.id] : amigos?.find(z => z.id === q.id)?.cara;
      if (c && mia && P.cara === mia) sellar({ caraSinMandar: false });
      if (c && yo?.cara && !P.caraSinMandar) sellar({ cara: yo.cara }); // cambiado desde otro móvil
      amigos = r; notaAmigos = ''; sellar({ enviado: j });
    }
    else if (mal === 'apagado') { amigos = null; sellar({ comparte: false, ratos: false, caraSinMandar: !!P.cara }); } // lo ha apagado desde otro móvil
    else notaAmigos = SIN_RED;
  })().finally(() => { hablando = null; repintarAmigos(); });
}
const repintarAmigos = () => { if (vista === 'amigos') { const m = $('#amigos'), y = m.scrollTop; pintarAmigos(); m.scrollTop = y; } };
const trasGuardarNube = trasGuardar;
trasGuardar = () => { trasGuardarNube(); if (comparto()) { clearTimeout(relojAmigos); relojAmigos = setTimeout(mandarNumeros, 4000); } };

const nombreDe = q => esc(String(q.nombre)), idDe = q => String(q.id);

/* ---------- El ranking ---------- */
// Un podio para el total y otro para cada tipo: clave, emoji, pestaña, qué cuenta, uno y varios
const PODIOS = [['n', '🍻', 'Total', 'Todo lo apuntado. Las 0,0 también cuentan.', 'consumición', 'consumiciones'], ['cerveza', '🍺', 'Cervezas', 'Solo cervezas. Las 0,0 también cuentan.', 'cerveza', 'cervezas'],
  ['otra', '🍷', 'Tintos y más', 'Tintos, vermuts y todo lo que no es cerveza, cubata, cóctel ni chupito.', 'de tintos y más', 'de tintos y más'], ['cubata', '🍹', 'Cubatas', 'Cubatas y cócteles.', 'cubata', 'cubatas'], ['chupito', '🥃', 'Chupitos', 'De lo que sea, también de ron o de ginebra.', 'chupito', 'chupitos']];
let cual = 'n';
// Los números de alguien en el periodo que se mira. null: no ha pasado por la app desde que empezó
function datosDe(q, p = periodo()) {
  if (q.yo) return { ...(p.anio && marca(p.anio)), ...rato(p) };
  const r = q.ratos?.[p.clave], a = p.anio && q.anios?.[p.anio]; return r || a ? { ...a, ...r } : null;
}
const cifra = (o, k) => o && Number.isFinite(Number(o[k] ?? NaN)) ? Math.max(0, Number(o[k])) : null;
// De mayor a menor, los empates con el mismo puesto y al final quien duerme
function tablaDe(p = periodo()) {
  const l = enGrupo(amigos || []).map(q => ({ q, v: cifra(datosDe(q, p), cual) })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1) || String(a.q.nombre).localeCompare(b.q.nombre, 'es'));
  l.forEach((x, i) => { x.puesto = i && x.v === l[i - 1].v ? l[i - 1].puesto : i + 1; }); return l;
}
const FRASES = {
  primero: ['La siguiente, de agua. Invito yo.', 'Voy en cabeza. Mañana, descanso.', 'Esto no se lo enseñéis a mi médico.', 'La corona pesa. Me siento un rato.'],
  medio: ['Voy a mi ritmo, como el hielo.', 'Ni frío ni calor. En la barra se está bien.', 'Yo he venido por las aceitunas.', 'Aquí en medio se ve todo mejor.'],
  ultimo: ['El último, y con la cabeza despejada.', 'Mi hígado me manda postales.', 'En tapas voy en cabeza.', 'Alguien tenía que guardar la mesa.'],
  cero: ['A cero y tan feliz.', 'Mi copa cría telarañas.'],
  duerme: ['Zzz… Aún no he abierto la app.', 'Cinco minutitos más…'],
};
const queDice = ({ q, v, puesto }, l) => v === null && datosDe(q) ? 'Tengo que actualizar la app.' : azar(FRASES[v === null ? 'duerme' : !v ? 'cero' : puesto === 1 ? 'primero' : v === l.filter(x => x.v !== null).at(-1).v ? 'ultimo' : 'medio']);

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
    m.innerHTML = cab + filaChat() + `<div class="vacio coro">${coro}<h2>${ya ? 'Ahora hay semanas y meses' : '¿Cómo va la peña?'}</h2><p>El ranking de tus amigos: cuántas lleváis esta semana, este mes y este año, en total y por tipo de bebida.</p></div>
    <button class="boton" data-comparte="si">Entrar en el ranking</button><p id="nota-amigos" role="status">${notaAmigos}</p>
    <p class="pista">${ya ? 'Hasta ahora compartías tus cifras de cada año. Si entras, también verán cuántas cervezas, cubatas, tintos y chupitos apuntas en la semana y en el mes.' : 'Quienes están en el ranking verán tu nombre y cuántas cervezas, cubatas, tintos y chupitos apuntas en la semana, en el mes y en el año. Del año, también litros, bebidas distintas, días sin beber, mejor racha y medallas. Y tu personaje, que puedes cambiar.'} Nunca las marcas, las horas, los sitios ni las fotos. Si lo dejas, se borran.</p>${ya ? '<button class="enlace otro" data-comparte="no">Dejar de compartir</button>' : ''}`;
    return;
  }
  const r = rival && amigos?.find(x => idDe(x) === rival && !x.yo); if (r) return pintarCara(r);
  rival = '';
  const l = tablaDe(), yo = l.find(y => y.q.yo), tu = y => y.q.yo ? 'Tú' : nombreDe(y.q);
  const arriba = l.filter(y => y.v > 0).slice(0, 3), resto = l.filter(y => !arriba.includes(y)), vivos = l.filter(y => y.v !== null).length;
  const boton = (y, clase, dentro, gesto) => `<button class="${clase}${y.q.yo ? ' soy' : ''}" data-amigo="${esc(idDe(y.q))}" data-gesto="${gesto}" aria-label="${y.v === null ? `${tu(y)}, ${datosDe(y.q) ? 'sin datos' : 'sin estrenar'}` : `${y.puesto}.º, ${tu(y)}, ${pl(y.v, ...PODIOS.find(x => x[0] === cual).slice(4))}`}">${personaje(y.q, gesto, gesto === 'gana' || idDe(y.q) === bailan)}<b>${tu(y)}</b>${dentro}</button>`;
  const antes = !atras && tipo !== 'a' ? tablaDe(periodo(tipo, 1)).filter(y => y.v > 0 && y.puesto === 1) : [];
  const voy = !amigos ? '' : !arriba.length ? 'Todos a cero. Qué paz.' : !yo?.v ? 'Tú, a cero. Tan a gusto.'
    : `${atras ? 'Quedaste' : 'Vas'} ${yo.puesto}.º de ${vivos}${yo.puesto === 1 && vivos > 1 && !atras ? '. Un agüita entre medias.' : ''}`;
  const corrido = $('#amigos .grupos')?.scrollLeft || 0;
  m.innerHTML = '<div class="cab"><h2>Amigos</h2><button class="ficha-op" data-espejo>Mi personaje</button></div>' + filaChat() + filaGrupos() + mandos() + `<div class="cuales" role="group" aria-label="Podio">${PODIOS.map(([k, e, n]) => `<button data-cual="${k}" aria-pressed="${k === cual}"><i aria-hidden="true">${e}</i>${n}</button>`).join('')}</div>`
    + (arriba.length ? `<div class="podio">${arriba.map((y, i) => boton(y, `p${i + 1} h${y.puesto}`, `<span><strong>${num(y.v)}</strong><em>${y.puesto}.º</em></span>`, y.puesto === 1 ? 'gana' : 'bien')).join('')}</div>` : '')
    + (amigos ? `<div class="voy" role="status">${dicho ? `<p><b>${dicho.quien}</b>«${dicho.frase}»</p>${dicho.id ? `<button class="ficha-op" data-reto="${esc(dicho.id)}">Cara a cara</button>` : '<button class="ficha-op" data-espejo>Cambiarme</button>'}` : `<p>${voy}</p>`}</div>` : '')
    + `<p class="que-es">${PODIOS.find(x => x[0] === cual)[3]}</p>`
    + (resto.length ? `<div class="barra-a">${resto.map(y => boton(y, 'banqueta', `<small>${y.v === null ? datosDe(y.q) ? 'Sin datos' : 'Sin estrenar' : `${y.puesto}.º · ${num(y.v)}`}</small>`, datosDe(y.q) ? 'bien' : 'duerme')).join('')}</div>` : '')
    + (antes.length ? `<p class="corona">👑 ${tipo === 's' ? 'La semana pasada' : `En ${periodo('m', 1).n}`} ${antes.length > 1 ? 'llevaron la corona' : antes[0].q.yo ? 'llevaste la corona' : 'llevó la corona'}${cual === 'n' ? '' : ` de ${PODIOS.find(x => x[0] === cual)[2].toLowerCase()}`} ${antes.map(z => z.q.yo ? 'tú' : tu(z)).join(', ').replace(/, ([^,]*)$/, ' y $1')}.</p>` : '')
    + (amigos && l.length < 2 ? `<p class="nada">${grupoDe() ? 'En este grupo aún no hay nadie más en el ranking.' : 'De momento juegas en solitario. Invita a alguien, que así no tiene mérito.'}</p>` : '')
    + `<p id="nota-amigos" role="status">${notaAmigos || (amigos ? '' : 'Mirando quién ha venido…')}</p>
    <div class="acciones"><button class="boton flojo" data-invita>Invitar a alguien</button><button class="enlace" data-comparte="no">Dejar de compartir</button></div>`;
  if (corrido) $('#amigos .grupos').scrollLeft = corrido;
}
// Tú y otra persona, lado a lado, con el reparto. Del año se enseña algo más
function pintarCara(q) {
  const yo = amigos.find(x => x.yo) || { yo: true, nombre: P.nombre || 'Tú' }, a = datosDe(yo), b = datosDe(q), m = cifra(a, 'n') ?? 0, s = cifra(b, 'n') ?? 0;
  const tira = (k, e, n) => { const x = cifra(a, k) ?? 0, y = cifra(b, k) ?? 0; return `<div class="tira"><strong class="${x > y ? 'si' : ''}">${num(x)}</strong><p>${e} ${n}</p><strong class="${y > x ? 'si' : ''}">${num(y)}</strong><i aria-hidden="true"><b style="width:${x + y ? 100 * x / (x + y) : 0}%"></b></i></div>`; };
  const fin = !b ? `${nombreDe(q)} aún no ha pasado por aquí. Dale un toque.` : m === s ? `Empate a ${num(m)}. A compartir tapa.` : m > s ? `Llevas ${num(m - s)} más que ${nombreDe(q)}. Te toca pedir agua.` : `${nombreDe(q)} lleva ${num(s - m)} más que tú. Que pida agua.`;
  const litros = (cifra(b, 'cl') || 0) / 100;
  $('#amigos').innerHTML = `<div class="cab"><button class="atras" data-lista aria-label="Volver a Amigos">${FLECHA}</button><h2>Cara a cara</h2></div>${mandos()}
  <div class="ring"><div class="soy">${personaje(yo, b && m > s ? 'gana' : 'bien', true)}<b>Tú</b></div><em>VS</em><div>${personaje(q, !b ? 'duerme' : s > m ? 'gana' : 'bien', true)}<b>${nombreDe(q)}</b></div></div>
  <div class="voy" role="status"><p>${fin}</p></div>`
  + (b ? tira('n', '🍻', 'Consumiciones') + (cifra(b, 'cerveza') !== null ? PODIOS.slice(1).filter(([k]) => cifra(b, k) !== null).map(([k, e, n]) => tira(k, e, n)).join('') : '')
    + (cifra(b, 'cl') !== null ? tira('secos', '🌵', 'Días sin beber')
    + `<p class="que-es">${nombreDe(q)} lleva ${pl(litros, 'litro', 'litros')}, ${pl(cifra(b, 'distintas') || 0, 'bebida distinta', 'bebidas distintas')} y ${pl(cifra(b, 'medallas') || 0, 'medalla', 'medallas')}.</p>` : '') : '');
}
// Al tocar a alguien baila un rato. Se cambia solo su dibujo, para no quitarle el foco a nadie
function pararBaile() {
  const id = bailan, n = $$('#amigos [data-amigo]').find(z => z.dataset.amigo === id), q = amigos?.find(z => idDe(z) === id); bailan = '';
  if (n && q && n.dataset.gesto !== 'gana') n.querySelector('svg').outerHTML = personaje(q, n.dataset.gesto);
}
async function compartirNumeros(si, b) {
  b.disabled = true; $('#nota-amigos').textContent = 'Un momento…';
  await hablando; // que lo que esté en marcha no llegue después de apagarlo
  const { r, mal } = await pedirle(si ? 'entrar_competicion' : 'compartir', { secreto: P.secreto, ...(!si && { si }) });
  notaAmigos = r ? '' : mal === 'permiso' ? 'Podrás entrar cuando te dejen pasar.' : SIN_RED;
  if (r) { amigos = null; dicho = null; sellar({ enviado: '', caraSinMandar: !!P.cara }); apuntarEstado(r); }
  repintarAmigos(); if (r && si) mandarNumeros(true);
}
$('#amigos').addEventListener('click', e => {
  const b = e.target.closest('button'), x = b?.dataset; if (!x) return;
  const volver = s => { repintarAmigos(); $$('#amigos ' + s)[0]?.focus({ preventScroll: true }); };
  if (x.tipo) { tipo = x.tipo; atras = 0; dicho = null; volver(`[data-tipo=${x.tipo}]`); }
  if ('grupo' in x) { sellar({ grupo: x.grupo }); dicho = null; volver(`[data-grupo="${x.grupo}"]`); }
  if ('grupos' in x) abrirGrupos();
  if (x.cual) { cual = x.cual; dicho = null; volver(`[data-cual=${x.cual}]`); }
  if (x.atras) { atras += +x.atras; dicho = null; volver(`[data-atras="${x.atras}"]`); }
  if (x.amigo) {
    const l = tablaDe(), y = l.find(z => idDe(z.q) === x.amigo);
    dicho = y.q.yo ? { quien: 'Tú', frase: azar(['Qué buena cara llevas.', 'El espejo no miente.', 'Bébete un vaso de agua, anda.']) } : { quien: nombreDe(y.q), frase: queDice(y, l), id: x.amigo };
    bailan = x.amigo; clearTimeout(relojBaile); relojBaile = setTimeout(pararBaile, 6000);
    repintarAmigos(); const n = $$('#amigos [data-amigo]').find(z => z.dataset.amigo === x.amigo); n.classList.add('salta'); n.focus({ preventScroll: true }); $('#amigos .voy').scrollIntoView({ block: 'nearest' });
  }
  if (x.reto) { rival = x.reto; pintarAmigos(); $('#amigos').scrollTop = 0; $('#amigos .atras').focus({ preventScroll: true }); }
  if ('espejo' in x) abrirEspejo();
  if ('lista' in x) { rival = ''; pintarAmigos(); $('#amigos [data-reto]')?.focus(); }
  if ('invita' in x) pasarApp(m => { $('#nota-amigos').textContent = m; });
  if (x.comparte) compartirNumeros(x.comparte === 'si', b);
});
// Al tocar la pestaña se piden los números de los demás. El ir() de app.js ya la ha abierto
$('nav').addEventListener('click', e => { if (e.target.closest('[data-ir=amigos]')) { rival = ''; dicho = null; atras = 0; notaAmigos = ''; pintarAmigos(); mandarNumeros(true); } });
if (PREVIA) $('nav [data-ir=amigos]').hidden = true;
