'use strict';
// El chat (herramientas/supabase-11-chat.sql y supabase-15-chat-grupos.sql): la sala general, para todos los que están dentro, y una por cada grupo, solo para quien está en él. Se abre desde Amigos.
// Los mensajes no se guardan en el móvil: solo por dónde va leyendo cada uno, en P.chatVisto el general y en P.salasVistas los grupos.
// salas: [{ id, nombre, v, mensajes }], primero la general, con id ''. enSala: la que se mira. borradores: lo que se ha dejado a medias en cada una
let salas = null, enSala = '', borradores = {}, colaChat = Promise.resolve(), miradaChat = 0, tocado = 0, seguroMensaje = false, porMandar = null;
const enChat = () => !PREVIA && P?.estado === 'dentro';
const salaDe = (id = enSala) => salas?.find(s => s.id === id);
const vistoEn = id => (id ? P?.salasVistas?.[id] : P?.chatVisto) || 0;
const sinLeer = s => s.mensajes.filter(m => !m.yo && m.id > vistoEn(s.id)).length;
const nuevosChat = () => (salas || []).reduce((n, s) => n + sinLeer(s), 0);
const cuantosChat = n => n > 99 ? '99+' : String(n);
const leerMensajes = l => l.map(m => ({ id: Number(m.id), de: String(m.de), nombre: String(m.nombre), yo: m.yo === true, texto: String(m.texto), t: Number(m.cuando) })).filter(m => Number.isFinite(m.id) && Number.isFinite(m.t));

// Las peticiones van en fila: una respuesta atrasada no puede tapar un mensaje recién enviado. Devuelve '' si ha ido bien
function hablarChat(datos = {}) {
  if (!enChat()) return Promise.resolve('permiso');
  const secreto = P.secreto; miradaChat = Date.now();
  return colaChat = colaChat.then(async () => {
    const { r, mal } = await pedirle('salas', { secreto, v: Object.fromEntries((salas || []).map(s => [s.id || 'general', s.v])), ...datos });
    if (P.secreto !== secreto) return 'permiso';
    if (!Array.isArray(r)) { if (mal === 'permiso') { salas = null; borradores = {}; $('#chat').close(); } return mal || 'red'; }
    const antes = salas || [], firma = () => JSON.stringify((salas || []).map(s => [s.id, s.nombre, s.v])), era = firma();
    salas = r.map(s => { const id = s.id ? String(s.id) : ''; return { id, nombre: id ? String(s.nombre) : 'General', v: String(s.v), mensajes: Array.isArray(s.mensajes) ? leerMensajes(s.mensajes) : antes.find(x => x.id === id)?.mensajes || [] }; });
    const fuera = !salaDe(); if (fuera) { delete borradores[enSala]; enSala = ''; if ($('#chat').open) { entrarSala('', false); notaChat('Ya no estás en ese grupo. Esta es la sala general.'); } }
    if (!fuera && firma() !== era) { pintarSalas(); pintarSala(); }
    pintarPendientes(); return '';
  });
}
const mirarChat = (cada = 0) => { if (Date.now() - miradaChat >= cada) hablarChat().then(m => { if (!$('#chat').open || tocado) return; if (m === 'red') notaChat(SIN_RED); else if (!m && $('#nota-chat').textContent === SIN_RED) notaChat(''); }); };

/* ---------- Lo que falta por leer ---------- */
function pintarPendientes() {
  if ($('#chat').open && !document.hidden && salaDe()?.mensajes.length) { const u = salaDe().mensajes.at(-1).id; if (u > vistoEn(enSala)) { sellar(enSala ? { salasVistas: { ...P.salasVistas, [enSala]: u } } : { chatVisto: u }); pintarSalas(); } }
  const n = enChat() ? nuevosChat() : 0, b = $('#sin-leer');
  b.hidden = !n; b.textContent = n ? cuantosChat(n) : ''; b.setAttribute('aria-label', `, ${pl(n, 'mensaje sin leer', 'mensajes sin leer')}`);
  const f = $('#amigos .a-chat'); if (f) f.outerHTML = filaChat();
}
// La sala a la que se entra: la del último mensaje sin leer y, si no hay, la del grupo que se está mirando en el ranking
function salaQueToca() {
  const l = (salas || []).filter(sinLeer).sort((a, b) => b.mensajes.at(-1).id - a.mensajes.at(-1).id);
  return l[0] || salaDe(compito() && grupoDe()?.id || '') || salaDe('');
}
// La entrada, en lo alto de Amigos
function filaChat() {
  if (!enChat()) return '';
  const n = nuevosChat(), s = salaQueToca(), m = s?.mensajes.at(-1), varias = salas?.length > 1, donde = varias ? `${esc(s.nombre)}. ` : '';
  return `<button class="a-chat" data-chat><i aria-hidden="true">💬</i><span><b>${varias ? 'Chats' : 'Chat general'}</b><small>${m ? `${donde}${m.yo ? 'Tú' : esc(m.nombre)}: ${esc(m.texto)}` : s ? `${donde}Nadie ha dicho nada. Rompe el hielo.` : 'Para hablar con toda la barra'}</small></span>${n ? `<em aria-label="${pl(n, 'mensaje sin leer', 'mensajes sin leer')}">${cuantosChat(n)}</em>` : ''}</button>`;
}

