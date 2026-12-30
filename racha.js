'use strict';
// La racha: días seguidos con la cuenta al día. Vale apuntar algo, un vaso de agua o decir que nada: así nadie tiene que beber por mantenerla.
// El recordatorio es opcional y va por móvil: Supabase solo sabe cuántos días van y cuál fue el último (herramientas/supabase-9-rachas.sql)
const isoDe = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const haceDias = (n, t = diaDe(Date.now())) => { const d = new Date(t); return isoDe(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n)); };
// n: los días que van. Hoy no la rompe hasta que acabe. salva: la que se recupera si se rellena ayer, que es lo único que falta. mejor: la más larga
function racha() {
  const dias = new Set([...S.tragos.map(x => isoDe(diaDe(x.t))), ...S.agua.map(x => isoDe(diaDe(x))), ...S.limpios]);
  const desde = i => { let n = 0; while (dias.has(haceDias(i + n))) n++; return n; };
  const hoy = dias.has(haceDias(0)), ayer = dias.has(haceDias(1)), n = desde(hoy ? 0 : 1), salva = ayer ? 0 : desde(2);
  let mejor = 0, va = 0, antes = 0;
  for (const d of [...dias].sort()) { const t = Date.parse(d); va = t - antes === DIA ? va + 1 : 1; antes = t; mejor = Math.max(mejor, va); }
  // Lo que necesita el recordatorio: la última racha y el día en que se quedó
  const i = hoy ? 0 : ayer ? 1 : 2, van = hoy || ayer ? n : salva;
  return { hoy, ayer, n, salva: salva > 1 ? salva : 0, mejor, van, hasta: van ? haceDias(i) : null };
}
const nadaHoy = () => !S.tragos.some(x => diaDe(x.t) === diaDe(Date.now())) && S.limpios.includes(haceDias(0));
function pintarRacha() {
  const r = racha(), b = (que, t, si) => `<button class="ficha-op" data-nada="${que}" aria-pressed="${si}">${t}</button>`;
  $('#racha').innerHTML = `<button class="llama${r.n ? '' : ' fria'}" data-racha><i aria-hidden="true">🔥</i><span>${r.salva ? `Te falta ayer. Salva tus ${num(r.salva)} días` : r.n ? `<b>${num(r.n)}</b> ${r.n === 1 ? 'día' : 'días'} de racha` : 'Empieza tu racha'}</span></button>`
    + (r.salva ? b(1, 'Ayer, nada', false) : '') + (!r.hoy || nadaHoy() ? b(0, 'Hoy, nada', nadaHoy()) : '');
  clearTimeout(relojRacha); relojRacha = setTimeout(mandarRacha, 1500);
}
$('#racha').addEventListener('click', e => {
  const x = e.target.closest('button')?.dataset; if (!x) return;
  if ('racha' in x) { const m = racha().mejor; avisar(`Suma cada día que apuntes algo o digas que nada.${m > 1 ? ` Tu mejor racha: ${num(m)} días.` : ''}`); return; }
  const d = haceDias(+x.nada), quitar = () => { S.limpios = S.limpios.filter(y => y !== d); };
  if (S.limpios.includes(d)) { quitar(); if (guardar()) pintar(); return; }
  S.limpios = [...S.limpios, d].sort(); if (!guardar()) return;
  pintar(); const { n } = racha();
  avisar(n > 1 ? `${azar(['Al día.', 'También cuenta.', 'Tu hígado toma nota.'])} Van ${num(n)} días.` : 'Primer día de racha.', quitar);
});

/* ---------- El recordatorio ---------- */
// Escondido hasta que Supabase tenga supabase-9-rachas.sql. Las pruebas lo encienden
const RECORDATORIO = !!window.APUNTAMELA_RECORDATORIO;
const datosRacha = () => { const { van, hasta } = racha(); return { dias: van, hasta }; };
const filaRacha = () => !RECORDATORIO ? '' : `<div class="ajuste"><div><b>Recordarme la racha</b><small>A las nueve de la noche, si te falta apuntar el día.</small></div><button class="ficha-op" data-recuerda aria-pressed="${!!P?.recuerda}">${P?.recuerda ? 'Sí' : 'No'}</button></div>`;
// Devuelve lo que hay que contarle a la persona
async function cambiarRacha() {
  if (P.recuerda) {
    const { r } = await pedirle('racha', { secreto: P.secreto, que: 'quitar' }); if (!r) return SIN_RED;
    sellar({ recuerda: false, rachaDicha: '' }); return 'Recordatorio apagado en este móvil.';
  }
  const m = await apuntarMovil('poner', null, 'racha'); if (m) return m;
  sellar({ recuerda: true, rachaDicha: '' }); mandarRacha(); return 'Hecho. Te llegará uno de prueba ahora mismo.';
}
$('#ajustes').addEventListener('click', async e => {
  const b = e.target.closest('[data-recuerda]'); if (!b || b.disabled) return;
  b.disabled = true; const m = await cambiarRacha(); if ($('#ajustes').open) { pintarAjustes(); nota(m); $('#nota').scrollIntoView({ block: 'nearest' }); }
});
// Solo si ha cambiado algo desde la última vez. Sin red se repite al volver a pintar o a abrir
let relojRacha = 0, diciendo = false;
async function mandarRacha() {
  if (PREVIA || !P?.recuerda || P.estado !== 'dentro' || diciendo) return;
  // Un móvil recién recuperado está vacío hasta que baja su copia
  if (conNube() && !leerNube().rev) return;
  const d = datosRacha(), j = JSON.stringify(d), secreto = P.secreto; if (j === P.rachaDicha) return;
  diciendo = true; const { r } = await pedirle('racha', { secreto, que: 'contar', ...d }); diciendo = false;
  if (!r?.si || P.secreto !== secreto || !P.recuerda) return;
  sellar({ rachaDicha: j }); if (JSON.stringify(datosRacha()) !== j) mandarRacha();
}
// Al salir de la app no se espera: el iPhone la para enseguida
document.addEventListener('visibilitychange', () => { if (document.hidden) mandarRacha(); });
