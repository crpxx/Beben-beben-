'use strict';
// Grupos de amigos (herramientas/supabase-14-grupos.sql). Son el ranking de amigos.js con menos gente: no envían ni enseñan nada nuevo.
// Solo los crea y los llena quien manda. Cada uno ve, en lo alto de Amigos, los grupos en los que está.
let grupos = [], mando = null, grupoAbierto = '', seguroGrupo = false; // grupos: los míos. mando: todos, solo para quien manda
const grupoDe = () => grupos.find(g => g.id === P?.grupo); // el que se mira; sin él, todos
const enGrupo = l => { const g = grupoDe(); return g ? l.filter(q => g.gente.includes(q.id)) : l; };
// Si no contesta se quedan los de antes
async function traerGrupos() {
  const s = P.secreto, { r } = await pedirle('grupos', { secreto: s });
  if (P.secreto === s && Array.isArray(r)) grupos = r.filter(g => g && Array.isArray(g.gente)).map(g => ({ id: String(g.id), nombre: String(g.nombre), gente: g.gente }));
}
function filaGrupos() {
  if (!grupos.length && !mandoYo()) return '';
  const g = grupoDe(), b = (id, n) => `<button class="ficha-op" data-grupo="${esc(id)}" aria-pressed="${id === (g?.id || '')}">${n}</button>`;
  return `<div class="fila grupos" role="group" aria-label="Grupo">${grupos.length ? b('', 'Todos') + grupos.map(x => b(x.id, esc(x.nombre))).join('') : ''}${mandoYo() ? `<button class="ficha-op editar" data-grupos>${grupos.length ? 'Editar grupos' : 'Crear grupos'}</button>` : ''}</div>`;
}

/* ---------- Crear y llenar (solo para quien manda) ---------- */
const campoGrupo = v => `<input id="nombre-grupo" type="text" placeholder="Nombre del grupo" aria-label="Nombre del grupo" autocomplete="off" enterkeyhint="done" maxlength="30" value="${esc(v)}">`;
function pintarGrupos(m = '') {
  const d = $('#grupos'), g = mando?.grupos.find(x => x.id === grupoAbierto), nota = `<p id="nota-grupos" role="status">${m}</p>`, y = d.scrollTop;
  const asa = (t, atras) => `<div class="asa">${atras ? `<button class="atras" data-hace="lista" aria-label="Volver a los grupos">${FLECHA}</button>` : ''}<h2>${t}</h2><button class="cerrar" aria-label="Cerrar">✕</button></div>${nota}`;
  if (!g) {
    grupoAbierto = '';
    d.innerHTML = asa('Grupos') + (!mando ? '' : (mando.grupos.length ? `<div class="opciones">${mando.grupos.map(x => `<button class="opcion" data-hace="abrir" data-id="${esc(x.id)}"><b>${esc(x.nombre)}</b><span>${pl(x.gente.length, 'persona', 'personas')}</span></button>`).join('')}</div>` : '')
      + `<h3>Grupo nuevo</h3>${campoGrupo('')}<button class="boton" data-hace="crear">Crear grupo</button>
      <p class="pista">Solo tú creas grupos y metes gente. En Amigos, cada uno ve los grupos en los que está, con su propio ranking. En «Todos» sigue saliendo todo el mundo. Cada grupo tiene también su chat.</p>`);
  } else {
    d.innerHTML = asa(esc(g.nombre), true) + mando.personas.map(p => { const si = g.gente.includes(p.id);
      return `<div class="ajuste"><div><b>${esc(p.nombre)}</b><small>${p.yo ? 'Tú' : ''}${p.ranking ? '' : `${p.yo ? ', aún sin' : 'Aún sin'} entrar en el ranking`}</small></div><button class="ficha-op" data-hace="${si ? 'sacar' : 'meter'}" data-id="${esc(p.id)}" aria-pressed="${si}" aria-label="${esc(p.nombre)}, en el grupo">${si ? 'Dentro' : 'Añadir'}</button></div>`; }).join('')
      + `<p class="pista">Quien aún no ha entrado en el ranking saldrá en el del grupo cuando entre, pero ya puede usar su chat. Quien añadas verá también lo escrito antes. Si borras el grupo, se borra su chat.</p><h3>Nombre</h3>${campoGrupo(g.nombre)}<button class="boton flojo" data-hace="nombrar">Guardar nombre</button><button class="enlace otro" data-hace="borrar">${seguroGrupo ? '¿Seguro? Pulsa otra vez' : 'Borrar grupo'}</button>`;
  }
  d.scrollTop = y;
}
async function hacerGrupos(que = 'mirar', mas = {}) {
  $$('#grupos [data-hace]').forEach(b => { b.disabled = true; });
  const { r, mal } = await pedirle('grupos_mando', { secreto: P.secreto, que, ...mas });
  if (!Array.isArray(r?.grupos) || !Array.isArray(r.personas)) {
    const n = $('#nombre-grupo')?.value; pintarGrupos({ nombre: 'Ese nombre no me vale. Entre 2 y 30 letras.', lleno: 'Ya hay 30 grupos. Borra alguno antes.', permiso: 'Este móvil ya no manda en la lista.' }[mal] || SIN_RED);
    if (n !== undefined && $('#nombre-grupo')) $('#nombre-grupo').value = n; // lo escrito no se pierde
    return;
  }
  mando = r; if (r.nuevo) grupoAbierto = r.nuevo;
  pintarGrupos({ nombrar: 'Nombre cambiado.', borrar: 'Grupo borrado.', crear: 'Hecho, y tú ya estás. Añade a los demás.' }[que] || '');
  if (mas.quien) $$('#grupos [data-id]').find(b => b.dataset.id === mas.quien)?.focus({ preventScroll: true }); else if (que !== 'mirar') $('#grupos').scrollTop = 0;
}
function abrirGrupos() { if (!mandoYo()) return; grupoAbierto = ''; seguroGrupo = false; pintarGrupos(mando ? '' : 'Mirando los grupos…'); if (!$('#grupos').open) $('#grupos').showModal(); hacerGrupos(); }
$('#grupos').addEventListener('click', e => {
  const x = e.target.closest('[data-hace]')?.dataset, nombre = $('#nombre-grupo')?.value.trim(); if (!x) return;
  if (x.hace === 'borrar' && !seguroGrupo) { seguroGrupo = true; e.target.textContent = '¿Seguro? Pulsa otra vez'; return; }
  seguroGrupo = false;
  if (x.hace === 'abrir' || x.hace === 'lista') { grupoAbierto = x.id || ''; pintarGrupos(); $('#grupos').scrollTop = 0; }
  else if (x.hace === 'crear') hacerGrupos('crear', { nombre });
  else hacerGrupos(x.hace, { grupo: grupoAbierto, ...(x.hace === 'nombrar' && { nombre }), ...(x.id && { quien: x.id }) });
});
$('#grupos').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nombre-grupo') { e.preventDefault(); $('#grupos [data-hace=crear], #grupos [data-hace=nombrar]').click(); } });
$('#grupos').addEventListener('close', () => mandarNumeros(true)); // al salir, Amigos ya los tiene
