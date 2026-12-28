'use strict';
// Quién puede entrar. La lista está en Supabase (herramientas/supabase.sql) y la lleva quien manda, desde La cuenta → Quién entra.
// Solo viajan el nombre y un secreto al azar de este móvil: lo que se bebe nunca sale de aquí.
// La clave es la pública de Supabase, hecha para estar a la vista. La secreta (sb_secret_…) no debe escribirse nunca en el repositorio.
// Frena de verdad la lista, pero no el programa: el código de la app es público y quien sepa puede abrir una copia vacía.
const SERVIDOR = { url: 'https://ztzxjxhannuwkkginyqv.supabase.co', clave: 'sb_publishable_h8V2Cju-dnOoeNLNm65Fag_BWq6DHYA' };
const PASE = 'apuntamela-acceso', PASE_VIEJO = 'apuntamela-pase';
// estado: espera, dentro, fuera o nada. antes: ya usaba la app cuando se puso la lista, y no se queda fuera mientras espera
const leerPase = () => { try { const o = JSON.parse(localStorage.getItem(PASE)); return o && /^[0-9a-f]{64}$/.test(o.secreto) ? o : null; } catch { return null; } };
let P = leerPase(), esperan = [], entrado = false, echar = null;
function sellar(o) { P = { ...P, ...o }; try { localStorage.setItem(PASE, JSON.stringify(P)); } catch {} }
const nuevoSecreto = () => [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join('');

// Devuelve { r } si contesta, { mal } si dice que no, y {} si no se puede hablar con él (sin red, en pausa o caído)
async function pedirle(que, datos) {
  try {
    const q = await fetch(`${SERVIDOR.url}/rest/v1/rpc/acceso_${que}`, { method: 'POST', headers: { apikey: SERVIDOR.clave, 'content-type': 'application/json' }, body: JSON.stringify(datos), signal: AbortSignal.timeout(9000), cache: 'no-store', referrerPolicy: 'no-referrer' });
    const o = await q.json();
    if (q.ok) return { r: o };
    return q.status === 400 && o.code === 'P0001' ? { mal: o.message } : {};
  } catch { return {}; }
}
const ESTADOS = ['espera', 'dentro', 'fuera', 'nada'];
function apuntarEstado(o) {
  if (!o || !ESTADOS.includes(o.estado)) return false;
  esperan = o.jefe && Array.isArray(o.esperan) ? o.esperan.map(String) : [];
  sellar({ estado: o.estado, jefe: !!o.jefe, ...(o.estado === 'nada' || o.estado === 'fuera' ? { antes: false, vieja: false } : {}) });
  pintarTimbre(); return true;
}
const puede = () => !!P && (P.estado === 'dentro' || P.estado === 'espera' && P.antes === true);
let mirando = null;
// Pregunta cómo está el acceso. Si no hay respuesta, todo sigue como estaba: sin cobertura se puede apuntar
function revisar() {
  if (!P || P.estado === 'nada') return Promise.resolve();
  const s = P.secreto;
  return mirando ||= pedirle('estado', { secreto: s }).then(({ r }) => { if (P.secreto === s && apuntarEstado(r) && !(abierta && pantallaPuerta === 'mando')) decidir(); }).finally(() => { mirando = null; });
}
function decidir() {
  if (puede()) { if ($('#puerta').open) { abierta = false; $('#puerta').close(); } if (!entrado) { entrado = true; echar(); } }
  else pintarPuerta(P?.estado === 'espera' ? 'espera' : P?.estado === 'fuera' ? 'fuera' : 'pedir');
}

/* ---------- La puerta ---------- */
let abierta = false, pantallaPuerta = '';
function pintarPuerta(cual, veterano = false) {
  const d = $('#puerta');
  if (abierta && pantallaPuerta === cual) return;
  pantallaPuerta = cual;
  const icono = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
  const cara = (t, p) => `<div class="vacio">${dibuja(bebida('mahou-roja'), FORMATOS.jarra)}<h2>${t}</h2><p>${p}</p></div>`;
  const copia = S.tragos.length ? '<button class="boton flojo" data-llevar>Llevarme una copia de lo mío</button>' : '';
  const form = `<input id="quien" type="text" placeholder="Tu nombre" aria-label="Tu nombre" aria-describedby="portero" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="30">
    <input id="mando" type="text" placeholder="Código de quien manda" aria-label="Código de quien manda" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="80" ${cual === 'mando' ? '' : 'hidden'}>`;
  d.innerHTML = cual === 'pedir'
    ? cara(veterano ? 'Ahora hay lista' : 'Esta barra es privada', veterano ? 'Dime quién eres para apuntarte. Lo tuyo sigue aquí y puedes seguir usando la app mientras te confirman.' : 'Dime quién eres y pregunto si puedes pasar.') + form
      + `<button class="boton" data-pide>${veterano ? 'Apuntarme' : 'Pedir entrar'}</button><p id="portero" role="status"></p>`
      + (icono && !veterano ? '<p class="pista">Ponla antes en la pantalla de inicio: en Safari, Compartir y «Añadir a pantalla de inicio». Pídelo desde el icono, que va por separado.</p>' : '')
      + `<p class="pista">Tu nombre lo verá quien lleva la lista. Lo que bebas se queda en este móvil.</p><div class="acciones">${copia}<button class="enlace" data-mando>Soy quien manda aquí</button></div>`
    : cual === 'mando'
    ? cara('Ponte al mando', 'Escribe tu nombre y el código de quien manda. Lo que tengas apuntado no se toca.') + form
      + '<button class="boton" data-pide>Ponerme al mando</button><p id="portero" role="status"></p><div class="acciones"><button class="enlace" data-volver>Volver</button></div>'
    : cual === 'espera'
    ? cara('Estás en la puerta', 'Avisa a quien te pasó la app para que te deje entrar. En cuanto lo haga, esto se abre solo.') + `<button class="boton flojo" data-mira>Mirar otra vez</button><p id="portero" role="status"></p><div class="acciones"><button class="enlace" data-almando>Soy quien manda aquí</button></div>`
    : cara('Hoy no puedes pasar', 'Quien lleva la lista ha cerrado tu acceso. Si es un error, díselo.') + `<div class="acciones">${copia}<button class="boton flojo" data-mira>Mirar otra vez</button></div><p id="portero" role="status"></p>`;
  d.dataset.veterano = veterano ? 1 : '';
  if (!abierta) { abierta = true; d.showModal(); }
}
const portero = m => { const p = $('#portero'); if (p) p.textContent = m; };
async function llamar() {
  const b = $('#puerta [data-pide]'), n = $('#quien').value.trim(), manda = !$('#mando').hidden, vet = !!$('#puerta').dataset.veterano;
  if (b.disabled) return;
  if (n.length < 2) { portero('Pon tu nombre, aunque sea el mote.'); $('#quien').focus(); return; }
  if (manda && !$('#mando').value.trim()) { portero('Falta el código.'); $('#mando').focus(); return; }
  b.disabled = true; portero('Preguntando…');
  // El secreto se guarda antes de enviarlo: si se corta a medias, al repetir sigue siendo la misma persona
  if (!P) sellar({ secreto: nuevoSecreto(), estado: 'nada' });
  const { r, mal } = await pedirle(manda ? 'mandar' : 'pedir', manda ? { secreto: P.secreto, nombre: n, codigo: $('#mando').value.trim() } : { secreto: P.secreto, nombre: n });
  b.disabled = false;
  if (mal) { portero({ codigo: 'Ese código no es.', nombre: 'Ese nombre no me vale. Entre 2 y 30 letras.', lleno: 'Hay demasiada gente en la puerta. Prueba luego.' }[mal] || 'No ha podido ser.'); return; }
  if (!r || !apuntarEstado(r)) {
    if (vet) { abierta = false; $('#puerta').close(); entrado = true; echar(); return; } // sin respuesta no se deja a nadie sin lo suyo: se pedirá otro día
    portero('No me contestan. Mira si tienes internet y prueba otra vez.'); return;
  }
  if (vet) sellar({ antes: true });
  decidir();
  if (manda) { $('#ajustes').close(); pintar(); if (!$('#hola').open) avisar('Mandas tú. La lista está en La cuenta, en «Quién entra».'); }
}
function puerta(entrar) {
  if (PREVIA || !SERVIDOR.url) return entrar();
  echar = entrar;
  const d = $('#puerta');
  d.addEventListener('click', async e => {
    const x = e.target.closest('button')?.dataset; if (!x) return;
    if ('pide' in x) llamar();
    if ('mando' in x) { $('#mando').hidden = false; e.target.hidden = true; $('#mando').focus(); }
    if ('almando' in x) pintarPuerta('mando');
    if ('volver' in x) { if (entrado && (puede() || P?.vieja)) { abierta = false; d.close(); } else decidir(); }
    if ('mira' in x) { portero('Preguntando…'); await revisar(); portero(P.estado === 'espera' ? 'Todavía no.' : 'Sigue igual.'); }
    if ('llevar' in x) entregar(new File([JSON.stringify(S)], `apuntamela-${fechaLocal(Date.now()).slice(0, 10)}.json`, { type: 'application/json' }));
  });
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); llamar(); } });
  d.addEventListener('cancel', e => e.preventDefault()); // ni Escape ni el gesto de atrás la quitan
  d.addEventListener('close', () => { if (abierta) d.showModal(); });
  let viejo = null; try { viejo = localStorage.getItem(PASE_VIEJO); } catch {}
  const veterano = !P && (S.paso > 0 || danado || !!viejo) || P?.vieja === true && P.estado === 'nada';
  if (veterano) {
    if (!P) sellar({ secreto: nuevoSecreto(), estado: 'nada', vieja: true });
    // Ya la usaba antes de que hubiera lista: sin internet entra directamente y se le pregunta otro día
    if (navigator.onLine) pintarPuerta('pedir', true); else { entrado = true; echar(); }
  } else decidir();
  revisar();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); });
  setInterval(() => { if (!document.hidden && (P?.estado === 'espera' && !puede() || P?.jefe)) revisar(); }, 15000);
}

