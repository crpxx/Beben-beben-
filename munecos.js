'use strict';
// Los personajes de Amigos y el espejo donde cada uno cambia el suyo. Mientras no lo toque, sale de su nombre.
// Se guardan en una línea: seis letras, una por apartado de PIEZAS (su sitio en la lista, en base 36), el color exacto en seis cifras y una letra con el baile. Quien tenga la app de antes solo recibe las seis primeras, con el color de la lista más parecido.
// Las piezas y los bailes nuevos se añaden siempre al final, o a la gente le cambiaría el suyo.
const TRAZO = '#2B1206', RAYA = `fill="none" stroke="${TRAZO}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`, ROJO = '#C8102E';
const TINTES = [['Amarillo', '#F9B71C'], ['Salmón', '#F58A6B'], ['Verde', '#7CC6A4'], ['Azul', '#7FB7E6'], ['Rosa', '#EE9BBE'], ['Morado', '#C3A2E3'], ['Vainilla', '#F2D06B'], ['Naranja', '#F79A3E'], ['Turquesa', '#4FC6C0'], ['Oliva', '#A9BF45'], ['Barro', '#CF9A72'], ['Gris', '#CDD3D8'], ['Eléctrico', '#0001F2']];
// El color puede ser cualquiera. Sobre uno oscuro, las líneas de la cara van en claro y lo relleno, con borde claro; sobre uno casi blanco se perfilan los ojos
const cifras = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), claridad = h => cifras(h).map(x => (x /= 255) <= .04 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0);
const aclarar = s => s.replaceAll(`stroke="${TRAZO}"`, 'stroke="#FFFAEC"').replace(/(<path [^>]*)fill="#2B1206"/g, '$1fill="#2B1206" stroke="#FFFAEC" stroke-width="2"');
const perfilar = s => s.replaceAll('fill="#fff"', `fill="#fff" stroke="${TRAZO}" stroke-width="1.600"`);
const masParecido = h => { const a = cifras(h), d = TINTES.map(([, t]) => cifras(t).reduce((n, x, i) => n + (x - a[i]) ** 2, 0)); return d.indexOf(Math.min(...d)); };
// y: dónde se apoya el gorro. tras: lo que va por detrás del cuerpo
const espumita = x => `<g class="espumita" fill="#FFFAEC"><circle cx="${30 + x}" cy="32" r="10"/><circle cx="44" cy="27" r="12"/><circle cx="59" cy="28" r="11"/><circle cx="${71 - x}" cy="33" r="9"/></g>`;
const VASOS = [
  { n: 'Caña', y: 30, d: 'M22 34H78L72 98Q71 104 65 104H35Q29 104 28 98Z', mas: espumita(0) },
  { n: 'Botellín', y: 12, d: 'M42 14H58V32Q76 40 76 56V98Q76 104 70 104H30Q24 104 24 98V56Q24 40 42 32Z', mas: '<rect x="39" y="8" width="22" height="9" rx="3" fill="#FFFAEC"/>' },
  { n: 'Lata', y: 28, d: 'M30 30H70Q76 30 76 37V97Q76 104 69 104H31Q24 104 24 97V37Q24 30 30 30Z', mas: '<rect x="28" y="24" width="44" height="9" rx="4" fill="#D9DEE2"/>' },
  { n: 'Jarra', y: 30, d: 'M25 34H75V97Q75 104 68 104H32Q25 104 25 97Z', mas: espumita(2), tras: c => `<path d="M74 46H84Q92 46 92 55V78Q92 87 84 87H74" fill="none" stroke="${c}" stroke-width="8"/>` },
  { n: 'Copa', y: 30, d: 'M27 30H73Q84 62 71 82Q64 92 55 94V98H66Q70 98 70 104H30Q30 98 34 98H45V94Q36 92 29 82Q16 62 27 30Z', mas: '<path d="M27 30H73L75.500 38H24.500Z" fill="#FFFAEC" opacity=".75"/>' },
  { n: 'Cubata', y: 28, d: 'M24 28H76L73 98Q73 104 67 104H33Q27 104 27 98Z', mas: '<path d="M24 28H76L75.400 42H24.600Z" fill="#FFFAEC" opacity=".6"/><rect x="31" y="31" width="13" height="13" rx="3" fill="#fff" transform="rotate(-12 37 37)"/><rect x="47" y="33" width="12" height="12" rx="3" fill="#fff" transform="rotate(14 53 39)"/>', tras: () => '<circle cx="77" cy="30" r="12" fill="#F7DC4B" stroke="#E0B21A" stroke-width="3"/>' },
  { n: 'Botijo', y: 28, d: 'M50 30Q82 32 82 68Q82 104 62 104H38Q18 104 18 68Q18 32 50 30Z', mas: '', tras: c => `<path d="M34 40Q32 14 50 14T66 40" fill="none" stroke="${c}" stroke-width="7"/><path d="M74 46L86 30L93 35L82 56Z" fill="${c}"/>` },
  { n: 'Barril', y: 28, d: 'M30 28H70Q86 66 70 104H30Q14 66 30 28Z', mas: `<path d="M27.500 36H72.500M27.500 96H72.500" stroke="${TRAZO}" stroke-opacity=".35" stroke-width="5"/>` }];
