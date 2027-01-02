// Prueba la app entera en un navegador, pulsando como una persona. Uso: node herramientas/pruebas.cjs [carpeta] [parte/partes, por ejemplo 1/4]
// Necesita Playwright con Chromium. Los servicios de mapas se simulan: no se molesta a OpenStreetMap.
process.env.TZ = 'Europe/Madrid'; // la misma hora que el navegador de prueba
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(process.argv[2] || path.join(__dirname, '..')), CLAVE = 'apuntamela-v1', DIA = 864e5;
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', woff2: 'font/woff2' };
const [parte, partes] = (process.argv[3] || '1/1').split('/').map(Number); let turno = 0;
// La lista de quién entra, de mentira: hace lo mismo que herramientas/supabase*.sql sin tocar la de verdad
let gente = [], pandillas = [], cortado = false, charla = [], ultimo = 0, frena = false, seCorta = false; const LLAVE = 'a'.repeat(64);
function lista(que, q) {
  const yo = gente.find(p => p.llave === q.secreto || p.mas?.includes(q.secreto)), mal = message => ({ status: 400, json: { code: 'P0001', message } }), nueva = mas => gente.push({ id: 'id-' + gente.length + '-' + Date.now(), llave: q.secreto, nombre: q.nombre, estado: 'espera', jefe: false, pedido: '2027-07-01T10:00:00Z', ...mas });
  if (que === 'recuperar') {
    const o = gente.find(p => p.pin && p.nombre.toLowerCase() === q.nombre.toLowerCase()); if (!o) return { json: { fallo: 'pin' } };
    if (o.pin !== q.pin) return { json: (o.fallos = (o.fallos || 0) + 1) > 5 ? { fallo: 'bloqueo', minutos: 15 } : { fallo: 'pin' } }; (o.mas ||= []).push(q.secreto); gente = gente.filter(p => p === o || p !== yo);
  } else if (que === 'pedir' && !yo) nueva();
  if (que === 'copia') { if (gente.some(p => p !== yo && p.pin && p.nombre === q.nombre)) return mal('nombre'); Object.assign(yo, { nombre: q.nombre, pin: q.pin }); }
  if (que === 'sin_copia') Object.assign(yo, { pin: '', nube: null });
  if (que === 'compartir') { if (!yo || q.si && yo.estado !== 'dentro') return mal('permiso'); yo.comparte = q.si; yo.ratos &&= q.si; if (!q.si) yo.marcas = yo.periodos = yo.cara = null; }
  if (que === 'entrar_competicion') { if (yo?.estado !== 'dentro') return mal('permiso'); yo.comparte = yo.ratos = true; }
  if (que === 'competir') { if (!yo?.ratos) return mal('apagado'); Object.assign(yo, { marcas: q.marcas, periodos: q.periodos }); return { json: gente.filter(x => x.comparte && x.estado === 'dentro').map(x => ({ id: x.id, nombre: x.nombre, yo: x === yo, anios: x.marcas || {}, ratos: x.periodos || {} })) }; }
  if (que === 'personajes') { if (!yo?.ratos) return mal('apagado'); if (q.cara != null) { if (!/^[0-9a-z]{6}([0-9a-f]{6}[0-9a-z])?$/.test(q.cara)) return mal('datos'); yo.cara = q.cara; } return { json: Object.fromEntries(gente.filter(x => x.comparte && x.estado === 'dentro' && x.cara).map(x => [x.id, x.cara])) }; }
  if (que === 'amigos') { if (yo?.estado !== 'dentro') return mal('permiso'); if (!yo.comparte) return mal('apagado'); yo.marcas = q.marcas; return { json: gente.filter(x => x.comparte && x.estado === 'dentro').map(x => ({ id: x.id, nombre: x.nombre, yo: x === yo, anios: x.marcas || {} })) }; }
  if (que === 'grupos') { if (!yo?.ratos) return mal('apagado'); return { json: pandillas.filter(g => g.gente.includes(yo.id)).map(g => ({ ...g, gente: g.gente.filter(i => gente.some(x => x.id === i && x.comparte && x.estado === 'dentro')) })) }; }
  if (que === 'grupos_mando') {
    if (!yo?.jefe) return mal('permiso'); const g = pandillas.find(x => x.id === q.grupo); let nuevo = null;
    if ((q.que === 'crear' || q.que === 'nombrar') && !(q.nombre?.length > 1)) return mal('nombre');
    if (q.que === 'crear') pandillas.push({ id: nuevo = 'g' + pandillas.length, nombre: q.nombre, gente: [yo.id] }); if (q.que === 'nombrar') g.nombre = q.nombre; if (q.que === 'borrar') pandillas = pandillas.filter(x => x !== g);
    if (q.que === 'meter') g.gente.push(q.quien); if (q.que === 'sacar') g.gente = g.gente.filter(i => i !== q.quien);
    return { json: { nuevo, grupos: pandillas, personas: gente.filter(x => x.estado === 'dentro').map(x => ({ id: x.id, nombre: x.nombre, yo: x === yo, ranking: !!x.comparte })) } };
  }
  if (que === 'salas') {
    if (yo?.estado !== 'dentro') return mal('permiso'); const mias = [{ id: null, nombre: null }, ...pandillas.filter(g => g.gente.includes(yo.id))], esta = m => mias.some(s => s.id === (m.sala || null));
    if (q.que === 'decir') { if (!esta(q)) return mal('sala'); if (frena) return mal('despacio'); if (!q.texto || q.texto.length > 500 || !/^[0-9a-f]{64}$/.test(q.ficha)) return mal('datos'); if (!charla.some(m => m.ficha === q.ficha)) charla.push({ id: ++ultimo, de: yo.id, ficha: q.ficha, sala: q.sala, texto: q.texto, cuando: Date.parse('2027-07-14T18:00:00Z') }); if (seCorta) { seCorta = false; return null; } }
    if (q.que === 'borrar') charla = charla.filter(m => m.id !== q.cual || !esta(m) || m.de !== yo.id && !yo.jefe);
    return { json: mias.map(({ id, nombre }) => { const l = charla.filter(m => (m.sala || null) === id), v = `${l.at(-1)?.id || 0}-${l.length}`; return { id, nombre, v, mensajes: v === q.v?.[id || 'general'] ? null : l.map(({ ficha, sala, ...m }) => ({ ...m, nombre: gente.find(g => g.id === m.de).nombre, yo: m.de === yo.id })) }; }) };
  }
  if (que === 'avisos') {
    if (q.que === 'quitar') { if (yo) yo.movil = null; return { json: { si: false } }; } if (!yo?.jefe) return mal('permiso');
    if (q.que !== 'mirar') Object.assign(yo, { movil: q.movil, dias: q.dias, pidio: [...yo.pidio || [], q.que] }); return { json: { clave: 'B'.repeat(86) + 'A', si: !!yo.movil } };
  }
  if (que === 'racha') {
    if (q.que === 'quitar') { if (yo) yo.racha = null; return { json: { si: false } }; } if (yo?.estado !== 'dentro') return mal('permiso');
    if (q.que === 'poner' || q.que === 'renovar' || q.que === 'contar' && yo.racha) yo.racha = { dias: q.dias, hasta: q.hasta }; (yo.dijo ||= []).push(q.que); return { json: { clave: 'B'.repeat(86) + 'A', si: !!yo.racha } };
  }
  if (que === 'terraza') {
    if (!yo) return mal('permiso'); (yo.fumo ||= []).push(q.que); if (q.que === 'quitar') { yo.humos = null; return { json: { si: false } }; } if (yo.estado !== 'dentro') return mal('permiso');
    if (q.que === 'contar' && !yo.humos) return mal('apagado'); yo.humos = q.periodos; return { json: gente.filter(x => x.humos && x.estado === 'dentro').map(x => ({ id: x.id, nombre: x.nombre, yo: x === yo, cara: x.cara || null, ratos: x.humos })) };
  }
  if (que === 'pin') { if (!yo) return mal('permiso'); Object.assign(yo, { pin: q.pin, temporal: false, llave: q.secreto, mas: [] }); }
  if (que === 'pin_nuevo') { Object.assign(gente.find(p => p.id === q.quien), { pin: '482913', temporal: true, fallos: 0 }); return { json: { pin: '482913' } }; }
  if (['traer', 'guardar', 'versiones'].includes(que)) {
    if (yo?.estado !== 'dentro') return mal('permiso'); if (que === 'guardar' && !yo.pin) return mal('sincopia'); const a = yo.nube ||= { rev: 0, viejas: [] };
    if (que === 'versiones') return { json: q.cual ? a.viejas[q.cual - 1] : a.viejas.map((v, i) => ({ id: i + 1, n: v.tragos.length, cuando: '2027-07-13T22:00:00Z' })).reverse() };
    if (que === 'traer') return { json: { id: yo.id, rev: a.rev, datos: a.rev && a.rev !== q.rev ? a.datos : null } };
    if (a.rev !== q.rev) return { json: { id: yo.id, rev: a.rev, datos: a.datos, choque: true } };
    if (a.datos) a.viejas.push(a.datos); a.datos = q.datos; a.rev++; return { json: { id: yo.id, rev: a.rev } };
  }
  if (que === 'lista') {
    if (!yo?.jefe) return mal('permiso'); const p = gente.find(x => x.id === q.quien && x !== yo);
    if (p && q.que === 'olvidar') gente = gente.filter(x => x !== p); else if (p && q.que !== 'mirar') p.estado = q.que;
    return { json: gente.map(({ llave, mas, pin, nube, ...x }) => ({ ...x, copia: !!pin, yo: llave === q.secreto })) };
  }
  const p = gente.find(x => x.llave === q.secreto || x.mas?.includes(q.secreto)); if (!p) return { json: { estado: 'nada' } };
  return { json: { estado: p.estado, id: p.id, comparte: !!p.comparte, ratos: !!p.ratos, ...(p.id !== 'yo' && { nombre: p.nombre, copia: !!p.pin, pin: !!p.pin && !p.temporal }), ...(p.jefe && { jefe: true, esperan: gente.filter(x => x.estado === 'espera').map(x => x.nombre) }) } };
}
let bien = 0; const mal = [];
const ok = (n, c, extra) => { if (c) bien++; else { mal.push(n); console.log('  FALLA', n, extra === undefined ? '' : JSON.stringify(extra).slice(0, 700)); } };
const igual = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), { sale: a, espero: b });
(async () => {
  let swViejo = null, caido = false;
  const srv = http.createServer((q, r) => {
    const p = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (caido || !p.startsWith(raiz) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    let b = fs.readFileSync(p); if (swViejo && p.endsWith('sw.js')) b = String(b).replace(/apuntamela-\d+/, swViejo);
    r.writeHead(200, { 'content-type': TIPO[p.split('.').pop()] || 'text/plain', 'cache-control': 'no-store' }); r.end(b);
  }).listen(0);
  const url = `http://localhost:${srv.address().port}/`, nav = await chromium.launch();
  const PNG = fs.readFileSync(path.join(raiz, 'icons/icon-192.png'));
  const abiertos = [], CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  async function abrir({ datos, crudo, ahora, permiso, sw = false, mov = 'reduce', prep, pase = true, nave = nav } = {}) {
    const c = await nave.newContext({ ...devices['iPhone 15'], defaultBrowserType: undefined, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: mov, acceptDownloads: true, serviceWorkers: sw ? 'allow' : 'block', permissions: permiso ? ['geolocation'] : [], geolocation: { latitude: 40.41678, longitude: -3.70379, accuracy: 40 } });
    const p = await c.newPage(); p.setDefaultTimeout(4000); p.err = []; p.fuera = []; p.lista = [];
    p.on('pageerror', e => { if (sw || !/reading 'update'/.test(e.message)) p.err.push(e.message); }); // sin service worker, Playwright devuelve un registro vacío
    p.on('console', m => { if (/Content Security Policy|Refused/.test(m.text())) p.err.push(m.text()); });
    c.on('request', q => { if (q.url().includes('supabase.co')) p.lista.push(q.postData()); else if (/^https?:/.test(q.url()) && !q.url().startsWith(url)) p.fuera.push(q.url()); });
    p.lugares = [{ name: 'Bar <b>Pepe</b>', address: { road: 'Calle Mayor', city: 'Madrid', country: 'España' }, lat: '40.4155', lon: '-3.7074' }, { name: 'Bar Pepe', address: { city: 'Sevilla' }, lat: '37.38', lon: '-5.98' }];
    await c.route(/^https:\/\//, r => { const u = r.request().url(); if (u.includes('supabase.co')) return cortado ? r.abort() : r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: CORS }) : (x => x ? r.fulfill({ headers: CORS, ...x }) : r.abort())(lista(u.split('acceso_')[1], r.request().postDataJSON())); if (u.includes('tile.')) return r.fulfill({ contentType: 'image/png', body: PNG }); if (u.includes('nominatim')) return p.lugares ? r.fulfill({ json: p.lugares, headers: { 'access-control-allow-origin': '*' } }) : r.abort(); if (u.includes('photon')) return p.photon ? r.fulfill({ json: p.photon, headers: { 'access-control-allow-origin': '*' } }) : r.abort(); return r.abort(); });
    if (ahora) await p.clock.install({ time: new Date(ahora) });
    const s = crudo ?? (datos && JSON.stringify(datos));
    if (s) await p.addInitScript(([k, v]) => { if (!sessionStorage.puesto) { sessionStorage.puesto = 1; localStorage.setItem(k, v); } }, [CLAVE, s]);
    if (pase) { if (!gente.some(g => g.llave === LLAVE)) gente.push({ id: 'yo', llave: LLAVE, nombre: 'Prueba', estado: 'dentro', jefe: false, pedido: '2027-01-01' }); await p.addInitScript(k => localStorage.setItem('apuntamela-acceso', JSON.stringify({ secreto: k, estado: 'dentro', guia: true })), LLAVE); }
    if (prep) await p.addInitScript(prep);
    // Sin hoja de compartir: así todo sale como descarga y se puede mirar
    await p.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
    await p.goto(url); abiertos.push(p);
    p.est = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), CLAVE);
    p.ir = v => p.click(`nav [data-ir=${v}]`); p.tx = s => p.locator(s).first().innerText();
    p.aviso = () => p.locator('#aviso span').textContent(); p.deshacer = () => p.click('#aviso button:last-child');
    return p;
  }
  const base = (tragos = [], mas = {}) => ({ v: 1, tragos, agua: [], siempre: ['mahou-verde', 'mahou-roja', 'eg-especial'], formato: {}, mezcla: {}, propias: [], tope: 0, desde: Date.now() - 40 * DIA, copia: 0, donde: false, paso: 1, ...mas });
  const T = (id, d, t, mas = {}) => ({ id, d, f: 'tercio', cl: 33, t: new Date(t).getTime(), ...mas });
  async function caso(n, fn) {
    if (turno++ % partes !== parte - 1) return;
    abiertos.length = 0; gente = []; cortado = frena = seCorta = false; charla = []; ultimo = 0; console.log('·', n);
    try { await fn(); } catch (e) { ok(n + ': se atasca', false, e.message.split('\n').slice(0, 9).join(' ')); }
    for (const p of abiertos) { igual(n + ': sin errores', p.err, []); await p.context().close(); }
  }
  const ANIO = [T('a', 'mahou-verde', '2026-05-01T20:00'), T('b', 'mahou-verde', '2027-01-01T01:30'), T('c', 'eg-especial', '2027-06-12T21:00', { p: [40.4155, -3.7074], s: 'Bar Uno' }), T('d', 'tinto-verano', '2027-06-13T03:00', { p: [40.4155, -3.7074], s: 'Bar Uno' }), T('e', 'mahou-sin', '2027-07-01T14:00', { p: [41.38, 2.17] }), T('g', 'garrafon', '2027-07-13T23:00', { cl: 30, f: 'tubo', m: 'cola' })];
  const J = '2027-07-14T20:00:00';
  const deHoy = ANIO.filter(t => new Date(t.t).getFullYear() === new Date().getFullYear()); // para las pruebas que van con la fecha de verdad
  const sitioDe = async (p, i = 0) => { await p.locator('.linea [data-momento]').nth(i).click(); await p.click('#momento [data-donde]'); };

  await caso('Bienvenida', async () => {
    let p = await abrir({ permiso: true });
    ok('saluda', await p.isVisible('#hola[open]')); await p.click('[data-mias]');
    ok('listo apagado sin elegir', await p.isDisabled('[data-listo]'));
    const b = p.locator('[data-elige]'); for (let i = 0; i < 12; i++) await b.nth(i).click();
    igual('caben más de 8', await p.tx('[data-listo]'), 'Listo, 12 elegidas'); await b.nth(0).click(); await p.click('[data-listo]');
    igual('11 elegidas', (await p.est()).siempre.length, 11);
    await p.click('[data-si]'); await p.waitForTimeout(200); igual('GPS activado', (await p.est()).donde, true);
    await p.reload(); ok('no vuelve a preguntar', !(await p.isVisible('#hola[open]'))); igual('siguen las 11 al volver', await p.locator('#siempre [data-pon]').count(), 11);
    const o = await p.locator('#abrir').boundingBox(), n = await p.locator('nav').boundingBox(); ok('Otra cosa se ve sin bajar', o.y + o.height <= n.y, [o, n]);
    p = await abrir({}); await p.click('[data-tipicas]'); await p.click('[data-no]'); await p.waitForTimeout(100);
    const s = await p.est(); igual('típicas', [s.siempre.length, s.donde, s.paso], [5, false, 1]);
    p = await abrir({}); await p.click('[data-tipicas]'); await p.click('[data-si]'); await p.waitForTimeout(400);
    igual('permiso denegado apaga', (await p.est()).donde, false); ok('y lo explica', /permiso/.test(await p.aviso()));
  });
  const puerta = p => p.isVisible('#puerta[open]'), acceso = p => p.evaluate(() => JSON.parse(localStorage.getItem('apuntamela-acceso')));
  const pedirA = async (p, n) => { await p.fill('#quien', n); await p.click('[data-pide]'); }, recupera = async (p, n, pin = '604812') => { if (await p.isVisible('[data-tengo]')) await p.click('[data-tengo]'); await p.fill('#quien', n); await p.fill('#puerta .clavepin', pin); await p.click('[data-recupera]'); };
  await caso('Pedir entrar y decidir', async () => {
    const ana = await abrir({ pase: false }); ok('pide el nombre', await puerta(ana)); ok('no saluda aún', !(await ana.isVisible('#hola[open]')));
    await ana.keyboard.press('Escape'); await ana.keyboard.press('Escape'); await ana.waitForTimeout(100); ok('Escape no la quita', await puerta(ana));
    await ana.click('[data-pide]'); ok('sin nombre no', /Pon tu nombre/.test(await ana.tx('#portero')));
    cortado = true; await pedirA(ana, 'Ana'); await ana.waitForFunction(() => /No me contestan/.test(document.querySelector('#portero').textContent)); cortado = false;
    await pedirA(ana, '<b>Ana</b>'); await ana.waitForSelector('[data-mira]'); igual('en la puerta, una sola vez', gente.map(g => g.estado), ['espera']);
    await ana.reload(); await ana.waitForSelector('[data-mira]'); await ana.click('[data-mira]'); await ana.waitForFunction(() => /Todavía no/.test(document.querySelector('#portero').textContent));
    const jefe = await abrir({ pase: false }); ok('no se ofrece el mando', !/manda/i.test((await jefe.tx('#puerta')) + (await ana.tx('#puerta')))); await pedirA(jefe, 'Jefa');
    Object.assign(gente.find(g => g.nombre === 'Jefa'), { estado: 'dentro', jefe: true }); await jefe.click('[data-mira]'); await jefe.click('[data-tipicas]'); await jefe.click('[data-no]');
    igual('el timbre avisa, sin ejecutar el nombre', await jefe.tx('#timbre'), '<b>Ana</b> llama a la puerta');
    await jefe.ir('cuenta'); await jefe.click('[data-gente]'); await jefe.click('[data-que=dentro]'); await jefe.waitForFunction(() => document.querySelector('#timbre').hidden);
    await ana.click('[data-mira]'); await ana.waitForSelector('#hola[open]'); ok('se le abre', !(await puerta(ana))); await ana.click('[data-tipicas]'); await ana.click('[data-no]'); await ana.click('[data-pon=mahou-verde]');
    ok('no ve la lista', await ana.locator('[data-gente]').count() === 0 && !(await ana.isVisible('#timbre')));
    cortado = true; await ana.reload(); await ana.waitForTimeout(200); ok('sin respuesta entra igual', !(await puerta(ana)) && await ana.tx('#total') === '1'); cortado = false;
    await jefe.click('[data-que=fuera]'); igual('quitar pide confirmar', gente.find(g => !g.jefe).estado, 'dentro'); await jefe.click('[data-que=fuera]'); await jefe.waitForSelector('[data-que=olvidar]');
    await ana.reload(); await ana.waitForSelector('#puerta[open]'); ok('quitada: se cierra', /no puedes pasar/.test(await ana.tx('#puerta'))); igual('sin borrarle nada', (await ana.est()).tragos.length, 1);
    const [d] = await Promise.all([ana.waitForEvent('download'), ana.click('[data-llevar]')]); igual('puede llevarse lo suyo', JSON.parse(fs.readFileSync(await d.path(), 'utf8')).tragos.length, 1);
    cortado = true; await ana.reload(); await ana.waitForTimeout(200); ok('quitada: sin red tampoco', await puerta(ana)); cortado = false;
    await jefe.click('[data-que=olvidar]'); igual('olvidar pide confirmar', gente.length, 2); await jefe.click('[data-que=olvidar]'); await jefe.waitForFunction(() => !document.querySelector('[data-que=olvidar]')); await ana.reload(); await ana.waitForSelector('#quien'); await pedirA(ana, 'Ana'); await ana.waitForSelector('[data-mira]'); ok('olvidada: puede pedirlo, pero espera fuera', await puerta(ana));
    ok('nunca viaja lo que se bebe', ana.lista.length > 5 && ana.lista.every(x => !x || Object.keys(JSON.parse(x)).every(k => ['secreto', 'nombre', 'v'].includes(k))), ana.lista);
    ok('los buscadores no la muestran', /noindex/.test(await ana.getAttribute('meta[name=robots]', 'content')));
  });
  await caso('Quien ya la usaba', async () => {
    let p = await abrir({ pase: false, datos: base(ANIO) }); ok('se le pregunta el nombre', /Ahora hay lista/.test(await p.tx('#puerta')));
    await pedirA(p, 'Luis'); await p.waitForFunction(() => !document.querySelector('#puerta').open); igual('entra mientras espera', [gente[0].estado, await p.tx('#total')], ['espera', String(deHoy.length)]);
    await p.click('[data-pon=mahou-verde]'); await p.reload(); await p.waitForTimeout(200); ok('sigue dentro al recargar', !(await puerta(p))); igual('con lo suyo intacto', (await p.est()).tragos.length, ANIO.length + 1);
    gente[0].estado = 'fuera'; await p.reload(); await p.waitForSelector('#puerta[open]'); ok('si se le dice que no, se cierra', /no puedes pasar/.test(await p.tx('#puerta')));
    gente = []; cortado = true; p = await abrir({ pase: false, datos: base(ANIO) }); await pedirA(p, 'Eva'); await p.waitForFunction(() => !document.querySelector('#puerta').open); igual('lista caída: entra igual', (await p.est()).tragos.length, ANIO.length);
    cortado = false; await p.reload(); ok('y se le pregunta otro día', /Ahora hay lista/.test(await p.tx('#puerta'))); await pedirA(p, 'Eva'); await p.waitForFunction(() => !document.querySelector('#puerta').open); igual('apuntada', gente.map(g => g.nombre), ['Eva']);
    p = await abrir({ pase: false, prep: () => localStorage.setItem('apuntamela-pase', '1') }); ok('vale el código de antes', /Ahora hay lista/.test(await p.tx('#puerta')));
    p = await abrir({ pase: false, crudo: '{roto' }); ok('datos dañados cuentan como de antes', /Ahora hay lista/.test(await p.tx('#puerta')));
  });
  const nubeDe = n => gente.find(g => g.nombre === n)?.nube, hasta = async (f, n) => { for (let i = 0; i < 80 && !f(); i++) await new Promise(r => setTimeout(r, 100)); ok(n, f()); };
  const usuario = (nombre, mas = {}) => gente.push({ id: 'u-' + nombre, llave: 'b'.repeat(64), nombre, estado: 'dentro', jefe: false, pedido: '2027-01-01', ...mas });
  const conLlave = (llave, mas = {}) => `if (!localStorage.getItem('apuntamela-acceso')) localStorage.setItem('apuntamela-acceso', '${JSON.stringify({ secreto: llave, estado: 'dentro', guia: true, ...mas })}')`;
  const cierra = async p => { while (await p.isVisible('#hola[open]')) { await p.click('#hola button:last-child'); await p.waitForTimeout(50); } };
  const alAjuste = async p => { await p.ir('cuenta'); await p.click('[data-ajustes]'); };
  await caso('Copia en la nube', async () => {
    usuario('Leo'); const p = await abrir({ pase: false, datos: base(ANIO), prep: { content: conLlave('b'.repeat(64)) } });
    await p.click('[data-pon=mahou-verde]'); await p.waitForTimeout(2600); ok('apagada de serie: no pide nada ni sube nada', !(await p.isVisible('dialog[open]')) && !nubeDe('Leo') && !p.lista.some(x => /tragos/.test(x)));
    await alAjuste(p); ok('se dice', /solo está en este móvil/.test(await p.tx('#al-dia'))); await p.click('[data-nube=activar]'); ok('avisa antes', /podría llegar a verlos/.test(await p.tx('#clave')));
    await p.fill('#clave .clavepin', '12'); await p.click('[data-poner]'); ok('PIN corto', /6 cifras/.test(await p.tx('#nota-pin'))); await p.fill('#clave .clavepin', '111111'); await p.click('[data-poner]'); ok('PIN fácil', /fácil/.test(await p.tx('#nota-pin')));
    await p.fill('#clave .clavepin', '604812'); await p.click('[data-poner]'); await hasta(() => nubeDe('Leo')?.rev === 1, 'sube'); igual('todo', nubeDe('Leo').datos.tragos.length, ANIO.length + 1);
    ok('ni permiso de ubicación ni nombres de juegos', !['donde', 'mesa', 'copia'].some(k => k in nubeDe('Leo').datos)); await p.waitForFunction(() => /Todo guardado/.test(document.querySelector('#al-dia').textContent));
    await p.click('#ajustes .cerrar'); await p.ir('barra'); await p.click('[data-pon=eg-especial]'); await hasta(() => nubeDe('Leo').datos.tragos.length === ANIO.length + 2, 'lo nuevo sube solo');
    // Móvil nuevo
    const q = await abrir({ pase: false }); await recupera(q, 'leo', '999888'); await q.waitForFunction(() => /No hay ninguna copia/.test(document.querySelector('#portero').textContent)); ok('con otro PIN no se entra', await puerta(q)); igual('ni se ve nada', await q.est(), null);
    await recupera(q, 'leo'); await q.waitForFunction(() => !document.querySelector('#puerta').open); igual('móvil nuevo: vuelve todo', (await q.est()).tragos.length, ANIO.length + 2); ok('sin saludar como a alguien nuevo', !(await q.isVisible('#carta[open]')) && !/Esta es tu barra/.test(await q.locator('#hola').textContent()));
    igual('vacío no pisa', nubeDe('Leo').datos.tragos.length, ANIO.length + 2); await cierra(q);
    // Los dos a la vez, uno sin red
    const corta = (x, si) => x.context().setOffline(si);
    await corta(p, true); await p.click('[data-pon=mahou-roja]'); await p.waitForTimeout(100);
    await q.click('[data-pon=mahou-verde]'); await q.ir('cuenta'); await q.click('[data-hoja=historial]'); await q.locator('summary').evaluateAll(l => l.forEach(x => { x.parentElement.open = true; })); await q.click(`[data-quitar=${deHoy[0].id}]`); await hasta(() => !nubeDe('Leo').datos.tragos.some(t => t.id === deHoy[0].id), 'borrar también sube');
    await corta(p, false); await hasta(() => nubeDe('Leo').datos.tragos.some(t => t.d === 'mahou-roja'), 'lo apuntado sin red sube al volver'); await p.waitForTimeout(300);
    const fin = nubeDe('Leo').datos.tragos.map(t => t.id).sort(); igual('juntos: ni se pierde ni resucita', [fin.length, fin.includes(deHoy[0].id), (await p.est()).tragos.map(t => t.id).sort().join() === fin.join()], [ANIO.length + 3, false, true]);
    // Datos perdidos o rotos en el móvil: no borran lo guardado
    await p.evaluate(k => localStorage.removeItem(k), CLAVE); await p.reload(); await p.waitForFunction(([k, n]) => JSON.parse(localStorage.getItem(k) || '{}').tragos?.length === n, [CLAVE, fin.length]); igual('móvil vaciado: se recupera', nubeDe('Leo').datos.tragos.length, fin.length);
    await p.evaluate(k => localStorage.setItem(k, '{"tragos":[{"mal":1}]}'), CLAVE); await p.reload(); await p.waitForFunction(([k, n]) => JSON.parse(localStorage.getItem(k) || '{}').tragos?.length === n, [CLAVE, fin.length]); igual('datos rotos: se recupera', nubeDe('Leo').datos.tragos.length, fin.length);
    // Versiones
    await cierra(p); await alAjuste(p); await p.click('[data-borrar]'); ok('avisa de las versiones', /versiones anteriores/.test(await p.tx('#nota'))); await p.click('[data-borrar]'); await hasta(() => nubeDe('Leo').datos.tragos.length === 0, 'borrar todo llega'); await p.click('[data-ajustes]'); await p.click('[data-versiones]'); await p.locator('[data-version]').first().click();
    await hasta(() => nubeDe('Leo').datos.tragos.length === fin.length, 'y se puede volver a la de antes');
    // Apagarla lo borra todo, también desde el otro móvil
    await alAjuste(p); await p.click('[data-nube=apagar]'); cortado = true; await p.click('[data-poner]'); await p.waitForFunction(() => /sigue activada/.test(document.querySelector('#nota-pin').textContent)); cortado = false; ok('sin red no se apaga', !!nubeDe('Leo') && await p.evaluate(() => P.nube));
    await p.click('[data-poner]'); await hasta(() => !nubeDe('Leo'), 'apagada: no queda nada'); await p.waitForFunction(() => /Apagada/.test(document.querySelector('#al-dia').textContent)); igual('y aquí sigue todo', (await p.est()).tragos.length, fin.length);
    await q.reload(); await q.waitForFunction(() => P.nube === false); await q.ir('barra'); await q.click('[data-pon=mahou-verde]'); await q.waitForTimeout(2600); ok('el otro móvil no la revive', !nubeDe('Leo')?.datos);
    // Lo que no se entiende no se usa ni se pisa
    await p.click('[data-nube=activar]'); await p.fill('#clave .clavepin', '604812'); await p.click('[data-poner]'); await hasta(() => nubeDe('Leo')?.datos, 'se puede volver a activar'); await p.click('#ajustes .cerrar');
    nubeDe('Leo').datos = { ...nubeDe('Leo').datos, v: 2 }; nubeDe('Leo').rev += 5; const rev = nubeDe('Leo').rev; await p.ir('barra'); await p.click('[data-pon=mahou-verde]'); await p.waitForTimeout(2600); igual('versión futura intacta', nubeDe('Leo').rev, rev);
  });
  await caso('PIN olvidado y nombres', async () => {
    usuario('Jefa', { jefe: true, pin: '604812' }); usuario('Teo', { llave: 'c'.repeat(64), pin: '135790', nube: { rev: 1, viejas: [], datos: base(ANIO) } }); usuario('Sol', { llave: 'e'.repeat(64) });
    const j = await abrir({ pase: false, datos: base(), prep: { content: conLlave('b'.repeat(64), { jefe: true, nube: true }) } }), t = await abrir({ pase: false });
    await pedirA(t, 'Teo'); await t.waitForSelector('[data-mira]'); igual('dos con el mismo nombre no se mezclan', gente.filter(g => g.nombre === 'Teo').length, 2);
    for (let i = 0; i < 6; i++) { await recupera(t, 'Teo', '22233' + i); await t.waitForFunction(() => /No hay ninguna|Demasiados/.test(document.querySelector('#portero').textContent)); } ok('demasiados intentos', /Demasiados intentos. Prueba dentro de 15 minutos/.test(await t.tx('#portero')));
    await j.ir('cuenta'); await j.click('[data-gente]'); await j.waitForSelector('[data-que=pin]'); igual('PIN nuevo, solo a quien tiene copia', await j.locator('[data-que=pin]').count(), 1); await j.click('[data-que=pin]'); igual('pide confirmar', gente.find(g => g.nombre === 'Teo').pin, '135790'); await j.click('[data-que=pin]'); await j.waitForFunction(() => /482913/.test(document.querySelector('#nota-gente').textContent));
    await recupera(t, 'Teo', '482913'); await t.waitForFunction(() => !document.querySelector('#puerta').open); igual('recupera lo suyo', (await t.est()).tragos.length, ANIO.length); igual('sin fantasma en la lista', gente.map(g => g.nombre), ['Jefa', 'Teo', 'Sol']);
    await cierra(t); await t.waitForSelector('#clave[open]'); ok('se le pide uno propio', /de paso/.test(await t.tx('#clave'))); await t.fill('#clave .clavepin', '246813'); await t.click('[data-poner]'); await t.waitForFunction(() => !document.querySelector('#clave').open); igual('cambiado', gente[1].pin, '246813');
    gente[1].llave = 'd'.repeat(64); await t.reload(); await t.waitForSelector('[data-recupera]'); igual('móvil cerrado: conserva lo suyo y recuerda el nombre', [(await t.est()).tragos.length, await t.inputValue('#quien')], [ANIO.length, 'Teo']); await t.click('[data-vuelve]'); ok('puede pedir entrar de nuevo', await t.isVisible('[data-pide]'));
    // Recuperarla ya dentro, y el nombre de una copia ajena
    const s = await abrir({ pase: false, datos: base([T('z', 'mahou-verde', '2026-05-02T20:00')]), prep: { content: conLlave('e'.repeat(64)) } }); await alAjuste(s); await s.waitForFunction(() => P.nombre); await s.click('[data-nube=activar]'); await s.fill('#clave-nombre', 'Teo'); await s.fill('#clave .clavepin', '918273'); await s.click('[data-poner]'); await s.waitForFunction(() => /Ya hay una copia/.test(document.querySelector('#nota-pin').textContent));
    await s.click('[data-luego]'); await s.click('[data-nube=recuperar]'); await s.fill('#clave-nombre', 'Teo'); await s.fill('#clave .clavepin', '246813'); await s.click('[data-poner]'); await s.waitForFunction(() => !document.querySelector('#clave').open); await hasta(() => nubeDe('Teo').datos.tragos.length === ANIO.length + 1, 'recuperar desde Ajustes junta los dos');
  });
  await caso('Recordar la copia', async () => {
    const muchos = Array.from({ length: 12 }, (_, i) => T('m' + i, 'mahou-verde', '2027-04-0' + (1 + i % 9) + 'T20:00'));
    let p = await abrir({ datos: base(muchos), ahora: J }); await p.waitForFunction(() => /solo está en este móvil/.test(document.querySelector('#aviso span').textContent)); await p.ir('cuenta'); igual('en La cuenta', await p.tx('[data-ajustes] span'), 'Sin copia');
    p = await abrir({ datos: base(muchos, { copia: new Date('2027-07-01').getTime() }), ahora: J }); await p.ir('cuenta'); igual('con un archivo reciente, nada', [await p.tx('[data-ajustes] span'), await p.aviso()], ['', '']);
  });
  await caso('Año Nuevo: antes y después de las uvas', async () => {
    let p = await abrir({ datos: base([T('a', 'mahou-verde', '2026-12-30T20:00')]), ahora: '2027-01-01T14:00' });
    const pon = async cuando => { await p.click('[data-ficha=mahou-verde]'); await p.click(`[data-cuando=${cuando}]`); await p.click('[data-dentro]'); if (await p.isVisible('#donde[open]')) await p.click('#donde .cerrar'); return [await p.tx('#total'), await p.aviso()]; };
    igual('antes: a 2026, y lo dice', await pon('ayer'), ['0', 'Va a la cuenta de 2026.']); const [n, m] = await pon('uvas'); igual('después: a 2027', [n, /2026/.test(m)], ['1', false]);
    igual('a sus horas', (await p.est()).tragos.slice(1).map(t => t.t), ['2026-12-31T22:00', '2027-01-01T01:00'].map(x => new Date(x).getTime()));
    await p.clock.runFor(5100); await p.ir('medallas'); ok('medallas de 2027', (await p.locator('.chapa:not(.no) b').allInnerTexts()).includes('Doce uvas y una caña')); await p.click('#medallas [data-anio="-1"]'); igual('y las de 2026, a la vista', [(await p.locator('.chapa:not(.no) b').allInnerTexts()).includes('La primera'), await p.locator('.chapa.no').count()], [true, 0]); await p.click('[data-hoja=momento]'); ok('y lo que faltó, en su sección', /sin conseguir/.test(await p.tx('#medallas'))); await p.click('#medallas .atras'); await p.ir('barra'); await p.ir('medallas'); ok('la pestaña vuelve a este año', /2027/.test(await p.tx('#medallas .cab')));
    p = await abrir({ datos: base(), ahora: '2027-01-01T00:30' }); await p.click('[data-ficha=mahou-verde]'); igual('a las doce y media aún no hay después', [await p.tx('[data-cuando=ayer]'), await p.locator('[data-cuando=uvas]').count()], ['Antes de las uvas', 0]);
    p = await abrir({ datos: base(), ahora: '2027-01-03T14:00' }); await p.click('[data-ficha=mahou-verde]'); igual('otro día cualquiera', [await p.tx('[data-cuando=ayer]'), await p.locator('[data-cuando=uvas]').count()], ['Anoche', 0]);
  });
  await caso('Tope, rachas y nombres', async () => {
    let p = await abrir({ datos: base([13, 14, 15].map(h => T('s' + h, 'mahou-sin', `2027-07-14T${h}:00`)), { tope: 2, siempre: ['mahou-verde', 'mojito', 'clara-limon'] }), ahora: J }); igual('las 0,0 no gastan tope', await p.tx('#resumen'), 'Hoy 3, 0 de 2 con alcohol esta semana');
    for (let i = 0; i < 3; i++) await p.click('[data-pon=mahou-verde]'); ok('con alcohol, sí', /3 de 2 con alcohol esta semana. Te has pasado/.test(await p.tx('#resumen')));
    for (const [d, t, b] of [['mojito', 'Póngame un…', 'Apúntamelo'], ['clara-limon', 'Póngame una…', 'Apúntamela']]) { await p.click(`[data-ficha=${d}]`); igual(d, [await p.tx('#ficha h2'), await p.tx('[data-dentro]')], [t, b]); await p.click('#ficha .cerrar'); }
    const retiro = async a => { p = await abrir({ datos: base([], { desde: new Date('2027-01-01T12:00').getTime() }), ahora: a }); await p.ir('medallas'); return (await p.locator('.chapa:not(.no) b').allInnerTexts()).includes('Semana de retiro'); };
    igual('el séptimo día no cuenta hasta que acaba', [await retiro('2027-01-07T12:00'), await retiro('2027-01-08T12:00')], [false, true]); await p.ir('barra'); await p.click('[data-pon=mahou-verde]'); await p.ir('medallas'); ok('y ya no se pierde', (await p.locator('.chapa:not(.no) b').allInnerTexts()).includes('Semana de retiro'));
  });
  await caso('Restaurar avisa de todo lo que se pierde', async () => {
    const t = [T('a', 'mahou-verde', '2027-07-01T20:00')], p = await abrir({ datos: base([{ ...t[0], s: 'Bar Uno', p: [40.4, -3.7] }], { agua: [1, 2], propias: [{ id: 'p-1', n: 'Mía', k: 'cerveza' }] }), ahora: J });
    const sube = async (x, n = '') => { await p.ir('cuenta'); await p.click('[data-ajustes]'); await p.setInputFiles('#restaurar', { name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(x)) }); await p.waitForTimeout(150); };
    await sube(base(t)); ok('pregunta', /se perdería esto: 1 sitio, 2 vasos de agua y 1 bebida tuya\./.test(await p.tx('#nota'))); igual('sin tocar nada aún', (await p.est()).agua.length, 2);
    await p.click('[data-sustituir]'); igual('si se acepta, sustituye', (await p.est()).agua.length, 0); ok('y cuenta como copia hecha', (await p.est()).copia > new Date('2027-07-14').getTime());
    await p.deshacer(); igual('se puede deshacer', (await p.est()).agua.length, 2); await sube(await p.est()); ok('si no se pierde nada, no pregunta', !(await p.isVisible('#ajustes[open]')));
  });
  await caso('Privacidad y pasar la app', async () => {
    const compartido = async p => { await p.evaluate(() => { Object.defineProperty(navigator, 'share', { value: async x => { window.C = x.text; }, configurable: true }); }); await alAjuste(p); await p.click('[data-amigos]'); return p.evaluate(() => window.C); };
    usuario('Leo', { pin: '604812', nube: { rev: 1, viejas: [], datos: base(ANIO) } }); let p = await abrir({ pase: false }); await recupera(p, 'Leo'); await p.waitForSelector('#hola[open]'); ok('con copia, dice que el sitio sube', /también en tu copia en la nube/.test(await p.tx('#hola'))); await cierra(p);
    ok('un amigo no promete dejar pasar', /espera a que te den paso/.test(await compartido(p))); await p.click('#ajustes .cerrar');
    gente[0].estado = 'fuera'; await p.reload(); await p.waitForSelector('[data-borra-copia]'); await p.click('[data-borra-copia]'); ok('pide confirmar', !!gente[0].nube); await p.click('[data-borra-copia]'); await p.waitForFunction(() => /Copia borrada/.test(document.querySelector('#portero').textContent));
    igual('quien está fuera borra su copia y conserva lo del móvil', [gente[0].nube, await p.locator('[data-borra-copia]').count(), (await p.est()).tragos.length], [null, 0, ANIO.length]);
    gente = []; usuario('Jefa', { jefe: true }); p = await abrir({ pase: false, datos: base(), prep: { content: conLlave('b'.repeat(64), { jefe: true }) } }); ok('quien lleva la lista, sí', /te dejo pasar/.test(await compartido(p)));
  });
  await caso('Apuntar y deshacer', async () => {
    const p = await abrir({ datos: base(), ahora: J });
    await p.click('[data-pon=mahou-verde]'); igual('total 1', await p.tx('#total'), '1');
    await p.click('[data-pon=mahou-verde]'); await p.click('[data-pon=eg-especial]'); igual('total 3', await p.tx('#total'), '3');
    ok('hoy 3', /Hoy 3, 3 esta semana/.test(await p.tx('#resumen')));
    await p.deshacer(); igual('deshacer quita solo la última', (await p.est()).tragos.map(t => t.d), ['mahou-verde', 'mahou-verde']);
    await p.click('#agua'); await p.click('#agua'); igual('agua 2', await p.tx('#aguas'), '2'); await p.deshacer(); igual('agua 1', (await p.est()).agua.length, 1);
    await p.reload(); igual('sigue al recargar', await p.tx('#total'), '2');
    await p.click('[data-pon=mahou-verde]'); await p.clock.runFor(5100); ok('el aviso se va', !(await p.isVisible('#aviso')));
  });
  await caso('La botella escondida', async () => {
    const p = await abrir({ datos: base(ANIO) }), h = p.locator('.espuma h1');
    for (let i = 0; i < 6; i++) await h.click(); await p.waitForTimeout(1000); await h.click(); ok('seis toques no bastan', !(await p.isVisible('#creador[open]')));
    await p.waitForTimeout(1000); for (let i = 0; i < 7; i++) await h.click(); ok('siete la sacan', /Pablo Crespo/.test(await p.tx('#creador')));
    await p.click('.cerrar-ya'); ok('se cierra', !(await p.isVisible('#creador[open]'))); igual('no apunta nada', (await p.est()).tragos.length, ANIO.length);
  });
  await caso('Ficha', async () => {
    const p = await abrir({ datos: base(), ahora: J });
    await p.click('[data-ficha=mahou-verde]');
    await p.click('[data-n="-1"]'); igual('mínimo 1', await p.tx('.pie .paso span'), '1');
    for (let i = 0; i < 14; i++) await p.click('[data-n="1"]'); igual('máximo 12', await p.tx('.pie .paso span'), '12');
    for (let i = 0; i < 9; i++) await p.click('[data-n="-1"]');
    await p.click('[data-tam=cana]'); await p.click('[data-dentro]');
    let s = await p.est(); igual('3 cañas', s.tragos.map(t => [t.f, t.cl]), Array(3).fill(['cana', 20])); igual('recuerda tamaño', s.formato['mahou-verde'], { f: 'cana', cl: 20 });
    igual('ids únicos', new Set(s.tragos.map(t => t.id)).size, 3); await p.deshacer(); igual('deshace las 3', (await p.est()).tragos.length, 0);
    await p.click('[data-ficha=mahou-verde]'); await p.click('[data-tam=medida]');
    await p.fill('#medida', '0'); await p.click('[data-dentro]'); ok('0 cl no entra', await p.isVisible('#ficha[open]'));
    await p.fill('#medida', '9999'); await p.click('[data-dentro]'); igual('tope 500 cl', (await p.est()).tragos[0].cl, 500);
    await p.click('[data-ficha=mahou-verde]'); await p.click('[data-tam=tercio]'); await p.click('[data-cuando=ayer]'); await p.click('[data-dentro]');
    ok('pasada pregunta sitio', await p.isVisible('#donde[open]')); await p.click('[data-luego]');
    igual('anoche a las 22', (await p.est()).tragos[0].t, new Date('2027-07-13T22:00:00+02:00').getTime());
    await p.click('[data-ficha=mahou-verde]'); await p.click('[data-cuando=otro]'); await p.fill('#fecha', '2027-03-02T13:30'); await p.click('[data-dentro]'); await p.click('[data-luego]');
    igual('otro día', (await p.est()).tragos[0].t, new Date('2027-03-02T13:30:00+01:00').getTime());
    await p.click('[data-ficha=mahou-verde]'); await p.click('[data-cuando=otro]'); await p.fill('#fecha', '2030-01-01T10:00'); await p.click('[data-dentro]');
    ok('futuro no', (await p.est()).tragos.every(t => t.t <= new Date('2027-07-14T20:10:00+02:00').getTime()));
    if (await p.isVisible('#donde[open]')) await p.click('#donde .cerrar');
    await p.click('[data-ficha=mahou-verde]'); await p.click('[data-fijar]'); await p.click('#ficha .cerrar'); igual('quitar de siempre', (await p.est()).siempre, ['mahou-roja', 'eg-especial']);
  });
  await caso('Carta, filtros y bebida propia', async () => {
    const p = await abrir({ datos: base(), ahora: J }); await p.click('#abrir');
    await p.fill('#buscar', 'MÁLAGA tostada'); ok('busca sin acentos y por varias palabras', await p.locator('#lista .trago').count() > 0);
    await p.fill('#buscar', ''); for (const f of ['cerveza', 'cubata', 'otra', 'chupito', 'todo']) { await p.click(`[data-filtro=${f}]`); ok('filtro ' + f, await p.locator('#lista .trago').count() > 5); }
    for (const [f, t] of [['chupito', 'Chupitos Colaboración de Sali. Si pica, las quejas a su mesa.'], ['cubata', 'Cócteles Colaboración de Leyre. La sombrillita es cosa suya.']]) { await p.click(`[data-filtro=${f}]`); igual('colaboración en ' + f, (await p.locator('#lista h3:has(small)').allInnerTexts()).map(x => x.replace(/\s+/g, ' ')), [t]); }
    await p.click('[data-filtro=cubata]'); await p.locator('#lista .pon').first().click(); await p.click('[data-mez=limon]').catch(() => p.locator('[data-mez]').nth(1).click()); await p.click('[data-dentro]');
    ok('cubata con refresco', !!(await p.est()).tragos[0].m);
    await p.click('#abrir'); const malo = '<img src=x onerror=window.PWN=1>'; await p.fill('#buscar', malo); await p.click('[data-crear=cerveza]');
    await p.click('[data-fijar]'); await p.click('[data-dentro]'); await p.ir('cuenta'); await p.click('[data-hoja=historial]'); await p.waitForTimeout(100);
    igual('nombre con HTML no se ejecuta', [await p.evaluate(() => window.PWN), await p.locator('img[src=x]').count()], [undefined, 0]);
    ok('se ve tal cual', (await p.tx('#cuenta')).includes('<img src=x'));
    await p.ir('barra'); const id = (await p.est()).propias[0].id; await p.click(`[data-ficha=${id}]`); await p.click('[data-olvidar]'); ok('no borra una ya bebida', (await p.est()).propias.length === 1);
    await p.click('#ficha .cerrar'); await p.click('#abrir'); await p.fill('#buscar', 'Zurito raro'); await p.click('[data-crear=otra]'); await p.click('[data-olvidar]'); igual('borra la no usada', (await p.est()).propias.length, 1);
    await p.click('#carta .cerrar'); await p.click('#elegir'); igual('marcadas las actuales', await p.locator('#lista .trago.si').count() >= 4, true); await p.click('#carta .cerrar'); igual('cerrar sin guardar no cambia', (await p.est()).siempre.length, 4);
  });
  await caso('La cuenta', async () => {
    const p = await abrir({ datos: base(ANIO, { desde: new Date('2026-05-01').getTime() }), ahora: J }); await p.ir('cuenta');
    igual('cifras', await p.locator('.cifras b').allInnerTexts(), ['3', '1', '1']); await p.click('[data-hoja=numeros]'); igual('estadísticas', await p.locator('.cifras b').allInnerTexts(), ['191', '161', '5']); await p.click('.atras');
    igual('litros', await p.tx('.litros strong'), '1,6');
    ok('año siguiente apagado', await p.isDisabled('[data-anio="1"]')); await p.click('[data-anio="-1"]'); igual('2026', await p.locator('.cifras b').first().innerText(), '1'); ok('tope de año', await p.isDisabled('[data-anio="-1"]')); await p.click('[data-anio="1"]');
    await p.click('[data-hoja=historial]'); await p.locator('details:not([open]) summary').evaluateAll(l => l.forEach(x => x.click())); await p.click('[data-quitar=c]'); igual('borra una', (await p.est()).tragos.map(t => t.id).join(''), 'abdeg'); await p.deshacer(); igual('vuelve en orden', (await p.est()).tragos.map(t => t.id).join(''), 'abcdeg'); await p.click('[data-anio="-1"]'); igual('historial de otro año', await p.locator('.linea').count(), 1); await p.click('[data-anio="1"]'); await p.click('.atras');
    let [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-csv]')]); const csv = fs.readFileSync(await d.path(), 'utf8');
    ok('csv', csv.startsWith('\ufeffFecha;') && csv.trim().split('\r\n').length === 6 && csv.includes('12/06/2027;21:00;Cerveza;Estrella Galicia;Galicia;Tercio;33;;No;Bar Uno;40,4155;-3,7074'), csv);
    [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-compartir]')]); ok('imagen', fs.readFileSync(await d.path()).subarray(1, 4).toString() === 'PNG');
    await p.ir('medallas'); igual('medallas', await p.locator('.chapa:not(.no) b').allInnerTexts(), ['Ha llegado el verano', 'Ponme una copa', 'Valiente', 'Manta y peli', 'Semana de retiro', 'Monje de clausura', 'La primera', 'Doce uvas y una caña']);
  });
  await caso('Pasaporte', async () => {
    const malo = '<img src=x onerror=window.PWN=1>', t = [T('a', 'mahou-verde', '2026-05-01T20:00', { p: [40.38, -3.62] }), T('b', 'mahou-roja', '2027-02-01T20:00'), T('c', 'barcelo', '2027-03-01T20:00', { p: [38.711, -9.13], s: 'Tasca' }), T('d', 'duvel', '2027-04-01T20:00', { p: [40.9, -5.9] }), T('e', 'otra-grifo', '2027-04-02T20:00'), T('f', 'p-1', '2027-04-03T20:00'), T('g', 'super-bock', '2027-04-04T20:00')];
    let p = await abrir({ datos: base(t, { propias: [{ id: 'p-1', n: malo, k: 'cerveza' }] }), ahora: J }); await p.ir('medallas'); await p.waitForFunction(() => /9 sellos/.test(document.querySelector('.pase').textContent)); await p.click('.pase');
    const ve = async k => { await p.click(`[data-pagina=${k}]`); return (await p.locator('[data-sello]').evaluateAll(l => l.map(x => x.getAttribute('aria-label')))); };
    igual('marcas: las de una familia, un solo sello con la primera fecha', await ve('marca'), ['Super Bock, 4/4/2027', malo + ', 3/4/2027', 'Duvel, 1/4/2027', 'Mahou, 1/5/2026']); igual('un nombre con HTML no se ejecuta', await p.evaluate(() => window.PWN), undefined);
    igual('ciudades: el barrio cuenta como Madrid y el campo no cuenta', await ve('ciudad'), ['Lisboa, 1/3/2027', 'Madrid, 1/5/2026']); igual('países: por estar o por probar', await ve('pais'), ['Bélgica, 1/4/2027', 'Portugal, 1/3/2027', 'España, 1/5/2026']);
    await p.click('[data-sello=PT]'); ok('detalle', /1 de marzo de 2027[\s\S]*Has bebido allí\. Has probado Super Bock\./.test(await p.tx('#sello')), await p.tx('#sello')); await p.click('#sello .cerrar');
    igual('la ubicación no sale', p.fuera, []); await p.click('#medallas .atras'); ok('vuelve a Medallas', await p.isVisible('.chapas')); await p.click('.pase'); await p.ir('cuenta'); ok('no se cuela en La cuenta', await p.isVisible('.litros')); await p.ir('medallas'); ok('la pestaña vuelve a la portada', await p.isVisible('.pase'));
    const todas = await p.evaluate(() => CATALOGO.filter(d => d.k === 'cerveza' && !/^otra-/.test(d.id)).filter(d => !marcaDe(d)?.n || !origenDe(d) && !/Mercadona|Lidl/.test(d.o)).map(d => d.id)); igual('toda cerveza tiene marca y país', todas, []);
    p = await abrir({ datos: base([T('a', 'mahou-verde', '2027-07-01T20:00')], { siempre: ['duvel', 'mahou-roja'] }), ahora: J }); await p.click('[data-pon=duvel]'); ok('avisa del sello', /Sello nuevo: Duvel y Bélgica/.test(await p.aviso()), await p.aviso()); await p.click('[data-pon=duvel]'); ok('solo la primera vez', !/Sello/.test(await p.aviso()));
    p = await abrir({ datos: base(), ahora: J }); await p.ir('medallas'); igual('vacío', await p.tx('.pase span'), 'Sin estrenar'); await p.click('.pase'); await p.click('[data-pagina=ciudad]'); ok('explica cómo sellar', await p.isVisible('#medallas [data-activar]'));
  });
  await caso('Ver ticket completo', async () => {
    const p = await abrir({ datos: base(Array.from({ length: 30 }, (_, i) => T('x' + i, 'mahou-verde', `2027-0${5 + i % 2}-${String(i % 28 + 1).padStart(2, '0')}T20:00`))), ahora: J }); await p.ir('cuenta');
igual('nada desplegado en la portada', await p.locator('#cuenta .linea').count(), 0); igual('meses y días, a la vista', [await p.locator('.meses>div').count(), await p.locator('.calor i:not(.no)').count(), await p.locator('.calor [class^=n]:not(.no)').count() > 0], [12, 365, true]); await p.click('[data-hoja=historial]');
    igual('están todas', await p.locator('.linea').count(), 30); const meses = p.locator('summary'); igual('solo se abre el último mes', [await meses.count(), await p.locator('details[open]').count()], [2, 1]);
    await meses.nth(1).click(); await p.locator('.linea [data-quitar]').first().click(); igual('borrar no cierra los meses', [await p.locator('.linea').count(), await p.locator('details[open]').count()], [29, 2]);
    await p.ir('barra'); await p.ir('cuenta'); ok('la pestaña vuelve a la portada', await p.isVisible('.litros'));
  });
  await caso('Excel no ejecuta fórmulas', async () => {
    const p = await abrir({ datos: base(['=1+1', ' =HYPERLINK("http://x")', '+1', '@a', '-1', 'a;b"c'].map((s, i) => T('x' + i, 'mahou-verde', J, { s }))), ahora: '2027-07-14T21:00' }); await p.ir('cuenta');
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-csv]')]); const f = fs.readFileSync(await d.path(), 'utf8').trim().split('\r\n').slice(1).map(l => l.split(';No;')[1]);
    ok('ninguna fórmula', f.slice(0, 5).every(x => /^"?'/.test(x)), f); ok('comillas y punto y coma', f[5].startsWith('"a;b""c"'), f[5]);
  });
  await caso('Sitios', async () => {
    const p = await abrir({ datos: base(ANIO), ahora: J, permiso: true });
    igual('sin abrir el mapa no sale nada', p.fuera, []); await p.click('[data-pon=mahou-verde]'); await p.waitForTimeout(200); ok('GPS apagado no guarda sitio', !(await p.est()).tragos.at(-1).p);
    await p.ir('cuenta'); await p.click('[data-hoja=historial]'); await sitioDe(p); await p.fill('#sitio-nombre', 'bar pepe'); await p.waitForTimeout(100); igual('no busca al teclear', p.fuera.filter(u => !u.includes('tile')), []);
    await p.clock.runFor(1200); await p.click('[data-seguir]'); await p.clock.runFor(1200); await p.waitForSelector('.hallado');
    igual('solo manda el texto', p.fuera.filter(u => !u.includes('tile')), ['https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=15&accept-language=es&q=bar%20pepe']);
    igual('HTML del buscador como texto', await p.locator('.hallado b b').count(), 0); await p.locator('.hallado').nth(1).click(); await p.click('[data-seguir]');
    let u = (await p.est()).tragos.at(-1); igual('guardado', [u.s, u.p], ['Bar Pepe', [37.38, -5.98]]); await p.deshacer(); u = (await p.est()).tragos.at(-1); igual('deshecho', [u.s, u.p], [undefined, undefined]);
    igual('los demás intactos', (await p.est()).tragos.filter(t => t.s).length, 2);
    await sitioDe(p); await p.locator('[data-conocido]').first().click(); await p.click('[data-seguir]'); igual('conocido', (await p.est()).tragos.at(-1).s, 'Bar Uno');
    await sitioDe(p); await p.click('[data-quitar-sitio]'); ok('quitar', !(await p.est()).tragos.at(-1).s && (await p.est()).tragos.filter(t => t.s).length === 2);
    await sitioDe(p); await p.click('#mini', { position: { x: 60, y: 60 } }); await p.fill('#sitio-nombre', 'Mi rincón'); await p.click('[data-seguir]'); u = (await p.est()).tragos.at(-1); ok('a dedo en el mapa', u.s === 'Mi rincón' && u.p.length === 2, u);
    p.lugares = null; await sitioDe(p, 1); await p.click('[data-quitar-sitio]').catch(() => p.click('#donde .cerrar')); await sitioDe(p, 1); await p.fill('#sitio-nombre', 'Sin red'); await p.click('[data-seguir]'); await p.clock.runFor(1200); await p.waitForSelector('[data-sin-mapa]:visible'); await p.click('[data-sin-mapa]'); ok('sin buscador guarda el nombre', (await p.est()).tragos.some(t => t.s === 'Sin red' && !t.p));
  });
  await caso('Photon de reserva', async () => {
    const p = await abrir({ datos: base([T('a', 'mahou-verde', J)]), ahora: '2027-07-14T21:00' }); p.lugares = []; p.photon = { features: [{ properties: { name: 'Bar Foton', city: 'Cádiz' }, geometry: { coordinates: [-6.29, 36.53] } }] };
    await p.ir('cuenta'); await p.click('[data-hoja=historial]'); await sitioDe(p); await p.fill('#sitio-nombre', 'foton'); await p.press('#sitio-nombre', 'Enter'); await p.clock.runFor(1200); await p.waitForSelector('.hallado'); await p.click('[data-seguir]'); igual('coordenadas en su orden', (await p.est()).tragos[0].p, [36.53, -6.29]);
  });
  await caso('GPS y mapa', async () => {
    const p = await abrir({ datos: base(ANIO, { donde: true }), ahora: J, permiso: true });
    await p.click('[data-pon=mahou-verde]'); await p.waitForFunction(k => JSON.parse(localStorage.getItem(k)).tragos.at(-1).p, CLAVE); igual('detecta', (await p.est()).tragos.at(-1).p, [40.41678, -3.70379]); igual('la ubicación no sale', p.fuera, []);
    await p.ir('mapa'); await p.waitForTimeout(300); igual('sitios', await p.locator('#mapa-pie [data-sitio]').count(), 3); await p.locator('[data-sitio]').first().click(); await p.click('[data-nombrar]'); await p.fill('#sitio-nombre', 'Otro nombre'); await p.click('[data-seguir]'); igual('renombra todo el sitio', (await p.est()).tragos.filter(t => t.s === 'Otro nombre').length, 2);
    await p.clock.runFor(5100); await p.click('#mapa-cab [data-anio="-1"]'); ok('2026 vacío', /seco/.test(await p.tx('#mapa-pie'))); ok('solo fondo de mapa', p.fuera.every(u => u.startsWith('https://tile.openstreetmap.org/')));
  });
  await caso('Ajustes, copia y borrado', async () => {
    const p = await abrir({ datos: base(ANIO, { siempre: ['eg-especial'] }), ahora: J, permiso: true }); await p.ir('cuenta'); await p.click('[data-ajustes]');
    await p.click('[data-tope="-1"]'); await p.click('[data-tope="1"]'); await p.click('[data-tope="1"]'); igual('tope 2', (await p.est()).tope, 2);
    await p.click('[data-gps]'); await p.waitForTimeout(200); igual('gps sí', (await p.est()).donde, true); await p.click('[data-gps]'); igual('gps no', (await p.est()).donde, false);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-copia]')]); const f = path.join(require('os').tmpdir(), `copia-prueba-${process.pid}.json`); await d.saveAs(f); await p.waitForTimeout(100); ok('fecha de copia', (await p.est()).copia > 0);
    const antes = (await p.est()).tragos;
    await p.click('[data-borrar]'); igual('primer toque no borra', (await p.est()).tragos.length, 6); await p.click('[data-borrar]'); igual('borra', (await p.est()).tragos.length, 0); await p.deshacer(); igual('deshacer borrado', (await p.est()).tragos, antes);
    await p.click('[data-ajustes]'); await p.click('[data-borrar]'); await p.click('[data-borrar]'); await p.click('[data-ajustes]'); await p.setInputFiles('#restaurar', f); await p.waitForTimeout(200); igual('copia idéntica', (await p.est()).tragos, antes);
    await p.ir('barra'); await p.click('[data-pon=eg-especial]'); await p.ir('cuenta'); await p.click('[data-ajustes]'); await p.setInputFiles('#restaurar', f); await p.waitForTimeout(200);
    igual('restaurar avisa si se pierde algo', (await p.est()).tragos.length, 7); await p.click('[data-sustituir]'); igual('y sustituye al confirmar', (await p.est()).tragos.length, 6);
    await p.click('[data-ajustes]'); for (const [n, x] of [['texto', 'hola'], ['otro json', '{"a":1}'], ['apunte roto', '{"tragos":[{"d":1}]}'], ['null', 'null']]) { await p.setInputFiles('#restaurar', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(x) }); await p.waitForTimeout(80); ok('rechaza ' + n, /no es una copia/.test(await p.tx('#nota')) && (await p.est()).tragos.length === 6); }
  });
  await caso('Copia maliciosa', async () => {
    const X = '"><img src=x onerror=window.PWN=1>';
    const malo = JSON.stringify(base([T(X, X, J, { m: 'constructor', f: 'toString', s: X }), T('q', '__proto__', J, { m: X, f: X })], { tope: X, desde: X, copia: X, donde: true, siempre: [X, 'constructor', '__proto__'], formato: { [X]: { f: X, cl: 5 } }, mezcla: { [X]: X }, propias: [{ id: X, n: X, k: 'cerveza', l: X, c: X }], vistas: X }));
    const p = await abrir({ datos: base(), ahora: '2027-07-14T21:00' }); await p.ir('cuenta'); await p.click('[data-ajustes]'); await p.setInputFiles('#restaurar', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(malo) }); await p.waitForTimeout(200);
    igual('no enciende el GPS', (await p.est()).donde, false);
    for (const v of ['barra', 'cuenta', 'juegos', 'mapa', 'medallas']) { await p.ir(v); await p.waitForTimeout(80); }
    await p.ir('cuenta'); await p.click('[data-ajustes]'); await p.waitForTimeout(150); igual('no se cuela HTML', [await p.locator('img[src=x]').count(), await p.evaluate(() => window.PWN)], [0, undefined]);
    await p.reload(); ok('sigue arrancando', /\d/.test(await p.tx('#total')));
  });
  await caso('Datos rotos o antiguos', async () => {
    for (const [n, c, esp] of [['campos nulos', JSON.stringify({ tragos: [T('a', 'mahou-verde', J)], agua: null, siempre: null, formato: null, mezcla: null, propias: null, paso: 1, donde: false }), 1], ['un apunte roto entre buenos', JSON.stringify(base([T('a', 'mahou-verde', J), { d: 3 }, T('b', 'mahou-verde', J)])), 2], ['v1 sin paso ni sitios', JSON.stringify({ v: 1, tragos: [T('a', 'mahou-verde', J)], agua: [], siempre: ['mahou-verde'], formato: {}, mezcla: {}, propias: [], tope: 5, desde: 1, copia: 0 }), 1], ['cortado', '{"tragos":[{"d":', 0]]) {
      const p = await abrir({ crudo: c, ahora: '2027-07-14T21:00' }); igual(n, await p.tx('#total').catch(() => 'no arranca'), String(esp));
      if (/roto|cortado/.test(n)) ok(n + ': guarda el original', await p.evaluate(v => Object.keys(localStorage).some(k => k.includes('rescate') && localStorage[k] === v), c));
      await p.click('#hola [data-no], #hola [data-tipicas]', { timeout: 400 }).catch(() => {});
    }
  });
  await caso('Móvil sin espacio', async () => {
    const p = await abrir({ datos: base(ANIO), ahora: J }); await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('x', 'QuotaExceededError'); }; });
    await p.click('[data-pon=mahou-verde]'); ok('avisa', /No he podido/.test(await p.aviso())); igual('no cuenta lo que no guarda', await p.evaluate(() => S.tragos.length), 6);
    await p.click('#agua'); ok('agua avisa', /No he podido/.test(await p.aviso())); await p.ir('cuenta'); await p.click('[data-hoja=historial]'); await p.locator('details:not([open]) summary').evaluateAll(l => l.forEach(x => x.click())); await p.click('[data-quitar=c]'); ok('borrar avisa', /No he podido/.test(await p.aviso()));
  });
  await caso('Dos pestañas', async () => {
    const p = await abrir({ datos: base() }), q = await p.context().newPage(); await q.goto(url); await p.click('[data-pon=mahou-verde]'); await q.waitForTimeout(150); await q.click('[data-pon=eg-especial]'); await p.waitForTimeout(150); igual('no se pisan', (await p.est()).tragos.length, 2); igual('las dos lo ven', await p.tx('#total'), '2');
  });
  await caso('Cambio de año y madrugada', async () => {
    const p = await abrir({ datos: base([T('a', 'mahou-verde', '2026-12-31T23:00')]), ahora: '2026-12-31T23:58' }); igual('2026', await p.tx('#anio'), '2026'); await p.clock.setFixedTime(new Date('2027-01-01T00:05')); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); igual('2027 a cero', [await p.tx('#anio'), await p.tx('#total')], ['2027', '0']);
    const q = await abrir({ datos: base([T('a', 'mahou-verde', '2027-07-14T23:00')]), ahora: '2027-07-15T02:00' }); ok('la noche sigue', /Hoy 1/.test(await q.tx('#resumen')));
  });
  await caso('La penúltima', async () => {
    let p = await abrir({ datos: base(ANIO, { tope: 1 }), ahora: '2027-12-20T12:00' }); ok('se anuncia', await p.isVisible('#estreno')); await p.click('#estreno'); const vistas = [];
    for (let i = 0; i < 14; i++) { const id = await p.getAttribute('#penultima', 'data-p'); if (vistas.at(-1) !== id) vistas.push(id); if (id === 'final') break; await p.waitForTimeout(30); await p.mouse.click(300, 400); }
    igual('pantallas', vistas, ['portada', 'total', 'torre', 'amor', 'podio', 'mes', 'hora', 'sitio', 'seco', 'alma', 'dinero', 'final']);
    // Una regla suelta de otra pantalla descolocó los rótulos una vez: se miden de verdad
    igual('rótulos descolocados', await p.evaluate(() => W.ps.flatMap((x, i) => { pantalla(i); return $$('.escena .grande').filter(g => { const m = getComputedStyle(g); return m.position !== 'absolute' && (m.marginTop !== '0px' || m.marginBottom !== '0px' || m.marginLeft !== '0px'); }).map(() => x.id); })), []);
    ok('el rótulo y la cifra no se pisan', await p.evaluate(() => { pantalla(1); return $('.escena .grande').getBoundingClientRect().bottom <= $('.escena .gigante').getBoundingClientRect().top; }));
    ok('tocar al final no repinta', await p.evaluate(() => { pantalla(W.ps.length - 1); const s = $('.escena section'); $('.lamina').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 300 })); return s === $('.escena section'); }));
    await p.waitForSelector('[data-envia]:enabled'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-envia]')]); ok('imagen', fs.statSync(await d.path()).size > 5e4); await p.mouse.click(30, 400); igual('atrás', await p.getAttribute('#penultima', 'data-p'), 'dinero'); await p.click('#penultima .cerrar'); await p.waitForTimeout(100); ok('no se vuelve a anunciar', !(await p.isVisible('#estreno'))); igual('nada sale a internet', p.fuera, []);
    p = await abrir({ datos: base(ANIO.slice(1, 3)), ahora: J }); await p.ir('cuenta'); ok('con 2 está apagada', await p.isDisabled('[data-penultima]'));
  });
  await caso('Dinero gastado', async () => {
    const t = [T('a', 'mahou-verde', '2027-02-01T20:00'), T('b', 'mahou-verde', '2027-02-01T21:00', { f: 'cana', cl: 20 }), T('c', 'larios', '2027-02-02T01:00', { f: 'tubo', cl: 30 }), T('d', 'tinto-verano', '2027-02-03T14:00', { f: 'sidra', cl: 30 })];
    const p = await abrir({ datos: base(t), ahora: J });
    igual('suma', await p.evaluate(() => gasto(S.tragos)), { lineas: [{ n: 'Cervezas', c: 2, e: 5 }, { n: 'Cubatas', c: 1, e: 7 }, { n: 'Tintos y más', c: 1, e: 3 }], total: 15 });
    igual('todo tiene precio y lo grande no cuesta menos', await p.evaluate(() => CATALOGO.filter(d => { const v = d.f.map(f => [FORMATOS[f].cl, precio({ d: d.id, f, cl: FORMATOS[f].cl })]).sort((a, b) => a[0] - b[0]); return v.some(([, e]) => !(e > .5 && e < 25)) || v.some(([c, e], i) => i && c > v[i - 1][0] * 1.35 && e < v[i - 1][1]); }).map(d => d.id)), []);
    ok('medida a mano y bebida desconocida', await p.evaluate(() => [precio({ d: 'mahou-verde', f: 'medida', cl: 66 }), precio({ d: 'no-existe', f: 'medida', cl: 1 })].every(e => e > 0 && e < 15)));
    await p.ir('cuenta'); await p.click('[data-penultima]'); await p.evaluate(() => pantalla(W.ps.findIndex(x => x.id === 'dinero'))); ok('recibo', /15\s€/.test(await p.tx('.recibo .suma')) && /precios medios/.test(await p.tx('#penultima')), await p.tx('#penultima'));
  });
  const toca = async (p, a, v) => { await p.clock.runFor(400); await p.click(`#juego [data-a=${a}]${v === undefined ? '' : `[data-v="${v}"]`}`); };
  const juego = async (p, id) => { await p.ir('juegos'); await p.click(`[data-juego=${id}]`); };
  await caso('El impostor', async () => {
    const p = await abrir({ datos: base(), ahora: J }); await juego(p, 'impostor'); ok('sin gente no empieza', await p.isDisabled('[data-a=empezar]'));
    await p.click('[data-a=nuevo]'); await p.click('[data-a=nuevo]'); await p.fill('#ju-nombre', '<b>Ana</b>'); await p.keyboard.press('Enter'); await p.fill('#ju-nombre', 'jugador 1'); await p.keyboard.press('Enter'); ok('sin repetir nombre', /Ya hay alguien/.test(await p.tx('.ju-nota')));
    igual('la mesa se guarda', (await p.est()).mesa, ['Jugador 1', 'Jugador 2', '<b>Ana</b>']);
    for (let n = 0; n < 2; n++) await p.click('[data-a=nuevo]'); await p.click('[data-a=impostores][data-v="1"]'); ok('con 5, dos como mucho', await p.isDisabled('[data-a=impostores][data-v="1"]'));
    await p.click('[data-a=fuera][data-v="4"]'); igual('con 4, uno', await p.tx('#juego .paso span'), '1'); await p.click('[data-a=nuevo]'); await p.click('[data-a=impostores][data-v="1"]');
    const papeles = async () => { const r = []; for (let i = 0; i < 5; i++) { await toca(p, 'ver'); await p.click('#juego [data-a=visto]'); r.push(await p.tx('.ju-papel strong')); await toca(p, 'visto'); } return r; };
    await toca(p, 'empezar'); let r = await papeles(); const mal = [0, 1, 2, 3, 4].filter(i => r[i] === 'Eres el impostor'), bien = [0, 1, 2, 3, 4].filter(i => !mal.includes(i));
    igual('dos impostores y la misma palabra para el resto (y un doble toque no se salta a nadie)', [mal.length, new Set(bien.map(i => r[i])).size], [2, 1]);
    await toca(p, 'mirar'); await toca(p, 'recordar', bien[0]); igual('recordar la palabra', await p.tx('.ju-papel strong'), r[bien[0]]); await toca(p, 'visto');
    await toca(p, 'votar'); await toca(p, 'empate'); await toca(p, 'votar'); await toca(p, 'echar', mal[0]); ok('queda otro', /Queda otro/.test(await p.tx('.ju')));
    await toca(p, 'votar'); await toca(p, 'echar', bien[0]); ok('inocente y sigue', /inocente/.test(await p.tx('.ju'))); await toca(p, 'votar'); igual('los echados no salen', await p.locator('[data-a=echar]').count(), 3);
    await toca(p, 'echar', mal[1]); await toca(p, 'bala', ''); ok('gana la mesa', /Gana la mesa/.test(await p.tx('.ju')) && (await p.tx('.ju')).includes(r[bien[0]]));
    await toca(p, 'empezar'); r = await papeles(); const ino = [0, 1, 2, 3, 4].filter(i => r[i] !== 'Eres el impostor'); await toca(p, 'votar'); await toca(p, 'echar', ino[0]); ok('dos contra dos', /Ganan los impostores/.test(await p.tx('.ju')));
    await p.click('#juego .cerrar'); await p.reload(); await juego(p, 'impostor'); igual('recuerda la mesa', await p.locator('[data-a=fuera]').count(), 5); igual('nada sale a internet', p.fuera, []);
    igual('la mesa se limpia al leerla', await p.evaluate(() => [normal({ tragos: [], mesa: [' a ', 'a', 3, null, '', 'x'.repeat(50)] }).mesa, normal({ tragos: [], mesa: 'x' }).mesa, normal({ tragos: [] }).mesa]), [['a', 'x'.repeat(14)], [], []]);
  });
  await caso('La bomba y Prohibido decirlo', async () => {
    const p = await abrir({ datos: base(), ahora: J }); await juego(p, 'bomba'); await toca(p, 'empezar'); await toca(p, 'mecha'); await p.clock.runFor(14000); ok('no estalla antes de 15 s', await p.isVisible('.ju-bomba')); await p.clock.runFor(42000); ok('estalla antes de 56 s', await p.isVisible('.ju-bum')); ok('con prenda', (await p.tx('.frase')).length > 9);
    await toca(p, 'tema'); await toca(p, 'mecha'); await p.click('#juego .cerrar'); await p.clock.runFor(60000); ok('cerrada no estalla', !(await p.isVisible('#juego')));
    await juego(p, 'prohibido'); await toca(p, 'empezar');
    for (let t = 0; t < 6; t++) { await toca(p, 'crono'); if (t === 0) { await toca(p, 'jugada', -1); await toca(p, 'jugada', 1); await toca(p, 'jugada', 1); await toca(p, 'jugada', 0); await toca(p, 'jugada', -1); } await p.clock.runFor(61000); if (t < 5) await toca(p, 'equipo'); }
    igual('marcador y ganador', [await p.locator('.ju-marcador strong').allInnerTexts(), await p.tx('.ju h2')], [['1', '0'], 'Ganan las rubias']);
  });
  await caso('El draft', async () => {
    const p = await abrir({ datos: base([], { mesa: ['Ana', '<i>Luis</i>', 'Eva'] }), ahora: J }); await juego(p, 'draft'); ok('guiño a Jsanch', /Jsanch/.test(await p.tx('.ju-idea')));
    igual('propone a los de la mesa', await p.evaluate(() => [0, 1].map(i => document.querySelector('#dr-' + i).value)), ['Ana', '<i>Luis</i>']);
    await p.fill('#dr-0', 'Marta'); await p.click('[data-a=temad][data-v="Coches"]'); igual('cambiar un ajuste no borra los nombres', await p.inputValue('#dr-0'), 'Marta'); await p.click('[data-a=huecos][data-v="-1"]'); await p.click('[data-a=huecos][data-v="-1"]');
    const pulsa = async (i, n) => { await p.clock.runFor(300); await p.locator(`[data-puja="${i}"][data-n="${n}"]`).dispatchEvent('pointerdown'); }, paso = i => p.locator(`[data-pasa="${i}"]`).dispatchEvent('pointerdown');
    const dinero = () => p.locator('.dr-mini small').allInnerTexts().then(l => l.map(x => parseInt(x)));
    await toca(p, 'empezar'); ok('no adelanta ningún lote', !(await p.evaluate(() => LOTES.find(t => t.n === 'Coches').t.some(l => document.querySelector('#juego').textContent.includes(l.n))))); await toca(p, 'lote');
    await pulsa(0, 1); await pulsa(0, 1); igual('no puja contra sí misma', await p.tx('.dr-centro strong'), '1\u00a0€'); await pulsa(1, 3); igual('sube', await p.tx('.dr-centro strong'), '4\u00a0€');
    await p.locator('[data-puja="0"][data-n="1"]').dispatchEvent('pointerdown'); igual('un toque a la vez que el otro no cuenta', await p.tx('.dr-centro strong'), '4\u00a0€');
    await p.clock.runFor(120000); ok('no hay reloj', await p.isVisible('.dr-puja')); await paso(0); ok('se adjudica cuando el otro pasa', /Para <i>Luis<\/i> por 4/.test(await p.tx('.ju'))); igual('y lo paga', await dinero(), [20, 16]); await p.clock.runFor(300);
    await toca(p, 'lote'); for (let k = 0; k < 5; k++) await pulsa(k % 2, 3); ok('la reserva frena', await p.isDisabled('[data-puja="1"][data-n="1"]')); await p.clock.runFor(1000); ok('se cierra solo si el otro no puede subir', /Adjudicado/.test(await p.tx('.ju')));
    let v = 0; while (v++ < 30 && !(await p.isVisible('[data-a=camarero]'))) { if (await p.isVisible('.dr-puja')) { await paso(0); await paso(1); await p.clock.runFor(100); } else if (await p.isVisible('[data-a=quedar]')) await toca(p, 'quedar'); else { await p.clock.runFor(300); await toca(p, 'lote'); } }
    igual('aunque nadie puje, los dos completan', await p.locator('.dr-mix ul').evaluateAll(l => l.map(u => u.children.length)), [3, 3]);
    await toca(p, 'camarero'); ok('decide el camarero', /Gana|Empate/.test(await p.tx('.ju h2')));
    await toca(p, 'empezar'); await toca(p, 'lote'); await p.click('#juego .cerrar'); await p.clock.runFor(20000); ok('cerrado no sigue', !(await p.isVisible('#juego'))); igual('nada sale a internet', p.fuera, []);
    // Tres personas y 100 €
    await juego(p, 'draft'); await p.click('[data-a=pujan][data-v="3"]'); igual('hueco para el tercero', await p.inputValue('#dr-2'), 'Eva'); await p.fill('#dr-2', 'marta'); await p.click('[data-a=dinero][data-v="100"]'); await toca(p, 'empezar'); await toca(p, 'lote');
    igual('tres lados, sin nombres repetidos', await p.locator('.dr-quien b').allInnerTexts(), ['marta 2', 'Marta', '<i>Luis</i>']);
    await pulsa(0, 10); await pulsa(2, 1); igual('sube con tres', await p.tx('.dr-centro strong'), '11\u00a0€'); await paso(0); ok('con uno que pasa no se cierra', await p.isVisible('.dr-puja')); await pulsa(1, 1); await paso(2); ok('se cierra cuando pasan los demás', /Para <i>Luis<\/i> por 12/.test(await p.tx('.ju'))); igual('solo paga quien gana', await dinero(), [100, 88, 100]);
    let vio = false; v = 0; while (v++ < 60 && !(await p.isVisible('[data-a=camarero]'))) { if (await p.isVisible('.dr-puja')) { vio ||= await p.locator('.lleno').count() > 0; const l = await p.locator('.dr-lado:not(.lleno)').evaluateAll(x => x.map(e => +e.dataset.l).sort()); await pulsa(l[0], 1); for (const i of l.slice(1)) await paso(i); await p.clock.runFor(1000); } else if (await p.isVisible('[data-a=quedar]')) await toca(p, 'quedar'); else { await p.clock.runFor(300); await toca(p, 'lote'); } }
    ok('quien completa deja de pujar', vio); igual('los tres completan', await p.locator('.dr-mix ul').evaluateAll(l => l.map(u => u.children.length)), [3, 3, 3]); igual('tres para elegir', await p.locator('[data-a=gana]').count(), 3); await toca(p, 'camarero'); ok('decide entre tres', /Gana|Empate/.test(await p.tx('.ju h2'))); await p.click('#juego .cerrar');
    const r = await p.evaluate(() => LOTES.filter(t => t.t.length < 20 || new Set(t.t.map(l => l.n)).size !== t.t.length || t.t.some(l => !(l.p >= 1 && l.p <= 10) || !l.n || !/\p{Extended_Pictographic}/u.test(l.e))).map(t => t.n)); igual('lotes bien escritos', r, []);
  });
  await caso('Juegos de cartas', async () => {
    const p = await abrir({ datos: base(), ahora: J });
    for (const id of ['nunca', 'probable', 'prefieres']) {
      await juego(p, id); if (id === 'nunca') { igual('de entrada, sin filtros', await p.getAttribute('[data-v=extremo]', 'aria-pressed'), 'true'); await p.click('[data-v=suave]'); } await toca(p, 'empezar'); const una = await p.tx('.ju'); ok(id + ': no hay anterior', await p.isDisabled('[data-a=carta][data-v="-1"]'));
      await toca(p, 'carta', 1); ok(id + ': cambia', await p.tx('.ju') !== una); await toca(p, 'carta', -1); igual(id + ': atrás', await p.tx('.ju'), una); await p.click('#juego .cerrar');
    }
    await juego(p, 'nunca'); ok('recuerda el tono', await p.getAttribute('[data-v=suave]', 'aria-pressed') === 'true'); await toca(p, 'empezar'); const n = await p.evaluate(() => NUNCA.suave.length), v = new Set();
    for (let i = 0; i < n - 2; i++) { v.add(await p.tx('.ju')); await toca(p, 'carta', 1); } igual('no repite hasta acabar el mazo', v.size, n - 2);
    { // Al cerrar la app y volver, sigue por donde iba; acabado el mazo, lo último visto descansa
      const visto = () => p.evaluate(() => JSON.parse(localStorage.getItem('apuntamela-cartas'))['nunca-suave']), entrar = async () => { await p.reload(); await juego(p, 'nunca'); await p.click('[data-v=suave]'); await toca(p, 'empezar'); };
      await p.evaluate(() => localStorage.removeItem('apuntamela-cartas')); await entrar(); for (let i = 0; i < 4; i++) await toca(p, 'carta', 1); const antes = await visto();
      await entrar(); const luego = await visto(); ok('recuerda lo ya visto', antes.length === 5 && luego.length === 6 && new Set(luego).size === 6 && antes.every((x, i) => x === luego[i]));
      while ((await visto()).length < n) await toca(p, 'carta', 1); const cola = (await visto()).slice(-Math.floor(n / 4)); await toca(p, 'carta', 1); const nuevo = await visto(); ok('acabado el mazo, no vuelve lo último', nuevo.length === cola.length + 1 && !cola.includes(nuevo.at(-1)));
      await p.evaluate(() => localStorage.setItem('apuntamela-cartas', '{"nunca-suave":7}')); await entrar(); igual('un recuerdo roto no estorba', (await visto()).length, 1);
    }
    igual('cartas bien escritas', await p.evaluate(() => { const rep = l => l.filter((x, i) => l.indexOf(x) !== i); const los = m => [...m.suave, ...m.extremo], q = los(PROHIBIDAS); return [...Object.values(PALABRAS).flatMap(x => rep(x.split('|'))), ...[TEMAS, PRENDAS, NUNCA, PROBABLE].flatMap(m => rep(los(m))), ...rep(q.map(c => c.p)), ...q.filter(c => new Set(c.no).size !== 4 || c.no.some(x => llano(x) === llano(c.p))).map(c => c.p), ...los(PROBABLE).filter(x => !/^que .*\?$/.test(x)), ...los(PREFIERES).filter(x => x.length !== 2)]; }), []);
  });
  await caso('Vestido según la estación', async () => {
    const q = await abrir({ datos: base(ANIO) }), de = (a, l) => q.evaluate(([a, l]) => l.map(x => vestidoDe(new Date(a, +x.slice(0, 2) - 1, +x.slice(3)))), [a, l]);
    igual('estaciones', await de(2027, ['01-02', '03-14', '03-20', '06-20', '06-21', '09-22', '09-23', '12-20', '12-21']), ['invierno', 'invierno', 'primavera', 'primavera', 'verano', 'verano', 'otono', 'otono', 'invierno']);
    igual('fiestas fijas', await de(2027, ['01-01', '01-04', '01-05', '01-06', '01-07', '05-15', '06-23', '06-24', '07-05', '07-06', '07-14', '07-15', '10-12', '12-07', '12-08', '12-09', '12-22', '12-23', '12-24', '12-25', '12-31']), ['anonuevo', 'invierno', 'reyes', 'reyes', 'invierno', 'sanisidro', 'sanjuan', 'sanjuan', 'verano', 'sanfermin', 'sanfermin', 'verano', 'hispanidad', 'otono', 'inmaculada', 'otono', 'loteria', 'invierno', 'navidad', 'navidad', 'nochevieja']);
    igual('Semana Santa y Feria de 2027', await de(2027, ['03-20', '03-21', '03-28', '03-29', '04-11', '04-12', '04-18', '04-19']), ['primavera', 'semanasanta', 'semanasanta', 'primavera', 'primavera', 'feria', 'feria', 'primavera']);
    igual('y de 2028', await de(2028, ['04-08', '04-09', '04-16', '04-17', '05-01', '05-07']), ['primavera', 'semanasanta', 'semanasanta', 'primavera', 'feria', 'feria']);
    const f = await abrir({ datos: base(ANIO), ahora: '2027-10-12T13:00' }); igual('la frase del día', await f.tx('#frase'), 'Desfile por la tele y vermú en la barra.'); igual('Hispanidad sin errores', f.err, []);
    igual('más días fijos', await de(2027, ['04-22', '04-23', '05-02', '07-15', '07-16', '07-25', '08-15', '09-21', '10-31', '11-01', '11-02', '11-03', '11-11', '12-06', '12-28']), ['primavera', 'sanjordi', 'dosmayo', 'verano', 'carmen', 'santiago', 'paloma', 'sanmateo', 'otono', 'santos', 'santos', 'otono', 'sanmartin', 'constitucion', 'inocentes']);
    igual('Carnaval, Fallas y agosto de 2027', await de(2027, ['02-03', '02-04', '02-10', '02-11', '03-14', '03-15', '03-19', '08-05', '08-06', '08-18', '08-25']), ['invierno', 'carnaval', 'carnaval', 'invierno', 'invierno', 'fallas', 'fallas', 'verano', 'cerveza', 'verano', 'tomatina']);
    igual('y de 2028, con el Dos de Mayo dentro de la Feria', await de(2028, ['02-23', '02-24', '03-01', '03-02', '05-01', '05-02', '05-03', '08-04', '08-30']), ['invierno', 'carnaval', 'carnaval', 'invierno', 'feria', 'dosmayo', 'feria', 'cerveza', 'tomatina']);
    igual('la cremà empieza a las ocho', await q.evaluate(() => [[19, 19], [19, 20], [18, 21]].map(([d, h]) => vestidoDe(new Date(2027, 2, d, h)))), ['fallas', 'crema', 'fallas']);
    const br = await abrir({ datos: base(ANIO), ahora: '2027-12-28T13:00', mov: 'no-preference' }), real = await br.evaluate(() => [S.tragos.length, S.tragos.filter(x => anioDe(x.t) === 2027).length]), falso = () => br.evaluate(() => getComputedStyle(document.querySelector('#total'), '::before').content); igual('sale la inocentada', await falso(), '"847"'); await br.waitForTimeout(3300); await br.click('[data-ir=cuenta]'); await br.click('[data-ir=barra]'); igual('la inocentada no toca la cuenta', [await br.tx('#total'), await falso(), await br.evaluate(() => S.tragos.length)], [String(real[1]), 'none', real[0]]);
    igual('todos los días tienen lo suyo', await q.evaluate(() => Object.entries(FIESTAS).filter(([, f]) => trozos(f.nav).length !== 5 || trozos(f.bum).length !== 4 || !f.frase || !f.decor).map(x => x[0])), []);
    const o = await abrir({ datos: base(ANIO), ahora: '2027-12-08T13:00' }); igual('la del 8 de diciembre', await o.tx('#frase'), 'Puente, picas en alto y otra ronda.\nFelicitad a Crespo.');
    const medio = await o.evaluate(() => ['.tercio', '.corona12', '#total', '#frase'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return Math.round(r.left + r.width / 2 - innerWidth / 2); })); ok('todo centrado', medio.every(x => Math.abs(x) <= 1), medio);
    const p = await abrir({ datos: base(ANIO), ahora: '2027-03-19T23:58', mov: 'no-preference' }), cual = () => p.getAttribute('html', 'data-vestido'); igual('la noche de la cremà', await cual(), 'crema');
    await p.click('[data-pon=mahou-verde]'); ok('salpica', await p.locator('.bum i').count() === 12); ok('emoji en el aviso', /^\p{Extended_Pictographic}/u.test(await p.aviso()));
    await p.clock.setFixedTime(new Date('2027-03-20T00:05')); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); igual('cambia sola sin cerrar la app', await cual(), 'primavera');
    igual('un emoji por pestaña', await p.locator('nav button[data-e]').count(), 6); igual('un solo decorado', await p.locator('#decor').count(), 1); igual('sin errores', p.err, []);
  });
  await caso('Cócteles', async () => {
    const viejos = [T('a', 'mojito', '2027-07-12T22:00', { f: 'coctel', cl: 25 }), T('b', 'margarita', '2027-07-12T22:05', { f: 'medida', cl: 5 }), T('c', 'gin-lemon', '2027-07-12T22:10', { f: 'chupito', cl: 4 })];
    const p = await abrir({ datos: base(viejos), ahora: J }); igual('los de antes cuentan como cubatas', await p.evaluate(() => S.tragos.map(tipoDe)), ['cubata', 'cubata', 'chupito']);
    igual('todos con vaso, tamaños y colores buenos', await p.evaluate(() => CATALOGO.filter(d => d.coctel && !(CRISTAL[d.v] && d.f?.length && d.f.every(f => FORMATOS[f]) && d.o && d.liq.split('/').every(c => /^#[0-9A-F]{6}$/.test(c)))).map(d => d.id)), []);
    igual('se dibujan en todos sus tamaños', await p.evaluate(() => CATALOGO.filter(d => d.coctel && [undefined, ...d.f.map(f => FORMATOS[f]), { n: 'A medida', cl: 20, v: 'vaso' }].some(f => /undefined|NaN/.test(dibuja(d, f)))).map(d => d.id)), []);
    await p.click('#abrir'); await p.click('[data-filtro=cubata]'); const t = await p.locator('#lista h3').allTextContents(); ok('con su apartado', t.includes('Ron') && t.some(x => x.startsWith('CóctelesColaboración')) && t.includes('Cócteles sin alcohol'), t);
    await p.fill('#buscar', 'cócteles'); igual('se buscan por cóctel', await p.locator('#lista .trago').count(), await p.evaluate(() => CATALOGO.filter(d => d.coctel).length));
    await p.fill('#buscar', 'negroni'); await p.click('#lista [data-ficha=negroni]'); igual('sin refresco que elegir', await p.locator('#ficha [data-mez]').count(), 0); igual('en masculino', await p.tx('#ficha h2'), 'Póngame un…'); await p.click('[data-dentro]');
    const x = (await p.est()).tragos.at(-1); igual('apuntado', [x.d, x.f, x.cl, x.m], ['negroni', 'corto', 12, undefined]);
    await p.click('#abrir'); await p.fill('#buscar', 'caipiriña'); await p.click('#lista [data-ficha=caipirinha]'); igual('en femenino', await p.tx('#ficha h2'), 'Póngame una…'); igual('sin errores', p.err, []);
  });
  await caso('Chupitos', async () => {
    const viejos = [T('a', 'jagermeister', '2027-07-12T22:00', { f: 'chupito', cl: 4, m: 'cola' }), T('b', 'jagermeister', '2027-07-12T22:05', { f: 'tubo', cl: 30, m: 'cola' }), T('c', 'soju', '2027-07-12T22:10', { f: 'sojin', cl: 5 }), T('d', 'soju', '2027-07-12T22:15', { f: 'bot36', cl: 36 }), T('e', 'hierbas', '2027-07-12T22:20', { f: 'chupito', cl: 4 })];
    const p = await abrir({ datos: base(viejos), ahora: J }), tipos = () => p.evaluate(() => S.tragos.map(tipoDe)); igual('manda el vaso, también en lo ya apuntado', await tipos(), ['chupito', 'cubata', 'chupito', 'otra', 'chupito']);
    igual('todos los destilados y los chupitos lo tienen', await p.evaluate(() => CATALOGO.filter(d => ['cubata', 'chupito'].includes(d.k) && !d.coctel && !deChupito(d)).map(d => d.id)), []); igual('sin ids repetidos', await p.evaluate(() => CATALOGO.map(d => d.id).filter((x, i, l) => l.indexOf(x) !== i)), []);
    await p.click('#abrir'); await p.click('[data-filtro=chupito]'); igual('salen todos', await p.locator('#lista .trago').count(), await p.evaluate(() => CATALOGO.filter(deChupito).length));
    for (const [q, n] of [['tequifresa', 'Tequifresa'], ['tequimango', 'Tequimango'], ['orujo blanco', 'Orujo blanco'], ['chupitos de pacharan', 'Pacharán']]) { await p.click('[data-filtro=todo]'); await p.fill('#buscar', q); igual('encuentra ' + q, await p.$$eval('#lista .trago b', l => l.map(b => b.textContent)), [n]); }
    await p.fill('#buscar', 'chupito barcelo'); await p.click('#lista [data-ficha=barcelo]'); ok('se abre en chupito y sin refresco', await p.getAttribute('#ficha [data-tam=chupito]', 'aria-pressed') === 'true' && !(await p.locator('#ficha [data-mez]').count())); await p.click('[data-dentro]');
    igual('se apunta como chupito', await p.evaluate(() => { const x = S.tragos.at(-1); return [x.d, x.f, x.cl, x.m ?? null, tipoDe(x)]; }), ['barcelo', 'chupito', 4, null, 'chupito']);
    await p.click('#abrir'); await p.click('[data-filtro=cubata]'); await p.click('#lista [data-ficha=brugal]'); ok('de cubata sigue siendo cubata', await p.getAttribute('#ficha [data-tam=tubo]', 'aria-pressed') === 'true' && await p.locator('#ficha [data-mez]').count() > 5); await p.click('#ficha .cerrar');
    await p.fill('#buscar', 'Matarratas'); await p.click('[data-crear=chupito]'); await p.click('[data-dentro]'); igual('uno propio', (await tipos()).at(-1), 'chupito'); await p.reload(); igual('y se conserva', (await tipos()).at(-1), 'chupito');
    await p.ir('cuenta'); ok('en La cuenta', /5\s*<?.*chupitos/s.test(await p.tx('.litros')), await p.tx('.litros')); igual('en el gasto', await p.evaluate(() => gasto(S.tragos).lineas.map(x => [x.n, x.c])), [['Cubatas', 1], ['Tintos y más', 1], ['Chupitos', 5]]); igual('sin errores', p.err, []);
  });
  await caso('Amigos', async () => {
    const R = (n, cubata = 0, otra = 0, chupito = 0) => ({ n, cerveza: n - cubata - otra - chupito, cubata, otra, chupito, distintas: 0, secos: 0, agua: 0, puntos: 0 }), A = (n, mas = {}) => ({ n, cl: n * 33, cerveza: n, cubata: 0, otra: 0, distintas: 1, secos: 9, racha: 3, medallas: 2, ...mas }), S1 = 's2027-07-12', S0 = 's2027-07-05';
    gente.push({ id: 'ana', llave: 'b'.repeat(64), nombre: '<b>Ana</b>', estado: 'dentro', comparte: true, ratos: true, marcas: { 2027: A(40) }, periodos: { [S1]: R(7, 0, 0, 2), [S0]: R(20), 'm2027-07': R(30), 2027: R(40) } }, { id: 'luis', llave: 'c'.repeat(64), nombre: 'Luis', estado: 'dentro', comparte: true, ratos: true, marcas: { 2027: A(2, { distintas: 9 }) }, periodos: { [S1]: R(1, 1), [S0]: { n: 20 } } },
      { id: 'dor', llave: '8'.repeat(64), nombre: 'Dormilón', estado: 'dentro', comparte: true, marcas: { 2027: A(5) } }, { id: 'eva', llave: 'd'.repeat(64), nombre: 'Eva', estado: 'dentro' }, { id: 'fue', llave: 'e'.repeat(64), nombre: 'Fuera', estado: 'fuera', comparte: true, ratos: true, periodos: { [S1]: R(8) } });
    const p = await abrir({ datos: base(ANIO), ahora: J }), yo = () => gente.find(g => g.id === 'yo'), filas = () => p.$$eval('#amigos [data-amigo]', l => l.map(b => b.getAttribute('aria-label'))), envios = () => p.lista.filter(x => /marcas/.test(x)).length;
    await p.click('[data-pon=mahou-verde]'); await p.clock.runFor(6000); ok('sin entrar no sale nada', !envios() && !yo().marcas); await p.evaluate(() => { S.tragos = S.tragos.slice(0, 6); guardar(); });
    await p.ir('amigos'); ok('explica qué se ve', /Nunca las marcas, las horas, los sitios ni las fotos/.test(await p.tx('#amigos')) && !/Ana/.test(await p.tx('#amigos')));
    cortado = true; await p.click('[data-comparte=si]'); await p.waitForFunction(() => /No me contestan/.test(document.querySelector('#nota-amigos').textContent)); ok('sin red sigue apagado', !yo().comparte && !(await acceso(p)).comparte); cortado = false;
    await p.click('[data-comparte=si]'); await p.waitForSelector('.podio'); igual('la semana, por consumiciones y sin quien está fuera', await filas(), ['1.º, <b>Ana</b>, 7 consumiciones', '2.º, Luis, 1 consumición', '2.º, Tú, 1 consumición', 'Dormilón, sin estrenar']); igual('mi puesto', await p.tx('.voy'), 'Vas 2.º de 3');
    igual('solo salen totales', [...new Set(Object.values(yo().periodos).flatMap(Object.keys))].sort(), ['agua', 'cerveza', 'chupito', 'cubata', 'distintas', 'n', 'otra', 'puntos', 'secos']); igual('de estos periodos', Object.keys(yo().periodos).sort(), ['2026', '2027', 'm2027-06', 'm2027-07', S0, S1].sort());
    ok('de la semana y el mes, solo cuántas y de qué tipo', Object.values(yo().periodos).every(x => x.n === x.cerveza + x.cubata + x.otra + x.chupito && !x.distintas && !x.secos && !x.agua && !x.puntos)); ok('y todo son números', [yo().marcas, yo().periodos].flatMap(Object.values).flatMap(Object.values).every(Number.isInteger)); ok('ni bebidas ni sitios', !p.lista.some(x => /mahou|Bar Uno|garrafon/.test(x)));
    ok('campeones de la semana pasada', /La semana pasada llevaron la corona <b>Ana<\/b> y Luis/.test(await p.tx('.corona')), await p.tx('.corona')); igual('el nombre no se ejecuta', await p.locator('#amigos .podio b b').count(), 0);
    await p.click('[data-amigo=ana]'); ok('al tocar, habla', /<b>Ana<\/b>\s*«.+»/.test(await p.tx('.voy')), await p.tx('.voy')); ok('y salta', await p.locator('.salta').count() === 1);
    await p.click('[data-reto=ana]'); igual('cara a cara', await p.tx('.voy'), '<b>Ana</b> lleva 6 más que tú. Que pida agua.'); igual('de la semana, total y tipos', await p.locator('.tira').count(), 5); await p.click('[data-tipo=a]'); ok('el del año, con reparto', await p.locator('.tira').count() === 6 && /13,2 litros|13 litros/.test(await p.tx('#amigos')), await p.tx('#amigos')); await p.click('#amigos .atras');
    igual('el año', (await filas())[0], '1.º, <b>Ana</b>, 40 consumiciones'); await p.click('[data-tipo=s]');
    await p.click('[data-atras="1"]'); ok('la semana pasada, con empate', (await filas()).filter(x => /^1\.º, .*, 20 consumiciones/.test(x)).length === 2 && await p.isDisabled('[data-atras="1"]'), await filas()); await p.click('[data-tipo=m]'); ok('el mes', /julio/i.test(await p.tx('.cual')) && /Ana.*30/.test((await filas())[0] + (await filas())[1]), await filas());
    // Un podio por tipo. Luis tiene la app anterior en la semana pasada: sin tipos, no se inventa nada
    igual('cinco podios', (await p.$$eval('[data-cual]', l => l.map(b => b.dataset.cual))), ['n', 'cerveza', 'otra', 'cubata', 'chupito']); await p.click('[data-tipo=s]'); await p.click('[data-cual=cubata]');
    igual('el de cubatas', (await filas()).slice(0, 2), ['1.º, Luis, 1 cubata', '1.º, Tú, 1 cubata']); await p.click('[data-cual=cerveza]'); igual('el de cervezas', (await filas()).slice(0, 2), ['1.º, <b>Ana</b>, 5 cervezas', '2.º, Luis, 0 cervezas']); await p.click('[data-cual=chupito]'); igual('el de chupitos', (await filas()).slice(0, 2), ['1.º, <b>Ana</b>, 2 chupitos', '2.º, Luis, 0 chupitos']); await p.click('[data-cual=cerveza]'); ok('la corona, de cervezas', /corona de cervezas <b>Ana<\/b>\./.test(await p.tx('.corona')), await p.tx('.corona'));
    await p.click('[data-atras="1"]'); ok('sin tipos, al final', (await filas()).includes('Luis, sin datos'), await filas()); await p.click('[data-cual=otra]'); await p.click('[data-tipo=s]'); ok('sin tintos, sin podio', await p.locator('.podio').count() === 0 && /Todos a cero/.test(await p.tx('.voy'))); await p.click('[data-cual=n]');
    await p.click('[data-invita]'); await p.waitForFunction(() => /localhost|Enlace copiado/.test(document.querySelector('#nota-amigos').textContent));
    await p.ir('barra'); await p.click('[data-pon=mahou-verde]'); await p.clock.runFor(6000); await p.waitForTimeout(100); igual('al apuntar se pone al día solo', [yo().marcas[2027].n, yo().periodos[S1].n], [6, 2]);
    const antes = envios(); await p.evaluate(() => revisar()); await p.waitForTimeout(300); igual('sin cambios no repite el envío', envios(), antes);
    await p.ir('amigos'); await p.waitForSelector('.podio, .barra-a'); await p.click('[data-comparte=no]'); await p.waitForSelector('[data-comparte=si]'); ok('al dejarlo se borra todo', !yo().marcas && !yo().periodos && !yo().comparte && !yo().ratos);
    // Quien compartía solo los años no pasa a compartir semanas sin decirlo
    yo().comparte = true; await p.reload(); await p.waitForTimeout(400); ok('quien ya compartía sigue igual', yo().marcas && !yo().periodos); await p.ir('amigos'); ok('y se le explica lo nuevo', /Hasta ahora compartías/.test(await p.tx('#amigos'))); await p.click('[data-comparte=si]'); await p.waitForSelector('.podio'); ok('entra cuando quiere', !!yo().periodos);
    Object.assign(yo(), { comparte: false, ratos: false }); await p.ir('barra'); await p.ir('amigos'); await p.waitForSelector('[data-comparte=si]'); ok('apagado desde otro móvil', !(await acceso(p)).comparte);
  });
  await caso('Grupos de amigos', async () => {
    const S1 = 's2027-07-12', de = (id, nombre, n, mas = {}) => ({ id, llave: id.repeat(64).slice(0, 64), nombre, estado: 'dentro', comparte: true, ratos: true, periodos: { [S1]: { n } }, ...mas });
    pandillas = []; gente.push(de('b', 'Ana', 7), de('c', 'Luis', 3), de('d', 'Eva', 5), { ...de('e', 'Nuevo', 0), comparte: false, ratos: false });
    const p = await abrir({ datos: base(ANIO), ahora: J }), yo = () => gente.find(g => g.id === 'yo'), nombres = () => p.$$eval('#amigos [data-amigo] b', l => l.map(b => b.textContent)), nota = re => p.waitForFunction(x => new RegExp(x).test(document.querySelector('#nota-grupos').textContent), re);
    await p.ir('amigos'); await p.click('[data-comparte=si]'); await p.waitForSelector('.podio'); igual('sin grupos todo sigue igual', await p.locator('.grupos').count(), 0);
    yo().jefe = true; await p.evaluate(() => revisar()); await p.ir('barra'); await p.ir('amigos'); await p.click('[data-grupos]'); await p.click('[data-hace=crear]'); await nota('no me vale');
    cortado = true; await p.fill('#nombre-grupo', 'Los <i>del</i> curro'); await p.click('[data-hace=crear]'); await nota('No me contestan'); igual('sin red no pierde lo escrito', await p.inputValue('#nombre-grupo'), 'Los <i>del</i> curro'); cortado = false;
    await p.press('#nombre-grupo', 'Enter'); await nota('ya estás'); igual('quien manda ya está dentro', pandillas[0].gente, ['yo']);
    await p.click('#grupos [data-id=c]'); await p.waitForSelector('#grupos [data-hace=sacar][data-id=c]'); await p.click('#grupos [data-id=e]'); await p.waitForSelector('#grupos [data-hace=sacar][data-id=e]'); await p.click('#grupos [data-id=b]'); await p.waitForSelector('#grupos [data-hace=sacar][data-id=b]'); await p.click('#grupos [data-id=b]'); await p.waitForSelector('#grupos [data-hace=meter][data-id=b]');
    igual('mete y saca', pandillas[0].gente, ['yo', 'c', 'e']); await p.click('#grupos .cerrar'); await p.waitForSelector('[data-grupo=g0]');
    const todos = (await nombres()).sort(); igual('en Todos salen todos con su nombre', todos, ['Ana', 'Eva', 'Luis', 'Tú']); await p.click('[data-grupo=g0]'); igual('en el grupo, solo los suyos que están en el ranking', (await nombres()).sort(), ['Luis', 'Tú']); ok('con su puesto', /de 2/.test(await p.tx('.voy')), await p.tx('.voy')); igual('el nombre no se ejecuta', await p.locator('.grupos i').count(), 0);
    igual('recuerda el grupo', (await acceso(p)).grupo, 'g0');
    await p.ir('cuenta'); await p.click('[data-gente]'); await p.click('[data-pandillas]'); await p.click('[data-hace=abrir]'); await p.fill('#nombre-grupo', 'Curro'); await p.click('[data-hace=nombrar]'); await nota('cambiado'); igual('cambia el nombre', pandillas[0].nombre, 'Curro');
    await p.click('[data-hace=borrar]'); igual('pide confirmar', pandillas.length, 1); await p.click('[data-hace=borrar]'); await nota('borrado'); igual('lo borra', pandillas.length, 0); await p.click('#grupos .cerrar'); await p.click('#gente .cerrar');
    await p.ir('amigos'); await p.waitForFunction(() => document.querySelectorAll('#amigos [data-amigo]').length === 4); ok('si el grupo ya no existe, vuelve a Todos', true);
    pandillas = [{ id: 'x1', nombre: 'Pueblo', gente: ['yo', 'd'] }, { id: 'x2', nombre: 'Ajeno', gente: ['b'] }]; yo().jefe = false; await p.evaluate(() => revisar()); await p.ir('barra'); await p.ir('amigos'); await p.waitForSelector('[data-grupo=x1]'); igual('los demás ven solo los suyos y no los editan', [await p.locator('[data-grupo]').count(), await p.locator('[data-grupos]').count()], [2, 0]); igual('sin errores', p.err, []); pandillas = [];
  });
  await caso('Tu personaje', async () => {
    const R = n => ({ n, cerveza: n, cubata: 0, otra: 0, chupito: 0 }), S1 = 's2027-07-12', otro = (id, mas) => gente.push({ id, llave: id.repeat(64).slice(0, 64), nombre: id, estado: 'dentro', comparte: true, ratos: true, marcas: {}, periodos: { [S1]: R(9) }, ...mas });
    otro('a1', { cara: '4a234712ab9f3' }); otro('b2', { cara: '"><img src=x onerror=alert(1)>' }); otro('c3', { cara: 'zzzzzz' }); otro('d4', { periodos: { [S1]: R(3) } });
    const p = await abrir({ datos: base(ANIO), ahora: J }), yo = () => gente.find(g => g.id === 'yo'), mio = () => p.evaluate(() => caraDe(amigos.find(q => q.yo)).join());
    igual('sin tocar nada, el de siempre', await p.evaluate(() => ['Marta', 'Nacho', 'Lucía', 'Ana'].map(n => { const h = numeroDe(n), e = (h >>> 7) % 5; return caraDe({ nombre: n }).slice(0, 6).join() === [h % 3, (h >>> 3) % 7, ...[1, 2, 3, 4].map(i => +(e === i))].join(); })), [true, true, true, true]);
    await p.ir('amigos'); await p.click('[data-comparte=si]'); await p.waitForSelector('.podio'); ok('se avisa antes de entrar y no se manda sin tocarlo', !yo().cara);
    igual('se ve el de los demás, y lo raro no entra', await p.evaluate(() => ['a1', 'b2', 'c3'].map(i => caraDe(amigos.find(q => q.id === i)).join())), ['4,10,2,3,4,7,3,#12AB9F', await p.evaluate(() => caraDeNombre('b2').join()), await p.evaluate(() => '0,0,0,0,0,0,' + caraDeNombre('c3')[6] + ',#F9B71C')]); igual('nada se ejecuta', await p.locator('#amigos img').count(), 0);
    ok('yo destaco, y solo yo, aunque vaya el último', await p.locator('.soy').count() === 1 && /tú/i.test(await p.tx('.banqueta.soy')));
    await p.click('.cab [data-espejo]'); igual('siete apartados', await p.locator('[data-parte]').count(), 7);
    for (const [a, b] of [[0, 6], [1, 8], [2, 2], [3, 1], [4, 3], [5, 4], [6, 8]]) { await p.click(`[data-parte="${a}"]`); await p.click(`[data-pieza="${b}"]`); igual('elegida ' + a, await p.getAttribute(`[data-pieza="${b}"]`, 'aria-pressed'), 'true'); }
    await p.click('#espejo .cerrar'); ok('cerrar no guarda', !yo().cara && !(await acceso(p)).cara);
    await p.click('.banqueta.soy'); await p.click('.voy [data-espejo]'); for (const [a, b] of [[0, 6], [6, 7], [2, 2], [1, 8]]) { await p.click(`[data-parte="${a}"]`); await p.click(`[data-pieza="${b}"]`); } await p.fill('#espejo input[type=color]', '#0a0b0c'); ok('cualquier color', await p.locator('.luna path[fill="#0A0B0C"]').count() > 0 && await p.locator('.tintes .si').count() === 1 && !(await p.locator('.tintes [aria-pressed=true]').count())); cortado = true; await p.click('[data-guarda]'); await p.waitForFunction(() => /No me contestan/.test(document.querySelector('#nota-amigos').textContent)); ok('sin red se ve igual', /^6,\d+,2,.*,7,#0A0B0C$/.test(await mio()) && !yo().cara); cortado = false;
    await p.ir('barra'); await p.ir('amigos'); await hasta(() => /^6.2...0a0b0c7$/.test(yo().cara), 'y se manda cuando vuelve'); const c = yo().cara;
    await p.waitForFunction(() => P.caraSinMandar === false); yo().cara = '111111'; await p.ir('barra'); await p.ir('amigos'); await p.waitForFunction(() => P.cara === '111111'); ok('cambiado desde otro móvil, con la app anterior', /^1,1,1,1,1,1,\d+,#F58A6B$/.test(await mio()), await mio()); await p.click('[data-amigo=d4]'); ok('al tocarlo baila', await p.locator('[data-amigo=d4] .baila').count() === 1); await p.clock.runFor(6500); ok('y para', !(await p.locator('[data-amigo=d4] .baila').count())); igual('quien va en cabeza no para', await p.locator('.podio .gana.baila').count(), await p.locator('.podio .gana').count()); ok('no lo pisa', yo().cara === '111111' && c);
    await p.click('[data-comparte=no]'); await p.waitForSelector('[data-comparte=si]'); ok('al salir se borra', !yo().cara); await p.click('[data-comparte=si]'); await hasta(() => yo().cara === '111111', 'al volver, el mismo');
    const mal = await p.evaluate(() => { const l = []; PIEZAS.forEach(([, x], i) => x.forEach((_, j) => { for (const g of ['bien', 'gana', 'duerme']) for (const t of ['#F9B71C', '#0001F2', '#FFFFFF', '#000000']) { const c = [0, 0, 0, 0, 0, 0, 0, t]; c[i] = j; const s = personaje({ nombre: 'Z', cara: escribirCara(c) }, g, i === 6); if (/undefined|NaN/.test(s) || new DOMParser().parseFromString(s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'), 'image/svg+xml').querySelector('parsererror')) l.push([i, j, g]); } })); return l; }); igual('todas las piezas se dibujan', mal, []);
  });
  await caso('Medallas y accesorios', async () => {
    let p = await abrir({ datos: base([T('v', 'mahou-verde', '2027-07-13T20:00')]), ahora: J }); const nadie = () => p.evaluate(() => P.cara);
    igual('lista sana', await p.evaluate(() => { const m = medallas(2027), ids = m.map(x => x.id); return [ids.length > 100, new Set(ids).size === ids.length, new Set(m.map(x => x.n)).size === ids.length, Object.keys(PREMIOS).filter(i => !ids.includes(i)), PIEZAS.filter(([n, l]) => n !== 'Color' && l.length > 36).length, m.some(x => /undefined|NaN/.test(x.d + x.n + x.e))]; }), [true, true, true, [], 0, false]);
    igual('las bebidas de las medallas existen', await p.evaluate(async () => { const f = await (await fetch('medallas.js')).text(), l = [...f.matchAll(/ds\.has\('([^']+)'\)/g)].map(x => x[1]); for (const m of f.matchAll(/con\(([^)]+)\)/g)) l.push(...[...m[1].matchAll(/'([^']+)'/g)].map(x => x[1])); return [l.length > 80, l.filter(i => !CATALOGO.some(d => d.id === i))]; }), [true, []]);
    igual('y se pueden conseguir todas las de probar', await p.evaluate(() => { const antes = S, t = CATALOGO.map((d, i) => ({ id: 'x' + i, d: d.id, f: d.f[i % d.f.length], cl: 30, t: new Date(2027, 5, 1 + i % 30, 13).getTime(), ...(d.k === 'cubata' && !d.coctel ? { m: ['cola', 'tonica', 'limon', 'lima', 'solo'][i % 5], f: 'tubo' } : {}) })); S = { ...S, tragos: t }; const no = medallas(2027).filter(x => !x.ok && !['calma', 'momento'].includes(x.g)).map(x => x.id); S = antes; return no; }), ['patricio', 'invierno', 'vendimia', 'tardeo', 'anis']);
    await p.ir('medallas'); igual('siete secciones', await p.locator('.secciones button').count(), 7); await p.click('[data-hoja=cerveza]'); await p.click('[data-medalla=guinness]'); ok('dice lo que da y aún no se puede', /Desbloquea para tu personaje: trébol/.test(await p.tx('#sello')) && await p.locator('[data-ponme]').count() === 0); await p.click('#sello .cerrar');
    await p.click('#medallas .atras'); await p.click('[data-espejo]'); await p.click('[data-parte="4"]'); ok('las de siempre siguen abiertas', await p.locator('.piezas .cerrada').count() === await p.evaluate(() => { const g = ganadas(); return Object.entries(PREMIOS).filter(([i, x]) => x[0] === 'G' && !g.has(i)).length; }));
    await p.click('[data-pieza="8"]'); ok('cerrada: se prueba, dice cómo y no se guarda', /Probar una Guinness/.test(await p.tx('.pie')) && await p.isDisabled('[data-guarda]')); for (let i = 0; i < 15; i++) { await p.click('[data-azar]'); if (await p.isDisabled('[data-guarda]')) ok('el azar no da piezas cerradas', false); } await p.click('#espejo .cerrar'); ok('nada guardado', !await nadie());
    await p.evaluate(() => apuntar(bebida('guinness'), { f: 'pinta', cl: 57 })); ok('al apuntarla, avisa', /La suerte del irlandés.*trébol/.test(await p.aviso()), await p.aviso());
    await p.click('[data-hoja=cerveza]'); await p.click('[data-medalla=guinness]'); await p.click('[data-ponme]'); igual('puesto', (await nadie())[4], '8'); await p.click('[data-medalla=guinness]'); ok('ya lo llevas', await p.isDisabled('[data-ponme]')); await p.click('#sello .cerrar');
    await p.evaluate(() => { S.tragos = S.tragos.filter(x => x.d !== 'guinness'); guardar(); pintar(); }); await p.clock.runFor(5100); await p.click('#medallas .atras'); await p.click('[data-espejo]'); ok('lo puesto no se quita', !await p.isDisabled('[data-guarda]')); await p.click('#espejo .cerrar');
    p = await abrir({ datos: base([T('g', 'guinness', '2026-03-01T20:00')]), ahora: J }); igual('lo ganado otro año sigue', await p.evaluate(() => [medallas(2027).find(x => x.id === 'guinness').ok, ganadas().has('guinness')]), [false, true]); igual('sin salir nada fuera', p.fuera, []);
  });
  await caso('Semanas y meses', async () => {
    const p = await abrir({ datos: base([T('a', 'mahou-verde', '2027-06-30T23:00'), T('b', 'mahou-verde', '2027-07-01T03:00'), T('c', 'mahou-sin', '2027-07-11T20:00'), T('d', 'mahou-verde', '2027-07-12T04:00'), T('e', 'mahou-verde', '2027-07-12T20:00')]), ahora: J });
    igual('la noche acaba a las seis y las 0,0 cuentan', await p.evaluate(() => [['s', 0], ['s', 1], ['m', 0], ['m', 1], ['a', 0]].map(x => rato(periodo(...x)).n)), [1, 2, 3, 2, 5]);
    igual('de lunes a domingo y con cambio de año', await p.evaluate(() => { const D = Date.now; Date.now = () => new Date('2028-01-01T13:00').getTime(); const x = [periodo('s', 0).clave, periodo('m', 1).clave, periodo('a', 1).clave]; Date.now = D; return x; }), ['s2027-12-27', 'm2027-12', '2027']);
  });
  await caso('El chat general', async () => {
    gente.push({ id: 'a1', llave: 'b'.repeat(64), nombre: '<b>Ana</b>', estado: 'dentro' });
    const di = (de, texto, t) => charla.push({ id: ++ultimo, de, texto, cuando: Date.parse(t) }), num = p => p.locator('#sin-leer').textContent();
    di('a1', '¿Quién baja?', '2027-07-13T20:00:00Z'); di('a1', '<img src=x onerror=alert(1)>\nhola', '2027-07-14T10:00:00Z');
    const p = await abrir({ datos: base(ANIO), ahora: J }); await p.waitForSelector('#sin-leer:not([hidden])'); igual('dice cuántos hay sin leer', await num(p), '2');
    await p.ir('amigos'); ok('se ve sin estar en el ranking', await p.isVisible('[data-comparte=si]') && /hola/.test(await p.tx('.a-chat'))); await p.click('[data-chat]'); await p.clock.runFor(9000); await p.waitForTimeout(300); ok('avisa de quién lo lee, y no se quita al contestar el servidor', /todo el que está dentro/.test(await p.tx('#nota-chat')));
    igual('nada se ejecuta', await p.locator('#chat .sala img, #chat .sala b b').count(), 0); igual('por días', await p.$$eval('#chat .dia', l => l.map(x => x.textContent)), ['Ayer', 'Hoy']); ok('leído', await p.locator('#sin-leer').isHidden()); igual('lo de otro no se borra', await p.locator('[data-toca]').count(), 0);
    await p.fill('#chat textarea', '   '); await p.click('#chat form button'); igual('vacío no se manda', charla.length, 2);
    await p.fill('#chat textarea', 'Yo bajo'); await p.press('#chat textarea', 'Enter'); await p.waitForSelector('.mio'); igual('se manda', [charla.at(-1).texto, await p.inputValue('#chat textarea')], ['Yo bajo', '']);
    cortado = true; await p.fill('#chat textarea', 'Otra'); await p.click('#chat form button'); await p.waitForFunction(() => /No ha salido/.test(document.querySelector('#nota-chat').textContent)); igual('sin red no se pierde', await p.inputValue('#chat textarea'), 'Otra');
    cortado = false; seCorta = true; await p.click('#chat form button'); await p.waitForFunction(() => !document.querySelector('#chat form button').disabled); igual('llegó, pero la respuesta no', charla.length, 4); await p.click('#chat form button'); await p.waitForFunction(() => !document.querySelector('#chat textarea').value); igual('y no sale dos veces', charla.length, 4);
    frena = true; await p.fill('#chat textarea', 'Más'); await p.click('#chat form button'); await p.waitForFunction(() => /muy deprisa/.test(document.querySelector('#nota-chat').textContent)); frena = false; await p.fill('#chat textarea', '');
    di('a1', 'Voy', '2027-07-14T18:01:00Z'); await p.clock.runFor(9000); await p.waitForFunction(() => /Voy/.test(document.querySelector('.sala').textContent)); ok('llega solo', true);
    await p.click('.mio [data-toca]'); await p.click('[data-borra]'); igual('pregunta antes', charla.length, 5); await p.click('[data-borra]'); await p.waitForFunction(() => /borrado/.test(document.querySelector('#nota-chat').textContent)); igual('borra lo mío', charla.some(m => m.texto === 'Yo bajo'), false);
    await p.click('#chat .cerrar'); di('a1', 'Eo', '2027-07-14T18:02:00Z'); await p.clock.runFor(70000); await p.waitForSelector('#sin-leer:not([hidden])'); igual('cerrado, cuenta lo nuevo', await num(p), '1'); igual('y lo leído se guarda', await p.evaluate(() => JSON.parse(localStorage.getItem('apuntamela-acceso')).chatVisto), 5);
    gente.find(g => g.id === 'yo').jefe = true; await p.reload(); await p.waitForFunction(() => P.jefe); await p.ir('amigos'); await p.click('[data-chat]'); await p.waitForSelector('.dice:not(.mio) [data-toca]'); ok('quien manda borra cualquiera', true);
    gente.find(g => g.id === 'yo').estado = 'fuera'; await p.clock.runFor(9000); await p.waitForSelector('#chat:not([open])', { state: 'attached' }); igual('a quien se echa se le cierra', await p.evaluate(() => salas), null);
  });
  await caso('El chat de cada grupo', async () => {
    for (const n of ['a1', 'b2']) gente.push({ id: n, llave: (n === 'a1' ? 'b' : 'c').repeat(64), nombre: n === 'a1' ? 'Ana' : 'Beto', estado: 'dentro' });
    const di = (de, texto, sala) => charla.push({ id: ++ultimo, de, texto, sala, cuando: Date.parse('2027-07-14T10:00:00Z') }), dice = () => p.$$eval('.bocadillo', l => l.map(x => x.firstChild.textContent)), marcada = () => p.tx('#chat .salas [aria-pressed=true]');
    pandillas = [{ id: 'g1', nombre: '<i>Pueblo</i>', gente: ['yo', 'a1'] }, { id: 'g2', nombre: 'Curro', gente: ['yo', 'b2'] }, { id: 'g3', nombre: 'Ajeno', gente: ['b2'] }];
    di('a1', 'para todos'); di('b2', 'del curro', 'g2'); di('a1', 'del pueblo', 'g1'); di('b2', 'secreto', 'g3');
    const p = await abrir({ datos: base(ANIO), ahora: J }); await p.waitForSelector('#sin-leer:not([hidden])'); igual('suma lo de todas mis salas', await p.locator('#sin-leer').textContent(), '3'); await p.ir('amigos'); ok('enseña lo último y dónde', /Chats/.test(await p.tx('.a-chat')) && /Pueblo<\/i>. Ana: del pueblo/.test(await p.tx('.a-chat')), await p.tx('.a-chat'));
    await p.click('[data-chat]'); igual('abre la de lo último', [await dice(), await p.locator('#chat [data-sala]').count(), await p.locator('#chat .salas i').count()], [['del pueblo'], 3, 0]); ok('avisa de quién lo lee', /quien está en este grupo/.test(await p.tx('#nota-chat'))); ok('lo ajeno no llega', !(await p.evaluate(() => JSON.stringify(salas))).includes('secreto'));
    await p.fill('#chat textarea', 'a medias'); await p.click('[data-sala=g2]'); igual('cada sala con lo suyo y su borrador', [await dice(), await p.inputValue('#chat textarea')], [['del curro'], '']); await p.fill('#chat textarea', 'Hola curro'); await p.press('#chat textarea', 'Enter'); await p.waitForSelector('.mio'); igual('va a su sala', [charla.at(-1).texto, charla.at(-1).sala], ['Hola curro', 'g2']);
    await p.click('[data-sala=""]'); igual('la general, sin lo de los grupos', await dice(), ['para todos']); ok('todo leído', await p.locator('#sin-leer').isHidden()); await p.click('[data-sala=g1]'); igual('el borrador sigue', await p.inputValue('#chat textarea'), 'a medias'); ok('el aviso sale una vez', !/este grupo/.test(await p.locator('#nota-chat').textContent()));
    di('b2', 'otra', 'g2'); await p.clock.runFor(9000); await p.waitForSelector('[data-sala=g2] em'); igual('dice en cuál hay algo nuevo, y no cambia sola', [await p.tx('[data-sala=g2] em'), await marcada()], ['1', '<i>Pueblo</i>']);
    pandillas[0].gente = ['a1']; await p.click('#chat form button'); await p.waitForFunction(() => /Ya no estás/.test(document.querySelector('#nota-chat').textContent)); igual('si te sacan, no se manda y pasa a la general', [charla.some(m => m.texto === 'a medias'), await marcada(), await p.inputValue('#chat textarea'), await p.locator('[data-sala=g1]').count()], [false, 'General', '', 0]);
    pandillas = []; await p.clock.runFor(9000); await p.waitForFunction(() => document.querySelector('#chat .salas').hidden); igual('sin grupos queda como antes', await p.tx('#chat h2'), 'Chat general');
    await p.click('#chat .cerrar'); igual('sin errores', p.err, []);
  });
  await caso('Amigos con la copia en la nube', async () => {
    gente.push({ id: 'yo2', llave: 'f'.repeat(64), nombre: 'Marta', estado: 'dentro', pin: '604812', comparte: true, ratos: true, marcas: { 2027: { n: 5 } }, nube: { rev: 3, viejas: [], datos: base(ANIO) } });
    const p = await abrir({ pase: false, ahora: J }); await recupera(p, 'Marta'); await p.waitForFunction(() => document.querySelector('#total').textContent === '5'); await p.clock.runFor(6000); await p.waitForTimeout(200);
    const envios = p.lista.filter(x => /"marcas"/.test(x)).map(x => JSON.parse(x).marcas[2027].n); ok('un móvil recién recuperado no publica ceros', envios.length > 0 && envios.every(n => n === 5), envios);
  });
  await caso('Nota y foto', async () => {
    const foto = { name: 'foto.png', mimeType: 'image/png', buffer: fs.readFileSync(path.join(raiz, 'docs/apuntar.png')) }, os = require('os');
    const hay = q => q.evaluate(() => enCajon('readonly', (f, m) => m.getAllKeys())), pon = async (q, f = foto) => { await q.setInputFiles('#momento input[type=file]', f); await q.waitForSelector('#momento .grande'); };
    const p = await abrir({ datos: base(ANIO), ahora: J }); await p.click('[data-pon=mahou-verde]'); const id = (await p.est()).tragos.at(-1).id; await p.click('#a-foto');
    ok('se abre desde el aviso', /Mahou/.test(await p.tx('#momento h2'))); await p.click('[data-estrella="4"]'); igual('nota de la bebida', (await p.est()).notas, { 'mahou-verde': 4 }); await p.click('[data-estrella="4"]'); igual('la misma la quita', (await p.est()).notas, {}); await p.click('[data-estrella="5"]');
    await pon(p); igual('foto guardada con su apunte', await hay(p), [id]); ok('los apuntes no engordan', JSON.stringify(await p.est()).length < 3000);
    const t = await p.evaluate(async id => { const b = await createImageBitmap(comoFoto(await leerFoto(id))); return Math.max(b.width, b.height); }, id); ok('reducida', t <= 1280, t);
    await p.setInputFiles('#momento input[type=file]', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('no soy una foto') }); await p.waitForFunction(() => /no la entiendo/.test(document.querySelector('#nota-foto').textContent)); ok('lo que no es una foto no pisa la buena', await p.isVisible('#momento .grande'));
    await p.click('#momento .cerrar'); await p.reload(); await p.ir('cuenta'); await p.click('[data-hoja=fotos]'); await p.waitForFunction(() => document.querySelector('.album img')?.naturalWidth > 0); igual('álbum tras recargar', await p.locator('.album img').count(), 1); await p.click('.atras');
    await p.click('[data-hoja=numeros]'); ok('las mejores', /según tú/.test(await p.tx('#cuenta')) && /★ 5/.test(await p.tx('.top .nota'))); await p.click('.atras');
    let [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-csv]')]); ok('nota en el Excel', /;Nota\r\n/.test(fs.readFileSync(await d.path(), 'utf8')) && /;5\r\n/.test(fs.readFileSync(await d.path(), 'utf8')));
    // Copia de archivo con fotos
    await p.click('[data-ajustes]'); [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-copia]')]); const f = path.join(os.tmpdir(), `copia-fotos-${process.pid}.zip`); await d.saveAs(f); ok('es un zip', /\.zip$/.test(d.suggestedFilename()));
    const py = require('child_process').spawnSync('python3', ['-I', '-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip(),*z.namelist())', f], { encoding: 'utf8' }); if (!py.error) ok('lo abre cualquiera', /^None apuntes\.json fotos\/2027-07-14-mahou\S*-1\.jpg/.test(py.stdout), py.stdout + py.stderr); await p.click('#ajustes .cerrar');
    const q = await abrir({ datos: base(), ahora: J }); await q.ir('cuenta'); await q.click('[data-ajustes]'); await q.setInputFiles('#restaurar', f); await q.waitForFunction(() => !document.querySelector('#ajustes').open); ok('lo dice', /7 apuntes y 1 foto/.test(await q.aviso()), await q.aviso());
    igual('móvil nuevo: apuntes, nota y foto', [(await q.est()).tragos.length, (await q.est()).notas, await hay(q)], [7, { 'mahou-verde': 5 }, [id]]);
    const roto = path.join(os.tmpdir(), `copia-rota-${process.pid}.zip`); fs.writeFileSync(roto, fs.readFileSync(f).subarray(0, 5000)); await q.click('[data-ajustes]'); await q.setInputFiles('#restaurar', roto); await q.waitForFunction(() => /no es una copia/.test(document.querySelector('#nota').textContent)); igual('un zip cortado no toca nada', (await q.est()).tragos.length, 7);
    // Borrar y volver
    await p.click('[data-hoja=historial]'); await p.click(`[data-quitar="${id}"]`); await p.reload(); await p.waitForFunction(() => conFoto.size); igual('borrado el apunte, la foto espera un mes', await hay(p), [id]);
    await p.clock.setFixedTime(new Date('2027-08-20T20:00')); await p.evaluate(() => limpiarFotos()); igual('y al mes se va', await hay(p), []);
    await q.click('#ajustes .cerrar'); await q.click('[data-hoja=fotos]'); await q.click('.album button'); await q.waitForSelector('#momento .grande'); await q.click('[data-sin-foto]'); igual('quitar pide otro toque', await hay(q), [id]); await q.click('[data-sin-foto]'); await q.waitForSelector('#momento label.marco'); igual('quitada', await hay(q), []);
    await pon(q); await q.click('#momento .cerrar'); await q.click('.atras'); await q.click('[data-ajustes]'); await q.click('[data-borrar]'); ok('avisa de las fotos', /también tus fotos/.test(await q.tx('#nota'))); await q.click('[data-borrar]'); await q.clock.runFor(6500); await q.waitForFunction(() => !conFoto.size); igual('borrar todo borra las fotos', await hay(q), []);
  });
  await caso('Fotos que fallan', async () => {
    const foto = { name: 'f.png', mimeType: 'image/png', buffer: PNG }, p = await abrir({ datos: base(ANIO), ahora: J, prep: () => { IDBFactory.prototype.open = () => { throw new Error('sin cajón'); }; } });
    await p.click('[data-pon=mahou-verde]'); await p.click('#a-foto'); await p.setInputFiles('#momento input[type=file]', foto); await p.waitForFunction(() => /No he podido guardar la foto/.test(document.querySelector('#nota-foto').textContent)); await p.click('#momento .cerrar'); igual('los apuntes siguen', (await p.est()).tragos.length, 7);
    await p.ir('cuenta'); await p.click('[data-ajustes]'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-copia]')]); igual('y la copia sale', JSON.parse(fs.readFileSync(await d.path(), 'utf8')).tragos.length, 7);
  });
  await caso('Notas en la nube', async () => {
    usuario('Leo', { pin: '604812' }); const p = await abrir({ pase: false, datos: base(ANIO, { notas: { 'mahou-verde': 4, malo: 9, 'eg-especial': 'x' } }), prep: { content: conLlave('b'.repeat(64), { nube: true }) } });
    await hasta(() => nubeDe('Leo')?.datos?.notas, 'suben'); igual('solo las buenas', nubeDe('Leo').datos.notas, { 'mahou-verde': 4 }); await p.waitForTimeout(300);
    const { notas, ...viejo } = nubeDe('Leo').datos; Object.assign(nubeDe('Leo'), { datos: { ...viejo, agua: [1] }, rev: nubeDe('Leo').rev + 1 }); await p.evaluate(() => sincronizar());
    igual('un móvil sin actualizar no las borra', [(await p.est()).notas, (await p.est()).agua, nubeDe('Leo').datos.notas], [{ 'mahou-verde': 4 }, [1], { 'mahou-verde': 4 }]);
    Object.assign(nubeDe('Leo'), { datos: { ...nubeDe('Leo').datos, notas: { 'mahou-verde': 4, 'eg-especial': 3 } }, rev: nubeDe('Leo').rev + 1 }); await p.evaluate(() => { S.notas['mahou-roja'] = 5; guardar(); return sincronizar(); });
    igual('las de los dos móviles se juntan', (await p.est()).notas, { 'mahou-verde': 4, 'eg-especial': 3, 'mahou-roja': 5 }); ok('ninguna foto sube', !p.lista.some(x => /fotos/.test(x)));
  });
  await caso('La guía', async () => {
    const sinVer = mas => ({ content: `if (!localStorage.getItem('apuntamela-acceso')) localStorage.setItem('apuntamela-acceso', '${JSON.stringify({ secreto: 'b'.repeat(64), estado: 'dentro', ...mas })}')` });
    gente.push({ id: 'leo', llave: 'b'.repeat(64), nombre: 'Leo', estado: 'dentro' });
    let p = await abrir({ pase: false, prep: sinVer() }); await p.click('[data-tipicas]'); await p.click('[data-si]'); await p.waitForSelector('#guia[open]'); ok('sale sola al nuevo', true);
    await p.waitForFunction(() => /permiso/.test(document.querySelector('#nota-guia')?.textContent)); ok('sin permiso, lo cuenta', true);
    igual('todos los apartados del menú', await p.$$eval('#guia li b', l => l.map(x => x.textContent)), await p.$$eval('nav button', l => l.map(x => x.textContent)));
    const estados = () => p.$$eval('#guia summary span', l => l.map(x => x.textContent)); igual('todo apagado', await estados(), ['No', 'No', 'No', 'No', 'No']);
    await p.click('[data-de=nube] summary'); await p.click('[data-activa=nube]'); await p.fill('#clave-nombre', 'Leo'); await p.fill('#clave .clavepin', '604812'); await p.click('[data-poner]'); await p.waitForFunction(() => !document.querySelector('#clave').open);
    igual('copia activada desde la guía, y sigue abierta', [await estados(), await p.isVisible('[data-activa=nube]')], [['No', 'No', 'Sí', 'No', 'No'], true]); ok('el sitio dice que sube', /y en tu copia en la nube/.test(await p.locator('[data-de=sitio] p').textContent()));
    await p.click('[data-de=tope] summary'); await p.click('[data-activa=tope]'); ok('lleva a Ajustes', await p.isVisible('#ajustes[open]') && !(await p.isVisible('#guia[open]'))); await p.click('#ajustes .cerrar');
    await p.click('[data-guia]'); await p.click('[data-de=numeros] summary'); await p.click('[data-activa=numeros]'); ok('lleva a Amigos', await p.isVisible('[data-comparte=si]'));
    await p.reload(); await p.waitForTimeout(900); ok('no vuelve a salir', !(await p.isVisible('#guia[open]')));
    p = await abrir({ permiso: true, datos: base() }); await p.ir('cuenta'); await p.click('[data-guia]'); await p.click('[data-de=sitio] summary'); await p.click('[data-activa=sitio]'); await p.waitForFunction(() => /Hecho/.test(document.querySelector('#nota-guia')?.textContent)); igual('sitio activado', (await p.est()).donde, true);
    await p.click('[data-activa=sitio]'); igual('y apagado', (await p.est()).donde, false); await p.click('[data-vale]'); ok('se cierra', !(await p.isVisible('#guia[open]')));
    p = await abrir({ pase: false, prep: sinVer(), datos: base(ANIO) }); await p.waitForFunction(() => /guía/.test(document.querySelector('#aviso span').textContent)); ok('a quien ya la usaba, solo un aviso', !(await p.isVisible('#guia[open]')));
    await p.reload(); await p.waitForTimeout(400); igual('y una vez', await p.aviso(), '');
  });
  await caso('Avisos para quien manda', async () => {
    const llave = 'b'.repeat(64), jefa = { id: 'jefa', llave, nombre: 'Jefa', estado: 'dentro', jefe: true, pedido: '2027-01-01T10:00:00Z' }; gente.push(jefa);
    const pasa = mas => `if (!localStorage.getItem('apuntamela-acceso')) localStorage.setItem('apuntamela-acceso', '${JSON.stringify({ secreto: llave, estado: 'dentro', jefe: true, guia: true, ...mas })}');`;
    // El navegador de prueba no tiene servicio de avisos: se imita lo que hace el móvil al apuntarse
    const movil = permiso => `(() => { let s = null, per = 'default'; Notification.requestPermission = async () => per = '${permiso}'; Object.defineProperty(Notification, 'permission', { get: () => localStorage.per || per });
      const pm = { getSubscription: async () => s, subscribe: async o => { if (!o.userVisibleOnly) throw 1; return s = { options: o, toJSON: () => ({ endpoint: 'https://web.push.apple.com/x', expirationTime: null, keys: { p256dh: 'p', auth: 'a' } }), unsubscribe: async () => { s = null; } }; } };
      Object.defineProperty(navigator.serviceWorker, 'ready', { get: async () => ({ pushManager: pm }) }); })();`;
    const abre = async p => { await p.ir('cuenta'); await p.click('[data-gente]'); await p.waitForSelector('[data-avisa=todo]'); }, nota = (p, re) => p.waitForFunction(x => new RegExp(x).test(document.querySelector('#nota-gente').textContent), re), filas = p => p.$$eval('#gente [data-avisa]', l => l.map(b => b.dataset.avisa + b.textContent));
    let p = await abrir({ pase: false, datos: base(), prep: { content: pasa() + movil('granted') } }); await abre(p); igual('apagado de serie', await filas(p), ['todoNo']); igual('y sin pedir nada a Supabase', jefa.pidio, undefined);
    await p.click('[data-avisa=todo]'); await nota(p, 'de prueba'); igual('encendido', [await filas(p), jefa.movil, jefa.dias, jefa.pidio], [['todoSí', 'diasNo'], { endpoint: 'https://web.push.apple.com/x', keys: { p256dh: 'p', auth: 'a' } }, null, ['poner']]);
    await p.click('[data-avisa=dias]'); await nota(p, 'señalados'); igual('días señalados, el primero de cada uno', [Object.values(jefa.dias).includes('Nochevieja'), Object.keys(jefa.dias).filter(d => /-01-0[56]$/.test(d)).map(d => d.slice(5)).includes('01-06'), jefa.pidio.at(-1)], [true, false, 'renovar']);
    igual('todas las fiestas tienen nombre', await p.evaluate(() => Object.keys(FIESTAS).filter(k => !NOMBRES[k])), []);
    igual('calendario de un año', await p.evaluate(() => { const c = calendario(new Date(2027, 0, 1)); return [c['2027-01-01'], c['2027-01-05'], c['2027-03-15'], c['2027-03-21'], c['2027-12-24'], Object.keys(c).length < 60]; }), ['Año Nuevo', 'Reyes', 'Fallas', 'Semana Santa', 'Navidad', true]);
    await p.evaluate(() => { localStorage.per = 'granted'; }); await p.reload(); await p.waitForTimeout(500); igual('al abrir se renueva, sin otra prueba', [jefa.pidio.length, jefa.pidio.at(-1), !!jefa.dias], [3, 'renovar', true]);
    cortado = true; await p.click('[data-ir=cuenta]'); await p.click('[data-gente]'); await p.click('[data-avisa=todo]'); await nota(p, 'No me contestan'); igual('sin red no miente', (await filas(p))[0], 'todoSí'); cortado = false;
    await p.click('[data-avisa=todo]'); await nota(p, 'apagados'); igual('apagado', [await filas(p), jefa.movil], [['todoNo'], null]);
    p = await abrir({ pase: false, datos: base(), prep: { content: pasa() + movil('denied') } }); await abre(p); await p.click('[data-avisa=todo]'); await nota(p, 'bloqueados'); igual('sin permiso', await filas(p), ['todoNo']);
    p = await abrir({ pase: false, datos: base(), prep: { content: pasa() + 'delete window.PushManager;' } }); await abre(p); await p.click('[data-avisa=todo]'); await nota(p, 'desde su icono'); ok('móvil sin avisos: lo explica', true);
    // El aviso de verdad: llega a sw.js, se enseña y al tocarlo lleva a la lista
    gente.push({ id: 'ana', llave: 'c'.repeat(64), nombre: 'Ana', estado: 'espera', jefe: false, pedido: '2027-07-01T10:00:00Z' });
    const nave = await chromium.launch({ channel: 'chromium' }); // el ligero no enseña avisos
    p = await abrir({ pase: false, datos: base(), sw: true, nave, prep: { content: pasa() } }); await p.context().grantPermissions(['notifications']); await p.waitForFunction(() => navigator.serviceWorker.controller);
    const cdp = await p.context().newCDPSession(p), reg = new Promise(s => cdp.on('ServiceWorker.workerRegistrationUpdated', e => e.registrations[0] && s(e.registrations[0].registrationId))); await cdp.send('ServiceWorker.enable');
    await cdp.send('ServiceWorker.deliverPushMessage', { origin: url.slice(0, -1), registrationId: await reg, data: JSON.stringify({ t: 'Ana está en la puerta', b: 'Toca', ir: 'gente', tag: 'puerta' }) });
    const vistos = () => p.evaluate(async () => (await (await navigator.serviceWorker.getRegistration()).getNotifications()).map(n => [n.title, n.body, n.tag, n.data.ir])); let v = []; for (let i = 0; i < 30 && !v.length; i++) { await p.waitForTimeout(100); v = await vistos(); }
    igual('el aviso se enseña', v, [['Ana está en la puerta', 'Toca', 'puerta', 'gente']]);
    const obrero = p.context().serviceWorkers()[0]; await obrero.evaluate(async () => { const n = (await self.registration.getNotifications())[0]; self.dispatchEvent(new NotificationEvent('notificationclick', { notification: n })); });
    await p.waitForSelector('#gente[open] [data-que=dentro]'); ok('al tocarlo, a dejarle pasar', true);
    const marca = (ir, hace = 0) => p.evaluate(async ([ir, h]) => { await (await caches.open('aviso-apuntamela')).put('ir', new Response(JSON.stringify({ ir, cuando: Date.now() - h }))); }, [ir, hace]);
    await marca('gente'); await p.reload(); await p.waitForSelector('#gente[open]'); ok('también con la app cerrada', true); await marca('amigos'); await p.reload(); await p.waitForSelector('#amigos:not([hidden])'); ok('y a Amigos', true);
    await marca('gente', 6e5); await p.reload(); await p.waitForTimeout(400); ok('uno viejo no abre nada', !(await p.isVisible('#gente[open]'))); igual('avisos: sin errores', p.err, []); abiertos.splice(abiertos.indexOf(p), 1); await nave.close();
    p = await abrir({ datos: base() }); await p.ir('cuenta'); igual('los demás no lo ven', await p.locator('[data-avisa], [data-gente]').count(), 0);
  });
  await caso('La racha', async () => {
    const dias = (...l) => l.map((d, i) => T('r' + i, 'mahou-verde', d)), fila = async p => (await p.tx('#racha')).replace(/\s+/g, ' ').trim();
    let p = await abrir({ datos: base(), ahora: J }); igual('sin nada', await fila(p), '🔥 Empieza tu racha Hoy, nada');
    await p.click('[data-nada="0"]'); igual('decir que nada suma', [await fila(p), (await p.est()).limpios, await p.tx('#total')], ['🔥 1 día de racha Hoy, nada', ['2027-07-14'], '0']); await p.reload(); igual('y se guarda', (await p.est()).limpios, ['2027-07-14']);
    await p.click('[data-nada="0"]'); igual('se quita tocando otra vez', (await p.est()).limpios, []); await p.click('[data-nada="0"]'); await p.deshacer(); igual('o deshaciendo', (await p.est()).limpios, []);
    p = await abrir({ datos: base(dias('2027-07-11T20:00', '2027-07-13T01:00', '2027-07-13T22:00'), { agua: [], limpios: ['2027-07-10'] }), ahora: J }); igual('la madrugada es de la noche antes y hoy no la rompe', await fila(p), '🔥 4 días de racha Hoy, nada');
    await p.click('[data-pon=mahou-verde]'); igual('apuntar suma y ya no pregunta', await fila(p), '🔥 5 días de racha'); await p.click('[data-racha]'); ok('explica y dice la mejor', /mejor racha: 5 días/.test(await p.aviso()));
    p = await abrir({ datos: base(dias('2027-07-10T20:00', '2027-07-11T20:00', '2027-07-12T20:00')), ahora: J }); igual('se ofrece salvar ayer', await fila(p), '🔥 Te falta ayer. Salva tus 3 días Ayer, nada Hoy, nada');
    await p.click('[data-nada="1"]'); igual('salvada', await fila(p), '🔥 4 días de racha Hoy, nada'); await p.click('[data-nada="0"]'); ok('y sigue', /Van 5 días/.test(await p.aviso()));
    p = await abrir({ datos: base(dias('2027-07-09T20:00', '2027-07-10T20:00', '2027-07-11T20:00')), ahora: J }); igual('con dos días en blanco, de cero', await fila(p), '🔥 Empieza tu racha Hoy, nada');
    p = await abrir({ datos: base([], { agua: [new Date('2027-07-14T10:00').getTime()] }), ahora: J }); igual('el agua también vale', await fila(p), '🔥 1 día de racha');
    p = await abrir({ datos: base(dias('2027-10-30T20:00', '2027-10-31T20:00', '2027-11-01T20:00')), ahora: '2027-11-01T21:00' }); igual('el cambio de hora no la rompe', await fila(p), '🔥 3 días de racha');
    p = await abrir({ datos: base(dias('2026-12-31T20:00', '2027-01-01T01:00')), ahora: '2027-01-01T12:00' }); igual('ni el cambio de año', await fila(p), '🔥 2 días de racha');
    p = await abrir({ datos: base([], { limpios: ['2027-07-13', '2027-07-13', 'hola', 7, '2027-13-01', '<b>'] }), ahora: J }); igual('lo raro no entra', await p.evaluate(() => S.limpios), ['2027-07-13']);
    igual('la nube junta los días, y una app antigua no los borra', await p.evaluate(() => { const b = normal({ tragos: [], limpios: ['2027-01-01', '2027-01-02'] }), m = l => ({ ...b, limpios: l }); return juntar(b, m(['2027-01-02', '2027-01-03']), m(['2027-01-01', '2027-01-02', '2027-01-04'])).limpios; }), ['2027-01-02', '2027-01-03', '2027-01-04']);
  });
  const dedo = async (p, ms = 1300) => { const b = await p.locator('.llama').boundingBox(); await p.mouse.move(b.x + 20, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(450); }, abierta = p => p.isVisible('#terraza[open]'), n = p => p.tx('.tz-noche strong'), dice = p => p.tx('.tz-dice');
  await caso('La terraza', async () => {
    let p = await abrir({ datos: base([T('a', 'mahou-verde', Date.now())]) });
    await p.click('[data-racha]'); ok('un toque no la abre', !(await abierta(p))); await dedo(p, 400); ok('ni uno medio largo', !(await abierta(p)));
    await dedo(p); ok('el dedo en la llama, sí', await abierta(p)); ok('la firma', /Colaboración de Nach/.test(await dice(p))); igual('vacía', [await n(p), (await p.est()).humo || []], ['0', []]);
    for (const k of ['cigarro', 'vape', 'porro', 'puro', 'cigarro']) await p.click(`[data-humo=${k}]`);
    igual('cada uno a lo suyo', [await n(p), await p.locator('.tz-tipos small').allInnerTexts()], ['5', ['2', '1', '1', '1']]); ok('y avisa si van muchos', /van 5 hoy/.test(await dice(p)));
    await p.click('[data-deshaz]'); igual('deshacer', [await n(p), (await p.est()).humo.map(x => x.k)], ['4', ['cigarro', 'vape', 'porro', 'puro']]);
    await p.click('[data-cuando=ayer]'); await p.click('[data-humo=puro]'); const h = (await p.est()).humo; igual('anoche', [h.length, h[0].k, new Date(h[0].t).getHours()], [5, 'puro', 22]); igual('y vuelve a ahora', await p.getAttribute('[data-cuando=ahora]', 'aria-pressed'), 'true');
    await p.click('[data-cuando=otro]'); await p.fill('#tz-fecha', '2020-03-04T12:00'); await p.click('[data-humo=vape]'); ok('otro año, a su cuenta', /cuenta de 2020/.test(await dice(p))); await p.click('[data-a="-1"]'); ok('los años de antes se miran', await p.isVisible('#terraza [data-a="1"]:not([disabled])')); await p.click('[data-a="1"]');
    await p.click('[data-dentro-h="1"]'); const antes = (await p.est()).humo.length; await p.locator('[data-fuera]').first().click(); igual('se borra en el historial', (await p.est()).humo.length, antes - 1); await p.click('[data-deshaz]'); igual('y vuelve', (await p.est()).humo.length, antes); await p.click('#terraza .atras');
    await p.click('#terraza .cerrar'); igual('la barra no se entera', [await p.tx('#total'), await p.evaluate(() => racha().n)], ['1', 1]);
    ok('ni la nube, ni el Excel', await p.evaluate(async () => !('humo' in paraNube(S)) && !/vape|puro|porro/i.test(await hojaCSV(anioDe(Date.now())).text())));
    await p.reload(); igual('sigue al volver', (await p.est()).humo.length, antes);
    await p.evaluate(() => restaurar(normal({ tragos: [], humo: [{ id: 'otro', k: 'puro', t: 5 }] }), false)); igual('restaurar lo junta', (await p.est()).humo.length, antes + 1);
    igual('lo raro no entra', await p.evaluate(() => normal({ tragos: [], humo: [{ id: 'x', k: 'constructor', t: 1 }, { id: 'y', k: 'puro', t: 'a' }, null, { id: 'z', k: 'puro', t: 9, mas: 1 }, { id: 'z', k: 'puro', t: 9 }] }).humo), [{ id: 'z', k: 'puro', t: 9 }]);
  });
  await caso('El ranking de la terraza', async () => {
    const h = (c, v, r, u) => ({ cigarro: c, vape: v, porro: r, puro: u }), dent = m => ({ estado: 'dentro', jefe: false, pedido: '2027-01-01', ...m });
    gente.push(dent({ id: 'yo', llave: LLAVE, nombre: 'Prueba' }), dent({ id: 'm', llave: 'm', nombre: 'Marta <b>', humos: { 's2027-07-12': h(5, 1, 0, 0), 'm2027-07': h(9, 1, 0, 0), 2027: h(40, 9, 0, 1) } }), dent({ id: 'n', llave: 'n', nombre: 'Nacho', humos: { 's2027-07-05': h(3, 0, 0, 0) } }), dent({ id: 'l', llave: 'l', nombre: 'Lucía' }));
    const yo = () => gente.find(g => g.id === 'yo'), p = await abrir({ datos: base([], { humo: [{ id: 'a', k: 'porro', t: new Date('2027-07-13T21:00').getTime() }, { id: 'b', k: 'cigarro', t: new Date('2027-07-02T21:00').getTime() }, { id: 'c', k: 'puro', t: new Date('2027-02-02T21:00').getTime() }] }), ahora: J });
    const abre = async () => { const b = await p.locator('.llama').boundingBox(); await p.mouse.move(b.x + 20, b.y + b.height / 2); await p.mouse.down(); await p.clock.runFor(1300); await p.mouse.up(); await p.clock.runFor(500); };
    await abre(); await p.click('[data-humo=cigarro]'); await p.clock.runFor(4000); igual('sin entrar no sale nada', [yo().fumo, yo().humos], [undefined, undefined]); ok('y avisa de lo que se comparte', /Supabase.*Si lo dejas, se borra/.test(await p.tx('#tz-rank')));
    cortado = true; await p.click('[data-entra=si]'); await p.waitForFunction(() => /No me contestan/.test(document.querySelector('.tz-nota').textContent)); cortado = false;
    await p.click('[data-entra=si]'); await p.waitForSelector('#tz-rank .podio'); igual('solo totales', yo().humos, { 's2027-07-12': h(1, 0, 1, 0), 'm2027-07': h(2, 0, 1, 0), 2027: h(2, 0, 1, 1) });
    const pod = () => p.locator('#tz-rank .podio button, #tz-rank .banqueta').evaluateAll(l => l.map(x => x.getAttribute('aria-label')));
    igual('la semana, sin quien no ha entrado', await pod(), ['1.º, Marta <b>, 6', '2.º, Tú, 2', 'Nacho, sin estrenar']); await p.click('[data-podio=porro]'); igual('por tipos', (await pod())[0], '1.º, Tú, 1');
    await p.click('[data-podio=n]'); await p.click('[data-rato=a]'); igual('el año', (await pod()).slice(0, 2), ['1.º, Marta <b>, 50', '2.º, Tú, 4']); await p.click('[data-quien=m]'); ok('el reparto', /40 cigarros, 9 vapes y 1 puro/.test(await p.tx('#tz-rank .voy')));
    await p.click('[data-humo=vape]'); await p.clock.runFor(3500); await p.waitForTimeout(100); igual('al apuntar se pone al día', yo().humos['s2027-07-12'], h(1, 1, 1, 0));
    await p.click('#terraza .cerrar'); await p.ir('amigos'); ok('en Amigos no aparece', !/terraza|cigarro|porro/i.test(await p.tx('#amigos'))); await p.ir('barra');
    const k = yo().fumo.length; await p.reload(); await p.waitForTimeout(300); igual('sin cambios no repite', yo().fumo.length, k); await p.evaluate(() => sellar({ terraza: true })); await abre(); await p.waitForSelector('#tz-rank .podio');
    await p.click('[data-entra=no]'); await p.waitForSelector('[data-entra=si]'); igual('al salir se borra', yo().humos, null); await p.click('[data-humo=puro]'); await p.clock.runFor(4000); igual('y no vuelve a salir nada', yo().fumo.at(-1), 'quitar');
    await p.click('[data-entra=si]'); await p.waitForSelector('#tz-rank .podio'); yo().humos = null; await p.click('[data-humo=puro]'); await p.clock.runFor(3500); await p.waitForSelector('[data-entra=si]'); igual('si lo deja en otro móvil, aquí también', yo().humos, null);
  });
  await caso('Recordatorio de la racha', async () => {
    gente.push({ id: 'yo', llave: LLAVE, nombre: 'Prueba', estado: 'dentro', jefe: false, pedido: '2027-01-01' });
    const movil = permiso => ({ content: `if (!localStorage.getItem('apuntamela-acceso')) localStorage.setItem('apuntamela-acceso', '${JSON.stringify({ secreto: LLAVE, estado: 'dentro', guia: true })}');
      (() => { let s = null, per = 'default'; Notification.requestPermission = async () => per = '${permiso}'; Object.defineProperty(Notification, 'permission', { get: () => localStorage.per || per });
      const pm = { getSubscription: async () => s, subscribe: async o => s = { options: o, toJSON: () => ({ endpoint: 'https://web.push.apple.com/x', keys: { p256dh: 'p', auth: 'a' } }), unsubscribe: async () => { s = null; } } };
      Object.defineProperty(navigator.serviceWorker, 'ready', { get: async () => ({ pushManager: pm }) }); })();` });
    const yo = () => gente.find(g => g.id === 'yo'), abre = async p => { await p.ir('cuenta'); await p.click('[data-ajustes]'); }, di = (p, re) => p.waitForFunction(x => new RegExp(x).test(document.querySelector('#nota')?.textContent), re);
    let p = await abrir({ pase: false, datos: base([T('a', 'mahou-verde', Date.now() - DIA)]), prep: movil('granted') }); const iso = h => p.evaluate(n => haceDias(n), h);
    await p.waitForTimeout(1700); igual('apagado no manda nada', yo().dijo, undefined); await abre(p); igual('apagado de serie', await p.tx('[data-recuerda]'), 'No');
    await p.click('[data-recuerda]'); await di(p, 'de prueba'); igual('encendido', [await p.tx('[data-recuerda]'), yo().racha, yo().dijo.slice(0, 2)], ['Sí', { dias: 1, hasta: await iso(1) }, ['mirar', 'poner']]);
    await p.click('#ajustes .cerrar'); await p.ir('barra'); await p.click('[data-nada="0"]'); await p.waitForTimeout(1900); igual('al apuntar lo sabe', yo().racha, { dias: 2, hasta: await iso(0) });
    ok('solo viajan los días', p.lista.filter(x => x && /hasta/.test(x)).every(x => Object.keys(JSON.parse(x)).every(k => ['secreto', 'que', 'movil', 'dias', 'hasta'].includes(k))));
    const n = yo().dijo.length; await p.ir('cuenta'); await p.waitForTimeout(1700); igual('sin cambios no repite', yo().dijo.length, n);
    await p.evaluate(() => { localStorage.per = 'granted'; }); await p.reload(); await p.waitForTimeout(500); igual('al abrir se renueva', yo().dijo.at(-1), 'renovar');
    await abre(p); cortado = true; await p.click('[data-recuerda]'); await di(p, 'No me contestan'); igual('sin red no miente', await p.tx('[data-recuerda]'), 'Sí'); cortado = false;
    await p.click('[data-recuerda]'); await di(p, 'apagado'); igual('apagado y borrado', [await p.tx('[data-recuerda]'), yo().racha], ['No', null]); await p.click('#ajustes .cerrar');
    await p.click('[data-guia]'); await p.click('[data-de=racha] summary'); await p.click('[data-activa=racha]'); await p.waitForFunction(() => /de prueba/.test(document.querySelector('#nota-guia')?.textContent)); ok('también desde la guía', !!yo().racha);
    p = await abrir({ pase: false, datos: base(), prep: movil('denied') }); await abre(p); await p.click('[data-recuerda]'); await di(p, 'bloqueados'); igual('sin permiso', await p.tx('[data-recuerda]'), 'No');
    const { redactar } = await import(path.join(raiz, 'herramientas/avisar/empuje.js')).catch(() => ({})); if (redactar) igual('lo que dice', redactar({ esperan: [], avisos: [{ id: 1, tipo: 'racha', movil: 'm', texto: '5' }, { id: 2, tipo: 'racha', movil: 'k', texto: '3 ayer' }] }).map(x => [x.movil, x.aviso.t]), [['m', 'Llevas 5 días de racha'], ['k', 'Salva tu racha de 3 días']]);
  });
  await caso('Sin cobertura y actualización', async () => {
    swViejo = 'apuntamela-1'; const p = await abrir({ datos: base(ANIO), sw: true }); await p.waitForFunction(() => navigator.serviceWorker.controller); await p.waitForTimeout(300);
    caido = true; await p.reload(); await p.click('[data-pon=mahou-verde]'); igual('sin red apunta', (await p.est()).tragos.length, 7); caido = false;
    swViejo = null; await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())); await p.waitForTimeout(1500);
    const k = await p.evaluate(() => caches.keys()); ok('caché nueva y solo una', k.length === 1 && k[0] !== 'apuntamela-1', k); igual('actualizar conserva apuntes', (await p.est()).tragos.length, 7);
  });
  await nav.close(); srv.close();
  console.log(`\n${bien} comprobaciones bien, ${mal.length} mal`); process.exit(mal.length ? 1 : 0);
})();
