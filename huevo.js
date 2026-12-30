// © 2026 Pablo Crespo. Todos los derechos reservados. Condiciones en LICENSE
'use strict';
// Huevo de pascua: siete toques seguidos en el nombre de la app
(() => {
  const TOQUES = 7, logo = $('.espuma h1'); let n = 0, reloj = 0;
  logo.addEventListener('click', () => {
    clearTimeout(reloj); reloj = setTimeout(() => { n = 0; }, 900);
    n++; if (n >= 3) { logo.classList.remove('tiembla'); void logo.offsetWidth; logo.classList.add('tiembla'); }
    if (n < TOQUES) return;
    n = 0; const d = $('#creador'), botella = dibuja(propia({ id: 'creador', n: 'Pablo Crespo', k: 'cerveza' }), FORMATOS.tercio);
    const chapas = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;animation-delay:${(i * .37 % 2.4).toFixed(2)}s;background:${COLORES[i % COLORES.length]}"></i>`).join('');
    d.innerHTML = `<div class="chapitas" aria-hidden="true">${chapas}</div><div class="asa"><span></span><button class="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="vacio">${botella}<h2>Reserva Pablo Crespo</h2><p>Has encontrado la botella del fondo de la cámara. La guardaba quien inventó esta barra.</p>
      <p class="pista">Creada por Pablo Crespo en 2026. Edición de una sola botella. No se vende, se brinda.</p></div><button class="boton cerrar-ya">¡Va por Pablo!</button>`;
    d.showModal();
  });
  $('#creador').addEventListener('click', e => { if (e.target.closest('.cerrar-ya')) e.currentTarget.close(); });
})();