const dosOjos = (dentro = '') => `<g class="ojos"><circle cx="40" cy="60" r="8" fill="#fff"/><circle cx="60" cy="60" r="8" fill="#fff"/>${dentro || `<circle cx="41" cy="61" r="3.600" fill="${TRAZO}"/><circle cx="59" cy="61" r="3.600" fill="${TRAZO}"/>`}</g>`;
const corazon = x => `<path d="M${x} 69Q${x - 10} 61 ${x - 8} 56Q${x - 4} 51 ${x} 57Q${x + 4} 51 ${x + 8} 56Q${x + 10} 61 ${x} 69Z" fill="${ROJO}"/>`;
const OJOS = [
  ['Normales', dosOjos()],
  ['Gafas de sol', `<path d="M30 54H70" ${RAYA}/><path d="M31 54h17v6q0 7-8 7t-9-7zM52 54h17v6q0 7-8 7t-9-7z" fill="${TRAZO}"/>`],
  ['Gafas de ver', dosOjos() + `<g ${RAYA} style="stroke-width:3"><circle cx="39" cy="60" r="10.500"/><circle cx="61" cy="60" r="10.500"/></g>`],
  ['Guiño', `<g class="ojos"><circle cx="40" cy="60" r="8" fill="#fff"/><circle cx="41" cy="61" r="3.600" fill="${TRAZO}"/></g><path d="M53 62Q60 54 67 62" ${RAYA}/>`],
  ['Enamorados', corazon(39) + corazon(61)],
  ['De resaca', dosOjos() + `<path d="M31 60a9 9 0 0 1 18 0zM51 60a9 9 0 0 1 18 0z" fill="${TRAZO}" fill-opacity=".55"/><path d="M34 71q5 3 11 0M55 71q6 3 11 0" ${RAYA} style="stroke-width:2"/>`],
  ['Sorpresa', '<g class="ojos">' + [39, 61].map(x => `<circle cx="${x}" cy="59" r="10" fill="#fff"/><circle cx="${x}" cy="59" r="2.800" fill="${TRAZO}"/>`).join('') + '</g>'],
  ['Parche', dosOjos() + `<path d="M28 48L72 56" ${RAYA} style="stroke-width:3"/><path d="M51 53H70V60Q70 69 60.500 69T51 60Z" fill="${TRAZO}"/>`]];
