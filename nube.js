'use strict';
// Copia en la nube, solo para quien la activa en Ajustes con un PIN (herramientas/supabase-3-copia-opcional.sql). Sin ella, los apuntes no salen del móvil.
// El móvil manda en lo inmediato: se apunta sin esperar a nadie y se sube después. Nunca se sustituye lo de un lado por lo del
// otro: se juntan, comparando los dos con lo último que se vio igual en ambos (la base). Sin base no se borra nada.
const NUBE = 'apuntamela-nube'; // { id: de quién es, rev, base, dia: última vez al día, falta: desde cuándo hay algo sin subir }
const leerNube = () => { try { return JSON.parse(localStorage.getItem(NUBE)) || {}; } catch { return {}; } };
const ponerNube = o => { try { localStorage.setItem(NUBE, JSON.stringify(o)); } catch { try { localStorage.removeItem(NUBE); } catch {} } };
// Lo que sube. El permiso de ubicación, los nombres de la mesa de juegos y la terraza (humo) son de cada móvil
const CAMPOS = ['siempre', 'formato', 'mezcla', 'tope', 'vistas'];
const suyas = o => Object.entries(o?.notas || {});
const paraNube = s => { const { donde, copia, mesa, humo, ...r } = normal(s); return r; };
const orden = v => Array.isArray(v) ? v.map(orden) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, orden(v[k])])) : v;
const mismo = (a, b) => JSON.stringify(orden(a)) === JSON.stringify(orden(b));
// Junta dos listas: lo que un lado añade, entra; lo que un lado quita, sale; si los dos cambian lo mismo, gana este móvil
function juntarLista(base, aqui, alli, clave) {
  const B = new Map(base.map(x => [clave(x), x])), A = new Map(aqui.map(x => [clave(x), x])), L = new Map(alli.map(x => [clave(x), x])), r = [];
  for (const k of new Set([...L.keys(), ...A.keys()])) {
    const a = A.get(k), l = L.get(k), b = B.get(k);
    if (a !== undefined && l !== undefined) r.push(b !== undefined && mismo(a, b) || b === undefined ? l : a);
    else if (b === undefined) r.push(a ?? l);
  }
  return r;
}
function juntar(base, aqui, alli) {
  const b = base || { tragos: [], agua: [], propias: [] }, r = { ...aqui }, id = x => x.id;
  r.tragos = juntarLista(b.tragos, aqui.tragos, alli.tragos, id).sort((m, n) => m.t - n.t);
  r.propias = juntarLista(b.propias, aqui.propias, alli.propias, id);
  r.agua = juntarLista(b.agua, aqui.agua, alli.agua, x => x).sort((m, n) => m - n);
  r.limpios = juntarLista(b.limpios || [], aqui.limpios, alli.limpios, x => x).sort();
  r.notas = Object.fromEntries(juntarLista(suyas(b), suyas(aqui), suyas(alli), x => x[0]));
  for (const c of CAMPOS) r[c] = base && !mismo(aqui[c], base[c]) ? aqui[c] : alli[c];
  r.desde = base && aqui.desde !== base.desde ? aqui.desde : base ? alli.desde : Math.min(aqui.desde, alli.desde); r.paso = Math.max(aqui.paso, alli.paso);
  return r;
}

