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
const repintarAmigos = () => { if (vista === 'cuenta' && ['amigos', 'perfil'].includes(hoja)) { const y = $('#cuenta').scrollTop; pintarCuenta(); $('#cuenta').scrollTop = y; } };
const trasGuardarNube = trasGuardar;
trasGuardar = () => { trasGuardarNube(); if (comparto()) { clearTimeout(relojAmigos); relojAmigos = setTimeout(mandarNumeros, 4000); } };

const cifrasDe = q => { const m = q.yo ? marca(anioVisto) : q.anios?.[anioVisto] || {}; return c => Math.max(0, Number(m[c]) || 0); };
function pintarAmigos() {
  const cab = cabCuenta('Amigos');
  if (!comparto()) {
    $('#cuenta').innerHTML = cab + `<div class="vacio">${dibuja(bebida('mahou-verde'), FORMATOS.jarra)}<h2>¿Y los demás, qué tal?</h2><p>Comparte tus números y verás los de quienes también los comparten.</p></div>
    <button class="boton" data-comparte="si">Compartir mis números</button><p id="nota-amigos" role="status">${notaAmigos}</p>
    <p class="pista">Verán tu nombre y tus cifras de cada año: cervezas, cubatas y tintos, litros, bebidas distintas, días sin beber y medallas. Nunca las marcas, las horas, los sitios ni las fotos. Si dejas de compartir, se borran.</p>`;
    return;
  }
  const l = (amigos || []).map(q => ({ q, v: cifrasDe(q)(ordenAmigos) })).sort((a, b) => b.v - a.v || String(a.q.nombre).localeCompare(b.q.nombre, 'es'));
  $('#cuenta').innerHTML = cab + `<div class="fila">${ORDENES.map(([k, n]) => `<button class="ficha-op" data-orden="${k}" aria-pressed="${k === ordenAmigos}">${n}</button>`).join('')}</div>`
    + (amigos ? l.map(({ q, v }) => `<button class="opcion puesto${q.yo ? ' yo' : ''}" data-amigo="${esc(String(q.id))}"><i>${l.findIndex(x => x.v === v) + 1}</i><b>${esc(String(q.nombre))}${q.yo ? ' (tú)' : ''}</b><span>${num(v)}</span></button>`).join('')
      + (l.length < 2 ? '<p class="nada">De momento solo compartes tú. Díselo a los demás: está en La cuenta, Amigos.</p>' : '') : '')
    + `<p id="nota-amigos" role="status">${notaAmigos || (amigos ? '' : 'Mirando cómo van…')}</p><button class="enlace" data-comparte="no">Dejar de compartir</button>`;
}
function pintarPerfil() {
  const q = amigos?.find(x => String(x.id) === perfil), yo = amigos?.find(x => x.yo);
  if (!q || !comparto()) { hoja = 'amigos'; pintarAmigos(); return; }
  const c = cifrasDe(q), m = q.yo ? null : cifrasDe(yo || { yo: true }), litros = c('cl') / 100;
  const caja = (k, uno, varios) => `<div><b>${num(c(k))}</b><span>${c(k) === 1 ? uno : varios}</span></div>`;
  const filas = [['n', 'Total'], ['distintas', 'Bebidas distintas'], ['secos', 'Días sin beber'], ['racha', 'Mejor racha seca'], ['medallas', 'Medallas']];
  $('#cuenta').innerHTML = cabCuenta(esc(String(q.nombre))) + (c('n') ? `<div class="litros cifras"><div><strong>${num(litros, litros < 100 ? 1 : 0)}</strong><span>litros</span></div>${caja('cerveza', 'cerveza', 'cervezas')}${caja('cubata', 'cubata', 'cubatas')}${caja('otra', 'tintos y más', 'tintos y más')}</div>` : nada())
    + `<table class="cara"><thead><tr><td></td><th scope="col">${esc(String(q.nombre))}</th>${m ? '<th scope="col">Tú</th>' : ''}</tr></thead><tbody>${filas.map(([k, n]) => `<tr><th scope="row">${n}</th><td>${num(c(k))}</td>${m ? `<td>${num(m(k))}</td>` : ''}</tr>`).join('')}</tbody></table>`;
}
async function compartirNumeros(si, b) {
  b.disabled = true; $('#nota-amigos').textContent = 'Un momento…';
  await hablando; // que lo que esté en marcha no llegue después de apagarlo
  const { r, mal } = await pedirle('compartir', { secreto: P.secreto, si });
  notaAmigos = r ? '' : mal === 'permiso' ? 'Podrás compartir cuando te dejen pasar.' : SIN_RED;
  if (r) { amigos = null; sellar({ enviado: '' }); apuntarEstado(r); }
  repintarAmigos(); if (r && si) mandarNumeros(true);
}
$('#cuenta').addEventListener('click', e => {
  const b = e.target.closest('button'), x = b?.dataset; if (!x) return;
  if (x.hoja === 'amigos') { notaAmigos = ''; mandarNumeros(true); }
  if (x.orden) { ordenAmigos = x.orden; const f = $('#cuenta .fila').scrollLeft; pintarAmigos(); $('#cuenta .fila').scrollLeft = f; }
  if (x.amigo) { perfil = x.amigo; hoja = 'perfil'; pintarCuenta(); $('#cuenta').scrollTop = 0; $('#cuenta .atras').focus({ preventScroll: true }); }
  if (x.comparte) compartirNumeros(x.comparte === 'si', b);
});