const BOCAS = [
  ['Nada', ''],
  ['Bigote', `<path d="M50 72q-6-6-15 1q8 3 15 0q7 3 15 0q-9-7-15-1" fill="${TRAZO}"/>`],
  ['Barba', `<path d="M31 68Q33 73 41 72Q50 69 59 72Q67 73 69 68Q71 92 50 93Q29 92 31 68ZM42 77Q50 85 58 77Q50 75 42 77Z" fill="#6B3A1E" fill-rule="evenodd"/>`],
  ['Lengua', `<path d="M47 79H57V84Q57 89 52 89T47 84Z" fill="#F06C4F" stroke="${TRAZO}" stroke-width="2"/>`],
  ['Mofletes', '<circle cx="33" cy="73" r="5" fill="#E8405E" opacity=".6"/><circle cx="67" cy="73" r="5" fill="#E8405E" opacity=".6"/>'],
  ['Palillo', '<path d="M57 78L73 70" stroke="#FFFAEC" stroke-width="5" stroke-linecap="round"/><path d="M57 78L73 70" stroke="#B9793F" stroke-width="2.600" stroke-linecap="round"/>'],
  ['Labios', `<path d="M39 77Q45 71 50 75Q55 71 61 77Q50 87 39 77Z" fill="${ROJO}"/><path d="M40 77H60" stroke="#7D0A1C" stroke-width="1.800"/>`],
  ['Paletas', `<path d="M45 78H55V84.500H45Z" fill="#fff" stroke="${TRAZO}" stroke-width="2"/><path d="M50 78V84" stroke="${TRAZO}" stroke-width="1.500"/>`]];
// El gorro se dibuja con el cero en el borde del vaso. El número es lo que sube, para poner encima la corona
const flor = (x, y, r, c) => [0, 72, 144, 216, 288].map(a => `<circle cx="${x + r * Math.sin(a * Math.PI / 180)}" cy="${y - r * Math.cos(a * Math.PI / 180)}" r="${r * .8}" fill="${c}"/>`).join('').replace(/\d+\.\d{3,}/g, z => (+z).toFixed(1)) + `<circle cx="${x}" cy="${y}" r="${r * .7}" fill="#FFD84D"/>`;
const GORROS = [
  ['Nada', '', 4],
  ['Gorra', `<path d="M50 -2q-20 0-22 13h44q-2-13-22-13" fill="${ROJO}"/><path d="M68 11h16" ${RAYA} style="stroke:${ROJO};stroke-width:6"/>`, 2],
  ['Cordobés', `<path d="M33 6L35 -13H65L67 6Z" fill="${TRAZO}"/><path d="M33.500 1H66.500L67 6H33Z" fill="${ROJO}"/><ellipse cx="50" cy="7" rx="35" ry="4.500" fill="${TRAZO}"/>`, 12],
  ['Boina', `<path d="M24 5Q22 -9 48 -11Q80 -11 78 3Q72 9 50 9T24 5Z" fill="#26364D"/><path d="M50 -10V-16" ${RAYA} style="stroke:#26364D"/>`, 12],
  ['Chistera', `<path d="M35 5L32 -22H68L65 5Z" fill="#3A2A5C"/><path d="M34.300 -3H65.700L65 5H35Z" fill="#F9B71C"/><rect x="24" y="3" width="52" height="6" rx="3" fill="#3A2A5C"/>`, 21],
  ['Tupé', '<path d="M30 10Q24 -8 42 -12Q68 -18 74 -6Q64 -8 62 -3Q70 0 70 10Q60 1 50 3T30 10Z" fill="#5A2E14"/>', 12],
  ['Clavel', flor(66, 4, 7, '#E4364F'), 4],
  ['Fiesta', '<path d="M34 8L50 -24L66 8Q50 13 34 8Z" fill="#1D74C4"/><path d="M40 -4L60 -4M37 3L63 3" stroke="#FFD84D" stroke-width="4"/><circle cx="50" cy="-24" r="5" fill="#E4364F"/>', 26]];