/* ---------- Quién entra (solo para quien manda) ---------- */
let gente = null, seguroDe = '';
function pintarTimbre() {
  const t = $('#timbre'), n = esperan.length; t.hidden = !n;
  t.textContent = n === 1 ? `${esperan[0]} llama a la puerta` : `${n} personas llaman a la puerta`;
  const b = $('#cuenta [data-gente]'); if (b) b.textContent = botonGente();
}
const botonGente = () => 'Quién entra' + (esperan.length ? ` (${esperan.length} en la puerta)` : '');
const mandoYo = () => !!P?.jefe && P.estado === 'dentro';
function pintarGente(m = '') {
  const g = $('#gente'), de = e => (gente || []).filter(p => p.estado === e);
  const b = (p, que, t, c = '') => `<button class="ficha-op" data-que="${que}" data-id="${esc(p.id)}" ${c}>${t}</button>`;
  const fila = (p, bs) => `<div class="ajuste"><div><b>${esc(p.nombre)}</b><small>${p.yo ? 'Mandas tú' : p.jefe ? 'También manda' : 'Lo pidió el ' + new Date(p.pedido).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}</small></div><div class="botones">${bs}</div></div>`;
  const grupo = (t, l, f) => l.length ? `<h3>${t}</h3>${l.map(f).join('')}` : '';
  g.innerHTML = `<div class="asa"><h2>Quién entra</h2><button class="cerrar" aria-label="Cerrar">✕</button></div><p id="nota-gente" role="status">${m}</p>` + (!gente ? '' :
    (de('espera').length ? grupo('En la puerta', de('espera'), p => fila(p, b(p, 'dentro', 'Que pase', 'aria-pressed="true"') + b(p, 'fuera', 'No'))) : '<p>No hay nadie esperando.</p>')
    + grupo('Dentro', de('dentro'), p => fila(p, p.yo ? '' : b(p, 'fuera', seguroDe === p.id ? '¿Seguro?' : 'Quitar')))
    + grupo('Fuera', de('fuera'), p => fila(p, b(p, 'dentro', 'Que pase') + b(p, 'olvidar', 'Olvidar')))
    + '<p class="pista">A quien quites se le cierra la app cuando tenga internet, sin borrarle nada. Si olvidas a alguien, su nombre se borra y puede volver a pedirlo.</p>');
}
async function mirarGente(que = 'mirar', quien = null) {
  const { r, mal } = await pedirle('lista', { secreto: P.secreto, que, quien });
  if (!Array.isArray(r)) { pintarGente(mal ? 'Este móvil ya no manda en la lista.' : 'No me contestan. Mira si tienes internet y prueba otra vez.'); return; }
  gente = r; esperan = r.filter(p => p.estado === 'espera').map(p => p.nombre); pintarTimbre(); pintarGente();
}
$('#ajustes').addEventListener('click', e => { if (e.target.closest('[data-almando]')) pintarPuerta('mando'); });
function abrirGente() { if (!mandoYo()) return; seguroDe = ''; pintarGente(gente ? '' : 'Mirando la lista…'); if (!$('#gente').open) $('#gente').showModal(); mirarGente(); }
$('#timbre').addEventListener('click', abrirGente);
$('#cuenta').addEventListener('click', e => { if (e.target.closest('[data-gente]')) abrirGente(); });
$('#gente').addEventListener('click', e => {
  const x = e.target.closest('[data-que]')?.dataset; if (!x) return;
  const p = gente.find(q => q.id === x.id);
  if (x.que === 'fuera' && p.estado === 'dentro' && seguroDe !== x.id) { seguroDe = x.id; pintarGente(); return; }
  seguroDe = ''; $$('#gente [data-que]').forEach(b => { b.disabled = true; }); mirarGente(x.que, x.id);
});
