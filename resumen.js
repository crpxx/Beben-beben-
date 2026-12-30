'use strict';
/* ---------- La penúltima: el resumen del año en pantallas, estilo historias ---------- */
const MINIMO = 3;
const bebidoEn = (t, fn) => t.filter(x => fn(bebida(x.d), new Date(x.t))).length;
function alma(t, r, acabado) {
  const n = t.length, p = fn => bebidoEn(t, fn) / n, h = d => d.getHours();
  const casos = [
    [p(d => d.sin) >= .4, 'Alma cero cero', 'Mismo bar, misma risa y mañana sin resaca. Vas por delante.', 'cruz', '#1D74C4'],
    [t.filter(x => tipoDe(x) === 'chupito').length / n >= .3, 'Alma de sobremesa', 'Cuando traen la cuenta, tú preguntas si invitan a algo.', 'limon', '#7E9B3A'],
    [t.filter(x => tipoDe(x) === 'cubata').length / n >= .3, 'Alma de reservado', '«Uno y nos vamos» es tu frase más repetida y la menos cierta.', 'corona', '#5B3A8C'],
    [p(d => /^(tinto-|clara|sangria|rebujito)/.test(d.id)) >= .3, 'Alma de terraza', 'Ves un rayo de sol y ya estás juntando mesas.', 'sol', '#E07A1F'],
    [p(d => d.k === 'cerveza' && !d.propia && !ESPANA.test(d.o) && !/^otra-/.test(d.id)) >= .35, 'Alma con pasaporte', 'Viajas poco, pero tu nevera tiene más sellos que nadie.', 'barco', '#16407E'],
    [p((d, f) => h(f) >= 12 && h(f) < 16) >= .45, 'Alma de aperitivo', 'Tu mejor momento es a la una, con aceitunas y sin prisa.', 'limon', '#0F6B3C'],
    [p((d, f) => h(f) < 6) >= .25, 'Alma de búho', 'Has visto recoger las sillas más veces que el camarero.', 'estrella8', '#2B1206'],
    [r[0].n / n >= .5, 'Alma fiel', `Tú no lees la carta. Para qué, si existe ${r[0].d.n.replace(/ \(.*/, '')}.`, 'flor', '#C8102E'],
    [r.length >= 15 || (n >= 8 && r.length / n >= .5), 'Alma curiosa', 'Preguntas «¿y esta qué tal?» y luego la pides sin escuchar.', 'lupulo', '#0F6B3C'],
    [acabado && n < 30, 'Alma tranquila', 'Pocas y bien elegidas. Así da gusto.', 'espiga', '#7A5A1E'],
  ];
  const c = casos.find(x => x[0]) || [1, 'Alma de barra', 'Codo apoyado, tapa delante y arreglando el mundo.', 'estrella', '#C8102E'];
  return { n: c[1], d: c[2], e: c[3], c: c[4] };
}
const acabado = a => a < anioDe(Date.now());
function datosAnio(a) {
  const t = delAnio(a), r = ranking(t), mes = MESES.map((_, i) => t.filter(x => new Date(x.t).getMonth() === i).length);
  const dia = Array(7).fill(0), hora = Array(24).fill(0);
  for (const x of t) { dia[new Date(diaDe(x.t)).getDay()]++; hora[new Date(x.t).getHours()]++; }
  const max = l => l.indexOf(Math.max(...l)), l = sitios(t).sort((x, y) => y.ts.length - x.ts.length);
  return { a, t, r, mes, mm: max(mes), dia: max(dia), hora: max(hora), litros: t.reduce((s, x) => s + x.cl, 0) / 100, sitios: l, s: secos(a), // Solo se compara con un año apuntado desde enero
    prev: delAnio(a - 1).some(x => new Date(x.t).getMonth() === 0) ? delAnio(a - 1).length : 0, alma: alma(t, r, acabado(a)), fin: acabado(a) };
}
const corto = d => d.n.replace(/ \(.*/, '');
const HORAS = ['las doce de la noche', 'la una', 'las dos', 'las tres', 'las cuatro', 'las cinco', 'las seis', 'las siete', 'las ocho', 'las nueve', 'las diez', 'las once', 'las doce', 'la una', 'las dos', 'las tres', 'las cuatro', 'las cinco', 'las seis', 'las siete', 'las ocho', 'las nueve', 'las diez', 'las once'];
const DIAS = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];
const franja = h => h < 6 ? 'A esa hora ya solo quedabais tú y el que friega.' : h < 12 ? 'El café también existe, pero respetamos.' : h < 16 ? 'La hora del aperitivo es sagrada.' : h < 20 ? 'El famoso «salgo un rato y vuelvo».' : 'Cena no sabemos, pero caña sí.';

