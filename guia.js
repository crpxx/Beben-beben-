'use strict';
// La guía: qué es cada apartado, y qué se puede activar y qué supone. Sale sola una vez a quien entra nuevo (recordar(), en nube.js)
// y se vuelve a abrir desde La cuenta. Lo que promete tiene que coincidir con «Qué pasa con tus datos» del README.
// Cada uno con el dibujo que lleva hoy en el menú
const APARTADOS = [
  ['barra', 'La barra', 'Toca una bebida y queda apuntada. Debajo cambias el tamaño y el día, y la cámara del aviso le pone nota y foto. La racha suma cada día que apuntas algo o dices que nada.'],
  ['amigos', 'Amigos', 'Los podios de la semana, del mes y del año: el total, cervezas, tintos, cubatas y chupitos. Tócalos, que hablan. Si estás en algún grupo, eliges entre Todos y el tuyo. Arriba están los chats: el general, que lee todo el que está dentro, y el de cada grupo en el que estás.'],
  ['cuenta', 'La cuenta', 'Tu año en números, el historial para corregir y La penúltima, tu resumen para compartir.'],
  ['juegos', 'Juegos', 'Para la mesa, con un solo móvil. Vienen sin filtros (+18) y se puede cambiar.'],
  ['mapa', 'El mapa', 'Tus bares y cuántas han caído en cada uno.'],
  ['medallas', 'Medallas', 'Por probar de todo y por descansar. Muchas dan un accesorio para tu personaje. Dentro está el pasaporte, con sus sellos.'],
];
// id, título, si está puesto, qué es y qué supone, y el botón: [texto, lo que hace]
const activables = () => [
  ['sitio', 'Detectar dónde bebo', !!S.donde, `Al apuntar, guarda el sitio y lo ves en el mapa. El iPhone te pedirá permiso. El sitio se queda en tu móvil${P?.nube ? ' y en tu copia en la nube' : ', salvo que actives la copia en la nube'}. Sin esto, lo pones a mano.`, S.donde ? 'Apagar' : 'Activar'],
  ['numeros', 'Ranking de amigos', compito(), 'Ves cuántas apuntan quienes también están, y ellos tu nombre y cuántas cervezas, cubatas, tintos y chupitos apuntas en la semana, en el mes y en el año. Del año, también litros, días sin beber y medallas. También ven tu personaje, que cambias allí. Nunca marcas, horas, sitios ni fotos. Si lo dejas, se borran.', 'Ir a Amigos'],
  ['nube', 'Copia en la nube', !!P?.nube, 'Sin copia, si pierdes el móvil o borras la app lo pierdes todo. Con un PIN de 6 cifras lo recuperas en otro. Suben tus bebidas, notas y sitios, no las fotos, y quien lleva la lista podría llegar a verlos. Al apagarla, se borra.', P?.nube ? 'Apagar' : 'Activar'],
  ['racha', 'Recordar la racha', !!P?.recuerda, 'Un aviso a las nueve de la noche si te falta apuntar el día. No hace falta beber: con «Hoy, nada» también suma. Para avisarte se guarda en Supabase cuántos días llevas y el último, nada más. Al apagarlo, se borra.', P?.recuerda ? 'Apagar' : 'Activar'],
  ['tope', 'Tope semanal', S.tope > 0, 'Pones un máximo y la barra te avisa si te pasas. Las 0,0 no cuentan.', S.tope ? 'Cambiar en Ajustes' : 'Poner en Ajustes'],
];
// m: lo que ha pasado. Se cuenta arriba, o dentro del apartado donde se ha tocado
function pintarGuia(m = '', de = '') {
  const g = $('#guia'), y = g.scrollTop, abiertas = $$('#guia details[open]').map(d => d.dataset.de);
  const nota = `<p id="nota-guia" role="status">${m}</p>`;
  g.innerHTML = `<div class="asa"><h2>Cómo funciona</h2><button class="cerrar" aria-label="Cerrar">✕</button></div>${m && !de ? nota : ''}
  <ul>${APARTADOS.map(([v, n, t]) => `<li><i aria-hidden="true">${$(`nav [data-ir=${v}]`).dataset.e || ''}</i><p><b>${n}</b>${t}</p></li>`).join('')}</ul>
  <h3>Lo que puedes activar</h3>${activables().map(([id, n, si, t, b]) => `<details data-de="${id}" ${abiertas.includes(id) ? 'open' : ''}><summary><b>${n}</b><span>${si ? 'Sí' : 'No'}</span></summary><p>${t}</p>${m && de === id ? nota : ''}<button class="ficha-op" data-activa="${id}">${b}</button></details>`).join('')}
  <button class="boton" data-vale>Entendido</button><p class="pista">La tienes siempre al final de La cuenta.</p>`;
  g.scrollTop = y;
}
function abrirGuia() { if (P) sellar({ guia: true }); const a = $('#aviso'); pintarGuia(a.hidden ? '' : a.firstElementChild.textContent); $('#guia').showModal(); $('#guia').scrollTop = 0; }
const irA = v => { $('#guia').close(); $(`nav [data-ir=${v}]`).click(); };
$('#guia').addEventListener('click', async e => {
  const x = e.target.closest('button')?.dataset; if (!x) return;
  if ('vale' in x) $('#guia').close();
  if (x.activa === 'sitio') { let m = ''; if (S.donde) { S.donde = false; guardar(); } else m = await activarSitios(); pintarGuia(m, 'sitio'); }
  if (x.activa === 'racha') { const b = e.target.closest('button'); if (b.disabled) return; b.disabled = true; pintarGuia(await cambiarRacha(), 'racha'); }
  if (x.activa === 'numeros') irA('amigos');
  if (x.activa === 'nube') abrirClave(P?.nube ? 'apagar' : 'activar');
  if (x.activa === 'tope') { irA('cuenta'); $('#cuenta [data-ajustes]').click(); }
});
$('#clave').addEventListener('close', () => { if ($('#guia').open) pintarGuia(); });
$('#cuenta').addEventListener('click', e => { if (e.target.closest('[data-guia]')) abrirGuia(); });
