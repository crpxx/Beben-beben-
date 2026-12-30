'use strict';
/* ---------- Precios medios de bar en España, en euros. Revisados en diciembre de 2026 ---------- */
// Son redondeos a partir de cartas de bares publicadas en internet y de las medias por ciudad de beermaps.app. No hay una
// estadística oficial por bebida y tamaño, así que esto es una estimación: para afinar, basta con cambiar los números.
const PRECIOS = {
  cerveza: { cana: 2, bot20: 1.6, bot25: 1.9, tercio: 3, lata: 2.5, doble: 3.4, lata50: 3.2, bot50: 4.5, jarra: 5, pinta: 5.5, bot75: 8, litro: 6, maceta: 7, mass: 12 },
  cubata: { chupito: 2.5, tubo: 7, balon: 8, maceta: 10 },
  tinto: { lata: 2.8, sidra: 3.2, jarra: 5, maceta: 7, jarra1: 15 },
  vino: { copa: 3 }, espumoso: { copa: 3.5 }, champan: { copa: 10 },
  vermut: { chupito: 2.5, vermut: 3.5, sidra: 5 }, coctel: { coctel: 7.5, sidra: 8, martini: 7, corto: 7, copa: 7, maceta: 11 }, cafe: { taza: 4, corto: 4, sidra: 5 }, chupito: { chupito: 2.5 }, soju: { sojin: 2.5, bot36: 12 },
  sidra: { culin: .7, sidra: 2, bot75: 4.5 },
};
const GRUPO = { 'vino-tinto': 'vino', 'vino-blanco': 'vino', 'vino-rosado': 'vino', manzanilla: 'vino', cava: 'espumoso', champan: 'champan', 'vermut-rojo': 'vermut', 'vermut-blanco': 'vermut', pacharan: 'vermut', tequila: 'chupito', hierbas: 'chupito', soju: 'soju', sidra: 'sidra', 'gin-lemon': 'cubata', 'clara-limon': 'cerveza', 'clara-casera': 'cerveza' };
const COPAS_CARAS = new Set(['bombay', 'hendricks', 'nordes', 'gin-mare', 'mg', 'grey-goose', 'jack']);
function precio(x) {
  const d = bebida(x.d), g = GRUPO[d.id] || (d.v === 'taza-cafe' ? 'cafe' : d.coctel ? 'coctel' : d.k === 'otra' ? 'tinto' : d.k), tabla = PRECIOS[g];
  // Las especiales y las de fuera cuestan algo más; las belgas, bastante más
  const extra = g === 'cubata' ? (COPAS_CARAS.has(d.id) && x.f !== 'chupito' ? 2 : 0) : g !== 'cerveza' ? 0 : d.f === JUEGOS.be ? 1.5 : d.f === JUEGOS.pr || d.f === JUEGOS.im ? .3 : 0;
  if (tabla[x.f]) return tabla[x.f] + extra;
  // Medida a mano: se parte del tamaño más parecido y se ajusta por la cantidad
  const f = Object.keys(tabla).reduce((a, b) => Math.abs(FORMATOS[b].cl - x.cl) < Math.abs(FORMATOS[a].cl - x.cl) ? b : a);
  return (tabla[f] + extra) * x.cl / FORMATOS[f].cl;
}
// Cada línea se redondea a euros y el total es la suma de lo que se ve
function gasto(t) {
  const l = [['cerveza', 'Cervezas'], ['cubata', 'Cubatas'], ['otra', 'Tintos y más'], ['chupito', 'Chupitos']].map(([k, n]) => { const s = t.filter(x => tipoDe(x) === k); return { n, c: s.length, e: Math.round(s.reduce((a, x) => a + precio(x), 0)) }; }).filter(x => x.c);
  return { lineas: l, total: l.reduce((a, x) => a + x.e, 0) };
}