function pantallas(z) {
  const n = z.t.length, top = z.r[0], p = [];
  const pon = (id, html) => p.push({ id, html });
  pon('portada', `<div class="cortina"></div><h2 class="oleo">La penúltima</h2><p>${z.fin ? 'Tu año, contado por el camarero.' : 'Tu año hasta hoy, contado por el camarero.'}</p><strong class="gigante">${z.a}</strong>`);
  pon('total', `<div class="liquido"></div><p class="grande">Has dicho «ponme otra»</p><strong class="gigante" data-cuenta="${n}">${num(n)}</strong><p class="grande">${n === 1 ? 'vez' : 'veces'}</p>${z.prev ? `<p>${n === z.prev ? `Las mismas que en todo ${z.a - 1}. Precisión suiza.` : `${pl(Math.abs(n - z.prev), n > z.prev ? 'más' : 'menos', n > z.prev ? 'más' : 'menos')} que en todo ${z.a - 1}.`}</p>` : ''}`);
  const vaso = dibuja(bebida('mahou-roja'), FORMATOS.cana);
  pon('torre', `<div class="pila">${vaso.repeat(Math.min(n, 14))}</div><div class="lado"><p class="grande">Eso son</p><strong class="enorme">${num(z.litros, z.litros < 100 ? 1 : 0)} L</strong><p>${comparar(z.litros)}</p><p>${altura(n)}</p></div>`);
  const primera = z.t.find(x => x.d === top.d.id);
  pon('amor', `<div class="rayos"></div><p class="grande">Tu amor de ${z.a}</p><div class="foto">${dibuja(top.d)}</div><h2>${esc(corto(top.d))}</h2><p>${pl(top.n, 'vez', 'veces')} juntos. Todo empezó el ${new Date(diaDe(primera.t)).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}.</p>`);
  if (z.r.length >= 3) {
    const l = z.r.slice(0, 5);
    pon('podio', `<h2>El podio de la barra</h2><div class="barras">${l.map((x, i) => `<div style="--h:${Math.max(12, 100 * x.n / top.n)}%;--i:${l.length - i}"><span>${dibuja(x.d)}</span><i><b>${num(x.n)}</b></i><small>${esc(corto(x.d))}</small></div>`).join('')}</div>${z.r.length > 5 ? `<p>Y ${pl(z.r.length - 5, 'bebida más que se ha', 'bebidas más que se han')} quedado a las puertas.</p>` : ''}`);
  }
  if (z.mes.filter(Boolean).length > 1) {
    const mm = z.mes[z.mm];
    pon('mes', `<p class="grande">Tu mes fue</p><strong class="enorme mesn">${MESES[z.mm]}</strong><p>${pl(mm, 'apunte', 'apuntes')} en un solo mes. ${['Los propósitos, para febrero.', 'Corto, pero aprovechado.', 'La primavera, que altera.', 'Aguas mil. Bueno, aguas.', 'Entre feria y feria.', 'Se abrió la temporada de terraza.', 'Hacía calor, es comprensible.', 'Las fiestas del pueblo cuentan doble.', 'La vuelta al cole se hizo dura.', 'Otoño, que da sed.', 'El puente se te hizo corto.', 'Cenas de empresa. No preguntamos.'][z.mm]}</p><div class="columnas">${z.mes.map((v, i) => `<div class="${i === z.mm ? 'si' : ''}"><i style="height:${100 * v / mm}%;--i:${i}"></i>${MESES[i][0].toUpperCase()}</div>`).join('')}</div>`);
  }
  if (n >= 5) pon('hora', `<svg class="reloj" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="94" fill="#FFFAEC" stroke="#C8102E" stroke-width="10"/>${Array.from({ length: 12 }, (_, i) => `<path d="M100 18V${i % 3 ? 26 : 34}" stroke="#2B1206" stroke-width="${i % 3 ? 3 : 7}" stroke-linecap="round" transform="rotate(${i * 30} 100 100)"/>`).join('')}${texto('Apúntamela', 100, 140, 60, 14, '#C8102E')}<g class="aguja" style="--a:${z.hora % 12 * 30}deg"><path d="M100 104V52" stroke="#2B1206" stroke-width="10" stroke-linecap="round"/></g><path d="M100 108V28" stroke="#C8102E" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="100" r="8" fill="#2B1206"/></svg><p class="grande">Lo tuyo son los</p><strong class="enorme">${DIAS[z.dia]}</strong><p class="grande">y ${HORAS[z.hora]}${z.hora > 0 && z.hora < 6 ? ' de la madrugada' : z.hora >= 6 && z.hora < 12 ? ' de la mañana' : ''}</p><p>${franja(z.hora)}</p>`);
  const conNombre = z.sitios.find(g => g.s);
  if (z.sitios.length) pon('sitio', `<div class="mapon"><svg class="pin" viewBox="0 0 100 126" aria-hidden="true"><path d="M50 120C30 88 12 70 12 46A38 38 0 0 1 88 46C88 70 70 88 50 120Z" fill="#C8102E"/><circle cx="50" cy="46" r="25" fill="#FFFAEC"/>${emblema('corona', 50, 46, 16, '#C8102E')}</svg></div>${conNombre ? `<p class="grande">Tu segunda casa</p><h2>${esc(conNombre.s)}</h2><p>${pl(conNombre.ts.length, 'apunte', 'apuntes')} allí. Pide que te pongan una placa.</p>` : '<p class="grande">Has dejado huella</p>'}<p data-frase>${pl(z.sitios.length, 'sitio distinto', 'sitios distintos')} en el mapa.</p>`);
  if (z.s.secos > 0) pon('seco', `<div class="agua2"></div><p class="grande">Y también supiste parar</p><strong class="gigante" data-cuenta="${z.s.secos}">${num(z.s.secos)}</strong><p class="grande">${z.s.secos === 1 ? 'día' : 'días'} sin beber</p><p>${z.s.mejor > 1 ? `Tu mejor racha, ${num(z.s.mejor)} días seguidos. Tu hígado te manda recuerdos.` : 'Tu hígado te manda recuerdos.'}</p>`);
  pon('alma', `<p class="grande">En el bar lo tienen claro. Lo tuyo es</p><svg class="chapon" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${puntas(21, 50, 50, 49, 44)}" fill="${z.alma.c}"/><circle cx="50" cy="50" r="36" fill="none" stroke="#fff" stroke-width="1.500" opacity=".6"/>${emblema(z.alma.e, 50, 50, 23, '#fff')}</svg><h2>${esc(z.alma.n)}</h2><p>${esc(z.alma.d)}</p>`);
  const g = gasto(z.t), e = v => `${num(v)}\u00a0€`;
  pon('dinero', `<p class="grande">${z.fin ? 'La dolorosa' : 'La dolorosa, de momento'}</p><div class="recibo"><b class="oleo">Apúntamela</b><small>Año ${z.a}</small>${g.lineas.map(x => `<div><span>${num(x.c)} ${x.c === 1 ? { Cervezas: 'cerveza', Cubatas: 'cubata', Chupitos: 'chupito' }[x.n] || 'tinto o similar' : x.n.toLowerCase()}</span><span>${e(x.e)}</span></div>`).join('')}<div class="suma"><span>Total aproximado</span><strong><span data-cuenta="${g.total}">${num(g.total)}</span>\u00a0€</strong></div><small>Gracias por su visita</small></div><p>${g.total < 100 ? 'Has salido barato. Invita tú a la próxima.' : g.total < 400 ? 'Lo llamas gasto. Tu bar lo llama fidelidad.' : g.total < 1000 ? 'El del bar ya te saluda por tu nombre. Ahora sabes por qué.' : 'Algún azulejo de ese bar es tuyo.'}</p><p class="letra">Calculado con precios medios de bar en España. No es lo que pagaste, y las invitaciones también cuentan.</p>`);
  pon('final', `<div class="lamina" role="img" aria-label="Resumen de ${z.a} para compartir"><span>Sirviendo tu resumen…</span></div><button class="boton" data-envia disabled>Compartir</button><button class="enlace" data-otra>Otra ronda</button>`);
  return p;
}

