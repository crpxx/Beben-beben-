'use strict';
/* ---------- Vestidos: la app cambia de colores, dibujos, emojis y animaciones según la fecha. Los colores están en estaciones.css ---------- */
const caen = n => Array.from({ length: n }, (_, i) => `<i class="cae" style="left:${(i * 37 + 4) % 97}%;--x:${(i * 53 % 80) - 40}px;--s:${(.6 + i * 3 % 5 * .14).toFixed(2)};animation-duration:${7 + i * 3 % 6}s;animation-delay:-${(i * 2.3 % 11).toFixed(1)}s"></i>`).join('');
// tema: color de la barra del móvil, de día y de noche. nav: un emoji por pestaña, menos Amigos, que siempre brinda. bum: lo que salta al apuntar. dice: con lo que empieza el aviso
const VESTIDOS = {
  primavera: { tema: ['#FFE3EC', '#F7CBD9'], nav: '🌷🧾🎲🗺️🦋', bum: '🌸🌼🌸🐝', dice: ['🌸', '🐝', '🌼', '🌷'], decor: caen(9) + '<span class="abeja">🐝</span>' },
  verano: { tema: ['#FFF3C4', '#F5DC93'], nav: '😎🧾🏐🗺️🍉', bum: '🍉🍦💦🍋', dice: ['☀️', '🍉', '🍦', '😎'],
    decor: `<svg class="sol" viewBox="-50 -50 100 100">${Array.from({ length: 12 }, (_, i) => `<path d="M-5 -33L0 -49L5 -33Z" style="fill:var(--rayos)" transform="rotate(${i * 30})"/>`).join('')}<circle r="29" style="fill:var(--astro)"/></svg><div class="mar m2"></div><span class="pato">🏄</span><div class="mar"></div>` },
  otono: { tema: ['#FFF1DA', '#EBC99A'], nav: '🍂🧾🃏🗺️🌰', bum: '🍁🍂🌰🍄', dice: ['🍂', '🌰', '🍄', '🍁'], decor: caen(11) },
  invierno: { tema: ['#FFFFFF', '#E4F0FA'], nav: '⛄🧾🎲🗺️🏂', bum: '❄️🍊❄️🌰', dice: ['❄️', '🧣', '⛄', '🔥'], decor: caen(20) + '<span class="muneco">⛄</span>' },
};
const EMOJI_MEDALLA = { primera: '⭐', uvas: '🍇', catador: '👅', enciclopedia: '📚', fiel: '❤️', vuelta: '🚲', guiri: '🧳', verano: '☀️', invierno: '⛄', patricio: '☘️', martes: '🤷', sin: '😇', camello: '🐪', semana: '🧘', mes: '🔔', enero: '📅', meses: '🗓️', ruta: '🚐', misterio: '💀' };
// Mes y día en que empieza cada estación en España. El día exacto baila uno arriba o abajo según el año
const CAMBIOS = [[101, 'invierno'], [320, 'primavera'], [621, 'verano'], [923, 'otono'], [1221, 'invierno']];
const estacionDe = d => CAMBIOS.filter(c => (d.getMonth() + 1) * 100 + d.getDate() >= c[0]).at(-1)[1];
const vestidoDe = d => fiestaDe(d) || estacionDe(d);
const trozos = s => [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(s)].map(x => x.segment);
let puesto = '';
const vestido = () => VESTIDOS[puesto];
// La llama pintar(): si la app sigue abierta cuando cambia el día, se cambia sola
function vestir(cual = vestidoDe(new Date())) {
  if (cual === puesto) return;
  puesto = cual; const v = vestido(); document.documentElement.dataset.vestido = cual;
  document.documentElement.toggleAttribute('data-dia', cual in FIESTAS);
  document.querySelector('#decor')?.remove();
  document.querySelector('.birra').insertAdjacentHTML('afterbegin', `<div id="decor" aria-hidden="true">${v.decor}</div>`);
  const e = trozos(v.nav); document.querySelectorAll('nav button').forEach(b => { b.dataset.e = b.dataset.ir === 'amigos' ? '🍻' : e.shift(); });
  document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => { m.content = v.tema[i]; });
}
function salpicar() {
  const l = trozos(vestido().bum); if (!l.length || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = document.createElement('div'); c.className = 'bum'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="left:${(i * 31 + 6) % 94}%;--x:${(i * 47 % 90) - 45}px;--g:${(i * 83 % 300) - 150}deg;animation-delay:${i * 37 % 260}ms">${l[i % l.length]}</i>`).join('');
  document.querySelector('.birra').append(c); setTimeout(() => c.remove(), 2200);
}
