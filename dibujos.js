// Ilustraciones SVG generadas a partir de los colores del catálogo.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VIDRIO = { v: '#1F7A4A', m: '#7A4119', t: '#F0C54A' };
const TONO = { r: '#F7B924', t: '#B4551B', n: '#26120B', w: '#F3CC63' };

function texto(l, x, y, ancho, max, color) {
  const lineas = String(l).split('/');
  const largo = Math.max(...lineas.map(s => s.length));
  const t = Math.min(max, ancho / (largo * 0.51));
  const y0 = y - (lineas.length - 1) * t * 0.5 + t * 0.34;
  return lineas.map((s, i) => `<text x="${x}" y="${(y0 + i * t).toFixed(1)}" font-size="${t.toFixed(1)}" fill="${color}" text-anchor="middle" font-family="Sofia,'Arial Narrow',sans-serif" font-weight="800">${esc(s)}</text>`).join('');
}
const puntas = (n, x, y, r, r2) => Array.from({ length: n * 2 }, (_, i) => {
  const a = Math.PI * i / n - Math.PI / 2, q = i % 2 ? r2 : r;
  return (x + q * Math.cos(a)).toFixed(1) + ',' + (y + q * Math.sin(a)).toFixed(1);
}).join(' ');
function emblema(e, x, y, r, c) {
  const g = d => `<path d="${d}" fill="${c}" transform="translate(${x} ${y}) scale(${r / 8})"/>`;
  switch (e) {
    case 'estrella': return `<polygon points="${puntas(5, x, y, r, r * .42)}" fill="${c}"/>`;
    case 'estrella8': return `<polygon points="${puntas(8, x, y, r, r * .62)}" fill="${c}"/>`;
    case 'sol': return `<polygon points="${puntas(12, x, y, r, r * .72)}" fill="${c}"/>`;
    case 'corona': return g('M-8 5V-4L-4 0L0-7L4 0L8-4V5Z');
    case 'escudo': return g('M-6-7H6V1C6 5 2 7 0 8C-2 7-6 5-6 1Z');
    case 'cruz': return g('M-2.4-8H2.4V-2.4H8V2.4H2.4V8H-2.4V2.4H-8V-2.4H-2.4Z');
    case 'lupulo': return g('M0-8C5-6 7-1 5 3C4 6 1 7 0 8C-1 7-4 6-5 3C-7-1-5-6 0-8Z');
    case 'espiga': return g('M-1 8V2C-6 2-6-2-6-3C-3-3-1-1-1 0V-2C-5-3-5-6-4-8C-2-7 0-5 0-4C0-5 2-7 4-8C5-6 5-3 1-2V0C1-1 3-3 6-3C6-2 6 2 1 2V8Z');
    case 'barco': return g('M-8 3H8L5 7H-5ZM-1-8V2H-7ZM1-6L6 2H1Z');
    case 'arpa': return g('M-5 7L-5-7C0-8 1-4 6-5C6 1 2 6-5 7ZM-3 3C1 1 3-1 4-3C1-3-1-5-3-5Z');
    case 'flor': return [0, 72, 144, 216, 288].map(a => `<circle cx="${x + r * .55 * Math.sin(a * Math.PI / 180)}" cy="${y - r * .55 * Math.cos(a * Math.PI / 180)}" r="${r * .42}" fill="${c}"/>`).join('');
    case 'limon': return `<circle cx="${x}" cy="${y}" r="${r * .9}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .6}" fill="#FBE94D"/>`;
  }
  return '';
}
const svg = (cont, w = 100, h = 160) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${cont}</svg>`;
const suelo = (rx = 26) => `<ellipse cx="50" cy="154" rx="${rx}" ry="4" fill="#000" opacity=".13"/>`;
const rodaja = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .8}" fill="#FFF7C9"/>` +
  [0, 60, 120, 180, 240, 300].map(a => `<path d="M${x} ${y}L${x + r * .7 * Math.cos(a * Math.PI / 180)} ${y + r * .7 * Math.sin(a * Math.PI / 180)}A${r * .7} ${r * .7} 0 0 1 ${x + r * .7 * Math.cos((a + 48) * Math.PI / 180)} ${y + r * .7 * Math.sin((a + 48) * Math.PI / 180)}Z" fill="${c}"/>`).join('');