const conNube = () => !!P && P.nube === true && P.estado === 'dentro';
let subiendo = null, otra = false, relojNube = 0, miradaNube = 0, estadoNube = '';
// Devuelve true si al acabar los dos lados están iguales
function sincronizar() {
  if (PREVIA || !conNube()) return Promise.resolve(false);
  if (subiendo) { otra = true; return subiendo; }
  clearTimeout(relojNube); miradaNube = Date.now();
  const uno = async () => { let r; do { otra = false; r = await vuelta(); } while (otra && r); return r; };
  // Con la app abierta en dos pestañas, de una en una
  return subiendo = (navigator.locks ? navigator.locks.request(NUBE, uno) : uno()).catch(e => { console.error(e); return false; }).finally(() => { subiendo = null; });
}
async function vuelta() {
  const s = P.secreto; let { r, mal } = await pedirle('traer', { secreto: s, rev: leerNube().rev || 0 });
  for (let i = 0; i < 4; i++) {
    if (!r || !conNube() || P.secreto !== s) { estadoNube = mal || 'red'; if (mal === 'permiso') revisar(); return false; }
    alDia();
    let n = leerNube(); if (n.id !== r.id) n = { id: r.id, rev: 0, falta: n.falta }; // de otra persona, o la primera vez
    if (r.rev < (n.rev || 0)) n = { id: r.id, rev: 0, falta: n.falta }; // allí hay menos de lo que se vio: se juntan sin borrar
    if (r.rev !== (n.rev || 0)) {
      if (!r.datos) ({ r, mal } = await pedirle('traer', { secreto: s, rev: 0 }));
      if (!r || !valido(r.datos) || r.datos.v !== 1) { estadoNube = !r ? 'red' : 'raro'; return false; } // no se entiende: ni se usa ni se pisa
      alDia();
      const alli = paraNube(r.datos), aqui = paraNube(S);
      // Otro móvil con la app sin actualizar no sabe de notas ni de días sin nada: que no los mande no es que los haya quitado
      const de = n.rev && n.base || {}, j = juntar(n.rev ? n.base : null, aqui, { ...alli, ...(!r.datos.notas && { notas: de.notas || {} }), ...(!r.datos.limpios && { limpios: de.limpios || [] }) });
      if (!mismo(j, aqui)) { S = { ...S, ...normal({ ...j, donde: S.donde, copia: S.copia, mesa: S.mesa, humo: S.humo }) }; if (!guardar(true)) { estadoNube = 'sitio'; return false; } pintar(); }
      n = { id: r.id, rev: r.rev, base: alli, dia: n.dia, falta: n.falta }; ponerNube(n);
    }
    const va = paraNube(S);
    if (n.rev && mismo(va, n.base)) { ponerNube({ ...n, dia: Date.now(), falta: 0 }); estadoNube = ''; return true; }
    ({ r, mal } = await pedirle('guardar', { secreto: s, datos: va, rev: n.rev || 0 }));
    if (r && !r.choque) { ponerNube({ id: r.id, rev: r.rev, base: va, dia: Date.now(), falta: 0 }); estadoNube = ''; if (!mismo(paraNube(S), va)) otra = true; return true; }
  }
  estadoNube = 'red'; return false;
}
// Tras cada cambio en este móvil. Espera un poco por si vienen más
trasGuardar = () => {
  if (!P?.nube) return;
  const n = leerNube(); if (!n.falta) ponerNube({ ...n, falta: Date.now() });
  if (subiendo) otra = true;
  clearTimeout(relojNube); relojNube = setTimeout(sincronizar, 2000);
};
document.addEventListener('visibilitychange', () => { if (!document.hidden || leerNube().falta) sincronizar(); });
addEventListener('online', () => sincronizar());
setInterval(() => { if (!document.hidden && leerNube().falta) sincronizar(); }, 60000);

