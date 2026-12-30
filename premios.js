'use strict';
// Los accesorios del personaje que se desbloquean con medallas (medallas.js). Las piezas de munecos.js son de todos.
// id de la medalla: [apartado, nombre, dibujo, extra]. apartado: O ojos, B boca, G cabeza, K cuello, V vaso. extra: en la cabeza, lo que sube; en la boca, 'barba' va por debajo de la sonrisa y 'boca' la sustituye.
// Se guardan por su orden: los nuevos, siempre al final. Cada apartado admite 36 contando los de munecos.js.
const linea = (d, c = TRAZO, g = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"/>`, mancha = (d, c) => `<path d="${d}" fill="${c}"/>`, bola = (x, y, r, c, mas = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${mas}/>`;
const estrellaEn = (x, y, r, c, mas = '') => `<polygon points="${puntas(5, x, y, r, r * .45)}" fill="${c}" ${mas}/>`, corazonEn = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 9Q-11 1 -9 -5Q-5 -10 0 -4Q5 -10 9 -5Q11 1 0 9Z" fill="${c}"/>`;
const hojaTrebol = a => `<path d="M50 -10Q37 -18 40 -27Q45 -33 50 -26Q55 -33 60 -27Q63 -18 50 -10Z" transform="rotate(${a} 50 -10)" fill="#1E9A4B"/>`;
const pupilas = (c = TRAZO) => bola(41, 61, 3.6, c) + bola(59, 61, 3.6, c);
const PREMIOS = {
  // Cervezas
  guinness: ['G', 'Trébol', linea('M50 -10Q51 2 46 9', '#147A3A', 4) + [-100, 100, 0].map(hojaTrebol).join('') + bola(50, -10, 2.5, '#147A3A'), 24],
  patricio: ['G', 'Sombrero de duende', mancha('M34 5L36 -24H64L66 5Z', '#1E9A4B') + mancha('M35 -6H65L66 4H34Z', '#1B1B1B') + '<rect x="44" y="-8" width="12" height="12" rx="2" fill="none" stroke="#FFD84D" stroke-width="3.500"/><rect x="21" y="2" width="58" height="7" rx="3.500" fill="#147A3A"/>', 24],
  vuelta: ['G', 'Casco de ciclista', mancha('M22 8Q22 -20 50 -20T78 8Q50 1 22 8Z', '#F06C4F') + linea('M34 0Q36 -11 42 -15M50 0V-15M66 0Q64 -11 58 -15', TRAZO, 5), 19],
  guiri: ['K', 'Cámara de fotos', linea('M27 88L40 98M73 88L60 98', TRAZO, 3) + '<rect x="35" y="94" width="30" height="20" rx="4" fill="#3A3F45"/><rect x="40" y="90" width="9" height="6" rx="2" fill="#3A3F45"/>' + bola(50, 104, 7, '#CDD3D8') + bola(50, 104, 4, '#1D74C4') + bola(60, 98, 1.6, '#FFD84D')],
  madrid: ['G', 'Orejas de gato', mancha('M24 9L27 -17L46 3ZM76 9L73 -17L54 3Z', '#3B3036') + mancha('M29 3L30.500 -9L39 1ZM71 3L69.500 -9L61 1Z', '#EE9BBE'), 14],
  barna: ['G', 'Barretina', mancha('M26 7Q26 -20 50 -22Q78 -22 84 -4Q86 6 78 8Q76 -4 68 -4Q74 4 72 7Z', '#C8102E') + '<rect x="24" y="1" width="50" height="9" rx="4" fill="#2A1713"/>', 21],
  galicia: ['K', 'Concha de peregrino', linea('M28 88Q50 98 72 88', '#6B3A1E', 3) + mancha('M50 114Q33 107 37 97Q43 90 50 91Q57 90 63 97Q67 107 50 114Z', '#FFF3DC') + linea('M50 112V93M50 112L42 95M50 112L58 95', '#D98A6B', 1.8)],
  andalucia: ['G', 'Peineta', mancha('M28 8Q22 -28 50 -30Q78 -28 72 8Q50 -2 28 8Z', '#8E4A1C') + linea('M36 -1Q34 -18 50 -21Q66 -18 64 -1M44 -3Q44 -11 50 -13Q56 -11 56 -3', '#F2D49B', 2.5) + flor(28, 5, 5.5, '#E4364F'), 28],
  alemania: ['G', 'Sombrero tirolés', mancha('M31 4Q33 -20 44 -21Q50 -16 58 -20Q68 -16 69 4Z', '#3E7A44') + mancha('M31 -2H69V4H31Z', '#C99A2E') + '<ellipse cx="50" cy="6" rx="31" ry="4.500" fill="#2C5C33"/>' + mancha('M65 1Q66 -18 77 -26Q80 -10 69 2Z', '#FFFAEC') + linea('M67 0L75 -20', '#C8102E', 1.8), 24],
  belgica: ['B', 'Patata frita', mancha('M55 75L78 64L81 70L58 81Z', '#F9C846') + linea('M60 77L78 68.500', '#E0982A', 1.5)],
  mexico: ['B', 'Gajo de lima', mancha('M38 74H62Q61 87 50 87T38 74Z', '#4F9E2F') + mancha('M41 75H59Q58 84 50 84T41 75Z', '#CFE87A') + linea('M50 76V83M50 76L44 81M50 76L56 81', '#7DB843', 1.3), 'boca'],
  japon: ['G', 'Cinta japonesa', linea('M76 8L90 1M76 10L89 14', '#FFFAEC', 5) + '<rect x="23" y="4" width="54" height="10" rx="2" fill="#FFFAEC" stroke="#E3CFA6"/>' + bola(50, 9, 4.2, ROJO), 2],
  negras: ['O', 'Antifaz', mancha('M26 53Q38 46 50 53Q62 46 74 53Q76 70 62 71Q54 71 50 65Q46 71 38 71Q24 70 26 53Z', '#2A1A33') + '<g class="ojos"><ellipse cx="40" cy="60" rx="6" ry="5" fill="#fff"/><ellipse cx="60" cy="60" rx="6" ry="5" fill="#fff"/>' + bola(41, 60, 2.8, '#1B1B1B') + bola(59, 60, 2.8, '#1B1B1B') + '</g>'],
  trigo: ['B', 'Espiga', linea('M56 78L76 67', '#C99A2E', 2.5) + [[70, 71], [75, 68], [80, 65]].map(([x, y]) => `<ellipse cx="${x}" cy="${y - 3.5}" rx="4" ry="2.200" fill="#E8B62D" transform="rotate(-55 ${x} ${y - 3.5})"/><ellipse cx="${x + 2}" cy="${y + 2}" rx="4" ry="2.200" fill="#E8B62D" transform="rotate(5 ${x + 2} ${y + 2})"/>`).join('')],
  artesana: ['B', 'Barba de cervecero', mancha('M28 66Q32 73 41 71Q50 68 59 71Q68 73 72 66Q76 92 62 100Q56 112 50 112T38 100Q24 92 28 66ZM42 76Q50 84 58 76Q50 73 42 76Z', '#B5541C').replace('fill=', 'fill-rule="evenodd" fill=') + linea('M40 90Q43 98 46 101M60 90Q57 98 54 101', '#8A3A10', 2), 'barba'],
  maestro: ['G', 'Chapa de botella', `<polygon points="${puntas(14, 50, -8, 19, 16)}" fill="#D9A32B"/>` + bola(50, -8, 12.5, '#C8102E') + estrellaEn(50, -8, 8, '#FFFAEC'), 25],
  // Vinos y tintos
  vino: ['K', 'Racimo de uvas', linea('M50 88V93', '#6B3A1E', 3) + mancha('M50 92Q58 84 64 90Q58 96 50 92Z', '#4F9E2F') + [[43, 96], [50, 97], [57, 96], [46.5, 102], [53.5, 102], [50, 108]].map(([x, y]) => bola(x, y, 4.4, '#7B2D8E', 'stroke="#5A1C6B" stroke-width="1"')).join('')],
  tresvinos: ['V', 'Porrón', { y: 18, d: 'M41 20H59V34Q60 42 74 58Q84 78 79 98Q77 104 69 104H31Q23 104 21 98Q16 78 26 58Q40 42 41 34Z', mas: '<rect x="38" y="16" width="24" height="7" rx="3" fill="#FFFAEC"/>', tras: c => `<path d="M70 58L95 28L100 32L80 80Z" fill="${c}"/>` }],
  corcho: ['V', 'Botella de champán', { y: 12, d: 'M43 14H57V30Q79 40 79 62V98Q79 104 73 104H27Q21 104 21 98V62Q21 40 43 30Z', mas: mancha('M42 12H58V29Q63 33 68 36Q50 45 32 36Q37 33 42 29Z', '#E8C24A') + '<rect x="40" y="7" width="20" height="8" rx="3" fill="#C99A5B"/>' }],
  rebujito: ['K', 'Pañuelo de lunares', mancha('M25 88Q50 95 75 88L73 93Q62 97 58 99L50 112L42 99Q38 97 27 93Z', '#0F6B3C') + [[34, 92.5], [43, 94.5], [57, 94.5], [66, 92.5], [50, 98], [50, 105]].map(([x, y]) => bola(x, y, 1.8, '#FFFAEC')).join('')],
  kalimotxo: ['B', 'Morros de tinto', mancha('M36 73Q50 69 64 73Q65 88 50 89T36 73Z', '#7A1230').replace('/>', ' opacity=".55"/>') + linea('M41 75Q50 83 59 75'), 'boca'],
  verano: ['G', 'Sombrero de paja', mancha('M34 5Q32 -19 50 -19T66 5Z', '#E8C46A') + mancha('M33.500 -3H66.500L67 5H33Z', '#C8102E') + '<ellipse cx="50" cy="7" rx="37" ry="5.500" fill="#E8C46A"/>' + linea('M16 8Q50 15 84 8', '#C99A2E', 1.8), 18],
  invierno: ['G', 'Gorro de lana', mancha('M25 5Q25 -21 50 -21T75 5Z', '#1D74C4') + linea('M30 -6L36 -11L42 -6L48 -11L54 -6L60 -11L66 -6L71 -10', '#FFFAEC', 3) + '<rect x="22" y="1" width="56" height="10" rx="5" fill="#FFFAEC" stroke="#CDD3D8"/>' + bola(50, -23, 6.5, '#FFFAEC', 'stroke="#CDD3D8"'), 27],
  vermut: ['B', 'Aceituna en palillo', linea('M55 79L80 66', '#B9793F', 2.4) + '<ellipse cx="72" cy="70" rx="7" ry="5.500" fill="#7E9B3A" transform="rotate(-27 72 70)"/>' + bola(77, 67.5, 2, '#C8102E')],
  sidra: ['G', 'Montera asturiana', mancha('M27 9L31 -14Q50 -30 63 -20L73 9Q50 1 27 9Z', '#1F2A44') + mancha('M27 9L29 -2Q50 -10 71 -1L73 9Q50 1 27 9Z', '#33456B'), 23],
  sumiller: ['K', 'Catavino de plata', linea('M30 88L50 100L70 88', '#8A929A', 3) + bola(50, 105, 9, '#CDD3D8', 'stroke="#8A929A" stroke-width="2"') + bola(50, 105, 5, '#7A1230')],
  // Cubatas
  ron: ['G', 'Sombrero pirata', mancha('M18 9Q24 -10 38 -12Q50 -28 62 -12Q76 -10 82 9Q50 -4 18 9Z', '#1B1B1B') + bola(50, -10, 5.5, '#FFFAEC') + '<rect x="46.500" y="-6.500" width="7" height="4" rx="1" fill="#FFFAEC"/>' + bola(48, -10, 1.4, '#1B1B1B') + bola(52, -10, 1.4, '#1B1B1B') + linea('M41 -3L59 1M59 -3L41 1', '#FFFAEC', 2), 20],
  ginebra: ['O', 'Monóculo', dosOjos() + `<circle cx="60" cy="60" r="11" fill="none" stroke="#D9A32B" stroke-width="3"/>` + linea('M70 65Q77 76 73 90', '#D9A32B', 1.8)],
  whisky: ['K', 'Bufanda escocesa', mancha('M24 87Q50 97 76 87V96Q50 106 24 96ZM60 95L71 92L73 113H61Z', '#B3151E') + linea('M35 91V101M50 94V103M65 91V112M25 92Q50 102 75 92', '#1F3F6B', 2.2) + linea('M39 92V101M54 94V103M61 106H72', '#FFD84D', 1.2)],
  vodka: ['G', 'Gorro ruso', mancha('M27 4Q25 -20 50 -20T73 4Z', '#7A5238') + mancha('M23 -8Q50 -16 77 -8V6Q50 9 23 6Z', '#A67C57') + mancha('M23 2Q16 18 21 27Q29 26 28 5ZM77 2Q84 18 79 27Q71 26 72 5Z', '#A67C57') + estrellaEn(50, -6, 5.5, '#C8102E'), 19],
  jager: ['G', 'Astas de ciervo', linea('M36 5Q28 -8 27 -26M30 -12L18 -19M33 -4L20 -4M64 5Q72 -8 73 -26M70 -12L82 -19M67 -4L80 -4', '#8A5424', 5), 12],
  jack: ['G', 'Sombrero vaquero', mancha('M34 4Q32 -20 42 -21Q50 -14 58 -21Q68 -20 66 4Z', '#8A5424') + mancha('M33.500 -3H66.500L66.500 4H33.500Z', '#2A1713') + mancha('M13 -4Q20 9 50 9T87 -4Q84 15 50 15T13 -4Z', '#A5672F'), 21],
  rosa: ['O', 'Gafas de corazón', linea('M28 57H72', '#C2185B', 3) + corazonEn(39, 60, 1.25, '#E8407F') + corazonEn(61, 60, 1.25, '#E8407F') + linea('M34 57L36 55M56 57L58 55', '#fff', 2)],
  familias: ['K', 'Cadena de oro', [[27, 88], [32, 93], [38, 97], [44, 100], [56, 100], [62, 97], [68, 93], [73, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="none" stroke="#E0A92E" stroke-width="2.400"/>`).join('') + bola(50, 106, 8, '#FFD84D', 'stroke="#C48A00" stroke-width="2"') + '<text x="50" y="110.500" text-anchor="middle" font-size="12" font-weight="800" fill="#8A5A00" font-family="Sofia,sans-serif">€</text>'],
  mezclas: ['O', 'Gafas 3D', linea('M27 55H73', '#F4F4F4', 5) + '<rect x="28" y="52" width="21" height="16" rx="3" fill="#E23A3A" stroke="#F4F4F4" stroke-width="3"/><rect x="51" y="52" width="21" height="16" rx="3" fill="#2F9BE0" stroke="#F4F4F4" stroke-width="3"/>'],
  palo: ['B', 'Dientes apretados', `<rect x="37" y="72" width="26" height="12" rx="5" fill="#fff" stroke="${TRAZO}" stroke-width="3"/>` + linea('M37 78H63M44 72V84M50 72V84M56 72V84', TRAZO, 1.5), 'boca'],
  misterio: ['O', 'Mareo', [40, 60].map(x => bola(x, 60, 9, '#fff') + linea(`M${x} 60q2 -3 4 0t-4 4t-7 -4t7 -7t8 5`, TRAZO, 2)).join('')],
  // Cócteles
  sombrillita: ['G', 'Sombrillita', linea('M58 9L46 -27', '#B9793F', 3) + mancha('M20 -9Q30 -36 52 -32Q72 -29 76 -20Q66 -21 60 -17Q50 -20 42 -14Q30 -16 20 -9Z', '#F06C4F') + mancha('M42 -14Q40 -28 48 -32Q60 -28 60 -17Q50 -20 42 -14Z', '#FFD84D'), 30],
  coctelera: ['K', 'Pajarita de lunares', mancha('M50 103L34 94V113ZM50 103L66 94V113Z', '#5B3A8C') + '<rect x="46" y="98" width="8" height="10" rx="3" fill="#3F2566"/>' + [[38, 100], [39, 107], [62, 100], [61, 107]].map(([x, y]) => bola(x, y, 1.7, '#FFFAEC')).join('')],
  bond: ['K', 'Esmoquin', mancha('M28 88L50 113L72 88L73 104Q73 112 66 112H34Q27 112 27 104Z', '#1B1B1F') + mancha('M36 90L50 112L64 90Z', '#fff') + mancha('M50 95L41 90V100ZM50 95L59 90V100Z', '#1B1B1F') + bola(50, 104, 1.4, '#1B1B1F')],
  aperitivo: ['B', 'Bigote italiano', linea('M50 72Q42 78 33 74Q27 70 30 66M50 72Q58 78 67 74Q73 70 70 66', TRAZO, 4)],
  tiki: ['V', 'Coco', { y: 28, d: 'M50 27Q82 28 82 66Q82 105 50 105Q18 105 18 66Q18 28 50 27Z', mas: '<ellipse cx="50" cy="33" rx="24" ry="6.500" fill="#FFFAEC"/>' + linea('M24 50l5 3M22 78l5 -2M76 48l-5 3M78 80l-5 -2M34 97l3 -4M66 97l-3 -4', '#2B120655', 2.5) }],
  nota: ['B', 'Perilla', linea('M41 75Q50 83 59 75') + mancha('M36 74Q42 67 50 70Q58 67 64 74Q58 72 50 73T36 74ZM43 85Q50 81 57 85Q57 97 50 98T43 85Z', '#A8763E'), 'boca'],
  cosmo: ['O', 'Pestañas', dosOjos() + linea('M31 57Q40 48 48 57M52 57Q60 48 69 57M31 56L26 51M35 52L32 46M69 56L74 51M65 52L68 46', TRAZO, 2.6)],
  tomate: ['B', 'Rama de apio', linea('M55 79L76 66', '#A9D35E', 6) + linea('M57 78L75 67', '#7DB843', 1.5) + [[78, 63], [83, 66], [80, 57]].map(([x, y]) => bola(x, y, 4.5, '#4F9E2F')).join('')],
  queimada: ['G', 'Sombrero de bruja', mancha('M31 5Q42 -14 44 -30Q54 -34 66 -26Q56 -24 58 -15Q61 -3 69 5Z', '#4A2A6B') + mancha('M33.500 0Q50 5 66 0L69 6H31Z', '#F79A3E') + '<ellipse cx="50" cy="8" rx="36" ry="5" fill="#35194F"/>', 28],
  // Chupitos
  tequila: ['G', 'Sombrero mexicano', mancha('M36 3Q38 -24 50 -24T64 3Z', '#E8B62D') + linea('M39 -9L44 -14L50 -9L56 -14L61 -9', '#C8102E', 3) + mancha('M8 -3Q14 6 50 6T92 -3Q92 15 50 15T8 -3Z', '#E8B62D') + linea('M12 3Q26 11 50 11T88 3', '#0B7A3B', 2.5), 22],
  fuego: ['B', 'Llamarada', mancha('M56 78Q68 62 72 68Q76 60 84 62Q82 66 90 68Q84 72 93 78Q84 80 88 87Q78 85 74 89Q68 88 56 78Z', '#F0641E') + mancha('M60 78Q70 70 80 75Q74 78 82 81Q70 84 60 78Z', '#FFD84D')],
  anis: ['K', 'Espumillón', linea('M25 89Q50 105 75 89', '#1E9A4B', 9) + [[31, 93], [41, 98], [50, 99.5], [59, 98], [69, 93]].map(([x, y], i) => bola(x, y, 3, ['#FFD84D', '#E4364F', '#7FB7E6'][i % 3])).join('')],
  // Con cabeza
  sin: ['G', 'Aureola', '<ellipse cx="50" cy="-13" rx="21" ry="6.500" fill="none" stroke="#C48A00" stroke-width="7"/><ellipse cx="50" cy="-13" rx="21" ry="6.500" fill="none" stroke="#FFE27A" stroke-width="4"/>', 18],
  conductor: ['G', 'Gorra de chófer', mancha('M22 -3Q24 -19 50 -19T78 -3L71 4H29Z', '#26364D') + mancha('M29 -1H71V7H29Z', '#16202F') + mancha('M28 6Q50 1 72 6Q68 16 50 16T28 6Z', '#0E141D') + estrellaEn(50, -8, 5, '#FFD84D'), 18],
  camello: ['K', 'Cantimplora', linea('M28 88L46 98M72 88L54 98', '#8A5424', 3) + bola(50, 106, 10, '#7E9B3A', 'stroke="#56702A" stroke-width="2"') + '<rect x="46" y="92" width="8" height="6" rx="2" fill="#CDD3D8"/>' + linea('M50 101Q45 107 50 110Q55 107 50 101', '#DDEFF3', 2)],
  pez: ['O', 'Gafas de buceo', linea('M25 58H75', '#16407E', 5) + '<rect x="28" y="49" width="44" height="22" rx="10" fill="#BFE6F5" stroke="#F9B71C" stroke-width="4"/>' + pupilas() + linea('M34 57L38 53', '#fff', 2.5) + linea('M76 70V44', '#E4364F', 5)],
  finde: ['B', 'Chupete', '<ellipse cx="50" cy="78" rx="12" ry="7" fill="#7FB7E6"/>' + bola(50, 78, 4, '#FFFAEC') + '<circle cx="50" cy="87" r="5" fill="none" stroke="#F9B71C" stroke-width="3"/>', 'boca'],
  semana: ['O', 'En paz', linea('M33 59Q40 66 47 59M53 59Q60 66 67 59') + bola(50, 49, 2.6, ROJO)],
  mes: ['G', 'Tonsura', mancha('M24 12Q20 -4 32 -6Q36 -1 50 -1T68 -6Q80 -4 76 12Q70 6 64 9Q57 5 50 9Q43 5 36 9Q30 6 24 12Z', '#6B3A1E'), 6],
  enero: ['G', 'Corona de laurel', linea('M25 9Q24 -8 40 -13M75 9Q76 -8 60 -13', '#3E7A44', 2.5) + [[24, 4, -80], [25, -4, -60], [31, -10, -40], [39, -15, -20], [76, 4, 80], [75, -4, 60], [69, -10, 40], [61, -15, 20]].map(([x, y, g]) => `<ellipse cx="${x}" cy="${y}" rx="3.600" ry="7" fill="#4F9E2F" transform="rotate(${g} ${x} ${y})"/>`).join(''), 18],
  aldia: ['G', 'Llama', mancha('M50 10Q28 10 31 -8Q36 -6 38 -10Q38 -24 52 -32Q52 -22 60 -16Q63 -18 62 -22Q71 -12 69 -2Q66 10 50 10Z', '#F0641E') + mancha('M50 10Q39 9 41 -2Q46 -4 50 -14Q60 -4 59 2Q58 9 50 10Z', '#FFD84D'), 30],
  // Momentos
  uvas: ['O', 'Gafas de Nochevieja', linea('M28 60H72', '#C48A00', 3) + estrellaEn(39, 60, 13, '#FFD84D', 'stroke="#C48A00" stroke-width="2"') + estrellaEn(61, 60, 13, '#FFD84D', 'stroke="#C48A00" stroke-width="2"') + bola(39, 61, 3, TRAZO) + bola(61, 61, 3, TRAZO)],
  valentin: ['B', 'Rosa entre los dientes', linea('M34 80L68 74', '#2C8A4A', 3) + mancha('M44 78Q42 71 49 71Q51 76 44 78Z', '#2C8A4A') + bola(73, 73, 7, '#D3203A') + linea('M70 73Q73 68 76 73T71 76', '#8E0F24', 1.8)],
  halloween: ['G', 'Cuernos', mancha('M27 9Q17 -8 27 -22Q29 -8 42 3ZM73 9Q83 -8 73 -22Q71 -8 58 3Z', '#C8102E'), 14],
  navidad: ['G', 'Gorro de Papá Noel', mancha('M26 5Q30 -24 54 -24Q78 -22 82 2Q74 -8 66 -8Q72 0 72 5Z', '#C8102E') + '<rect x="21" y="1" width="56" height="10" rx="5" fill="#fff" stroke="#CDD3D8"/>' + bola(82, 5, 6, '#fff', 'stroke="#CDD3D8"'), 23],
  enciclopedia: ['V', 'Trofeo', { y: 28, d: 'M23 30H77Q80 74 62 88Q57 92 57 95H67Q70 95 70 99V104H30V99Q30 95 33 95H43Q43 92 38 88Q20 74 23 30Z', mas: '<rect x="20" y="26" width="60" height="8" rx="4" fill="#FFE27A"/>', tras: c => `<path d="M26 38H12Q8 62 30 70M74 38H88Q92 62 70 70" fill="none" stroke="${c}" stroke-width="6"/>` }],
  fiel: ['K', 'Corazón colgante', linea('M29 88Q50 106 71 88', '#D9A32B', 2.5) + corazonEn(50, 104, 1.05, '#E4364F') + linea('M45 101L47 99', '#fff', 2)],
  clases: ['G', 'Birrete', mancha('M33 9V-6H67V9Q50 3 33 9Z', '#1B1B1F') + mancha('M50 -24L84 -10L50 4L16 -10Z', '#2C2C33') + linea('M50 -10L77 -7V7', '#FFD84D', 2.5) + mancha('M74 6H80L81 15H73Z', '#FFD84D'), 22],
  ruta: ['O', 'Gafas de aviador', linea('M28 54H72M46 58Q50 55 54 58', '#D9A32B', 2.5) + `<path d="M29 54H47Q49 70 38 70T29 54ZM53 54H71Q73 70 62 70T53 54Z" fill="#3E6B57" stroke="#D9A32B" stroke-width="2.500"/>` + linea('M34 58L38 64M58 58L62 64', '#ffffff99', 2)],
  meses: ['K', 'Banda de gala', mancha('M25 86L34 84L73 103L71 112Z', '#C8102E') + linea('M28 88L71 109', '#FFD84D', 1.8) + bola(68, 107, 6, '#FFD84D', 'stroke="#C48A00" stroke-width="2"')],
};
// Cada pieza en su apartado, y qué medalla la abre: LLAVES['4,8'] = 'guinness'
const APARTADO = { V: 0, O: 2, B: 3, G: 4, K: 5 }, LLAVES = {}, SITIO = {};
for (const [id, [k, n, d, x]] of Object.entries(PREMIOS)) {
  const l = { V: VASOS, O: OJOS, B: BOCAS, G: GORROS, K: CUELLOS }[k];
  if (x === 'barba') BARBAS.add(l.length); if (x === 'boca') SIN_BOCA.add(l.length);
  SITIO[id] = [APARTADO[k], l.length]; LLAVES[SITIO[id]] = id;
  if (['artesana', 'nota', 'finde'].includes(id)) SIN_LETRA.add(l.length); // taparían la inicial
  l.push(k === 'V' ? { n, ...d } : [n, d, x]); PIEZAS[APARTADO[k]][1].push(n);
}
const lugarDe = id => SITIO[id];
// Qué piezas faltan por conseguir. La que ya se lleva puesta no se quita
function candados() {
  const g = ganadas(), mia = miCara();
  return (i, j) => { const id = LLAVES[[i, j]]; return id && !g.has(id) && mia[i] !== j ? id : ''; };
}
// Lo que hay que hacer para una pieza cerrada
const pista = id => { const m = medallas(anioDe(Date.now())).find(x => x.id === id); return `«${m.n}». ${m.d}.`; };
