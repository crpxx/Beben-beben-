'use strict';
// Avisos en el móvil. Los de aquí son solo para quien lleva la lista: quién está en la puerta, quién entra en el ranking y, si quiere, los días señalados.
// Los manda Supabase (herramientas/supabase-7-avisos.sql y herramientas/avisar) y los enseña sw.js. Se encienden en Quién entra, en cada móvil.
const NOMBRES = { nochevieja: 'Nochevieja', anonuevo: 'Año Nuevo', reyes: 'Reyes', semanasanta: 'Semana Santa', crema: 'la Cremà', fallas: 'Fallas', sanjordi: 'Sant Jordi', dosmayo: 'Dos de Mayo', feria: 'Feria de Abril', sanisidro: 'San Isidro', sanjuan: 'San Juan', sanfermin: 'San Fermín', hispanidad: 'la Hispanidad', inmaculada: 'la Inmaculada', loteria: 'la Lotería', carnaval: 'Carnaval', carmen: 'la Virgen del Carmen', santiago: 'Santiago', cerveza: 'el Día de la Cerveza', paloma: 'la Paloma', tomatina: 'la Tomatina', sanmateo: 'San Mateo', santos: 'Todos los Santos', sanmartin: 'San Martín', constitucion: 'la Constitución', inocentes: 'Santos Inocentes', navidad: 'Navidad' };
// El primer día de cada fiesta, para algo más de un año. Se renueva cada vez que se abre la app
function calendario(hoy = new Date()) {
  const r = {}, dia = i => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i, 12);
  let antes = fiestaDe(dia(-1));
  for (let i = 0; i < 400; i++) {
    const d = dia(i), f = fiestaDe(d);
    if (f && f !== antes && NOMBRES[f]) r[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`] = NOMBRES[f];
    antes = f;
  }
  return r;
}
const filaAvisos = () => `<div class="ajuste"><div><b>Avisarme</b><small>En este móvil, cuando alguien quiera entrar o se una al ranking.</small></div><button class="ficha-op" data-avisa="todo" aria-pressed="${!!P.avisa}">${P.avisa ? 'Sí' : 'No'}</button></div>`
  + (P.avisa ? `<div class="ajuste"><div><b>También los días señalados</b><small>Por la mañana, cuando la app cambie de traje.</small></div><button class="ficha-op" data-avisa="dias" aria-pressed="${!!P.avisaDias}">${P.avisaDias ? 'Sí' : 'No'}</button></div>` : '');
const SIN_AVISOS = 'Aquí no puede ser. Abre la app desde su icono en la pantalla de inicio, con el iPhone actualizado.';
// Deja este móvil apuntado en Supabase. para: 'avisos', o 'racha' (racha.js, para cualquiera). Devuelve lo que ha fallado, o nada
async function apuntarMovil(que, dias, para = 'avisos') {
  if (!('PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator)) return SIN_AVISOS;
  // El permiso va lo primero: el iPhone solo lo pide justo después de tocar
  const permiso = que === 'poner' ? await Notification.requestPermission() : Notification.permission;
  if (permiso === 'denied') return 'Los avisos están bloqueados. En el iPhone: Ajustes, Notificaciones, Apúntamela.';
  if (permiso !== 'granted') return 'Sin permiso no puedo avisarte. Toca otra vez y acéptalo.';
  const { r, mal } = await pedirle(para, { secreto: P.secreto, que: 'mirar' });
  if (!r?.clave) return mal === 'permiso' ? 'Podrás activarlo cuando te dejen pasar.' : SIN_RED;
  try {
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(no, 8000))]);
    const clave = Uint8Array.from(atob(r.clave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let s = await reg.pushManager.getSubscription();
    if (s && String(new Uint8Array(s.options.applicationServerKey)) !== String(clave)) { await s.unsubscribe(); s = null; }
    s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
    const { endpoint, keys } = s.toJSON();
    const q = await pedirle(para, { secreto: P.secreto, que, movil: { endpoint, keys }, ...(para === 'racha' ? datosRacha() : { dias: dias ? calendario() : null }) });
    return q.r?.si ? '' : q.mal ? 'No ha podido ser. Prueba otra vez.' : SIN_RED;
  } catch { return 'El móvil no me deja activarlos. Cierra la app, ábrela y prueba otra vez.'; }
}
async function cambiarAvisos(cual) {
  $$('#gente [data-avisa]').forEach(b => { b.disabled = true; });
  let m = '';
  if (cual === 'todo' && P.avisa) {
    const { r } = await pedirle('avisos', { secreto: P.secreto, que: 'quitar' });
    if (r) { sellar({ avisa: false, avisaDias: false }); m = 'Avisos apagados en este móvil.'; } else m = SIN_RED;
  } else {
    const dias = cual === 'dias' && !P.avisaDias;
    m = await apuntarMovil(cual === 'todo' ? 'poner' : 'renovar', dias);
    if (!m) { sellar({ avisa: true, avisaDias: dias }); m = cual === 'todo' ? 'Hecho. Te llegará uno de prueba ahora mismo.' : dias ? 'Te avisaré también de los días señalados.' : 'Los días señalados, sin aviso.'; }
  }
  pintarGente(m); $('#gente').scrollTop = 0;
}
$('#gente').addEventListener('click', e => { const b = e.target.closest('[data-avisa]'); if (b) cambiarAvisos(b.dataset.avisa); });
// Una vez por apertura: el móvil puede cambiar de dirección para los avisos, y el calendario hay que alargarlo
let renovado = false;
async function renovarAvisos() {
  const lista = P?.avisa && mandoYo(), recuerda = P?.recuerda && P.estado === 'dentro';
  if (renovado || !lista && !recuerda) return;
  renovado = true;
  if (lista) await apuntarMovil('renovar', P.avisaDias);
  if (recuerda) await apuntarMovil('renovar', null, 'racha');
  if (window.Notification?.permission === 'denied') sellar({ avisa: false, recuerda: false }); // los ha cerrado en los ajustes del iPhone
}

// Al tocar un aviso, sw.js deja escrito a dónde ir. Así funciona igual con la app abierta que cerrada
async function seguirAviso() {
  if (!entrado || !('caches' in window)) return;
  try {
    const q = await caches.match('ir', { cacheName: 'aviso-apuntamela' }); if (!q) return;
    const { ir: a, cuando } = await q.json(); await caches.delete('aviso-apuntamela');
    if (Date.now() - cuando > 12e4) return;
    if (a === 'gente') abrirGente();
    else if (a === 'amigos') { $$('dialog[open]').forEach(d => d.close()); $('nav [data-ir=amigos]').click(); }
    else if (a === 'barra') { $$('dialog[open]').forEach(d => d.close()); $('nav [data-ir=barra]').click(); }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) seguirAviso(); });
navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'aviso') seguirAviso(); });