const CUELLOS = [
  ['Nada', ''],
  ['Pajarita', `<path d="M50 104l-13-7v14zM50 104l13-7v14z" fill="${ROJO}"/>`],
  ['Corbata', `<path d="M45 88H55L53 94L57 108L50 115L43 108L47 94Z" fill="#1D74C4"/><path d="M45 88H55L53 94H47Z" fill="#0F4F8C"/>`],
  ['Bufanda', '<path d="M24 87Q50 97 76 87V95Q50 105 24 95Z" fill="#0F6B3C"/><path d="M60 94L70 92L72 113H61Z" fill="#0F6B3C"/><path d="M61 107H71.500" stroke="#FFFAEC" stroke-width="3"/>'],
  ['Pañuelo', `<path d="M25 88Q50 95 75 88L73 93Q62 97 58 99L50 112L42 99Q38 97 27 93Z" fill="${ROJO}"/>`],
  ['Collar hawaiano', [[27, 88], [35, 94], [45, 98], [55, 98], [65, 94], [73, 88]].map(([x, y], i) => flor(x, y, 3.6, ['#EE5A9A', '#FFFAEC', '#8E5BD0'][i % 3])).join('')],
  ['Medalla', `<path d="M38 88L50 99L62 88" fill="none" stroke="${ROJO}" stroke-width="4"/><circle cx="50" cy="103" r="8" fill="#FFD84D" stroke="#C48A00" stroke-width="2"/>`],
  ['Cencerro', `<path d="M27 89Q50 98 73 89" fill="none" stroke="#6B3A1E" stroke-width="4"/><path d="M44 95H56L59 109H41Z" fill="#E0A92E" stroke="#8A5A00" stroke-width="2"/><circle cx="50" cy="111" r="3" fill="#8A5A00"/>`]];
// Las barbas van por debajo de la sonrisa; las otras la sustituyen. premios.js añade las suyas
const BARBAS = new Set([2]), SIN_BOCA = new Set([6]), SIN_LETRA = new Set();
// Bailes propios, no copiados de ningún juego. Los movimientos están en styles.css (.b0, .b1…). El segundo dato es lo que lleva en la mano
const BAILES = [['Saltitos', ''], ['Molinillo', ''], ['La ola', ''], ['Sevillana', ''], ['Robot', ''], ['Peonza', ''], ['Flan', ''], ['Brindis', '<text class="trasto" x="92" y="42" text-anchor="middle" font-size="26">🍺</text>'], ['Voltereta', ''], ['Gallina', ''], ['Conga', ''], ['Guitarreo', '<text class="trasto" x="52" y="105" text-anchor="middle" font-size="40">🎸</text>']];
const PIEZAS = [['Vaso', VASOS.map(v => v.n)], ...[['Color', TINTES], ['Ojos', OJOS], ['Boca', BOCAS], ['Cabeza', GORROS], ['Cuello', CUELLOS], ['Baile', BAILES]].map(([n, l]) => [n, l.map(x => x[0])])];
const COLOR = 1, BAILE = 6, EXACTO = 7; // sitios en la lista de caraDe(): los apartados de PIEZAS y, al final, el color exacto