let W = null; // { ps, i, archivo, url, mapa }
function ponerMapa() {
  const d = $('#penultima .mapon'); if (!d || !W?.mapa) return;
  d.innerHTML = W.mapa.svg; d.classList.toggle('ancho', W.mapa.svg.includes('mundi')); $('#penultima [data-frase]').textContent = W.mapa.frase;
}
function abrirPenultima(a) {
  const z = datosAnio(a); if (z.t.length < MINIMO) return;
  S.vistas = { ...S.vistas, [a]: z.fin ? 2 : 1 }; guardar();
  const w = W = { ps: pantallas(z), i: 0, archivo: null, url: '' };
  $('#penultima').innerHTML = `<div class="tiempos">${w.ps.map(() => '<i><b></b></i>').join('')}</div><button class="cerrar" aria-label="Cerrar">✕</button><div class="escena" aria-live="polite"></div>`;
  $('#penultima').showModal(); pantalla(0);
  if (z.sitios.length) mapaResumen(z.sitios).then(m => { if (W === w) { w.mapa = m; ponerMapa(); } }).catch(e => console.error(e)); // sin mapa queda la chincheta
  // iOS solo deja compartir justo al pulsar: la imagen se prepara mientras se ve el resto
  lamina(z).then(f => { if (W !== w) return; w.archivo = f; w.url = URL.createObjectURL(f); servirLamina(); }).catch(e => { console.error(e); const s = $('.lamina span'); if (s) s.textContent = 'No he podido hacer la imagen. Cierra y prueba otra vez.'; });
}
function servirLamina() {
  const l = $('#penultima .lamina'); if (!l || !W?.url) return;
  const im = new Image(); im.alt = ''; im.src = W.url; l.replaceChildren(im); $('[data-envia]').disabled = false;
}
function pantalla(i) {
  if (!W) return; W.i = i = Math.max(0, Math.min(W.ps.length - 1, i));
  const p = W.ps[i], d = $('#penultima'); d.dataset.p = p.id; d.classList.remove('quieto');
  $$('#penultima .tiempos i').forEach((x, k) => { x.className = k < i ? 'ya' : k === i ? 'va' : ''; });
  $('#penultima .escena').innerHTML = `<section class="p-${p.id}">${p.html}</section>`;
  if (p.id === 'final') servirLamina();
  if (p.id === 'sitio') ponerMapa();
  const c = $('#penultima [data-cuenta]');
  if (c && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const n = +c.dataset.cuenta, t0 = performance.now();
    const paso = t => { if (!c.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0 - 300) / 1500)); c.textContent = num(Math.round(n * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(paso); };
    c.textContent = '0'; requestAnimationFrame(paso);
  }
}
{
  const d = $('#penultima'); let t0 = 0;
  // Con «reducir movimiento» no hay animación y por tanto no avanza solo: se pasa a toques
  d.addEventListener('animationend', e => { if (e.target.matches('.tiempos .va b') && W && W.i < W.ps.length - 1) pantalla(W.i + 1); });
  d.addEventListener('pointerdown', () => { t0 = Date.now(); d.classList.add('quieto'); });
  for (const q of ['pointerup', 'pointercancel']) d.addEventListener(q, () => d.classList.remove('quieto'));
  d.addEventListener('contextmenu', e => { if (!e.target.closest('.lamina')) e.preventDefault(); });
  d.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) {
      if (b.matches('.cerrar')) return;
      if ('otra' in b.dataset) pantalla(0);
      if ('envia' in b.dataset && W.archivo) entregar(W.archivo);
      return;
    }
    if (Date.now() - t0 > 400 && t0) return; // mantener pulsado = pausa
    const i = W.i + (e.clientX < innerWidth * .3 ? -1 : 1); if (W.ps[i]) pantalla(i); // en los extremos no se repinta
  });
  d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') pantalla(W.i + 1); if (e.key === 'ArrowLeft') pantalla(W.i - 1); });
  d.addEventListener('close', () => { if (W?.url) URL.revokeObjectURL(W.url); W = null; d.innerHTML = ''; pintar(); });
}

