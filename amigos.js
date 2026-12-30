'use strict';
// Clasificación entre quienes quieren (herramientas/supabase-4-amigos.sql). Apagada hasta que cada uno la enciende.
// Del móvil solo salen las cifras de marca(): ni marcas, ni horas, ni sitios. Un dato nuevo aquí es un dato que ven los demás.
const ORDENES = [['n', 'Total'], ['distintas', 'Variedad'], ['secos', 'Días sin beber'], ['medallas', 'Medallas']];
let amigos = null, ordenAmigos = 'n', perfil = '', hablando = null, relojAmigos = 0, notaAmigos = '';
const comparto = () => !PREVIA && !!P?.comparte && P.estado === 'dentro';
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
// Deja lo mío y trae lo de los demás. Sin pedirlo, solo habla si mis números han cambiado
function mandarNumeros(siempre = false) {
  if (!comparto()) return Promise.resolve();
  return hablando ||= (async () => {
    // Un móvil recién recuperado está vacío hasta que baja su copia: no debe publicar ceros
    if (conNube() && (subiendo || leerNube().falta || !leerNube().rev)) { await (subiendo || sincronizar()); if (!leerNube().rev) { notaAmigos = SIN_RED; return; } }
    const secreto = P.secreto, m = marcas(), j = JSON.stringify(m);
    if (!siempre && j === P.enviado) return;
    const { r, mal } = await pedirle('amigos', { secreto, marcas: m });
    if (P.secreto !== secreto || !comparto()) return;
    if (Array.isArray(r)) { amigos = r; notaAmigos = ''; sellar({ enviado: j }); }
    else if (mal === 'apagado') { amigos = null; sellar({ comparte: false }); } // lo ha apagado desde otro móvil
    else notaAmigos = SIN_RED;
  })().finally(() => { hablando = null; repintarAmigos(); });
}
const repintarAmigos = () => { if (vista === 'amigos') { const m = $('#amigos'), y = m.scrollTop; pintarAmigos(); m.scrollTop = y; } };
const trasGuardarNube = trasGuardar;
trasGuardar = () => { trasGuardarNube(); if (comparto()) { clearTimeout(relojAmigos); relojAmigos = setTimeout(mandarNumeros, 4000); } };

