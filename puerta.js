'use strict';
// Quién puede entrar. La lista está en Supabase (herramientas/supabase.sql) y la lleva quien manda, desde La cuenta → Quién entra. El mando se da en Supabase (columna jefe), nunca desde la app.
// Cada móvil guarda un secreto al azar que lo une a su nombre en la lista. Lo que se bebe no sale de aquí, salvo que se active la copia de nube.js.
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
    const q = await fetch(`${SERVIDOR.url}/rest/v1/rpc/acceso_${que}`, { method: 'POST', headers: { apikey: SERVIDOR.clave, 'content-type': 'application/json' }, body: JSON.stringify(datos), signal: AbortSignal.timeout(datos.datos || que === 'traer' ? 25000 : 9000), cache: 'no-store', referrerPolicy: 'no-referrer' });
    const o = await q.json();
    if (q.ok) return { r: o };
    return q.status === 400 && o.code === 'P0001' ? { mal: o.message } : {};
  } catch { return {}; }
}
const ESTADOS = ['espera', 'dentro', 'fuera', 'nada'];
function apuntarEstado(o) {
  if (!o || !ESTADOS.includes(o.estado)) return false;
  esperan = o.jefe && Array.isArray(o.esperan) ? o.esperan.map(String) : [];
  sellar({ estado: o.estado, jefe: !!o.jefe, ...(o.nombre && { nombre: String(o.nombre), pin: o.pin === true }),
    ...(typeof o.comparte === 'boolean' && { comparte: o.comparte }), ...(typeof o.ratos === 'boolean' && { ratos: o.ratos }), // amigos.js
    ...(o.copia === false && { nube: false }), // la ha apagado desde otro móvil
    ...(o.estado === 'nada' || o.estado === 'fuera' ? { antes: false, vieja: false } : {}) });
  if (o.copia === false) try { localStorage.removeItem(NUBE); } catch {}
  pintarTimbre(); return true;
}
const puede = () => !!P && (P.estado === 'dentro' || P.estado === 'espera' && P.antes === true);
let mirando = null;
// Pregunta cómo está el acceso. Si no hay respuesta, todo sigue como estaba: sin cobertura se puede apuntar
function revisar() {
  if (!P || P.estado === 'nada') return Promise.resolve();
  const s = P.secreto;
  return mirando ||= pedirle('estado', { secreto: s }).then(({ r }) => { if (P.secreto === s && apuntarEstado(r)) decidir(); }).finally(() => { mirando = null; });
}
function decidir() {
  if (puede()) { if ($('#puerta').open) { abierta = false; $('#puerta').close(); } if (!entrado) { entrado = true; echar(); } if (Date.now() - miradaNube > 6e4) sincronizar(); mandarNumeros(); mirarChat(5e4); contarHumos(); recordar(); renovarAvisos(); seguirAviso(); }
  else if (abierta && pantallaPuerta === 'recuperar') return;
  else pintarPuerta(P?.estado === 'espera' ? 'espera' : P?.estado === 'fuera' ? 'fuera' : P?.nube ? 'recuperar' : 'pedir');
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
  const tengo = '<button class="enlace otro" data-tengo>Recuperar mi copia</button>';
  d.innerHTML = cual === 'pedir'
    ? cara(veterano ? 'Ahora hay lista' : 'Esta barra es privada', veterano ? 'Dime quién eres para apuntarte. Lo tuyo sigue aquí y puedes seguir usando la app mientras te confirman.' : 'Dime quién eres y pregunto si puedes pasar.') + campoNombre('quien')
      + `<button class="boton" data-pide>${veterano ? 'Apuntarme' : 'Pedir entrar'}</button>${tengo}<p id="portero" role="status"></p>`
      + (icono && !veterano ? '<p class="pista">Ponla antes en la pantalla de inicio: en Safari, Compartir y «Añadir a pantalla de inicio». Entra desde el icono, que va por separado.</p>' : '')
      + `<p class="pista">Tu nombre lo verá quien lleva la lista. Lo que bebas se queda en este móvil.</p>${copia && `<div class="acciones">${copia}</div>`}`
    : cual === 'recuperar'
    ? cara('Recuperar mi copia', 'Pon el nombre y el PIN con los que activaste la copia en la nube.') + campoNombre('quien') + campoPin + '<button class="boton" data-recupera>Recuperar</button><button class="enlace otro" data-vuelve>Volver</button><p id="portero" role="status"></p>'
    : cual === 'espera'
    ? cara('Estás en la puerta', 'Tiene que darte paso quien lleva la lista. Avísale, y en cuanto lo haga esto se abre solo.') + `<button class="boton flojo" data-mira>Mirar otra vez</button>${tengo}<p id="portero" role="status"></p>`
    : cara('Hoy no puedes pasar', 'Quien lleva la lista ha cerrado tu acceso. Si es un error, díselo.') + `<div class="acciones">${copia}<button class="boton flojo" data-mira>Mirar otra vez</button>${P?.nube ? '<button class="enlace" data-borra-copia>Borrar mi copia de la nube</button>' : ''}</div><p id="portero" role="status"></p>`;
  d.dataset.veterano = veterano ? 1 : '';
  if (!abierta) { abierta = true; d.showModal(); }
}
const portero = m => { const p = $('#portero'); if (p) p.textContent = m; };
async function llamar() {
  const b = $('#puerta [data-pide]'), n = $('#quien').value.trim(), vet = !!$('#puerta').dataset.veterano;
  if (b.disabled) return;
  if (n.length < 2) { portero('Pon tu nombre, aunque sea el mote.'); $('#quien').focus(); return; }
  b.disabled = true; portero('Preguntando…');
  // El secreto se guarda antes de enviarlo: si se corta a medias, al repetir sigue siendo la misma persona
  if (!P) sellar({ secreto: nuevoSecreto(), estado: 'nada' });
  const { r, mal } = await pedirle('pedir', { secreto: P.secreto, nombre: n });
  b.disabled = false;
  if (mal) { portero({ nombre: 'Ese nombre no me vale. Entre 2 y 30 letras.', lleno: 'Hay demasiada gente en la puerta. Prueba luego.' }[mal] || 'No ha podido ser.'); return; }
  if (!r || !apuntarEstado(r)) {
    if (vet) { abierta = false; $('#puerta').close(); entrado = true; echar(); return; } // sin respuesta no se deja a nadie sin lo suyo: se pedirá otro día
    portero('No me contestan. Mira si tienes internet y prueba otra vez.'); return;
  }
  if (vet) sellar({ antes: true });
  decidir();
}
async function recuperar() {
  const b = $('#puerta [data-recupera]'), n = $('#quien').value.trim(), pin = $('#puerta .clavepin').value.trim(); if (b.disabled) return;
  const m = n.length < 2 ? 'Pon tu nombre, el mismo de entonces.' : malPin(pin); if (m) { portero(m); return; }
  b.disabled = true; portero('Preguntando…');
  if (!P) sellar({ secreto: nuevoSecreto(), estado: 'nada' });
  const q = await pedirle('recuperar', { secreto: P.secreto, nombre: n, pin }), mal = malRecuperar(q); b.disabled = false;
  if (mal) { portero(mal); return; }
  sellar({ nube: true, luego: 0, ...($('#puerta').dataset.veterano && { antes: true }) }); apuntarEstado(q.r); trasGuardar();
  // Antes de abrir se trae lo suyo, para no saludar como si fuera nuevo
  if (P.estado === 'dentro') { portero('Trayendo lo tuyo…'); await sincronizar(); }
  pantallaPuerta = ''; decidir();
}
// A quien ya no puede pasar también se le deja borrar lo que tenga en internet
async function borrarCopia(b) {
  if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Pulsa otra vez para borrarla'; portero('Se borra de internet con todas sus versiones. Lo de este móvil no se toca.'); return; }
  b.disabled = true; portero('Borrando…'); const { r } = await pedirle('sin_copia', { secreto: P.secreto }); b.disabled = false;
  if (!r || !apuntarEstado(r)) { portero(SIN_RED); return; }
  pantallaPuerta = ''; decidir(); portero('Copia borrada. Lo tuyo sigue en este móvil.');
}
function puerta(entrar) {
  if (PREVIA || !SERVIDOR.url) return entrar();
  echar = entrar;
  const d = $('#puerta');
  d.addEventListener('click', async e => {
    const x = e.target.closest('button')?.dataset; if (!x) return;
    if ('pide' in x) llamar();
    if ('tengo' in x) pintarPuerta('recuperar', !!d.dataset.veterano);
    if ('recupera' in x) recuperar();
    if ('vuelve' in x) pintarPuerta(P?.estado === 'espera' ? 'espera' : 'pedir', !!d.dataset.veterano);
    if ('borraCopia' in x) borrarCopia(e.target.closest('button'));
    if ('mira' in x) { portero('Preguntando…'); await revisar(); portero(P.estado === 'espera' ? 'Todavía no.' : 'Sigue igual.'); }
    if ('llevar' in x) llevarCopia(portero);
  });
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); $('#puerta [data-recupera]') ? recuperar() : llamar(); } });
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
  const b = $('#cuenta [data-gente] span'); if (b) b.textContent = enPuerta();
}
const enPuerta = () => esperan.length ? `${esperan.length} en la puerta` : '';
const mandoYo = () => !!P?.jefe && P.estado === 'dentro';
function pintarGente(m = '') {
  const g = $('#gente'), de = e => (gente || []).filter(p => p.estado === e);
  const b = (p, que, t, c = '') => `<button class="ficha-op" data-que="${que}" data-id="${esc(p.id)}" ${c}>${t}</button>`;
  const fila = (p, bs) => `<div class="ajuste"><div><b>${esc(p.nombre)}</b><small>${p.yo ? 'Mandas tú' : p.jefe ? 'También manda' : 'Lo pidió el ' + new Date(p.pedido).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}</small></div><div class="botones">${bs}</div></div>`;
  const grupo = (t, l, f) => l.length ? `<h3>${t}</h3>${l.map(f).join('')}` : '';
  g.innerHTML = `<div class="asa"><h2>Quién entra</h2><button class="cerrar" aria-label="Cerrar">✕</button></div><p id="nota-gente" role="status">${m}</p>` + filaAvisos() + `<div class="ajuste"><div><b>Grupos de amigos</b><small>Cada uno con su propio ranking</small></div><button class="ficha-op" data-pandillas>Abrir</button></div>` + (!gente ? '' :
    (de('espera').length ? grupo('En la puerta', de('espera'), p => fila(p, b(p, 'dentro', 'Que pase', 'aria-pressed="true"') + b(p, 'fuera', 'No'))) : '<p>No hay nadie esperando.</p>')
    + grupo('Dentro', de('dentro'), p => fila(p, p.yo ? '' : (p.copia ? b(p, 'pin', seguroDe === 'pin' + p.id ? '¿Seguro?' : 'PIN nuevo') : '') + b(p, 'fuera', seguroDe === p.id ? '¿Seguro?' : 'Quitar')))
    + grupo('Fuera', de('fuera'), p => fila(p, b(p, 'dentro', 'Que pase') + b(p, 'olvidar', seguroDe === 'olvidar' + p.id ? '¿Seguro?' : 'Olvidar')))
    + '<p class="pista">A quien quites se le cierra la app cuando tenga internet, sin borrarle nada. «PIN nuevo» sale en quien tiene copia en la nube, por si lo ha olvidado. Si olvidas a alguien, se borran su nombre y su copia.</p>');
}
async function mirarGente(que = 'mirar', quien = null) {
  const { r, mal } = await pedirle('lista', { secreto: P.secreto, que, quien });
  if (!Array.isArray(r)) { pintarGente(mal ? 'Este móvil ya no manda en la lista.' : 'No me contestan. Mira si tienes internet y prueba otra vez.'); return; }
  gente = r; esperan = r.filter(p => p.estado === 'espera').map(p => p.nombre); pintarTimbre(); pintarGente();
}
async function pinDePaso(p) {
  const { r } = await pedirle('pin_nuevo', { secreto: P.secreto, quien: p.id });
  pintarGente(r?.pin ? `PIN de ${esc(p.nombre)}: <strong>${esc(r.pin)}</strong>. Pásaselo ahora, que no se vuelve a enseñar. Al entrar elegirá otro.` : 'No me contestan. Mira si tienes internet y prueba otra vez.');
  $('#gente').scrollTop = 0;
}
function abrirGente() { if (!mandoYo()) return; seguroDe = ''; pintarGente(gente ? '' : 'Mirando la lista…'); if (!$('#gente').open) $('#gente').showModal(); mirarGente(); }
$('#timbre').addEventListener('click', abrirGente);
$('#cuenta').addEventListener('click', e => { if (e.target.closest('[data-gente]')) abrirGente(); });
$('#gente').addEventListener('click', e => {
  if (e.target.closest('[data-pandillas]')) { abrirGrupos(); return; }
  const x = e.target.closest('[data-que]')?.dataset; if (!x) return;
  const p = gente.find(q => q.id === x.id);
  const clave = { fuera: p.estado === 'dentro' ? x.id : '', pin: 'pin' + x.id, olvidar: 'olvidar' + x.id }[x.que];
  if (clave && seguroDe !== clave) { seguroDe = clave; pintarGente(); return; }
  seguroDe = ''; $$('#gente [data-que]').forEach(b => { b.disabled = true; });
  if (x.que === 'pin') pinDePaso(p); else mirarGente(x.que, x.id);
});