// Imagen vertical para historias
async function lamina(z) {
  const c = document.createElement('canvas'), A = c.width = 1080, H = c.height = 1920, x = c.getContext('2d');
  await Promise.all(['700 90px Oleo', '900 90px Sofia', '600 40px Figtree'].map(f => document.fonts.load(f)));
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F9B71C'); g.addColorStop(1, '#EE960A'); x.fillStyle = g; x.fillRect(0, 0, A, H);
  x.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { x.globalAlpha = .28; x.beginPath(); x.arc((i * 397 + 60) % A, 420 + (i * 611) % 1450, 5 + i * 7 % 15, 0, 7); x.fill(); } x.globalAlpha = 1;
  x.fillStyle = '#FFFAEC'; x.fillRect(0, 0, A, 290); for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(i * 120, 290, i % 2 ? 52 : 74, 0, 7); x.fill(); }
  const tx = (s, px, py, f, col = '#2B1206', al = 'left', ancho = 0) => { let k = +f.match(/(\d+)px/)[1]; do x.font = f.replace(/\d+px/, k + 'px'); while (ancho && x.measureText(s).width > ancho && --k > 18); x.fillStyle = col; x.textAlign = al; x.fillText(s, px, py); };
  tx('La penúltima', A / 2, 205, '700 150px Oleo', '#B70F26', 'center'); tx(`Mi ${z.a}${z.fin ? '' : ' hasta hoy'} en el bar`, A / 2, 285, '700 50px Sofia', '#2B1206', 'center');
  tx(num(z.t.length), A / 2, 735, '900 420px Sofia', '#2B1206', 'center', 960);
  tx('veces dije «ponme otra»', A / 2, 815, '600 46px Figtree', '#2B1206', 'center');
  const cifras = [[`${num(z.litros, z.litros < 100 ? 1 : 0)} L`, 'entre pecho y espalda'], z.s.secos ? [num(z.s.secos), z.s.secos === 1 ? 'día sin beber' : 'días sin beber'] : [num(z.r.length), z.r.length === 1 ? 'bebida, siempre la misma' : 'bebidas distintas'], [MESES[z.mm], 'mi mes más fuerte']];
  cifras.forEach(([a, b], i) => { const cx = 200 + i * 340; tx(a, cx, 950, '900 88px Sofia', '#B70F26', 'center', 310); tx(b, cx, 1000, '600 30px Figtree', '#2B1206', 'center', 320); });
  x.fillStyle = '#FFFAEC'; x.beginPath(); x.roundRect(50, 1060, A - 100, 500, 50); x.fill();
  const top = z.r.slice(0, 3);
  for (let i = 0; i < top.length; i++) {
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(dibuja(top[i].d).replace('<svg ', '<svg width="200" height="320" ')); await im.decode();
    const cx = A / 2 + (i - (top.length - 1) / 2) * 320;
    x.drawImage(im, cx - 94, 1078, 188, 300); tx(corto(top[i].d), cx, 1435, '800 42px Sofia', '#2B1206', 'center', 300); tx(num(top[i].n), cx, 1518, '900 74px Sofia', '#C8102E', 'center');
  }
  x.fillStyle = z.alma.c; x.beginPath(); x.roundRect(50, 1600, A - 100, 210, 50); x.fill();
  tx(z.alma.n, A / 2, 1710, '900 100px Sofia', '#fff', 'center', 900); tx(z.alma.d, A / 2, 1768, '600 34px Figtree', '#fff', 'center', 900);
  tx('Apúntamela', A / 2, 1878, '700 48px Oleo', '#2B1206', 'center');
  return new Promise((si, no) => c.toBlob(b => b ? si(new File([b], `la-penultima-${z.a}.png`, { type: 'image/png' })) : no(new Error('sin imagen')), 'image/png'));
}

// En la barra se anuncia del 15 de diciembre al 31 de enero, hasta que se ve
function anuncio() {
  const h = new Date(), m = h.getMonth(), a = m === 11 && h.getDate() >= 15 ? h.getFullYear() : m === 0 ? h.getFullYear() - 1 : 0;
  return a && delAnio(a).length >= MINIMO && (S.vistas?.[a] || 0) < (m === 0 ? 2 : 1) ? a : 0;
}
$('#estreno').addEventListener('click', e => abrirPenultima(+e.currentTarget.dataset.anio));