const cifrasDe = q => { const m = q.yo ? marca(anioVisto) : q.anios?.[anioVisto] || {}; return c => Math.max(0, Number(m[c]) || 0); };
const nombreDe = q => esc(String(q.nombre));
// Un redondel con su inicial, siempre del mismo color
const cara = q => { const n = String(q.nombre); return `<i class="cara" style="background:${COLORES[[...n].reduce((a, x) => a + x.codePointAt(0), 0) % COLORES.length]}" aria-hidden="true">${esc((n.match(/[\p{L}\p{N}]/u)?.[0] || '?').toUpperCase())}</i>`; };
const cabAmigos = (titulo, volver = '') => `<div class="cab">${volver}<h2>${titulo}</h2>${flechas()}</div>`;
function pintarAmigos() {
  if (!comparto()) {
    $('#amigos').innerHTML = `<div class="cab"><h2>Amigos</h2></div><div class="vacio">${['mahou-verde', 'tinto-verano', 'mahou-roja'].map(d => dibuja(bebida(d))).join('')}<h2>¿Y los demás, qué tal?</h2><p>Comparte tus números y verás los de quienes también los comparten.</p></div>
    <button class="boton" data-comparte="si">Compartir mis números</button><p id="nota-amigos" role="status">${notaAmigos}</p>
    <p class="pista">Verán tu nombre y tus cifras de cada año: cervezas, cubatas y tintos, litros, bebidas distintas, días sin beber y medallas. Nunca las marcas, las horas, los sitios ni las fotos. Si dejas de compartir, se borran.</p>`;
    return;
  }
  const q = perfil && amigos?.find(x => String(x.id) === perfil); if (q) return pintarPerfil(q);
  perfil = '';
  const l = (amigos || []).map(q => ({ q, v: cifrasDe(q)(ordenAmigos) })).sort((a, b) => b.v - a.v || String(a.q.nombre).localeCompare(b.q.nombre, 'es'));
  l.forEach((x, i) => { x.puesto = i && x.v === l[i - 1].v ? l[i - 1].puesto : i + 1; });
  const yo = l.find(x => x.q.yo), podio = l.length > 2, tu = x => x.q.yo ? 'Tú' : nombreDe(x.q);
  // El podio se lee del primero al tercero, aunque el primero salga en medio
  const peana = (x, i) => `<button class="p${i + 1}" data-amigo="${esc(String(x.q.id))}" aria-label="${x.puesto}.º, ${tu(x)}, ${num(x.v)}">${cara(x.q)}<b>${tu(x)}</b><span><strong>${num(x.v)}</strong><em>${x.puesto}.º</em></span></button>`;
  $('#amigos').innerHTML = cabAmigos('Amigos') + `<div class="fila">${ORDENES.map(([k, n]) => `<button class="ficha-op" data-orden="${k}" aria-pressed="${k === ordenAmigos}">${n}</button>`).join('')}</div>`
    + (podio ? `<div class="podio">${l.slice(0, 3).map(peana).join('')}</div>` : '') + (podio && yo ? `<p class="voy">Vas ${yo.puesto}.º de ${l.length}</p>` : '')
    + l.slice(podio ? 3 : 0).map(x => `<button class="opcion puesto${x.q.yo ? ' yo' : ''}" data-amigo="${esc(String(x.q.id))}"><em>${x.puesto}</em>${cara(x.q)}<b>${tu(x)}</b><span>${num(x.v)}</span></button>`).join('')
    + (amigos && l.length < 2 ? '<p class="nada">De momento solo compartes tú. Diles que entren en Amigos y compartan sus números.</p>' : '')
    + `<p id="nota-amigos" role="status">${notaAmigos || (amigos ? '' : 'Mirando cómo van…')}</p><div class="acciones"><button class="boton flojo" data-invita>Invitar a alguien</button><button class="enlace" data-comparte="no">Dejar de compartir</button></div>`;
}
function pintarPerfil(q) {
  const yo = amigos.find(x => x.yo), c = cifrasDe(q), m = q.yo ? null : cifrasDe(yo || { yo: true }), litros = c('cl') / 100;
  const caja = (k, uno, varios) => `<div><b>${num(c(k))}</b><span>${c(k) === 1 ? uno : varios}</span></div>`;
  const filas = [['n', 'Total'], ['distintas', 'Bebidas distintas'], ['secos', 'Días sin beber'], ['racha', 'Mejor racha seca'], ['medallas', 'Medallas']];
  $('#amigos').innerHTML = cabAmigos('', '<button class="atras" data-lista aria-label="Volver a Amigos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button>')
    + `<div class="quien">${cara(q)}<h2>${nombreDe(q)}</h2></div>`
    + (c('n') ? `<div class="litros cifras"><div><strong>${num(litros, litros < 100 ? 1 : 0)}</strong><span>litros</span></div>${caja('cerveza', 'cerveza', 'cervezas')}${caja('cubata', 'cubata', 'cubatas')}${caja('otra', 'tintos y más', 'tintos y más')}</div>` : nada())
    + `<table class="duelo"><thead><tr><td></td><th scope="col">${nombreDe(q)}</th>${m ? '<th scope="col">Tú</th>' : ''}</tr></thead><tbody>${filas.map(([k, n]) => `<tr><th scope="row">${n}</th><td>${num(c(k))}</td>${m ? `<td>${num(m(k))}</td>` : ''}</tr>`).join('')}</tbody></table>`;
}
async function compartirNumeros(si, b) {
  b.disabled = true; $('#nota-amigos').textContent = 'Un momento…';
  await hablando; // que lo que esté en marcha no llegue después de apagarlo
  const { r, mal } = await pedirle('compartir', { secreto: P.secreto, si });
  notaAmigos = r ? '' : mal === 'permiso' ? 'Podrás compartir cuando te dejen pasar.' : SIN_RED;
  if (r) { amigos = null; sellar({ enviado: '' }); apuntarEstado(r); }
  repintarAmigos(); if (r && si) mandarNumeros(true);
}
$('#amigos').addEventListener('click', e => {
  const b = e.target.closest('button'), x = b?.dataset; if (!x) return;
  if (x.anio) { anioVisto += +x.anio; repintarAmigos(); }
  if (x.orden) { ordenAmigos = x.orden; const f = $('#amigos .fila').scrollLeft; repintarAmigos(); $('#amigos .fila').scrollLeft = f; }
  if (x.amigo) { perfil = x.amigo; pintarAmigos(); $('#amigos').scrollTop = 0; $('#amigos .atras').focus({ preventScroll: true }); }
  if ('lista' in x) { const de = perfil; perfil = ''; pintarAmigos(); $$('#amigos [data-amigo]').find(y => y.dataset.amigo === de)?.focus(); }
  if ('invita' in x) pasarApp(m => { $('#nota-amigos').textContent = m; });
  if (x.comparte) compartirNumeros(x.comparte === 'si', b);
});
// Al tocar la pestaña se piden los números de los demás. El ir() de app.js ya la ha abierto
$('nav').addEventListener('click', e => { if (e.target.closest('[data-ir=amigos]')) { perfil = ''; notaAmigos = ''; pintarAmigos(); mandarNumeros(true); } });
if (PREVIA) $('nav [data-ir=amigos]').hidden = true;
