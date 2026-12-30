// © 2026 Pablo Crespo. Todos los derechos reservados. Condiciones en LICENSE
'use strict';
/* ---------- Mapas dibujados de La penúltima: todo ocurre en el móvil, sin pedir nada a nadie ---------- */
let MUNDO = null;
async function cargarMundo() {
  if (MUNDO) return MUNDO;
  const x = await (await fetch('mundo.json')).json(), m = {};
  for (const [c, l] of Object.entries(x)) m[c] = l.map(s => {
    const n = s.split(' ').map(Number), a = []; let X = 0, Y = 0, w = 1e9, e = -1e9, o = 1e9, k = -1e9, area = 0;
    for (let i = 0; i < n.length; i += 2) { X += n[i]; Y += n[i + 1]; const px = X / 100, py = Y / 100; a.push([px, py]); w = Math.min(w, px); e = Math.max(e, px); o = Math.min(o, py); k = Math.max(k, py); }
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) area += a[j][0] * a[i][1] - a[i][0] * a[j][1];
    return { a, b: [w, o, e, k], area: Math.abs(area / 2) * Math.cos((o + k) / 2 * Math.PI / 180) };
  });
  return MUNDO = m;
}
const dentro = ([x, y], a) => { let s = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i][1] > y) !== (a[j][1] > y) && x < (a[j][0] - a[i][0]) * (y - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) s = !s; return s; };
// País de un punto [lat, lng]. Los contornos están simplificados: un chiringuito a pie de playa puede caer en el agua
// Ceuta y Melilla no salen en los contornos y caerían en Marruecos
const DENTRO_ES = [[35.86, -5.39, 35.93, -5.27], [35.26, -2.98, 35.33, -2.92]];
function paisDe(p, lng = p[1]) {
  if (DENTRO_ES.some(b => p[0] > b[0] && p[1] > b[1] && p[0] < b[2] && p[1] < b[3])) return 'ES';
  const q = [lng, p[0]]; let mejor = '', d = .6;
  for (const [c, l] of Object.entries(MUNDO)) for (const { a, b } of l) {
    if (q[0] < b[0] - .6 || q[0] > b[2] + .6 || q[1] < b[1] - .6 || q[1] > b[3] + .6) continue;
    if (dentro(q, a)) return c;
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      const k = Math.cos(q[1] * Math.PI / 180), dx = (a[i][0] - a[j][0]) * k, dy = a[i][1] - a[j][1], ex = (q[0] - a[j][0]) * k, ey = q[1] - a[j][1];
      const t = Math.max(0, Math.min(1, (ex * dx + ey * dy) / (dx * dx + dy * dy || 1))), r = Math.hypot(ex - t * dx, ey - t * dy);
      if (r < d) { d = r; mejor = c; }
    }
  }
  return mejor || (lng < -165 ? paisDe(p, lng + 360) : '');
}
const nombrePais = c => { try { return new Intl.DisplayNames(['es'], { type: 'region' }).of(c); } catch { return c; } };
const trazo = (l, pr, min = 0) => l.map(({ a }) => {
  let s = '', ux, uy, n = 0;
  for (const p of a) { const [x, y] = pr(p), X = Math.round(x * 10) / 10, Y = Math.round(y * 10) / 10; if (n && Math.hypot(X - ux, Y - uy) < min) continue; s += (n++ ? 'L' : 'M') + X + ' ' + Y; ux = X; uy = Y; }
  return n > 2 ? s + 'Z' : '';
}).join('');
const punto = (x, y, r, i, mas) => `<g class="gota" style="--i:${i}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#C8102E" stroke="#FFFAEC" stroke-width="2"/>${mas ? emblema('estrella', x, y, r * .62, '#FFFAEC') : ''}</g>`;
// Puntos que se pisan se juntan en uno más gordo; el primero es el sitio con más apuntes
function gotas(l, pr) {
  const c = [];
  for (const g of l) { const [x, y] = pr([g.p[1], g.p[0]]), k = c.find(z => Math.hypot(z.x - x, z.y - y) < 15); if (k) k.n += g.ts.length; else c.push({ x, y, n: g.ts.length }); }
  const max = Math.max(...c.map(z => z.n));
  return c.slice(0, 60).map((z, i) => punto(z.x, z.y, i ? 5 + 6 * Math.sqrt(z.n / max) : 13, Math.min(i, 14), !i)).reverse().join('');
}
const caja = l => l.reduce((b, z) => [Math.min(b[0], z[0]), Math.min(b[1], z[1]), Math.max(b[2], z[2]), Math.max(b[3], z[3])], [1e9, 1e9, -1e9, -1e9]);
function encajar(b, x, y, w, h) {
  const k = Math.cos((b[1] + b[3]) / 2 * Math.PI / 180), e = Math.min(w / ((b[2] - b[0]) * k), h / (b[3] - b[1]));
  const mx = x + (w - (b[2] - b[0]) * k * e) / 2, my = y + (h - (b[3] - b[1]) * e) / 2;
  return p => [mx + (p[0] - b[0]) * k * e, my + (b[3] - p[1]) * e];
}
const enCanarias = p => p[0] < 30; // latitud
function mapaPais(c, l) {
  const W = 360, H = 300; let pol = MUNDO[c], aparte = '';
  if (c === 'ES') {
    const isl = pol.filter(z => z.b[3] < 30), can = l.filter(g => enCanarias(g.p));
    if (can.length === l.length) pol = isl;
    else {
      pol = pol.filter(z => z.b[3] >= 30);
      const pr = encajar(caja(isl.map(z => z.b)), 16, 246, 112, 44);
      aparte = `<rect x="6" y="238" width="132" height="60" rx="10" fill="none" stroke="#2B1206" stroke-opacity=".35" stroke-width="1.500"/><path d="${trazo(isl, pr, .4)}" fill="#FFFAEC"/>` + (can.length ? gotas(can, pr) : '');
      l = l.filter(g => !enCanarias(g.p));
    }
  }
  // Se encuadra la parte principal y las islas cercanas; los territorios lejanos, solo si se ha bebido allí
  const m = [...pol].sort((a, b) => b.area - a.area)[0], tam = Math.max(m.b[2] - m.b[0], m.b[3] - m.b[1]), lejos = Math.min(6, Math.max(2.5, tam * .12));
  const hueco = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
  const puntos = l.map(g => [g.p[1], g.p[0], g.p[1], g.p[0]]), ve = c === 'ES' ? pol : pol.filter(z => z === m || hueco(z.b, m.b) < lejos || puntos.some(q => hueco(z.b, q) < .6));
  const b = caja([...ve.map(z => z.b), ...puntos]), pr = encajar(b, 14, 14, W - 28, (aparte ? 262 : H) - 28);
  return `<svg class="mapita" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa de ${esc(nombrePais(c))} con tus sitios"><path class="tierra" d="${trazo(ve, pr, .5)}" fill="#FFFAEC" stroke="#FFFAEC" stroke-width="1" stroke-linejoin="round"/>${aparte}${gotas(l, pr)}</svg>`;
}
// Proyección Equal Earth: los tamaños de los países se respetan
function equal([lng, lat]) {
  const t = Math.asin(Math.sqrt(3) / 2 * Math.sin(lat * Math.PI / 180)), q = t * t, s = q * q * q;
  return [2 * Math.sqrt(3) * lng * Math.PI / 180 * Math.cos(t) / (3 * (9 * .003796 * s * q + 7 * .000893 * s - 3 * .081106 * q + 1.340264)), t * (1.340264 - .081106 * q + s * (.000893 + .003796 * q))];
}
function mapaMundi(grupos) {
  const e = 378 / 5.41, pr = p => { const [x, y] = equal(p); return [191 + x * e, 96 - y * e]; };
  const si = new Set(grupos.map(g => g.c)); let no = [], sale = '';
  for (const [c, l] of Object.entries(MUNDO)) { if (c === 'AQ') continue; if (si.has(c)) sale += `<path d="${trazo(l, pr, .3)}" fill="#C8102E" stroke="#C8102E" stroke-width=".8"/>`; else no.push(...l.filter(z => z.area > .6)); }
  const max = grupos[0].n;
  const p = grupos.map((g, i) => { const [x, y] = pr([g.p[1], g.p[0]]); return `<g class="gota" style="--i:${i}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.7 + 1.5 * Math.sqrt(g.n / max)).toFixed(1)}" fill="#2B1206" stroke="#FFFAEC" stroke-width=".9"/></g>`; }).reverse().join('');
  return `<svg class="mapita mundi" viewBox="0 0 390 190" role="img" aria-label="Mapamundi con los países donde has bebido"><path class="tierra" d="${trazo(no, pr, .7)}" fill="#FFFAEC" stroke="#F7A81B" stroke-width=".3"/>${sale}${p}</svg>`;
}
// Devuelve el dibujo y la frase según dónde se haya bebido
async function mapaResumen(l) {
  await cargarMundo();
  const por = new Map(); for (const g of l) { const c = paisDe(g.p); if (!c) continue; const k = por.get(c) || { c, n: 0, p: g.p, l: [] }; k.n += g.ts.length; k.l.push(g); por.set(c, k); }
  const ps = [...por.values()].sort((a, b) => b.n - a.n);
  if (!ps.length) return null;
  if (ps.length === 1) return { svg: mapaPais(ps[0].c, ps[0].l), frase: `Todo en ${nombrePais(ps[0].c)}, en ${pl(l.length, 'sitio', 'sitios distintos')}.` };
  const n = ps.slice(0, 4).map(x => nombrePais(x.c)); if (ps.length > 4) n.push(`${ps.length - 4} más`);
  return { svg: mapaMundi(ps), frase: `${ps.length} países: ${new Intl.ListFormat('es', { type: 'conjunction' }).format(n)}.` };
}
