'use strict';
// Código de invitación: se pide una vez en cada móvil. Aquí solo está su huella, nunca el código: no escribirlo en el repositorio.
// Frena a quien llega por casualidad, pero no es un candado: el código de la app es público y quien sepa puede saltárselo.
// Para cambiarlo: node herramientas/invitacion.cjs. Quien ya haya entrado sigue dentro.
const SAL = '0a984eb0ffe8c7beb4e85c1b408cb464', HUELLA = 'f676565240515a26755580631adae86dbafd0512910ebfeb7e6b953b00d566d7';
const PASE = 'apuntamela-pase';
const limpio = c => c.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
async function huella(codigo) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(limpio(codigo)), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(SAL.match(/../g), x => parseInt(x, 16)), iterations: 600000 }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function puerta(entrar) {
  const sellar = () => { try { localStorage.setItem(PASE, '1'); } catch {} };
  let pase = null; try { pase = localStorage.getItem(PASE); } catch {}
  // Quien ya usaba la app antes de que hubiera código no tiene que volver a pedir permiso
  if (S.paso > 0 || danado) { sellar(); pase = '1'; }
  if (pase || PREVIA) return entrar();
  const d = $('#puerta'), icono = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
  d.innerHTML = `<div class="vacio">${dibuja(bebida('mahou-roja'), FORMATOS.jarra)}<h2>Esta barra es privada</h2><p>Se entra con invitación. Escribe el código que te han pasado.</p></div>
  <input id="codigo" type="text" placeholder="Código de invitación" aria-label="Código de invitación" aria-describedby="portero" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="60">
  <button class="boton">Entrar</button><p id="portero" role="status"></p>
  ${icono ? '<p class="pista">Ponla antes en la pantalla de inicio: en Safari, Compartir y «Añadir a pantalla de inicio». El icono te pedirá el código aunque ya lo hayas escrito aquí.</p>' : ''}`;
  const campo = $('#codigo'), boton = d.querySelector('.boton'), dice = $('#portero');
  let dentro = false;
  async function probar() {
    if (boton.disabled) return;
    if (!limpio(campo.value)) { dice.textContent = 'Sin código no hay caña.'; campo.focus(); return; }
    boton.disabled = true; dice.textContent = 'Mirando la lista…';
    let bien = false;
    try { bien = await huella(campo.value) === HUELLA; }
    catch (e) { console.error(e); boton.disabled = false; dice.textContent = 'Este navegador no puede comprobar el código. Prueba con Safari.'; return; }
    boton.disabled = false;
    if (!bien) { dice.textContent = 'Ese no es. Míralo bien o pídeselo a quien te pasó la app.'; campo.select(); return; }
    sellar(); dentro = true; d.close(); entrar();
  }
  boton.addEventListener('click', probar);
  campo.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); probar(); } });
  // Ni Escape ni el gesto de atrás la quitan
  d.addEventListener('cancel', e => e.preventDefault());
  d.addEventListener('close', () => { if (!dentro) d.showModal(); });
  d.showModal();
}
