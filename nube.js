'use strict';
// Guarda los apuntes con el usuario de cada persona (herramientas/supabase-2-apuntes.sql) para no perderlos con el móvil.
// El móvil manda en lo inmediato: se apunta sin esperar a nadie y se sube después. Nunca se sustituye lo de un lado por lo del
// otro: se juntan, comparando los dos con lo último que se vio igual en ambos (la base). Sin base no se borra nada.
const NUBE = 'apuntamela-nube'; // { id: de quién es, rev, base, dia: última vez al día, falta: desde cuándo hay algo sin subir }
const leerNube = () => { try { return JSON.parse(localStorage.getItem(NUBE)) || {}; } catch { return {}; } };
const ponerNube = o => { try { localStorage.setItem(NUBE, JSON.stringify(o)); } catch { try { localStorage.removeItem(NUBE); } catch {} } };
// Lo que sube. El permiso de ubicación y los nombres de la mesa de juegos son de cada móvil
const CAMPOS = ['siempre', 'formato', 'mezcla', 'tope', 'vistas'];
const paraNube = s => { const { donde, copia, mesa, ...r } = normal(s); return r; };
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
      const alli = paraNube(r.datos), aqui = paraNube(S), j = juntar(n.rev ? n.base : null, aqui, alli);
      if (!mismo(j, aqui)) { S = { ...S, ...normal({ ...j, donde: S.donde, copia: S.copia, mesa: S.mesa }) }; if (!guardar(true)) { estadoNube = 'sitio'; return false; } pintar(); }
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
function textoNube() {
  if (!P?.nube) return 'Solo en este móvil. Pon un PIN y se guardará con tu usuario.';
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

/* ---------- PIN ---------- */
const PIN = /^\d{6}$/, FACIL = p => /^(.)\1{5}$/.test(p) || ['123456', '654321', '012345', '543210', '123123'].includes(p);
const malPin = p => !PIN.test(p) ? 'El PIN son 6 cifras.' : FACIL(p) ? 'Ese PIN es demasiado fácil. Pon otro.' : '';
const campoPin = `<input id="pin" class="clavepin" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="PIN de 6 cifras" aria-label="PIN de 6 cifras" autocomplete="off" maxlength="6" enterkeyhint="go">`;
const LETRA = 'Tus bebidas y sitios se guardan en internet con tu usuario. La app no se los enseña a nadie más, pero quien lleva el servidor podría llegar a verlos.';
// por qué: 'nuevo' (la usaba antes de que hubiera PIN), 'temporal' (se lo ha dado quien manda) o 'cambiar'
function abrirPin(por) {
  const [t, p] = { nuevo: ['Que no se pierda', 'Pon un PIN y todo lo tuyo se guardará solo. Si cambias de móvil, entras con tu nombre y el PIN, y ahí estará.'], temporal: ['Pon tu propio PIN', 'El que te han dado era de paso. Elige uno que solo sepas tú.'], cambiar: ['Cambiar el PIN', 'Al cambiarlo se cierra en tus otros móviles.'] }[por];
  $('#clave').innerHTML = `<div class="vacio"><h2>${t}</h2><p>${p}</p></div><p class="usuario">Tu nombre es <b>${esc(P.nombre || '')}</b></p>${campoPin}<div class="acciones"><button class="boton" data-poner>Guardar</button><button class="boton flojo" data-luego>${por === 'nuevo' ? 'Ahora no' : 'Cancelar'}</button></div><p id="nota-pin" role="status"></p>${por === 'nuevo' ? `<p class="pista">${LETRA}</p>` : ''}`;
  $('#clave').showModal();
}
async function ponerPin() {
  const b = $('#clave [data-poner]'), pin = $('#clave .clavepin').value.trim(), di = m => { const n = $('#nota-pin'); if (n) n.textContent = m; };
  if (b.disabled) return; const m = malPin(pin); if (m) { di(m); return; }
  b.disabled = true; di('Guardando…');
  const { r, mal } = await pedirle('pin', { secreto: P.secreto, pin }); b.disabled = false;
  if (!r) { di(mal === 'pin' ? 'Ese PIN no me vale. Pon otro.' : 'No me contestan. Mira si tienes internet y prueba otra vez.'); return; }
  sellar({ nube: true }); trasGuardar(); apuntarEstado(r); $('#clave').close(); avisar('Listo. No olvides tu PIN.');
  sincronizar().then(() => { if ($('#ajustes').open) pintarAjustes(); });
}
$('#clave').addEventListener('click', e => { const x = e.target.closest('button')?.dataset; if (!x) return; if ('poner' in x) ponerPin(); if ('luego' in x) $('#clave').close(); });
$('#clave').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); ponerPin(); } });
$('#clave').addEventListener('close', () => sellar({ luego: Date.now() }));
// Solo se ofrece a quien está dentro y con nada más abierto. Si dice que no, se le recuerda a la semana
function ofrecerPin() {
  if (PREVIA || !entrado || !P || P.estado !== 'dentro' || S.paso < 1 || !P.nombre || $$('dialog').some(d => d.open)) return;
  if (P.nube && P.pin !== false) return;
  if (P.luego && Date.now() - P.luego < 7 * DIA) return;
  abrirPin(P.nube ? 'temporal' : 'nuevo');
}
$$('dialog').forEach(d => d.addEventListener('close', () => setTimeout(ofrecerPin, 600)));