const hielo = (x, y, a) => `<rect x="${x}" y="${y}" width="15" height="15" rx="3" fill="#fff" opacity=".5" transform="rotate(${a} ${x + 7} ${y + 7})"/>`;

function botella(d, cl) {
  const e = cl >= 75 ? 1 : cl >= 50 ? .95 : cl >= 33 ? .88 : .74;
  const v = VIDRIO[d.g] || d.g;
  const cuerpo = 'M42 14H58V46C58 60 73 64 73 82V146Q73 154 65 154H35Q27 154 27 146V82C27 64 42 60 42 46Z';
  let et;
  if (d.lisa) et = `<rect x="29" y="92" width="42" height="40" rx="4" fill="#fff" opacity=".08"/>${emblema(d.e, 50, 84, 5, d.tx)}${texto(d.l, 50, 113, 38, 15, d.tx)}`;
  else et = `<rect x="27" y="86" width="46" height="50" fill="${d.c}"/><rect x="27" y="89" width="46" height="1.5" fill="${d.tx}" opacity=".6"/><rect x="27" y="131.500" width="46" height="1.5" fill="${d.tx}" opacity=".6"/>${emblema(d.e, 50, 99, 6, d.tx)}${texto(d.l, 50, 118, 42, 15, d.tx)}<rect x="42" y="30" width="16" height="13" fill="${d.c}"/>`;
  return svg(suelo() + `<g transform="translate(${50 - 50 * e} ${154 - 154 * e}) scale(${e})"><path d="${cuerpo}" fill="${v}"/>${et}<path d="M32 84C33 74 45 66 45 52V18" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".35"/><path d="M32 92V144" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".25"/><rect x="40" y="6" width="20" height="10" rx="2.500" fill="${d.ch}"/><path d="M44 8V16M48 8V16M52 8V16M56 8V16" stroke="#000" opacity=".18"/></g>`);
}
function lata(d, cl) {
  const y = cl > 40 ? 28 : 50, h = 150 - y, bg = d.lisa ? VIDRIO[d.g] : d.c;
  return svg(suelo(24) + `<path d="M30 ${y}H70L74 ${y + 8}V146L70 154H30L26 146V${y + 8}Z" fill="${bg}"/><path d="M30 ${y}H70L74 ${y + 8}H26Z" fill="#C9CED2"/><rect x="32" y="${y - 3}" width="36" height="4" rx="2" fill="#E6E9EB"/><path d="M26 146H74L70 154H30Z" fill="#B4BABF"/>${emblema(d.e, 50, y + h * .32, 10, d.tx)}${texto(d.l, 50, y + h * .62, 44, 17, d.tx)}<rect x="30" y="${y + 12}" width="4" height="${h - 24}" rx="2" fill="#fff" opacity=".35"/>`);
}
// Vaso con líquido: la silueta va de arriba (xa) a abajo (xb)
function vaso(o) {
  const { arriba: a, abajo: b, y, liq, espuma, marca, asa, cristal } = o, base = 152;
  const yl = y + (espuma ? 5 : 14), q = (yl - y) / (base - y), xl = a + (b - a) * q;
  return svg(suelo(100 / 2 - b + 4) + (asa ? `<path d="M${98 - a} ${y + 24}C${120 - a} ${y + 20} ${120 - a} ${base - 24} ${98 - a} ${base - 22}" fill="none" stroke="#DDE7EA" stroke-width="8"/>` : '') +
    `<path d="M${a} ${y}H${100 - a}L${100 - b} ${base}H${b}Z" fill="#EAF3F5" opacity="${cristal || .75}"/><path d="M${xl + 2} ${yl}H${98 - xl}L${98 - b} ${base - 5}H${b + 2}Z" fill="${liq}"/>` +
    (espuma ? `<path d="M${a} ${y + 14}Q${a - 3} ${y - 4} ${a + 9} ${y - 3}Q38 ${y - 11} 50 ${y - 5}Q62 ${y - 11} ${91 - a} ${y - 3}Q${103 - a} ${y - 4} ${100 - a} ${y + 14}Q${88 - a} ${y + 20} 60 ${y + 14}Q50 ${y + 21} 38 ${y + 14}Q${a + 8} ${y + 20} ${a} ${y + 14}Z" fill="${espuma}"/>` : '') +
    (o.dentro || '') + (marca || '') + `<path d="M${a + 6} ${y + 22}L${b + 6} ${base - 14}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>`);
}
function copa(liq, dentro, tipo) {
  const p = tipo === 'balon' ? 'M22 34H78C84 66 74 96 50 96C26 96 16 66 22 34Z' : tipo === 'flauta' ? 'M38 18H62C64 60 62 96 50 98C38 96 36 60 38 18Z' : 'M30 36H70C74 70 66 94 50 94C34 94 26 70 30 36Z';
  const y = tipo === 'balon' ? 50 : tipo === 'flauta' ? 32 : 60, id = 'k' + (copa.i = (copa.i || 0) + 1);
  return svg(suelo(22) + `<clipPath id="${id}"><path d="${p}"/></clipPath><path d="M48 92H52V148H48Z" fill="#CFDDE1"/><rect x="30" y="147" width="40" height="5" rx="2.500" fill="#CFDDE1"/><path d="${p}" fill="#EAF3F5" opacity=".8"/><g clip-path="url(#${id})"><rect y="${y}" width="100" height="70" fill="${liq}"/>${dentro || ''}</g><path d="M${tipo === 'flauta' ? 43 : 32} ${y + 6}V${y + 24}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`);
}
function dibujoCerveza(d, f) {
  const liq = TONO[d.tono], espuma = d.tono === 'n' ? '#EBD3A5' : '#FFFBEF';
  const marca = (y, r = 9) => `<circle cx="50" cy="${y}" r="${r + 5}" fill="${d.c}"/>${emblema(d.e, 50, y, r, d.tx)}`;
  switch (f && f.v) {
    case 'lata': return lata(d, f.cl);
    case 'cana': return vaso({ arriba: 28, abajo: 34, y: 74, liq, espuma, marca: marca(120, 7) });
    case 'pinta': return vaso({ arriba: 23, abajo: 33, y: 42, liq, espuma, marca: marca(98) });
    case 'jarra': return vaso({ arriba: 22, abajo: 22, y: f.cl > 60 ? 30 : 52, liq, espuma, asa: 1, marca: marca(100, 10) });
    case 'mini': return vaso({ arriba: 14, abajo: 26, y: 28, liq, espuma, cristal: .6, marca: marca(92, 12) });
  }
  return botella(d, f ? f.cl : 33);
}
// Vasito de culo gordo. liq: un color, o varios de arriba abajo separados por "/"
function vasito(liq, ad) {
  const l = liq.split('/'), y0 = 84, y1 = 138, h = (y1 - y0) / l.length, x = y => 25 + (y - 72) * .1;
  const capas = l.map((c, i) => { const a = y0 + i * h, b = a + h; return `<path d="M${(x(a) + 3).toFixed(1)} ${a.toFixed(1)}H${(97 - x(a)).toFixed(1)}L${(97 - x(b)).toFixed(1)} ${b.toFixed(1)}H${(x(b) + 3).toFixed(1)}Z" fill="${c}"/>`; }).join('');
  const grano = (a, b, g) => `<g transform="translate(${a} ${b}) rotate(${g})"><ellipse rx="6" ry="4" fill="#6B3A1E"/><path d="M-5 0Q0 2 5 0" stroke="#2A130B" stroke-width="1.500" fill="none"/></g>`;
  const adorno = {
    limon: rodaja(73, 72, 14, '#F2CF2B'), naranja: rodaja(73, 72, 14, '#F48A1E'), cafe: grano(40, 86, 20) + grano(52, 84, -25) + grano(62, 88, 40),
    fresa: '<path d="M62 64C62 54 86 54 86 64C86 74 78 84 74 84C70 84 62 74 62 64Z" fill="#D9263E"/><path d="M64 58L74 62L84 58L79 53L74 48L69 53Z" fill="#3D9A50"/><path d="M69 67v2M79 67v2M74 73v2" stroke="#FBE9A0" stroke-width="2" stroke-linecap="round"/>',
    menta: '<path d="M66 76C56 58 70 46 78 46C84 58 80 70 66 76Z" fill="#3D9A50"/><path d="M62 78C48 74 46 60 50 54C60 56 66 64 62 78Z" fill="#54B066"/>',
    canela: '<path d="M56 92L76 48" stroke="#8A4B22" stroke-width="7" stroke-linecap="round"/><path d="M58 90L77 49" stroke="#B9733B" stroke-width="2" stroke-linecap="round"/>',
    fuego: '<path d="M50 40C58 52 66 58 62 70C60 78 40 78 38 70C35 60 48 56 50 40Z" fill="#F48A1E"/><path d="M50 56C54 62 57 66 55 71C53 75 47 75 45 71C43 66 49 64 50 56Z" fill="#FBE04D"/>',
  }[ad] || '';
  return svg('<g transform="translate(-17.500 -53.900) scale(1.350)">' + suelo(22) + (ad === 'canela' ? adorno : '') + `<path d="M25 72H75L67 152H33Z" fill="#EAF3F5" stroke="#B9CCD3" stroke-width="2" stroke-linejoin="round"/>${capas}<path d="M33 142H67L66 151H34Z" fill="#CFDDE1"/><path d="M33 84L38 134" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>` + (ad === 'canela' ? '' : adorno) + '</g>');
}
// Lo que hay dentro de cada botella, que no siempre es del color del cristal
const LICOR = { Ron: '#C47A2C', Ginebra: '#E6F1F4', Whisky: '#C98932', Vodka: '#E6F1F4', Misterio: '#DADCC4', bacardi: '#E6F1F4', malibu: '#E6F1F4', 'puerto-indias': '#F6A3B8', licor43: '#E8B62D', jagermeister: '#3A1A10' };
const esVasito = f => !!f && f.n === 'Chupito';
function dibujoCubata(d, f, mezcla) {
  const m = REFRESCOS[mezcla || d.m] || REFRESCOS.cola;
  const adorno = hielo(43, 62, 14) + hielo(56, 78, -18) + hielo(41, 92, 30);
  if (f && f.v === 'balon') return copa(m.c, hielo(32, 52, 12) + hielo(52, 58, -20) + rodaja(66, 50, 12, '#F2CF2B'), 'balon');
  if (f && f.v === 'mini') return vaso({ arriba: 14, abajo: 26, y: 28, liq: m.c, dentro: hielo(26, 46, 14) + hielo(52, 54, -18) + hielo(40, 72, 30) + rodaja(72, 32, 13, '#F2CF2B') });
  const bot = `<g transform="translate(-13 0)"><path d="M41 18H55V44C55 52 72 52 72 66V146Q72 154 64 154H32Q24 154 24 146V66C24 52 41 52 41 44Z" fill="${d.b}"/><rect x="39" y="6" width="18" height="15" rx="2" fill="${d.tx === '#fff' ? d.c : d.tx}"/><rect x="24" y="76" width="48" height="46" fill="${d.c}"/><rect x="24" y="79" width="48" height="1.500" fill="${d.tx}" opacity=".6"/>${texto(d.l, 48, 99, 42, 16, d.tx)}<path d="M29 72V148" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".3"/></g>`;
  if (esVasito(f)) return svg(suelo(38) + bot + `<g transform="translate(43 73) scale(.52)">${vasito(LICOR[d.id] || LICOR[d.o] || d.c).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`);
  const v = vaso({ arriba: 26, abajo: 32, y: 30, liq: m.c, cristal: .95, dentro: adorno + rodaja(70, 34, 12, '#F2CF2B') });
  const dentro = v.replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return svg(suelo(38) + bot + `<g transform="translate(38 62) scale(.6)">${dentro}</g>`);
}
// El soju se reconoce por su botella verde: sola, o con el vasito delante
function dibujoSoju(d, f) {
  const bot = botella({ l: 'Soju', c: '#F7F5EA', tx: '#1B7F46', e: 'flor', g: '#2E9E5B', ch: '#D9DEE0' }, 36);
  if (f && f.v === 'botella') return bot;
  const dentro = s => s.replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return svg(`<g transform="translate(-14 0)">${dentro(bot)}</g><g transform="translate(22 0)">${dentro(vaso({ arriba: 31, abajo: 35, y: 98, liq: d.liq, cristal: .95 }))}</g>`);
}
function dibujoOtra(d, f) {
  if (d.id === 'soju') return dibujoSoju(d, f);
  if (d.k === 'chupito' || esVasito(f)) return vasito(d.liq, d.k === 'chupito' && d.ad);
  const v = f && (d.v !== 'copa' && d.v !== 'flauta') && ['lata', 'botella', 'jarra', 'mini', 'cana', 'pinta'].includes(f.v) ? f.v : d.v;
  const y = { mini: 28, pinta: 42, jarra: 48, cana: 74 }[v] || 58;
  const h = hielo(32, y + 20, 14) + hielo(53, y + 26, -18) + hielo(40, y + 42, 28);
  const ad = {
    limon: h + rodaja(72, y + 4, 14, '#F2CF2B'), naranja: h + rodaja(72, y + 4, 14, '#F48A1E'), hielo: h,
    menta: h + `<path d="M58 ${y + 6}C50 ${y - 14} 66 ${y - 22} 70 ${y - 20}C76 ${y - 8} 70 ${y + 4} 58 ${y + 6}ZM56 ${y + 6}C40 ${y + 2} 40 ${y - 12} 44 ${y - 16}C54 ${y - 14} 60 ${y - 6} 56 ${y + 6}Z" fill="#3D9A50"/>`,
    aceituna: h + `<path d="M34 ${y - 14}L66 ${y + 34}" stroke="#A9773A" stroke-width="2"/><ellipse cx="52" cy="${y + 14}" rx="9" ry="7" fill="#7E9B3A"/><circle cx="55" cy="${y + 13}" r="2.500" fill="#D43A2F"/>`,
    burbujas: [40, 56, 70].map((q, i) => `<circle cx="${46 + i * 4}" cy="${q}" r="2" fill="#fff" opacity=".8"/>`).join(''),
  }[d.ad] || '';
  if (v === 'copa' || v === 'flauta') return copa(d.liq, d.ad === 'burbujas' ? ad : '', v);
  if (v === 'balon') return copa(d.liq, hielo(32, 54, 12) + hielo(52, 60, -20) + (['limon', 'naranja'].includes(d.ad) ? rodaja(66, 50, 12, d.ad === 'limon' ? '#F2CF2B' : '#F48A1E') : ''), 'balon');
  if (v === 'lata' || v === 'botella') {
    const falso = { l: d.n.split(' ').slice(0, 1)[0], c: d.liq, tx: '#fff', e: 'sol', g: d.liq, ch: '#F2CF2B' };
    if (/^clara|limon/.test(d.id) || d.liq > '#E') falso.tx = '#4B1A0D';
    if (/^tinto/.test(d.id)) falso.l = 'Tinto/verano';
    return v === 'lata' ? lata(falso, f.cl) : botella({ ...falso, c: '#FFF3D6', tx: '#8A1230' }, f.cl);
  }
  const espuma = d.ad === 'espuma' || v === 'pinta' || (/^clara/.test(d.id)) ? '#FFFBEF' : '';
  const forma = { mini: [14, 26], pinta: [23, 33], jarra: [22, 22], cana: [28, 34] }[v] || [24, 30];
  const chico = f && f.cl <= 10;
  return vaso({ arriba: chico ? 31 : forma[0], abajo: chico ? 35 : forma[1], y: chico ? 98 : y, liq: d.liq, espuma: chico ? '' : espuma, asa: v === 'jarra', dentro: chico ? '' : espuma && d.ad === 'limon' ? rodaja(72, y + 2, 14, '#F2CF2B') : ad });
}
const dibuja = (d, f, mezcla) => d.k === 'cerveza' ? dibujoCerveza(d, f) : d.k === 'cubata' ? dibujoCubata(d, f, mezcla) : dibujoOtra(d, f);
