'use strict';
// La terraza de fumar: secreta. Se abre dejando el dedo en la llama de la racha, y no se cuenta en la guía ni en el README.
// Lleva su propia cuenta (S.humo), aparte de las bebidas: no suma en la barra, la racha, las medallas, La penúltima, el Excel ni el ranking.
// No sube a la nube (paraNube, en nube.js): se queda en el móvil y solo viaja en la copia de archivo.
// Tiene su propio ranking (herramientas/supabase-13-terraza.sql), que solo se ve aquí. Es aparte del de Amigos y está apagado hasta que cada uno entra:
// entonces salen sus totales de la semana, el mes y el año, por tipo. P.terraza es de cada móvil: uno recién recuperado llega sin apuntes y no debe publicar ceros.
(() => {
  const d = $('#terraza'), DEDO = 1100;
  const volutas = '<g fill="none" stroke="var(--suave)" stroke-width="3" stroke-linecap="round" opacity=".55"><path d="M80 24c-7-6 5-9-1-17"/><path d="M89 25c-5-5 4-8 0-14"/></g>', tumbado = s => `<svg viewBox="0 0 100 100" aria-hidden="true">${volutas}<g transform="rotate(-38 50 58)">${s}</g></svg>`;
  // Uno, varios, el dibujo y lo que se dice al apuntarlo
  const HUMOS = {
    cigarro: ['Cigarro', 'cigarros', tumbado('<rect x="4" y="51" width="28" height="13" rx="3" fill="#E39A4B"/><path d="M10 55h4M19 60h4M24 54h3" stroke="#B8702A" stroke-width="2" stroke-linecap="round"/><path d="M31 51h50v13H31z" fill="#FFFDF7" stroke="#CDBFA8" stroke-width="1.500"/><path d="M81 51h8q4 6.500 0 13h-8z" fill="#8C8580"/><path d="M80 51h4v13h-4z" fill="#F0562B"/>'),
      ['Apuntado. Y el mechero, devuélvelo.', 'Ese «salgo un momento» queda anotado.', 'Apuntado. La colilla, al cenicero.']],
    vape: ['Vape', 'vapes', `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(-24 0)">${volutas}</g><g transform="rotate(14 50 58)"><path d="M43 17h12l3 14H40z" fill="#2E2A3A"/><rect x="33" y="30" width="32" height="62" rx="10" fill="#7B5BD6"/><path d="M33 58h32v24a10 10 0 0 1-10 10H43a10 10 0 0 1-10-10z" fill="#EE6FA8"/><rect x="39" y="37" width="5" height="26" rx="2.500" fill="#fff" opacity=".45"/><circle cx="53" cy="77" r="4" fill="#fff"/></g></svg>`,
      ['Apuntado. Huele a algodón de azúcar.', 'Nube con sabor a sandía, anotada.', 'Apuntado. Eso no era niebla.']],
    porro: ['Porro', 'porros', tumbado('<path d="M5 55h19v6H5z" fill="#E9D3A4"/><path d="M9 55v6M14 55v6M19 55v6" stroke="#B99860" stroke-width="1.500"/><path d="M23 54.500L82 48q7 10 0 20l-59-6.500z" fill="#F6F0DF" stroke="#C9BA98" stroke-width="1.500"/><path d="M34 55l5 7M48 53.500l6 10M63 52l6 13" stroke="#D8CBAA" stroke-width="1.500"/><path d="M80 48.500q9-1 12 3 2 7-1 12-3 5-11 4.500 5-10 0-19.500z" fill="#F0562B"/><path d="M85 49.500q7 0 7 3.500 2 6-1 10-2 3-6 4 4-9 0-17.500z" fill="#6E8B4E"/>'),
      ['Apuntado. ¿De qué hablábamos?', 'Anotado. La nevera ya está temblando.', 'Apuntado. Hoy no se conduce.']],
    puro: ['Puro', 'puros', tumbado('<path d="M13 47h70q7 11 0 22H13Q-1 58 13 47z" fill="#7A4526"/><path d="M36 47q9 11 4 22M54 47q9 11 4 22M70 47q8 11 4 22" fill="none" stroke="#5A2F17" stroke-width="2"/><path d="M19 46.500h13v23H19z" fill="#C8102E"/><path d="M19 50h13M19 66h13" stroke="#F9C83D" stroke-width="2.500"/><circle cx="25.500" cy="58" r="4" fill="#F9C83D"/><path d="M83 47h6q6 11 0 22h-6q5-11 0-22z" fill="#A8A09A"/><path d="M81 47h4q5 11 0 22h-4q5-11 0-22z" fill="#F0562B"/>'),
      ['Apuntado. ¿Quién se casa?', 'Anotado. Pareces el dueño del bar.', 'Apuntado. Eso es media tarde.']],
  };
  const TIPOS_HUMO = Object.keys(HUMOS);
  let anio = 0, historial = false, meses = null, cuando = 'ahora', fecha = 0, dicho = null, ultimo = '';
  let gente = null, rato = 's', podio = 'n', mirado = '', notaR = '', hablandoR = null, relojR = 0;
  const del = a => S.humo.filter(x => anioDe(x.t) === a), hoyEs = () => diaDe(Date.now());
  const sinHumo = () => S.humo.length ? Math.max(0, difDias(diaDe(S.humo.at(-1).t), hoyEs())) : 0;
  const fraseDe = n => {
    const s = sinHumo(); if (s > 1) return `${num(s)} días sin humo. Tus pulmones, de fiesta.`;
    return !n ? 'Shhh. De esto, ni palabra dentro.' : n === 1 ? 'El primero del año. Qué fresquito hace.' : ['Aquí fuera se arregla el mundo.', 'Lo que se habla en la terraza se queda en la terraza.', 'Dentro preguntan dónde te metes.'][Math.floor(hoyEs() / DIA + n) % 3];
  };
  const cabecera = t => { const act = anioDe(Date.now()), min = Math.min(act, ...S.humo.map(x => anioDe(x.t)));
    return `<div class="asa">${historial ? '<button class="atras" data-dentro-h="0" aria-label="Volver a la terraza"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button>' : ''}<h2>${t}</h2>${min < act ? `<div class="anios"><button data-a="-1" ${anio <= min ? 'disabled' : ''} aria-label="Año anterior">‹</button>${anio}<button data-a="1" ${anio >= act ? 'disabled' : ''} aria-label="Año siguiente">›</button></div>` : ''}<button class="cerrar" aria-label="Cerrar">✕</button></div>`; };
  // Sin nada que decir, la firma de quien ha echado una mano, como COLABOS en la carta
  const COLABO = 'Colaboración de Nach. Pide fuego y se queda el mechero.';
  const loDicho = () => dicho ? `<span>${dicho.m}</span>${dicho.des ? '<button data-deshaz>Deshacer</button>' : ''}` : historial ? '' : `<small>${COLABO}</small>`;
  const recado = () => `<div class="tz-dice" role="status">${loDicho()}</div>`;
  const GUIRNALDA = `<svg class="tz-luces" viewBox="0 0 360 46" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M-4 4Q86 44 180 14T364 6" fill="none" stroke="#0B1024" stroke-width="2.500"/>${[[22, 15], [62, 25], [104, 28], [146, 23], [188, 13], [230, 11], [272, 14], [314, 14], [346, 10]].map(([x, y], i) => `<circle cx="${x}" cy="${y + 7}" r="12" fill="#FFD36B" opacity=".18"/><circle cx="${x}" cy="${y + 7}" r="5.500" fill="${['#FFD36B', '#FF9E6B', '#FFE9A8'][i % 3]}"/>`).join('')}</svg>`;
  function pintarTerraza() {
    if (historial) return pintarHumos();
    const l = del(anio), ahora = Date.now(), este = anio === anioDe(ahora), hoy = S.humo.filter(x => diaDe(x.t) === hoyEs()).length, sem = S.humo.filter(x => lunes(x.t) === lunes(ahora)).length;
    const op = (k, t) => `<button class="ficha-op" data-cuando="${k}" aria-pressed="${cuando === k}">${t}</button>`;
    d.innerHTML = cabecera('La terraza') + `<section class="tz-noche">${GUIRNALDA}<strong>${num(l.length)}</strong><p>${este ? fraseDe(l.length) : `Lo de ${anio}, ya disipado.`}</p>${este ? `<div class="tz-hoy"><div>${palotes(hoy)}</div><span>${hoy ? `Hoy ${num(hoy)}` : 'Hoy nada'}, ${num(sem)} esta semana</span></div>` : ''}</section>`
      + (este ? `${recado()}<div class="tz-tipos">${TIPOS_HUMO.map(k => { const n = l.filter(x => x.k === k).length; return `<div class="trago"><button class="pon" data-humo="${k}" aria-label="Apuntar ${HUMOS[k][0].toLowerCase()}. Llevas ${num(n)}">${HUMOS[k][2]}<b>${HUMOS[k][0]}</b><small>${num(n)}</small></button></div>`; }).join('')}</div>
      <div class="fila">${op('ahora', 'Ahora')}${op('ayer', 'Anoche')}${op('otro', 'Otro día')}</div>${cuando === 'otro' ? `<input id="tz-fecha" type="datetime-local" min="2000-01-01T00:00" max="${fechaLocal(ahora)}" value="${fechaLocal(fecha || ahora)}" aria-label="Fecha y hora">` : ''}`
        : `<div class="cifras tz-cifras">${TIPOS_HUMO.map(k => { const n = l.filter(x => x.k === k).length; return `<div><b>${num(n)}</b><span>${n === 1 ? HUMOS[k][0].toLowerCase() : HUMOS[k][1]}</span></div>`; }).join('')}</div>`)
      + (este ? `<section id="tz-rank">${pintarRanking()}</section>` : '')
      + (l.length ? graficos(anio, l) + `<div class="opciones">${`<button class="opcion" data-dentro-h="1"><b>Historial</b><span>${num(l.length)}</span></button>`}</div>` : '')
      + `<p class="pista">${dentro() ? 'Los del ranking de la terraza ven tus totales, nada más.' : 'Esto solo lo ves tú.'} Tus apuntes se quedan en este móvil: no salen en Amigos ni suben a la copia en la nube. Solo van en la copia de archivo de Ajustes.</p>`;
  }
  /* ---------- El ranking, solo aquí ---------- */
  const PODIOS_H = [['n', 'Total', '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M66 12a40 40 0 1 0 22 56A34 34 0 0 1 66 12z" fill="#F9C83D"/></svg>'], ...TIPOS_HUMO.map(k => [k, HUMOS[k][0], HUMOS[k][2]])];
  const RATOS_H = [['s', 'Semana'], ['m', 'Mes'], ['a', 'Año']];
  const dentro = () => !PREVIA && P?.terraza === true && P.estado === 'dentro';
  const cuentas = ({ ini, fin }) => { const r = Object.fromEntries(TIPOS_HUMO.map(k => [k, 0])); for (const x of S.humo) { const q = diaDe(x.t); if (q >= ini && q <= fin) r[x.k]++; } return r; };
  const misRatos = () => Object.fromEntries(RATOS_H.map(([q]) => periodo(q, 0)).map(p => [p.clave, cuentas(p)]));
  // null: no ha pasado por aquí desde que empezó el periodo
  const suyo = q => { const p = periodo(rato, 0), r = q.yo ? cuentas(p) : q.ratos?.[p.clave]; if (!r) return null; const o = Object.fromEntries(TIPOS_HUMO.map(k => [k, Math.max(0, Number(r[k]) || 0)])); o.n = TIPOS_HUMO.reduce((s, k) => s + o[k], 0); return o; };
  function pintarRanking() {
    const nota = `<p class="tz-nota" role="status">${notaR}</p>`;
    if (!dentro()) return PREVIA ? '' : `<h3>¿Quién más sale a fumar?</h3><p>Un ranking con tus amigos que solo se ve aquí, en la terraza. Si entras, quienes también estén verán tu nombre, tu personaje y cuántos cigarros, vapes, porros y puros apuntas en la semana, en el mes y en el año. Nunca qué día ni a qué hora. Se guarda en Supabase, y quien lleva la lista podría llegar a verlo. Si lo dejas, se borra.</p><button class="boton" data-entra="si">Entrar en el ranking</button>${nota}`;
    const l = (gente || []).map(q => ({ q, o: suyo(q) })).map(x => ({ ...x, v: x.o ? x.o[podio] : null })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1) || String(a.q.nombre).localeCompare(b.q.nombre, 'es'));
    l.forEach((x, i) => { x.puesto = i && x.v === l[i - 1].v ? l[i - 1].puesto : i + 1; });
    const tu = x => x.q.yo ? 'Tú' : nombreDe(x.q), arriba = l.filter(x => x.v > 0).slice(0, 3), resto = l.filter(x => !arriba.includes(x)), yo = l.find(x => x.q.yo), vivos = l.filter(x => x.v !== null).length, m = l.find(x => idDe(x.q) === mirado);
    const boton = (x, clase, dentroB, gesto) => `<button class="${clase}${x.q.yo ? ' soy' : ''}" data-quien="${esc(idDe(x.q))}" aria-label="${x.v === null ? `${tu(x)}, sin estrenar` : `${x.puesto}.º, ${tu(x)}, ${num(x.v)}`}">${personaje(x.q, gesto)}<b>${tu(x)}</b>${dentroB}</button>`;
    const reparto = o => { const t = TIPOS_HUMO.filter(k => o[k]).map(k => pl(o[k], HUMOS[k][0].toLowerCase(), HUMOS[k][1])); return t.length ? t.join(', ').replace(/, ([^,]*)$/, ' y $1') : 'Nada. Aire puro.'; };
    const voy = m ? `<b>${tu(m)}</b>${m.o ? reparto(m.o) : 'Aún no ha salido a la terraza.'}` : !arriba.length ? 'Todos a cero. Qué bien se respira.' : !yo?.v ? 'Tú, a cero. Tus pulmones te aplauden.' : `Vas ${yo.puesto}.º de ${vivos}${yo.puesto === 1 && vivos > 1 ? '. El siguiente puede esperar.' : ''}`;
    return `<h3>Los de la terraza</h3><div class="ratos" role="group" aria-label="Periodo">${RATOS_H.map(([k, n]) => `<button data-rato="${k}" aria-pressed="${k === rato}">${n}</button>`).join('')}</div>
      <div class="cuales" role="group" aria-label="Podio">${PODIOS_H.map(([k, n, s]) => `<button data-podio="${k}" aria-pressed="${k === podio}">${s}${n}</button>`).join('')}</div>`
      + (arriba.length ? `<div class="podio">${arriba.map((x, i) => boton(x, `p${i + 1} h${x.puesto}`, `<span><strong>${num(x.v)}</strong><em>${x.puesto}.º</em></span>`, x.puesto === 1 ? 'gana' : 'bien')).join('')}</div>` : '')
      + (gente ? `<div class="voy" role="status"><p>${voy}</p></div>` : '')
      + (resto.length ? `<div class="barra-a">${resto.map(x => boton(x, 'banqueta', `<small>${x.v === null ? 'Sin estrenar' : `${x.puesto}.º · ${num(x.v)}`}</small>`, x.o ? 'bien' : 'duerme')).join('')}</div>` : '')
      + (gente && l.length < 2 ? '<p class="que-es">De momento estás a solas con la luna.</p>' : '')
      + `<p class="tz-nota" role="status">${notaR || (gente ? '' : 'Mirando quién ha salido…')}</p><button class="enlace otro" data-entra="no">Salir de este ranking</button>`;
  }
  const repintarR = () => { const s = d.open && d.querySelector('#tz-rank'); if (s) s.innerHTML = pintarRanking(); };
  // Deja mis totales y trae los de los demás. Sin pedirlo, solo habla si han cambiado
  function contarHumos(siempre = false) {
    if (!dentro()) return Promise.resolve();
    return hablandoR ||= (async () => {
      const secreto = P.secreto, periodos = misRatos(), j = JSON.stringify(periodos); if (!siempre && j === P.humoDicho) return;
      const { r, mal } = await pedirle('terraza', { secreto, que: 'contar', periodos }); if (P.secreto !== secreto || !dentro()) return;
      if (Array.isArray(r)) { gente = r; notaR = ''; sellar({ humoDicho: j }); }
      else if (mal === 'apagado') { gente = null; sellar({ terraza: false, humoDicho: '' }); } // lo ha dejado desde otro móvil
      else notaR = SIN_RED;
    })().finally(() => { hablandoR = null; repintarR(); });
  }
  async function entrarSalir(si, b) {
    if (b.disabled) return; b.disabled = true; notaR = ''; d.querySelector('.tz-nota').textContent = 'Un momento…';
    clearTimeout(relojR); await hablandoR; // que lo que esté en marcha no llegue después de salir
    const periodos = misRatos(), { r, mal } = await pedirle('terraza', { secreto: P.secreto, que: si ? 'entrar' : 'quitar', ...(si && { periodos }) });
    if (r) { gente = si ? r : null; mirado = ''; sellar({ terraza: si, humoDicho: si ? JSON.stringify(periodos) : '' }); }
    else notaR = mal === 'permiso' ? 'Podrás entrar cuando te dejen pasar.' : SIN_RED;
    if (d.open && !historial) pintarTerraza();
  }
  const trasGuardarAntes = trasGuardar;
  trasGuardar = () => { trasGuardarAntes(); if (dentro()) { clearTimeout(relojR); relojR = setTimeout(contarHumos, 3000); } };
  window.contarHumos = contarHumos; // la llama puerta.js al abrir la app
  function pintarHumos() {
    const l = [...del(anio)].reverse(), mesDe = x => new Date(x.t).getMonth(), ms = [...new Set(l.map(mesDe))]; meses ??= new Set(ms.slice(0, 1));
    d.innerHTML = cabecera('Historial') + recado() + (ms.map(m => { const suyos = l.filter(x => mesDe(x) === m); let dia = 0;
      return `<details data-mes="${m}" ${meses.has(m) ? 'open' : ''}><summary><b>${MESES[m]}</b><span>${num(suyos.length)}</span></summary>${suyos.map(x => {
        const q = diaDe(x.t), n = difDias(q, hoyEs()), c = q !== dia ? `<p class="dia">${n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : new Date(q).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', ...(new Date(q).getMonth() !== m && { month: 'long' }) })}</p>` : ''; dia = q;
        return c + `<div class="linea">${HUMOS[x.k][2]}<b>${HUMOS[x.k][0]}</b><time>${new Date(x.t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</time><button data-fuera="${esc(x.id)}" aria-label="Borrar ${HUMOS[x.k][0].toLowerCase()}">✕</button></div>`;
      }).join('')}</details>`; }).join('') || `<p class="nada">Nada apuntado en ${anio}.</p>`);
  }
  // Los avisos de la barra quedan debajo de una hoja abierta: la terraza lleva el suyo
  let reloj = 0;
  function decir(m, des) { const yo = dicho = { m, des }; clearTimeout(reloj); reloj = setTimeout(() => { if (dicho !== yo) return; dicho = null; const r = d.querySelector('.tz-dice'); if (r) r.innerHTML = loDicho(); }, 6000); }
  const NO_CABE = 'No he podido guardarlo: no queda sitio o el navegador no deja.';
  function cambiar(hacer, m, des) { hacer(); if (guardar()) decir(m, des); else decir(NO_CABE); pintarTerraza(); }
  const meter = x => { S.humo = [...S.humo.filter(y => y.id !== x.id), x].sort((a, b) => a.t - b.t); }, sacar = id => { S.humo = S.humo.filter(x => x.id !== id); };
  function fumar(k) {
    const ahora = Date.now(); let t = ahora;
    if (cuando === 'ayer') { const y = new Date(hoyEs()); y.setDate(y.getDate() - 1); y.setHours(22); t = y.getTime(); }
    if (cuando === 'otro') t = Math.max(Math.min(fecha || ahora, ahora), new Date(2000, 0, 1).getTime());
    const x = { id: ahora.toString(36) + Math.random().toString(36).slice(2, 7), k, t }, hoy = S.humo.filter(y => diaDe(y.t) === hoyEs()).length + 1;
    let m; do m = azar(HUMOS[k][3]); while (m === ultimo); ultimo = m;
    if (cuando === 'ahora' && hoy > 4) m = `Con este van ${hoy} hoy. El siguiente puede esperar.`;
    if (anioDe(t) !== anioDe(ahora)) m = `Va a la cuenta de ${anioDe(t)}.`;
    cuando = 'ahora'; fecha = 0; cambiar(() => meter(x), m, () => sacar(x.id));
    const s = d.querySelector('.tz-noche'); if (s && !matchMedia('(prefers-reduced-motion:reduce)').matches) { s.insertAdjacentHTML('beforeend', `<div class="tz-humo" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => `<i style="left:${8 + i * 37 % 80}%;--x:${i * 47 % 70 - 35}px;animation-delay:${i * 90}ms"></i>`).join('')}</div>`); setTimeout(() => s.querySelector('.tz-humo')?.remove(), 3200); }
  }
  d.addEventListener('click', e => {
    const x = e.target.closest('button')?.dataset; if (!x) return;
    if (x.humo) fumar(x.humo);
    const enfoca = s => { repintarR(); d.querySelector('#tz-rank ' + s)?.focus({ preventScroll: true }); };
    if (x.rato) { rato = x.rato; mirado = ''; enfoca(`[data-rato=${rato}]`); }
    if (x.podio) { podio = x.podio; mirado = ''; enfoca(`[data-podio=${podio}]`); }
    if (x.quien) { mirado = mirado === x.quien ? '' : x.quien; repintarR(); const n = [...d.querySelectorAll('[data-quien]')].find(z => z.dataset.quien === x.quien); n?.classList.add('salta'); n?.focus({ preventScroll: true }); d.querySelector('.voy')?.scrollIntoView({ block: 'nearest' }); }
    if (x.entra) entrarSalir(x.entra === 'si', e.target.closest('button'));
    if (x.cuando) { cuando = x.cuando; fecha = 0; pintarTerraza(); }
    if (x.a) { anio += +x.a; meses = null; pintarTerraza(); }
    if (x.dentroH) { historial = x.dentroH === '1'; meses = null; dicho = null; pintarTerraza(); d.scrollTop = 0; d.querySelector(historial ? '.atras' : '[data-dentro-h]')?.focus({ preventScroll: true }); }
    if (x.fuera) { const q = S.humo.find(y => y.id === x.fuera); if (q) cambiar(() => sacar(q.id), 'Borrado. Se lo ha llevado el viento.', () => meter(q)); }
    if ('deshaz' in x && dicho?.des) cambiar(dicho.des, 'Deshecho.');
  });
  d.addEventListener('input', e => { if (e.target.id === 'tz-fecha') fecha = new Date(e.target.value).getTime() || 0; });
  d.addEventListener('toggle', e => { const m = e.target.dataset?.mes; if (m !== undefined && meses) e.target.open ? meses.add(+m) : meses.delete(+m); }, true);
  // Lo llama pintar(): por si cambia el día o se apunta en otra pestaña con esto abierto
  window.repasarTerraza = () => { if (d.open) pintarTerraza(); };

  /* ---------- La puerta: el dedo en la llama ---------- */
  const r = $('#racha'); let espera = 0, sordo = false;
  const soltar = () => { clearTimeout(espera); r.querySelector('.llama')?.classList.remove('prende'); if (sordo) setTimeout(() => { sordo = false; }, 350); };
  r.addEventListener('pointerdown', e => {
    const b = e.target.closest('.llama'); if (!b || e.button) return; soltar(); b.classList.add('prende');
    espera = setTimeout(() => { sordo = true; b.classList.remove('prende'); anio = anioDe(Date.now()); historial = false; meses = null; cuando = 'ahora'; fecha = 0; dicho = null; mirado = notaR = ''; pintarTerraza(); d.showModal(); d.scrollTop = 0; contarHumos(true); }, DEDO);
  });
  for (const v of ['pointerup', 'pointercancel']) addEventListener(v, soltar);
  r.addEventListener('pointerleave', soltar);
  r.addEventListener('contextmenu', e => e.preventDefault());
  // Al levantar el dedo que la ha abierto no se pulsa nada de lo que haya aparecido debajo
  addEventListener('click', e => { if (sordo) { e.preventDefault(); e.stopPropagation(); } }, true);
})();