const numeroDe = s => [...s].reduce((a, x) => (a * 31 + x.codePointAt(0)) >>> 0, 7);
function caraDeNombre(s) { const h = numeroDe(s), e = (h >>> 7) % 5; const c = (h >>> 3) % 7; return [h % 3, c, +(e === 1), +(e === 2), +(e === 3), +(e === 4), (h >>> 11) % BAILES.length, TINTES[c][1]]; }
// Viene de otros móviles: solo vale con esa forma, y una pieza que esta versión no conoce se queda en la primera. Sin baile (app anterior), el de su nombre
function leerCara(c, nombre) {
  const m = typeof c === 'string' && /^([0-9a-z]{6})(?:([0-9a-f]{6})([0-9a-z]))?$/.exec(c); if (!m) return null;
  const n = (x, i) => { const k = parseInt(x, 36); return k < PIEZAS[i][1].length ? k : 0; }, l = [...m[1]].map(n);
  return [...l, m[3] ? n(m[3], BAILE) : caraDeNombre(nombre)[BAILE], m[2] ? '#' + m[2].toUpperCase() : TINTES[l[COLOR]][1]];
}
const escribirCara = l => l.slice(0, BAILE).map(n => n.toString(36)).join('') + l[EXACTO].slice(1).toLowerCase() + l[BAILE].toString(36);
const caraDe = q => leerCara(q.yo && P?.cara || q.cara, String(q.nombre)) || caraDeNombre(String(q.nombre));
// gesto: 'gana', 'bien' o 'duerme' (aún no ha pasado por la app en ese periodo)
function personaje(q, gesto = 'bien', baila = false) {
  const [v, , o, b, g, k, baile, piel] = caraDe(q), c = VASOS[v], luz = claridad(piel), i = (String(q.nombre).match(/[\p{L}\p{N}]/u)?.[0] || '?').toUpperCase(), dormido = gesto === 'duerme', gana = gesto === 'gana', claro = luz < .16 ? aclarar : luz > .75 ? perfilar : s => s, canto = luz < .03 ? 'stroke="#FFFAEC" stroke-opacity=".45" stroke-width="2"' : luz > .75 ? `stroke="${TRAZO}" stroke-opacity=".4" stroke-width="2"` : '';
  baila &&= !dormido;
  const ojos = claro(dormido ? `<path d="M34 60q6 5 12 0M54 60q6 5 12 0" ${RAYA}/>` : OJOS[o][1]);
  const boca = claro(dormido ? `<circle cx="50" cy="${BARBAS.has(b) ? 79 : 76}" r="4" fill="${TRAZO}"/>` : SIN_BOCA.has(b) ? '' : gana ? `<path d="M38 73H62Q60 86 50 86T38 73Z" fill="${TRAZO}"/><path d="M45 83q5-5 10 0q-5 4-10 0" fill="#F06C4F"/>` : `<path d="M41 75Q50 83 59 75" ${RAYA}/>`);
  const pelo = b === 1 ? claro(BOCAS[1][1]) : BOCAS[b][1], letra = k < 2 && !SIN_LETRA.has(b) ? `<text x="50" y="100" text-anchor="middle" font-size="13" font-weight="800" fill="${claro === aclarar ? '#FFFAEC' : TRAZO}" font-family="Sofia,sans-serif">${esc(i)}</text>` : '';
  // En algunos bailes los brazos pasan por delante
  const brazos = `<path class="bi" d="${gana && !baila ? 'M25 72Q6 62 8 42' : 'M25 70Q12 76 14 90'}" ${RAYA}/><path class="bd" d="${gana && !baila ? 'M75 72Q94 62 92 42' : 'M75 70Q88 76 86 90'}" ${RAYA}/>`, delante = baila && [1, 3, 11].includes(baile);
  return `<svg class="muneco-a ${gesto}${baila ? ` baila b${baile}` : ''}" viewBox="0 -24 100 146" aria-hidden="true"><g class="todo">${c.tras?.(piel) || ''}<g class="patas"><path class="pi" d="M40 102V116H33" ${RAYA}/><path class="pd" d="M60 102V116H67" ${RAYA}/>${delante ? '' : brazos}</g><path d="${c.d}" fill="${piel}" ${canto}/>${c.mas}${BARBAS.has(b) ? pelo + boca : boca + (dormido && b === 3 ? '' : pelo)}${ojos}${letra}${CUELLOS[k][1]}<g transform="translate(0 ${c.y})">${GORROS[g][1]}</g>${gana ? `<text x="50" y="${c.y - GORROS[g][2] - 2}" text-anchor="middle" font-size="26">👑</text>` : ''}${dormido ? `<text x="78" y="${c.y + 2}" font-size="18">💤</text>` : ''}${baila ? BAILES[baile][1] : ''}${delante ? `<g class="patas">${brazos}</g>` : ''}</g></svg>`;
}