/* ---------- La sala ---------- */
$('#chat').innerHTML = `<div class="asa"><h2></h2><button class="cerrar" aria-label="Cerrar">✕</button></div>
<div class="fila salas" role="group" aria-label="Sala"></div><div class="sala" tabindex="0" role="log" aria-label="Mensajes"></div><p id="nota-chat" role="status"></p>
<form><textarea rows="1" maxlength="500" placeholder="Di algo" aria-label="Tu mensaje" enterkeyhint="send"></textarea><button aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 11.500L12 4.500l7 7"/></svg></button></form>`;
const sala = $('#chat .sala'), escribo = $('#chat textarea'), notaChat = m => { $('#nota-chat').textContent = m; };
function diaChat(t) {
  const d = difDias(new Date(t).setHours(0, 0, 0, 0), new Date().setHours(0, 0, 0, 0));
  return d <= 0 ? 'Hoy' : d === 1 ? 'Ayer' : new Date(t).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}
// Con una sola sala no hay nada que elegir
function pintarSalas() {
  const f = $('#chat .salas'), varias = salas?.length > 1, x = f.scrollLeft;
  f.hidden = !varias; $('#chat h2').textContent = !enSala ? 'Chat general' : salaDe()?.nombre || '';
  f.innerHTML = varias ? salas.map(s => { const n = s.id === enSala ? 0 : sinLeer(s); return `<button class="ficha-op" data-sala="${esc(s.id)}" aria-pressed="${s.id === enSala}"><span>${esc(s.nombre)}</span>${n ? `<em aria-label=", ${n} sin leer">${cuantosChat(n)}</em>` : ''}</button>`; }).join('') : '';
  f.scrollLeft = x;
}
function pintarSala(abajo = false) {
  const mensajes = salaDe()?.mensajes;
  const y = sala.scrollTop, pegado = abajo || sala.scrollHeight - y - sala.clientHeight < 60;
  if (!mensajes?.some(m => m.id === tocado)) { tocado = 0; seguroMensaje = false; }
  let h = '', antes = null;
  for (const m of mensajes || []) {
    const dia = diaChat(m.t), otro = !antes || diaChat(antes.t) !== dia, junto = !otro && antes.de === m.de && m.t - antes.t < 3e5, mio = m.yo || mandoYo();
    const dentro = `${esc(m.texto)}<time>${new Date(m.t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</time>`;
    h += (otro ? `<p class="dia">${dia}</p>` : '') + `<div class="dice${m.yo ? ' mio' : ''}${junto ? ' junto' : ''}">${m.yo ? '' : `<i aria-hidden="true">${junto ? '' : personaje({ nombre: m.nombre, cara: amigos?.find(q => idDe(q) === m.de)?.cara })}</i>`}<div>${m.yo || junto ? '' : `<b>${esc(m.nombre)}</b>`}`
      + (mio ? `<button class="bocadillo" data-toca="${m.id}" aria-expanded="${tocado === m.id}">${dentro}</button>` : `<p class="bocadillo">${dentro}</p>`)
      + (tocado === m.id ? `<button class="enlace" data-borra="${m.id}">${seguroMensaje ? '¿Seguro? Se borra para todos' : 'Borrar'}</button>` : '') + '</div></div>';
    antes = m;
  }
  sala.innerHTML = h || `<div class="vacio"><h2>${mensajes ? 'Qué silencio' : 'Un momento…'}</h2>${mensajes ? `<p>Di algo y lo leerá ${enSala ? 'quien está en el grupo' : 'todo el que esté dentro'}.</p>` : ''}</div>`;
  sala.scrollTop = pegado ? sala.scrollHeight : y;
}
// El aviso de quién lo lee sale una vez en cada sala
function entrarSala(id, guardar = true) {
  if (guardar) borradores[enSala] = escribo.value;
  enSala = id; tocado = 0; seguroMensaje = false; escribo.value = borradores[id] || '';
  const avisada = id ? P.salasAvisadas?.includes(id) : P.chatAvisado;
  notaChat(avisada || !salas ? '' : id ? 'Lo lee quien está en este grupo, y también quien entre después. Se guardan los 300 últimos mensajes en Supabase, y quien lleva la lista podría llegar a verlos aunque no esté en él.'
    : 'Lo lee todo el que está dentro. Se guardan los 300 últimos mensajes en Supabase, y quien lleva la lista puede borrar cualquiera.');
  if (!avisada && salas) sellar(id ? { salasAvisadas: [...P.salasAvisadas || [], id] } : { chatAvisado: true });
  pintarSalas(); crecer(); pintarSala(true); pintarPendientes();
}
async function abrirChat() {
  if (!enChat()) return;
  $('#chat').showModal(); entrarSala(salaQueToca()?.id || ''); subirHoja(); $('#chat .salas [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const sin = !salas; mirarChat(); if (sin) { await colaChat; if (salas && $('#chat').open && !enSala) entrarSala(salaQueToca().id); }
}
async function decirChat() {
  const texto = escribo.value.trim(), b = $('#chat form button'); if (!texto || b.disabled) return;
  const donde = enSala;
  if (porMandar?.texto !== texto || porMandar.sala !== (donde || null)) porMandar = { texto, sala: donde || null, ficha: nuevoSecreto() };
  b.disabled = true; const m = await hablarChat({ que: 'decir', ...porMandar }); b.disabled = false;
  if (m) { if (m === 'sala') { mirarChat(); return; } if (enSala === donde) notaChat({ despacio: 'Vas muy deprisa. Espera un minuto.', datos: 'Ese mensaje no me vale. Caben 500 letras.', red: 'No ha salido. Mira si tienes internet y dale otra vez.' }[m] || 'No ha podido ser.'); return; }
  porMandar = null;
  // Mientras salía se ha podido cambiar de sala
  if (enSala !== donde) { if (borradores[donde]?.trim() === texto) borradores[donde] = ''; return; }
  notaChat(''); if (escribo.value.trim() === texto) escribo.value = ''; crecer(); pintarSala(true);
}
const crecer = () => { const fin = sala.scrollHeight - sala.scrollTop - sala.clientHeight < 60; escribo.style.height = 'auto'; escribo.style.height = Math.min(escribo.scrollHeight + 4, 132) + 'px'; if (fin) sala.scrollTop = sala.scrollHeight; };
escribo.addEventListener('input', crecer);
escribo.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); decirChat(); } });
$('#chat form').addEventListener('submit', e => { e.preventDefault(); decirChat(); });
$('#chat form button').addEventListener('pointerdown', e => e.preventDefault()); // que no se esconda el teclado
sala.addEventListener('click', async e => {
  const b = e.target.closest('button'), x = b?.dataset; if (!x) return;
  if (x.toca) { tocado = tocado === +x.toca ? 0 : +x.toca; seguroMensaje = false; pintarSala(); $(`#chat [data-toca="${x.toca}"]`).focus({ preventScroll: true }); $('#chat [data-borra]')?.scrollIntoView({ block: 'nearest' }); }
  if (x.borra && !seguroMensaje) { seguroMensaje = true; pintarSala(); $('#chat [data-borra]').focus({ preventScroll: true }); }
  else if (x.borra) { b.disabled = true; const m = await hablarChat({ que: 'borrar', cual: +x.borra }); if (m) { b.disabled = false; notaChat(SIN_RED); } else notaChat('Mensaje borrado.'); }
});
$('#chat .salas').addEventListener('click', e => { const b = e.target.closest('[data-sala]'); if (!b || b.dataset.sala === enSala) return; entrarSala(b.dataset.sala); $('#chat .salas [aria-pressed=true]')?.focus({ preventScroll: true }); });
$('#amigos').addEventListener('click', e => { if (e.target.closest('[data-chat]')) abrirChat(); });
// El teclado del iPhone tapa lo de abajo sin avisar a la página: la hoja se queda en lo que se ve
const visible = window.visualViewport;
function subirHoja() {
  const d = $('#chat'); if (!d.open || !visible) return;
  const tapa = innerHeight - visible.height - visible.offsetTop, si = tapa > 80 && visible.scale === 1, pegado = sala.scrollHeight - sala.scrollTop - sala.clientHeight < 60;
  d.classList.toggle('teclado', si); d.style.marginBottom = si ? tapa + 'px' : ''; d.style.height = si ? visible.height - 8 + 'px' : '';
  if (pegado) sala.scrollTop = sala.scrollHeight;
}
visible?.addEventListener('resize', subirHoja); visible?.addEventListener('scroll', subirHoja);
$('#chat').addEventListener('close', () => pintarPendientes());
// Abierto se mira cada cuatro segundos. Cerrado, cada minuto, para el numerito de Amigos
setInterval(() => { if (!document.hidden && enChat()) mirarChat($('#chat').open ? 3500 : 6e4); }, 4000);
$('nav').addEventListener('click', e => { if (e.target.closest('[data-ir=amigos]')) mirarChat(3000); });
