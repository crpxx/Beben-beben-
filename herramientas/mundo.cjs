// Genera mundo.json (contornos de países) desde Natural Earth, de dominio público.
// Uso, en una carpeta aparte: npm i world-atlas topojson-client i18n-iso-countries && NODE_PATH=node_modules node ruta/mundo.cjs mundo.json
const topo = require('topojson-client'), iso = require('i18n-iso-countries'), fs = require('fs');
const SUELTOS = { Kosovo: 'XK', 'N. Cyprus': 'CY', Somaliland: 'SO', 'Indian Ocean Ter.': 'AU' };
function podar(l, tol) { // Douglas-Peucker
  if (l.length < 3) return l;
  const usa = new Uint8Array(l.length); usa[0] = usa[l.length - 1] = 1; const pila = [[0, l.length - 1]];
  while (pila.length) {
    const [a, b] = pila.pop(), [x1, y1] = l[a], dx = l[b][0] - x1, dy = l[b][1] - y1, m = dx * dx + dy * dy; let k = 0, d = tol * tol;
    for (let i = a + 1; i < b; i++) { let t = m ? ((l[i][0] - x1) * dx + (l[i][1] - y1) * dy) / m : 0; t = Math.max(0, Math.min(1, t)); const q = (l[i][0] - x1 - t * dx) ** 2 + (l[i][1] - y1 - t * dy) ** 2; if (q > d) { d = q; k = i; } }
    if (k) { usa[k] = 1; pila.push([a, k], [k, b]); }
  }
  return l.filter((_, i) => usa[i]);
}
function leer(nombre, tol) {
  const t = JSON.parse(JSON.stringify(require('world-atlas/' + nombre))), { scale: [sx, sy], translate: [tx, ty] } = t.transform;
  // Se podan los arcos compartidos, así las fronteras siguen encajando
  t.arcs = t.arcs.map(a => { let x = 0, y = 0; return podar(a.map(p => [(x += p[0]) * sx + tx, (y += p[1]) * sy + ty]), tol); }); delete t.transform;
  return topo.feature(t, t.objects.countries).features;
}
const sale = {};
function meter(fs, solo) {
  for (const f of fs) {
    const c = f.id ? iso.numericToAlpha2(f.id) : SUELTOS[f.properties.name]; if (!c || (solo ? c !== solo : c === 'ES')) continue;
    for (const pol of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
      let px = 0, py = 0, giro = 0; const n = [];
      // Rusia y Fiyi cruzan el meridiano 180: se siguen de largo (181, 182…) en vez de saltar al otro lado del mapa
      const este = pol[0].some(p => p[0] > 170) && pol[0].some(p => p[0] < -170);
      for (const p of pol[0]) { giro = este && p[0] < 0 ? 360 : 0; const x = Math.round((p[0] + giro) * 100), y = Math.round(p[1] * 100); if (n.length && x === px && y === py) continue; n.push(x - px, y - py); px = x; py = y; }
      if (n.length >= 8) (sale[c] ||= []).push(n.join(' '));
    }
  }
}
meter(leer('countries-50m.json', .04)); meter(leer('countries-10m.json', .012), 'ES');
fs.writeFileSync(process.argv[2], JSON.stringify(sale));
console.log(Object.keys(sale).length, 'países');