/* ---------- El espejo ---------- */
let cara = null, apartado = 0;
const suelto = () => !TINTES.some(t => t[1] === cara[EXACTO]);
const conCara = (l, baila) => personaje({ nombre: P?.nombre || 'Tú', cara: escribirCara(l) }, 'bien', baila);
const miCara = () => caraDe({ yo: true, nombre: P?.nombre || 'Tú', cara: amigos?.find(q => q.yo)?.cara });
function quedarse(l) { sellar({ cara: escribirCara(l), caraSinMandar: true }); dicho = null; repintarAmigos(); if (vista === 'medallas') pintarMedallas(); mandarNumeros(true); }
function pintarEspejo() {
  const [n, l] = PIEZAS[apartado], y = $('#espejo').scrollTop, falta = candados(), cerrada = cara.map((j, i) => falta(i, j)).find(Boolean);
  $('#espejo').innerHTML = `<div class="asa"><h2>Tu personaje</h2><button class="cerrar" aria-label="Cerrar">✕</button></div>
  <div class="luna">${conCara(cara, apartado === BAILE)}<button class="ficha-op" data-azar>Al azar</button></div>
  <div class="partes" role="group" aria-label="Qué cambiar">${PIEZAS.map(([x], i) => `<button data-parte="${i}" aria-pressed="${i === apartado}">${x}</button>`).join('')}</div>
  <div class="piezas${apartado === COLOR ? ' tintes' : ''}" role="group" aria-label="${n}">${l.map((x, i) => `<button data-pieza="${i}" aria-pressed="${apartado === COLOR ? TINTES[i][1] === cara[EXACTO] : i === cara[apartado]}" ${falta(apartado, i) ? 'class="cerrada"' : ''} aria-label="${x}${falta(apartado, i) ? ', sin desbloquear' : ''}">${apartado === COLOR ? `<i style="background:${TINTES[i][1]}"></i>` : conCara(cara.map((z, j) => j === apartado ? i : z), apartado === BAILE)}<small>${x}</small></button>`).join('')}${apartado === COLOR ? `<label class="${suelto() ? 'si' : ''}"><input type="color" value="${cara[EXACTO].toLowerCase()}" aria-label="Otro color, el que quieras"><i ${suelto() ? `style="background:${cara[EXACTO]}"` : ''}></i><small>El que sea</small></label>` : ''}</div>
  <div class="pie">${cerrada ? `<p role="status">🔒 ${pista(cerrada)}</p>` : ''}<button class="boton" data-guarda ${cerrada ? 'disabled' : ''}>${cerrada ? 'Aún sin desbloquear' : 'Me lo quedo'}</button></div>`;
  $('#espejo').scrollTop = y;
}
function abrirEspejo() { cara = miCara(); apartado = 0; pintarEspejo(); $('#espejo').showModal(); $('#espejo').scrollTop = 0; }
$('#espejo').addEventListener('click', e => {
  const x = e.target.closest('button')?.dataset; if (!x) return;
  const volver = s => { pintarEspejo(); $('#espejo ' + s).focus({ preventScroll: true }); };
  if (x.parte) { apartado = +x.parte; volver(`[data-parte="${x.parte}"]`); }
  if (x.pieza) { cara[apartado] = +x.pieza; if (apartado === COLOR) cara[EXACTO] = TINTES[+x.pieza][1]; volver(`[data-pieza="${x.pieza}"]`); }
  if ('azar' in x) { const falta = candados(); cara = PIEZAS.map(([, l], i) => azar(l.map((_, j) => j).filter(j => !falta(i, j)))); cara[EXACTO] = '#' + Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, '0').toUpperCase(); cara[COLOR] = masParecido(cara[EXACTO]); volver('[data-azar]'); }
  if ('guarda' in x) { $('#espejo').close(); quedarse(cara); }
});
// Mientras el selector del móvil está abierto no se repinta la hoja, o se cerraría: solo cambian el personaje y la muestra
$('#espejo').addEventListener('input', e => {
  if (e.target.type !== 'color' || !/^#[0-9a-f]{6}$/i.test(e.target.value)) return;
  cara[EXACTO] = e.target.value.toUpperCase(); cara[COLOR] = masParecido(cara[EXACTO]);
  $('#espejo .luna svg').outerHTML = conCara(cara); const l = e.target.parentNode; l.classList.add('si'); l.querySelector('i').style.background = cara[EXACTO];
  $$('#espejo [data-pieza]').forEach((b, i) => b.setAttribute('aria-pressed', TINTES[i][1] === cara[EXACTO]));
});