/* ---------- Lo que se cuenta en Ajustes ---------- */
const atrasada = () => { const f = leerNube().falta; return !!P?.nube && !!f && Date.now() - f > DIA; };
// Con bastante apuntado y sin ninguna copia, ni en la nube ni a mano, en dos meses
const sinCopia = () => !PREVIA && !P?.nube && S.tragos.length > 9 && Date.now() - Math.max(S.copia, S.tragos[0].t) > 60 * DIA;
const avisoCopia = () => atrasada() ? 'Sin subir' : sinCopia() ? 'Sin copia' : '';
function textoNube() {
  if (!P?.nube) return 'Apagada. Lo tuyo solo está en este móvil.';
  const n = leerNube(), hay = n.dia ? new Date(n.dia).toLocaleString('es-ES', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
  if (P.estado !== 'dentro') return 'Se guardará cuando te dejen pasar.';
  if (estadoNube === 'grande') return 'Tienes demasiado apuntado y no cabe. Guarda una copia a mano.';
  if (estadoNube === 'raro') return 'Hay una versión más nueva guardada. Cierra la app y vuelve a abrirla.';
  if (n.falta || !hay) return `Falta por subir lo último${estadoNube === 'red' ? ': no me contestan' : ''}.${hay ? ` Guardado hasta el ${hay}.` : ''}`;
  return `Todo guardado. ${hay}.`;
}
async function mirarVersiones() {
  nota('Mirando…'); const { r } = await pedirle('versiones', { secreto: P.secreto });
  if (!Array.isArray(r)) { nota('No me contestan. Mira si tienes internet y prueba otra vez.'); return; }
  if (!r.length) { nota('Todavía no hay ninguna. Se guarda una por cada día que apuntas algo.'); return; }
  $('#nota').innerHTML = 'Elige a cuál volver:' + r.map(v => `<button class="opcion" data-version="${esc(String(v.id))}"><b>${new Date(v.cuando).toLocaleString('es-ES', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</b><span>${num(v.n)}</span></button>`).join('');
  $('#nota').scrollIntoView({ block: 'start' });
}
async function volverA(id) {
  nota('Trayéndola…'); const { r } = await pedirle('versiones', { secreto: P.secreto, cual: +id });
  if (!valido(r)) { nota('No la he podido traer. Prueba otra vez.'); return; }
  proponer(normal(r));
}

/* ---------- Activar, recuperar y apagar la copia ---------- */
const PIN = /^\d{6}$/, FACIL = p => /^(.)\1{5}$/.test(p) || ['123456', '654321', '012345', '543210', '123123'].includes(p);
const malPin = p => !PIN.test(p) ? 'El PIN son 6 cifras.' : FACIL(p) ? 'Ese PIN es demasiado fácil. Pon otro.' : '';
const campoPin = `<input class="clavepin" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="PIN de 6 cifras" aria-label="PIN de 6 cifras" autocomplete="off" maxlength="6" enterkeyhint="go">`;
const campoNombre = id => `<input id="${id}" type="text" placeholder="Tu nombre" aria-label="Tu nombre" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="30" value="${esc(P?.nombre || '')}">`;
const SIN_RED = 'No me contestan. Mira si tienes internet y prueba otra vez.';
let quePin = '';
// que: 'activar', 'recuperar', 'cambiar', 'temporal' (el PIN se lo ha dado quien manda) o 'apagar'
function abrirClave(que) {
  quePin = que;
  const [t, p, bien] = {
    activar: ['Copia en la nube', 'Elige un PIN. Si cambias de móvil, con tu nombre y el PIN vuelve todo.', 'Activar'],
    recuperar: ['Recuperar mi copia', 'Pon el nombre y el PIN con los que la activaste. Se juntará con lo que haya aquí.', 'Recuperar'],
    cambiar: ['Cambiar el PIN', 'Al cambiarlo se cierra en tus otros móviles.', 'Guardar'],
    temporal: ['Pon tu propio PIN', 'El que te han dado era de paso. Elige uno que solo sepas tú.', 'Guardar'],
    apagar: ['¿Apagar la copia?', `Se borra de internet, con todas sus versiones. Lo de este móvil no se toca.${P.jefe ? ' Ojo: sin copia, si pierdes este móvil pierdes también el mando de la lista.' : ''}`, 'Apagar y borrarla'] }[que];
  $('#clave').innerHTML = `<div class="vacio"><h2>${t}</h2><p>${p}</p></div>${que === 'activar' || que === 'recuperar' ? campoNombre('clave-nombre') : ''}${que === 'apagar' ? '' : campoPin}<div class="acciones"><button class="boton" data-poner>${bien}</button><button class="boton flojo" data-luego>Cancelar</button></div><p id="nota-pin" role="status"></p>`
    + (que === 'activar' ? '<p class="pista">Se guardan en internet tus bebidas, notas y sitios. Las fotos no: se quedan en este móvil. La app no se los enseña a nadie, pero quien lleva la lista podría llegar a verlos. Puedes apagarla y borrarlo todo cuando quieras.</p>' : '');
  if (!$('#clave').open) $('#clave').showModal();
}
const di = m => { const n = $('#nota-pin'); if (n) n.textContent = m; };
// Lo que ha pasado al recuperar, en palabras. '' si ha ido bien
const malRecuperar = ({ r, mal }) => r?.fallo === 'bloqueo' ? `Demasiados intentos. Prueba dentro de ${r.minutos > 90 ? pl(Math.ceil(r.minutos / 60), 'hora', 'horas') : pl(r.minutos, 'minuto', 'minutos')}, o pide un PIN nuevo a quien lleva la lista.`
  : r?.fallo ? 'No hay ninguna copia con ese nombre y ese PIN.' : mal === 'nombre' ? 'Pon tu nombre, el mismo de entonces.' : mal === 'permiso' ? 'Este móvil ya tiene su propia copia.' : r ? '' : SIN_RED;
async function hacerClave() {
  const b = $('#clave [data-poner]'), que = quePin, n = $('#clave-nombre')?.value.trim(), pin = $('#clave .clavepin')?.value.trim(); if (b.disabled) return;
  const m = n !== undefined && n.length < 2 ? 'Pon tu nombre.' : pin !== undefined && malPin(pin); if (m) { di(m); return; }
  b.disabled = true; di('Un momento…'); const secreto = P.secreto; let q, mal = '';
  if (que === 'apagar') {
    // Primero se deja de subir y se espera a lo que esté en marcha, para que no vuelva a aparecer lo borrado
    sellar({ nube: false }); clearTimeout(relojNube); await subiendo;
    q = await pedirle('sin_copia', { secreto }); if (!q.r) { sellar({ nube: true }); mal = 'No me contestan, así que la copia sigue activada. Prueba otra vez con internet.'; }
  } else if (que === 'recuperar') { q = await pedirle('recuperar', { secreto, nombre: n, pin }); mal = malRecuperar(q); }
  else {
    q = que === 'activar' ? await pedirle('copia', { secreto, nombre: n, pin }) : await pedirle('pin', { secreto, pin });
    if (!q.r) mal = { nombre: 'Ya hay una copia con ese nombre. Si es tuya, recupérala. Si no, añade tu apellido.', pin: 'Ese PIN no me vale. Pon otro.', permiso: 'Podrás activarla cuando te dejen pasar.' }[q.mal] || SIN_RED;
  }
  b.disabled = false; if (mal) { di(mal); return; }
  if (que !== 'apagar') sellar({ nube: true });
  apuntarEstado(q.r); if (P.nube) trasGuardar(); $('#clave').close();
  avisar({ activar: 'Copia activada. No olvides tu PIN.', recuperar: 'Copia recuperada.', apagar: 'Copia borrada. Lo tuyo sigue en este móvil.' }[que] || 'Listo. No olvides tu PIN.');
  await sincronizar(); if ($('#ajustes').open) pintarAjustes();
}
$('#clave').addEventListener('click', e => { const x = e.target.closest('button')?.dataset; if (!x) return; if ('poner' in x) hacerClave(); if ('luego' in x) $('#clave').close(); });
$('#clave').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); hacerClave(); } });
$('#clave').addEventListener('close', () => { if (quePin === 'temporal') sellar({ luego: Date.now() }); });
// Con nada más abierto: que cambie el PIN de paso o, de vez en cuando, que recuerde hacer una copia
function recordar() {
  if (PREVIA || !entrado || !P || P.estado !== 'dentro' || S.paso < 1 || $$('dialog').some(d => d.open)) return;
  if (P.nube && P.pin === false && !(Date.now() - P.luego < DIA)) abrirClave('temporal');
  // La guía: a quien no ha apuntado nada se le abre; a quien ya la usaba solo se le dice dónde está
  else if (!P.guia) { if (!S.tragos.length) abrirGuia(); else if ($('#aviso').hidden) { sellar({ guia: true }); avisar('¿Te pierdes con algo? Hay una guía al final de La cuenta.'); } }
  else if (sinCopia() && !(Date.now() - P.recordado < 30 * DIA)) { sellar({ recordado: Date.now() }); avisar('Lo tuyo solo está en este móvil. En Ajustes puedes hacer una copia.'); }
}
$$('dialog').forEach(d => d.addEventListener('close', () => setTimeout(recordar, 600)));
