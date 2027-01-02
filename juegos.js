'use strict';
/* ---------- Juegos de mesa con un solo móvil. Las cartas están en cartas.js ---------- */
const pintarJuegos = (() => {
  const d = $('#juego'), MINIMO_MESA = 3, MAXIMO_MESA = 12, TURNO = 60, TURNOS = 3;
  const mezclar = l => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; } return r; };
  // Cada mazo se reparte entero antes de repetir carta, y lo ya visto se recuerda aunque se cierre la app (solo en este móvil)
  const VISTO = 'apuntamela-cartas', SEGUIDAS = 8, OPCIONES = 12;
  const visto = (() => { try { const o = JSON.parse(localStorage.getItem(VISTO)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } })();
  const texto = c => typeof c === 'string' ? c : Array.isArray(c) ? c.join(' ') : c.n || c.p; // los lotes y los temas de El draft van por nombre; las prohibidas, por palabra
  const marca = c => { let h = 5381; for (const x of texto(c)) h = (h * 33 ^ x.codePointAt(0)) >>> 0; return h.toString(36); };
  // Para no juntar cartas parecidas: las raíces de las palabras con miga
  const SOSAS = new Set(['para', 'pero', 'como', 'cada', 'esta', 'este', 'algo', 'alguien', 'sido', 'solo', 'todo', 'todos', 'nunca', 'siempre', 'tener', 'hasta', 'desde', 'cuando', 'donde']);
  const raices = c => new Set(llano(texto(c)).split(/[^a-zñ]+/).filter(x => x.length > 3 && !SOSAS.has(x)).map(x => x.slice(0, 5)));
  function saca(clave, cartas) {
    const ids = new Map(cartas.map(c => [marca(c), c]));
    let v = (Array.isArray(visto[clave]) ? visto[clave] : []).filter(x => ids.has(x));
    // Mazo acabado: vuelve a empezar, pero el último cuarto sigue descansando
    if (v.length >= ids.size) v = v.slice(v.length - Math.floor(ids.size / 4));
    const ya = new Set(v), cerca = v.slice(-SEGUIDAS).map(x => raices(ids.get(x)));
    const parecido = id => { const r = [...raices(ids.get(id))]; return cerca.reduce((s, q) => s + r.filter(x => q.has(x)).length, 0); };
    const toca = mezclar([...ids.keys()].filter(x => !ya.has(x))).slice(0, OPCIONES).map(id => [parecido(id), id]).reduce((a, b) => b[0] < a[0] ? b : a)[1];
    visto[clave] = [...v, toca]; try { localStorage.setItem(VISTO, JSON.stringify(visto)); } catch { /* sin sitio, se recuerda hasta cerrar */ }
    return ids.get(toca);
  }

  /* ---------- Dibujos ---------- */
  const cana = (x, y, e, extra = '', liq = '#F9B71C', fondo = '#E08E05') => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M14 30H66L59 118H21Z" fill="${liq}"/><path d="M21 118L20 106H60L59 118Z" fill="${fondo}"/><path d="M10 32C8 18 22 12 28 17C34 6 50 8 53 17C64 12 74 22 69 32C68 40 58 40 55 36C50 42 40 41 38 36C33 42 24 41 22 36C18 40 11 38 10 32Z" fill="#FFFAEC"/><path d="M22 46L26 104" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>${extra}</g>`;
  const mano = dedos => `<g fill="#FFDDB8" stroke="#2B1206" stroke-width="3">${dedos}<path d="M50 74H108V104C108 124 96 134 80 134S50 124 50 104Z"/></g>`;
  const dib = c => `<svg viewBox="0 0 160 140" aria-hidden="true">${c}</svg>`;
  const DIBUJO = {
    draft: dib('<g transform="rotate(-32 84 52)"><rect x="50" y="22" width="68" height="40" rx="7" fill="#C98237"/><rect x="44" y="17" width="15" height="50" rx="6" fill="#E9A95B"/><rect x="109" y="17" width="15" height="50" rx="6" fill="#E9A95B"/><rect x="77" y="62" width="14" height="66" rx="7" fill="#E9A95B"/></g><rect x="14" y="116" width="70" height="16" rx="8" fill="#C98237"/><g stroke="#F9D923" stroke-width="5" stroke-linecap="round"><path d="M20 100L10 90M40 94L38 80M62 96L68 84"/></g><circle cx="136" cy="112" r="19" fill="#F9D923" stroke="#B98A00" stroke-width="3"/><path d="M143 105A9 9 0 1 0 143 119M124 109H138M124 115H138" stroke="#7A5A00" stroke-width="3" fill="none" stroke-linecap="round"/>'),
    impostor: dib(cana(2, 26, .8) + cana(98, 26, .8) + cana(43, 6, 1.02, '<path d="M12 52C20 46 34 48 40 54C46 48 60 46 68 52C70 68 60 72 52 70C46 69 43 64 40 64S34 69 28 70C20 72 10 68 12 52Z" fill="#2B1206"/><ellipse cx="27" cy="59" rx="6" ry="4" fill="#fff"/><ellipse cx="53" cy="59" rx="6" ry="4" fill="#fff"/><circle cx="29" cy="59" r="2.500" fill="#2B1206"/><circle cx="55" cy="59" r="2.500" fill="#2B1206"/><path d="M32 86Q40 92 49 84" stroke="#2B1206" stroke-width="3.500" fill="none" stroke-linecap="round"/>')),
    bomba: dib('<circle cx="74" cy="82" r="48" fill="#2B1206"/><path d="M46 68A34 34 0 0 1 66 50" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".4"/><rect x="92" y="28" width="26" height="20" rx="4" fill="#2B1206" transform="rotate(42 105 38)"/><path d="M110 32C120 16 130 22 134 30" stroke="#FFDDB8" stroke-width="5" fill="none" stroke-linecap="round"/><g class="chispa"><polygon points="' + puntas(8, 137, 32, 17, 7) + '" fill="#F9B71C"/><circle cx="137" cy="32" r="5" fill="#fff"/></g>'),
    prohibido: dib('<path d="M26 14H134A14 14 0 0 1 148 28V82A14 14 0 0 1 134 96H78L48 126V96H26A14 14 0 0 1 12 82V28A14 14 0 0 1 26 14Z" fill="#FFFAEC"/><g stroke="#2B1206" stroke-width="8" stroke-linecap="round"><path d="M36 40H92M36 68H76"/></g><circle cx="112" cy="62" r="25" fill="#FFFAEC" stroke="#C8102E" stroke-width="9"/><path d="M95 79L129 45" stroke="#C8102E" stroke-width="9"/>'),
    nunca: dib(mano('<rect x="50" y="26" width="15" height="62" rx="7.500"/><rect x="64.500" y="12" width="15" height="76" rx="7.500"/><rect x="79" y="16" width="15" height="72" rx="7.500"/><rect x="93.500" y="30" width="15" height="58" rx="7.500"/><rect x="28" y="70" width="15" height="48" rx="7.500" transform="rotate(-42 36 94)"/>')),
    probable: dib(`<g transform="rotate(68 80 74)">${mano('<rect x="50" y="2" width="17" height="86" rx="8.500"/><rect x="66" y="60" width="15" height="34" rx="7.500"/><rect x="80" y="62" width="15" height="34" rx="7.500"/><rect x="94" y="66" width="14" height="32" rx="7"/>')}</g>`),
    prefieres: dib(cana(0, 14, .95, '', '#3A1A0C', '#2B1206') + '<g transform="translate(82 26)"><path d="M4 8H60L53 104H11Z" fill="#A3183A"/><rect x="16" y="22" width="16" height="16" rx="3" fill="#fff" opacity=".45" transform="rotate(14 24 30)"/><rect x="32" y="44" width="16" height="16" rx="3" fill="#fff" opacity=".45" transform="rotate(-18 40 52)"/><circle cx="56" cy="8" r="17" fill="#F9D923" stroke="#FFFAEC" stroke-width="4"/><path d="M56-5V21M43 8H69" stroke="#FFFAEC" stroke-width="3"/></g>'),
  };
  const MESA = [
    { id: 'draft', n: 'El draft', de: 'Para 2 o 3', q: 'Mismo dinero, lotes sorpresa. Puja y monta la mejor mezcla.', r: ['Todos empezáis con el mismo dinero y los mismos huecos.', 'Sale un lote y pujáis sin prisa. Cuando los demás pasan, se lo lleva quien más haya ofrecido.', 'Nadie sabe qué vendrá después: ¿gastas ahora o esperas?', 'Con todo lleno, gana la mejor mezcla.'], idea: 'Idea de Jsanch. Si te arruinas, las quejas a su mesa.' },
    { id: 'impostor', n: 'El impostor', de: 'De 3 a 12', q: 'Todos saben la palabra menos uno, que disimula.', r: ['Pasad el móvil: cada uno mira su papel a escondidas.', 'Por turnos, decid una palabra que tenga que ver. Ni muy clara ni muy rara.', 'Votad quién disimula. Si le pilláis, aún puede ganar adivinando la palabra.'] },
    { id: 'bomba', n: 'La bomba', de: '3 o más', q: 'Di una y pásala antes de que estalle.', r: ['Sale un tema y se enciende la mecha.', 'Di algo del tema, sin repetir, y pasa el móvil al siguiente.', 'A quien le estalle, prenda. Nadie sabe cuánto dura.'] },
    { id: 'prohibido', n: 'Prohibido decirlo', de: '4 o más, por equipos', q: 'Explica la palabra sin decir las obvias.', r: ['Haced dos equipos. Uno coge el móvil y su equipo adivina.', `Tiene ${TURNO} segundos para explicar palabras sin usar las tachadas.`, 'Alguien del otro equipo mira la pantalla y vigila las trampas.'] },
    { id: 'nunca', n: 'Yo nunca', de: '3 o más', q: 'Quien lo haya hecho, baja un dedo.', r: ['Todos con una mano abierta: cinco dedos, cinco vidas.', 'Se lee la carta. Quien sí lo haya hecho baja un dedo.', 'Pierde quien se quede sin dedos. O gana, según se mire.'] },
    { id: 'probable', n: '¿Quién es más probable?', de: '4 o más', q: 'A la de tres, todos señaláis a alguien.', r: ['Uno lee la carta en voz alta.', 'Contad hasta tres y señalad todos a la vez.', 'El más señalado puede defenderse. Le va a dar igual.'] },
    { id: 'prefieres', n: '¿Qué prefieres?', de: '2 o más', q: 'Dos opciones horribles. Hay que mojarse.', r: ['Uno lee las dos opciones.', 'A la de tres, arriba la mano por la primera o la segunda.', 'Quien se quede en minoría tiene que convencer al resto.'] },
  ];

  /* ---------- Partida ---------- */
  // J: la partida abierta. Los nombres de la mesa se guardan en S.mesa; lo demás dura lo que dura la app abierta
  let J = null, mesa = [], tic = 0, tocado = 0, luz = null, audio = null;
  const ATREVIDAS = ['Picantes (+18)', 'Raras y extremas'], CATEGORIAS = [...ATREVIDAS, ...Object.keys(PALABRAS).filter(c => !ATREVIDAS.includes(c))]; // las atrevidas, primero y ya marcadas
  const op = { impostores: 1, pista: true, cats: new Set(ATREVIDAS), nivel: 'extremo' };
  const boton = (a, t, c = '', x = '') => `<button class="boton ${c}" data-a="${a}" ${x}>${t}</button>`;
  const chip = (a, v, si, t) => `<button class="ficha-op" data-a="${a}" data-v="${esc(v)}" aria-pressed="${si}">${esc(t)}</button>`;
  const contador = (a, n, min, max, que) => `<div class="paso"><button data-a="${a}" data-v="-1" ${n <= min ? 'disabled' : ''} aria-label="Menos ${que}">−</button><span>${n}</span><button data-a="${a}" data-v="1" ${n >= max ? 'disabled' : ''} aria-label="Más ${que}">+</button></div>`;
  // cuerpo: lo que se lee; pie: los botones, siempre abajo y al alcance del pulgar
  function pon(cuerpo, pie, clase = '') {
    const m = MESA.find(x => x.id === J.id); d.dataset.j = J.id;
    d.innerHTML = `<div class="ju-cab"><b>${esc(m.n)}</b><button class="cerrar" aria-label="Salir del juego">✕</button></div><section class="ju ${clase}" tabindex="-1">${cuerpo}</section><div class="ju-pie">${pie}</div>`;
    d.querySelector('section').focus({ preventScroll: true });
  }
  function abrir(id) {
    J = { id, fase: 'reglas' }; mesa = [...S.mesa]; d.showModal(); reglas();
    // Que no se apague la pantalla a mitad de partida, donde el móvil sepa hacerlo
    const mia = J; navigator.wakeLock?.request('screen').then(l => { if (J === mia) luz = l; else l.release(); }).catch(() => {});
  }
  const reparte = (clave, mazo) => saca(`${clave}-${op.nivel}`, mazo[op.nivel]);
  function reglas(aviso = '', foco) {
    const m = MESA.find(x => x.id === J.id); J.fase = 'reglas'; let extra = '';
    if (J.id === 'impostor') {
      const max = Math.max(1, Math.min(3, Math.floor((mesa.length - 1) / 2))); op.impostores = Math.min(op.impostores, max);
      extra = `<h3>¿Quién juega?</h3><div class="ju-gente">${mesa.map((n, i) => `<button class="ficha-op" data-a="fuera" data-v="${i}" aria-label="Quitar a ${esc(n)}">${esc(n)} <em>✕</em></button>`).join('')}</div>
        <div class="ju-nuevo"><input id="ju-nombre" maxlength="14" placeholder="Nombre" autocomplete="off" autocorrect="off" enterkeyhint="done" aria-label="Nombre del jugador"><button class="boton" data-a="nuevo">Añadir</button></div><p class="ju-nota" role="status">${aviso}</p>
        <div class="ju-fila"><div><b>Impostores</b><small>${max > 1 ? `Hasta ${max}, siendo ${mesa.length}` : 'Con 5 o más puede haber dos'}</small></div>${contador('impostores', op.impostores, 1, max, 'impostores')}</div>
        <div class="ju-fila"><div><b>Pista para el impostor</b><small>Sabrá de qué categoría es la palabra</small></div>${chip('pista', '', op.pista, op.pista ? 'Sí' : 'No')}</div>
        <h3>Categorías</h3><div class="ju-gente">${CATEGORIAS.map(c => chip('cat', c, op.cats.has(c), c)).join('')}</div>`;
    }
    else if (J.id === 'draft') extra = ajustesDraft();
    else extra = `<h3>¿Cómo venís hoy?</h3><div class="ju-gente">${chip('nivel', 'extremo', op.nivel === 'extremo', 'Sin filtros (+18)')}${chip('nivel', 'suave', op.nivel === 'suave', 'Para todos')}</div>${op.nivel === 'extremo' ? '<p class="ju-nota">Picante, raro y sin vergüenza. Quien no quiera contestar, pasa y punto.</p>' : ''}`;
    const y = d.querySelector('.ju')?.scrollTop || 0, faltan = MINIMO_MESA - mesa.length;
    pon(`<div class="ju-dibujo">${DIBUJO[m.id]}</div><h2>${esc(m.n)}</h2>${m.idea ? `<p class="ju-idea">${esc(m.idea)}</p>` : ''}<ol>${m.r.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${extra}`,
      J.id === 'impostor' && faltan > 0 ? boton('empezar', `${faltan === 1 ? 'Falta' : 'Faltan'} ${pl(faltan, 'jugador', 'jugadores')}`, '', 'disabled') : boton('empezar', 'Empezar'), 'ju-reglas');
    d.querySelector('.ju').scrollTop = y;
    if (foco) $('#ju-nombre').focus({ preventScroll: true });
  }
  function nuevoJugador() {
    let n = $('#ju-nombre').value.trim().replace(/\s+/g, ' ').slice(0, 14);
    // Con prisa: pulsar Añadir sin escribir nada pone «Jugador 1», «Jugador 2»…
    const sinNombre = !n; for (let i = mesa.length + 1; !n || (sinNombre && mesa.includes(n)); i++) n = `Jugador ${i}`;
    if (mesa.length >= MAXIMO_MESA) return reglas(`Caben ${MAXIMO_MESA}. El resto, de público.`);
    if (mesa.some(x => llano(x) === llano(n))) { reglas(`Ya hay alguien que se llama ${esc(n)}. Ponle un mote.`, true); return; }
    mesa.push(n); anotarMesa(); reglas('', !sinNombre);
  }
  function anotarMesa() { S.mesa = [...mesa]; guardar(); }

  /* ---------- El impostor ---------- */
  function repartir() {
    const cat = azar([...op.cats]), malos = mezclar(mesa.map((_, i) => i)).slice(0, op.impostores);
    Object.assign(J, { cat, palabra: saca('imp-' + cat, PALABRAS[cat].split('|')), malos: new Set(malos), gente: [...mesa], vivos: mesa.map((_, i) => i), i: 0, pista: op.pista });
    // Empezar siendo impostor es muy difícil: si toca, se sortea otra vez (puede volver a tocar, para no dar pistas)
    J.primero = azar(J.vivos); if (J.malos.has(J.primero)) J.primero = azar(J.vivos);
    turnoDe();
  }
  function turnoDe() { J.fase = 'pasar'; pon(`<p class="grande">Pásale el móvil a</p><h2 class="ju-nombre">${esc(J.gente[J.i])}</h2><p>Que no mire nadie más. Ni de reojo.</p>`, boton('ver', 'Ver mi papel')); }
  // Las dos versiones se parecen a propósito: a un metro no se distingue quién es el impostor
  function papel() {
    J.fase = 'papel'; const malo = J.malos.has(J.i);
    pon(`<div class="ju-papel"><small>${malo ? 'Tu papel' : 'La palabra es'}</small><strong>${malo ? 'Eres el impostor' : esc(J.palabra)}</strong><p>${malo ? (J.pista ? `Pista: ${esc(J.cat)}` : 'Escucha y disimula') : esc(J.cat)}</p></div>`, boton('visto', J.i + 1 < J.gente.length ? 'Visto. Ocultar y pasar' : 'Visto. Ocultar'));
  }
  const quien = () => J.malos.size > 1 ? `Hay ${J.malos.size} impostores en la mesa.` : 'Hay un impostor en la mesa.';
  function hablar(m = '') { J.fase = 'hablar'; pon(`${m ? `<p class="grande">${m}</p>` : `<p class="grande">${quien()}</p>`}<p>Empieza</p><h2 class="ju-nombre">${esc(J.gente[J.primero])}</h2><p>Una palabra cada uno, por turnos. Dad un par de vueltas y, cuando haya sospechas, votad.</p>`, boton('votar', 'Votar') + boton('mirar', 'He olvidado mi palabra', 'liso')); }
  function votar() { J.fase = 'votar'; pon(`<h2>¿Quién disimula?</h2><p>A la de tres, señalad todos a la vez. Luego toca al más señalado.</p><div class="ju-votos">${J.vivos.map(i => `<button data-a="echar" data-v="${i}">${esc(J.gente[i])}</button>`).join('')}</div>`, boton('empate', 'Empate, otra vuelta', 'liso')); }
  function olvido() { J.fase = 'olvido'; pon('<h2>¿Quién se ha olvidado?</h2><p>Que coja el móvil y toque su nombre sin que nadie mire.</p><div class="ju-votos">' + J.gente.map((n, i) => `<button data-a="recordar" data-v="${i}">${esc(n)}</button>`).join('') + '</div>', boton('volver', 'Volver', 'liso')); }
  function echar(i) {
    J.vivos = J.vivos.filter(x => x !== i); J.fuera = i; const malos = J.vivos.filter(x => J.malos.has(x)).length, n = esc(J.gente[i]);
    if (J.malos.has(i)) {
      if (malos) { sigue(`${n} era impostor. ${malos === 1 ? 'Queda otro' : `Quedan ${malos}`}.`); return; }
      J.fase = 'bala'; pon(`<p class="grande">¡Pillado!</p><h2 class="ju-nombre">${n}</h2><p>Era ${J.malos.size > 1 ? 'el último impostor' : 'el impostor'}. Le queda una bala: si adivina la palabra, gana.</p>`, boton('bala', 'La ha adivinado', 'liso', 'data-v="1"') + boton('bala', 'Ni de lejos', '', 'data-v=""')); return;
    }
    if (malos * 2 >= J.vivos.length) final(false, `${n} no había hecho nada.`); else sigue(`${n} era inocente. Qué vergüenza.`);
  }
  function sigue(m) { J.primero = azar(J.vivos); hablar(m); }
  function final(ganaMesa, m) {
    J.fase = 'final'; const l = [...J.malos].map(i => esc(J.gente[i])), quienes = l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0];
    pon(`<p>${m}</p><h2>${ganaMesa ? 'Gana la mesa' : l.length > 1 ? 'Ganan los impostores' : 'Gana el impostor'}</h2><div class="ju-papel"><small>La palabra era</small><strong>${esc(J.palabra)}</strong><p>${l.length > 1 ? 'Impostores' : 'Impostor'}: ${quienes}</p></div>`, boton('empezar', 'Otra partida') + boton('ajustes', 'Cambiar jugadores', 'liso'));
  }

  /* ---------- La bomba ---------- */
  function sonar(tipo) {
    if (!audio) return;
    try {
      const t = audio.currentTime, g = audio.createGain(); g.connect(audio.destination);
      if (tipo === 'bum') {
        const n = audio.sampleRate, b = audio.createBuffer(1, n, n), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
        const s = audio.createBufferSource(), f = audio.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; s.buffer = b; s.connect(f); f.connect(g); g.gain.value = 1; s.start(t); return;
      }
      const o = audio.createOscillator(); o.type = 'square'; o.frequency.value = tipo === 'fin' ? 330 : 1100; o.connect(g); const largo = tipo === 'fin' ? .5 : .04;
      g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + largo); o.start(t); o.stop(t + largo);
    } catch { /* sin sonido se juega igual */ }
  }
  // iOS solo deja sonar lo que nace de un toque
  function despertarAudio() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume().catch(() => {}); } catch { audio = null; } }
  function tema() { J.fase = 'tema'; J.tema = reparte('bomba', TEMAS); pon(`<p class="grande">El tema es</p><h2>${esc(J.tema)}</h2><p>Enciéndela cuando estéis listos. Empieza quien tiene el móvil.</p>`, boton('mecha', 'Encender la mecha') + boton('tema', 'Otro tema', 'liso')); }
  function mecha() {
    J.fase = 'mecha'; J.dura = 15e3 + Math.random() * 40e3; J.fin = Date.now() + J.dura; despertarAudio();
    pon(`<h2>${esc(J.tema)}</h2><div class="ju-bomba">${DIBUJO.bomba}</div><p class="grande">Di una y pásala</p>`, ''); latir();
  }
  function latir() {
    if (J?.fase !== 'mecha') return; const q = J.fin - Date.now(); if (q <= 0) return estallar();
    sonar('tic'); tic = setTimeout(latir, Math.min(q, 280 + 620 * q / J.dura));
  }
  function estallar() { J.fase = 'bum'; tocado = Date.now() + 500; sonar('bum'); navigator.vibrate?.(600); pon(`<h2 class="ju-bum">¡Bum!</h2><p class="grande">Le ha tocado a quien tiene el móvil. Su prenda:</p><div class="ju-papel"><strong class="frase">${esc(reparte('prenda', PRENDAS))}</strong></div>`, boton('tema', 'Otra bomba'), 'ju-estalla'); }

  /* ---------- Prohibido decirlo ---------- */
  const EQUIPOS = ['Rubias', 'Tostadas'];
  const marcador = () => `<div class="ju-marcador">${EQUIPOS.map((e, i) => `<div class="${J.fase === 'equipo' && J.turno % 2 === i ? 'si' : ''}"><small>${e}</small><strong>${J.puntos[i]}</strong></div>`).join('')}</div>`;
  function equipo() { J.fase = 'equipo'; pon(`${marcador()}<p>Turno ${Math.floor(J.turno / 2) + 1} de ${TURNOS}. Jugáis</p><h2>Las ${EQUIPOS[J.turno % 2].toLowerCase()}</h2><p>Que coja el móvil quien vaya a explicar. Un rival se pone a su lado a vigilar.</p>`, boton('crono', `Empezar los ${TURNO} segundos`)); }
  function crono() { despertarAudio(); J.fase = 'crono'; J.antes = J.puntos[J.turno % 2]; J.fin = Date.now() + TURNO * 1e3; carta(); correr(); }
  function carta() {
    const c = J.carta = reparte('prohibido', PROHIBIDAS);
    pon(`<div class="ju-tiempo"><strong id="ju-seg"></strong><span>${J.puntos[J.turno % 2]} puntos</span></div><div class="ju-papel"><strong>${esc(c.p)}</strong><ul>${c.no.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`, `<div class="ju-tres">${boton('jugada', 'Ha dicho una', 'liso', 'data-v="-1"')}${boton('jugada', 'Paso', 'liso', 'data-v="0"')}</div>${boton('jugada', '¡Acertada!', '', 'data-v="1"')}`); segundos();
  }
  function segundos() { const s = Math.max(0, Math.ceil((J.fin - Date.now()) / 1e3)), e = $('#ju-seg'); if (e) { e.textContent = s; e.classList.toggle('poco', s <= 10); } return s; }
  function correr() {
    if (J?.fase !== 'crono') return; const s = segundos();
    if (s <= 0) { sonar('fin'); navigator.vibrate?.(300); tocado = Date.now() + 500; finTurno(); return; }
    if (s <= 5 && s !== J.s) sonar('tic'); J.s = s; tic = setTimeout(correr, 200);
  }
  function finTurno() {
    const i = J.turno % 2, h = J.puntos[i] - J.antes, ultima = esc(J.carta.p); J.turno++; J.fase = 'fin';
    if (J.turno < TURNOS * 2) { pon(`<p class="grande">¡Tiempo!</p><h2>${pl(h, 'punto', 'puntos')}</h2><p>${h > 4 ? 'Qué barbaridad. Os entendéis sin hablar.' : h > 0 ? 'Bien. Se puede mejorar.' : 'Hoy no es vuestro día.'} La última era «${ultima}».</p>${marcador()}`, boton('equipo', 'Pasar el móvil al otro equipo')); return; }
    const [a, b] = J.puntos; pon(`<p class="grande">Se acabó</p><h2>${a === b ? 'Empate. Que decida el camarero' : `Ganan las ${EQUIPOS[+(b > a)].toLowerCase()}`}</h2>${marcador()}`, boton('empezar', 'La revancha'));
  }

  /* ---------- Los de cartas: se lee, se pasa y se puede volver atrás ---------- */
  const CARTAS = {
    nunca: () => `<p class="grande">Yo nunca</p><h2 class="ju-carta">${esc(reparte('nunca', NUNCA))}</h2>`,
    probable: () => `<p class="grande">¿Quién es más probable</p><h2 class="ju-carta">${esc(reparte('probable', PROBABLE))}</h2>`,
    prefieres: () => { const [a, b] = reparte('prefieres', PREFIERES); return `<div class="ju-dos"><div><h2>${esc(a)}</h2></div><span>o</span><div><h2>${esc(b)}</h2></div></div>`; },
  };
  function siguiente(n) {
    J.fase = 'carta'; J.i = Math.max(0, J.i + n); if (J.i >= J.vistas.length) J.vistas.push(CARTAS[J.id]());
    pon(J.vistas[J.i], `<div class="ju-dosb">${boton('carta', 'Atrás', 'liso', `data-v="-1" ${J.i ? '' : 'disabled'}`)}${boton('carta', 'Siguiente', '', 'data-v="1"')}</div>`, 'ju-' + J.id);
  }

  /* ---------- El draft: dos o tres personas, el mismo dinero y lotes que se van descubriendo ---------- */
  // Los lotes están en lotes.js. Regla de la reserva: siempre queda 1 € por hueco, así nadie se queda sin poder completar su mezcla
  const SOBRAN = 4, SORPRESA = 'Sorpresa', REVUELTO = 'Todo mezclado';
  const dr = { nombres: null, cuantos: 2, dinero: 20, huecos: 5, tema: SORPRESA, frente: true };
  const temasLibres = () => LOTES.filter(t => !t.fuerte || op.nivel === 'extremo');
  const huecos = i => dr.huecos - J.p[i].mix.length, tope = i => huecos(i) ? J.p[i].din - huecos(i) + 1 : 0;
  const faltan = () => J.p.reduce((s, p, i) => s + huecos(i), 0), forzoso = () => J.lotes.length - J.k <= faltan(); // ya no se puede descartar ninguno
  const euros = n => `${n}\u00a0€`;
  function ajustesDraft() {
    dr.nombres ||= [0, 1, 2].map(i => mesa[i] || '');
    return `<div class="ju-fila"><b>¿Cuántos pujáis?</b><div class="dr-ops">${[2, 3].map(n => chip('pujan', n, dr.cuantos === n, n)).join('')}</div></div><div class="dr-nombres">${dr.nombres.slice(0, dr.cuantos).map((n, i) => `<input id="dr-${i}" maxlength="12" value="${esc(n)}" placeholder="Jugador ${i + 1}" autocomplete="off" autocorrect="off" enterkeyhint="done" aria-label="Nombre del jugador ${i + 1}">`).join('')}</div>
      <div class="ju-fila"><b>Dinero</b><div class="dr-ops">${[10, 20, 50, 100].map(n => chip('dinero', n, dr.dinero === n, euros(n))).join('')}</div></div>
      <div class="ju-fila"><div><b>Lotes para cada uno</b><small>Gana la mejor mezcla</small></div>${contador('huecos', dr.huecos, 3, 6, 'lotes')}</div>
      <div class="ju-fila"><b>Sentados</b><div class="dr-ops">${chip('frente', '1', dr.frente, 'Enfrente')}${chip('frente', '', !dr.frente, 'Al lado')}</div></div>
      <h3>Tema</h3><div class="ju-gente">${[SORPRESA, REVUELTO, ...LOTES.map(t => t.n)].map(t => chip('temad', t, dr.tema === t, t)).join('')}</div>`;
  }
  function apuntarNombres() { if (dr.nombres && $('#dr-0')) dr.nombres = dr.nombres.map((n, i) => { const e = $(`#dr-${i}`); return e ? e.value.trim().replace(/\s+/g, ' ').slice(0, 12) : n; }); }
  function abrirDraft() {
    const n = []; dr.nombres.slice(0, dr.cuantos).forEach((x, i) => { x ||= `Jugador ${i + 1}`; const base = x.slice(0, 10); for (let k = 2; n.some(y => llano(y) === llano(x)); k++) x = `${base} ${k}`; n.push(x); });
    const cuantos = dr.huecos * n.length + SOBRAN, tema = dr.tema === SORPRESA ? saca('draft-tema-' + op.nivel, temasLibres()) : LOTES.find(t => t.n === dr.tema);
    const mazo = tema ? tema.t : temasLibres().flatMap(t => t.t), lotes = new Set(); while (lotes.size < cuantos) lotes.add(saca('draft-' + (tema?.n || op.nivel), mazo));
    Object.assign(J, { p: n.map(x => ({ n: x, din: dr.dinero, mix: [] })), lotes: [...lotes], k: 0, q: tema?.q || 'La mejor mezcla de todo un poco' });
    despertarAudio(); J.fase = 'draft'; pon(`<p class="grande">Hoy se subasta</p><h2>${esc(J.q)}</h2><p>${euros(dr.dinero)} y ${dr.huecos} huecos cada uno. Saldrán ${cuantos} lotes, de uno en uno y sin avisar.</p>`, boton('lote', 'Que salga el primero'));
  }
  function lote() {
    clearTimeout(tic); if (!faltan()) return veredicto();
    const l = J.lotes[J.k], quedan = J.p.map((p, i) => i).filter(huecos), solo = quedan.length === 1 ? quedan[0] : -1;
    if (solo >= 0) { // los demás ya han completado: se lo queda por 1 € o lo deja pasar, mientras sobren
      J.fase = 'solo'; pon(`<p>${J.p.length > 2 ? 'Los demás ya han' : `${esc(J.p[1 - solo].n)} ya ha`} terminado. Decide ${esc(J.p[solo].n)}</p><div class="dr-emoji">${l.e}</div><h2>${esc(l.n)}</h2><p>${forzoso() ? 'Ya no sobran lotes: te toca este.' : `Puedes dejar pasar ${pl(J.lotes.length - J.k - huecos(solo), 'lote', 'lotes')} más.`}</p>`,
        boton('quedar', `Me lo llevo por ${euros(1)}`, '', `data-v="${solo}"`) + (forzoso() ? '' : boton('soltar', 'Que pase', 'liso'))); return;
    }
    Object.assign(J, { fase: 'puja', precio: 0, lider: -1, pasa: J.p.map((p, i) => !huecos(i)), ult: 0 });
    const lado = i => `<div class="dr-lado${huecos(i) ? '' : ' lleno'}" data-l="${i}"><div class="dr-quien"><b>${esc(J.p[i].n)}</b><span>${euros(J.p[i].din)} · ${J.p[i].mix.length} de ${dr.huecos}</span></div><h2>${esc(l.n)}</h2><p></p><div class="dr-bot"><button data-puja="${i}" data-n="1"></button><button data-puja="${i}" data-n="${dr.dinero > 50 ? 10 : dr.dinero > 20 ? 5 : 3}"></button><button data-pasa="${i}">Paso</button></div></div>`;
    const tres = J.p.length > 2; // con tres, el nombre del lote va en el centro y cada lado ocupa menos
    pon(`${lado(J.p.length - 1)}<div class="dr-centro"><div class="dr-emoji">${l.e}</div><div>${tres ? `<h2>${esc(l.n)}</h2>` : ''}<strong></strong></div></div>${lado(0)}${tres ? lado(1) : ''}`, '', 'dr-puja' + (tres ? ' tres' : '') + (dr.frente ? ' enfrente' : '')); refrescar();
  }
  // Quién puede quitarle aún el lote a quien va ganando
  const rivales = () => J.p.map((p, i) => i).filter(i => i !== J.lider && !J.pasa[i] && tope(i) > J.precio);
  // Durante la puja no se rehace la pantalla: solo cambian textos y botones, para no perder ningún toque
  function refrescar() {
    $('#juego .dr-centro strong').textContent = J.lider < 0 ? '¿Quién abre?' : euros(J.precio);
    const vivos = rivales(), si = vivos.length > 1 ? 'los demás pasan' : `${J.p[vivos[0]]?.n} pasa`;
    for (const i of J.p.keys()) {
      const l = $(`#juego [data-l="${i}"]`), manda = J.lider === i; l.classList.toggle('manda', manda);
      l.querySelector('p').textContent = manda ? `Es tuyo por ${euros(J.precio)}${vivos.length ? ` si ${si}` : ''}` : !huecos(i) ? 'Ya tienes todos tus lotes' : J.pasa[i] ? 'Has pasado' : J.lider < 0 ? `Puedes llegar a ${euros(tope(i))}` : tope(i) <= J.precio ? 'No te llega: guarda 1 € por hueco' : `Lo tiene ${J.p[J.lider].n}`;
      l.querySelectorAll('[data-puja]').forEach(b => { const v = J.precio + +b.dataset.n; b.textContent = euros(v); b.setAttribute('aria-label', `Pujar ${v} euros`); b.disabled = manda || J.pasa[i] || v > tope(i); });
      l.querySelector('[data-pasa]').disabled = manda || J.pasa[i];
    }
  }
  // Sin reloj: el lote se cierra cuando los demás pasan, o solo si a nadie le llega para subir
  function pujar(i, n) {
    const v = J.precio + n, ahora = Date.now(); if (J.lider === i || J.pasa[i] || v > tope(i)) return;
    if (ahora - J.ult < 250) return; // el precio acaba de cambiar bajo el dedo: ese toque no vale
    Object.assign(J, { precio: v, lider: i, ult: ahora }); sonar('tic');
    refrescar(); if (!rivales().length) tic = setTimeout(adjudicar, 900); // nadie más puede subir
  }
  function pasar(i) { if (J.lider === i || J.pasa[i]) return; J.pasa[i] = true; if (J.lider >= 0 ? !rivales().length : J.pasa.every(Boolean)) adjudicar(); else refrescar(); }
  function adjudicar() {
    if (J?.fase !== 'puja') return;
    const l = J.lotes[J.k]; let i = J.lider, m;
    if (i < 0 && forzoso()) { i = J.p.reduce((a, p, b) => huecos(b) > huecos(a) || huecos(b) === huecos(a) && p.din > J.p[a].din ? b : a, 0); m = `Nadie lo quería y ya no sobran lotes. Regalo para ${esc(J.p[i].n)}.`; }
    if (i >= 0) { meter(i, J.precio); m ||= `Para ${esc(J.p[i].n)} por ${euros(J.precio)}`; }
    J.k++; J.fase = 'vendido'; tocado = Date.now() + 600; sonar('fin'); navigator.vibrate?.(120);
    pon(`<p class="grande">${i < 0 ? 'Desierto' : '¡Adjudicado!'}</p><div class="dr-emoji">${l.e}</div><h2>${esc(l.n)}</h2><p>${m || 'Nadie lo ha querido. A la basura.'}</p>${mezclas()}`, boton('lote', faltan() ? 'Siguiente lote' : 'Ver las mezclas'));
  }
  function meter(i, precio) { J.p[i].din -= precio; J.p[i].mix.push({ ...J.lotes[J.k], pagado: precio }); }
  const mezclas = () => `<div class="dr-mini${J.p.length > 2 ? ' tres' : ''}">${J.p.map(p => `<div><b>${esc(p.n)}</b><small>${euros(p.din)}</small><span>${p.mix.map(x => x.e).join('')}${'<i></i>'.repeat(dr.huecos - p.mix.length)}</span></div>`).join('')}</div>`;
  const listas = () => `<div class="dr-mix${J.p.length > 2 ? ' tres' : ''}">${J.p.map(p => `<div><b>${esc(p.n)}</b><ul>${p.mix.map(x => `<li><em>${x.e}</em><span>${esc(x.n)}</span><small>${euros(x.pagado)}</small></li>`).join('')}</ul></div>`).join('')}</div>`;
  function veredicto() { J.fase = 'veredicto'; pon(`<p class="grande">${esc(J.q)}</p><h2>¿Quién gana?</h2>${listas()}<p>Defended vuestra mezcla y que vote la mesa. Si estáis solos, que decida el camarero.</p>`, `<div class="ju-tres dr-gana">${J.p.map((p, i) => boton('gana', esc(p.n), '', `data-v="${i}"`)).join('')}</div>${boton('camarero', 'Que decida el camarero', 'liso')}`, 'dr-fin'); }
  function ganador(i, m) { J.fase = 'final'; pon(`<p class="grande">${m}</p><h2>${i < 0 ? 'Empate técnico' : `Gana ${esc(J.p[i].n)}`}</h2>${listas()}`, boton('empezar', 'Otra subasta') + boton('ajustes', 'Cambiar tema', 'liso'), 'dr-fin'); }
  function camarero() {
    const puntos = J.p.map(p => p.mix.reduce((s, x) => s + x.p, 0)), orden = [...puntos].sort((a, b) => b - a), [a, b] = orden, arriba = J.p.filter((p, i) => puntos[i] === a);
    if (a === b) return ganador(-1, `El camarero pone ${a} puntos a ${arriba.length === J.p.length ? 'todos' : arriba.map(p => esc(p.n)).join(' y a ')}.`);
    ganador(puntos.indexOf(a), `El camarero lo tiene ${a - b > 5 ? 'clarísimo' : 'difícil, pero decide'}: ${orden.join(' a ')}.`);
  }
  // Se puja al apoyar el dedo, no al levantarlo: con varias personas tocando a la vez, el iPhone no manda los clics
  const tocaPuja = b => { if (J?.fase !== 'puja' || !b || b.disabled) return; if (b.dataset.puja) pujar(+b.dataset.puja, +b.dataset.n); else pasar(+b.dataset.pasa); };
  d.addEventListener('pointerdown', e => tocaPuja(e.target.closest('[data-puja],[data-pasa]')));
  d.addEventListener('click', e => { if (e.detail === 0) tocaPuja(e.target.closest('[data-puja],[data-pasa]')); }); // teclado y lector de pantalla

  /* ---------- Toques ---------- */
  const HACER = {
    empezar() { if (J.id === 'draft') abrirDraft(); else if (J.id === 'impostor') { if (mesa.length >= MINIMO_MESA) repartir(); } else if (J.id === 'bomba') tema(); else if (J.id === 'prohibido') { J.turno = 0; J.puntos = [0, 0]; equipo(); } else { J.vistas = []; J.i = -1; siguiente(1); } },
    nuevo: nuevoJugador, ajustes: () => reglas(),
    fuera(v) { mesa.splice(+v, 1); anotarMesa(); reglas(); },
    impostores(v) { op.impostores = Math.max(1, op.impostores + +v); reglas(); },
    pista() { op.pista = !op.pista; reglas(); },
    cat(v) { if (!op.cats.delete(v)) op.cats.add(v); else if (!op.cats.size) op.cats.add(v); reglas(); },
    nivel(v) { op.nivel = v; reglas(); },
    pujan(v) { dr.cuantos = +v; reglas(); }, dinero(v) { dr.dinero = +v; reglas(); }, huecos(v) { dr.huecos = Math.min(6, Math.max(3, dr.huecos + +v)); reglas(); }, frente(v) { dr.frente = !!v; reglas(); }, temad(v) { dr.tema = v; reglas(); },
    lote, gana: v => ganador(+v, 'La mesa ha hablado.'), camarero, soltar() { J.k++; lote(); },
    quedar(v) { meter(+v, 1); J.k++; lote(); },
    ver: papel,
    visto() { if (J.recuerda) { J.recuerda = false; hablar(); return; } J.i++; if (J.i < J.gente.length) turnoDe(); else hablar(); },
    votar, mirar: olvido, volver: () => hablar(), empate: () => hablar('Nadie sale. Otra vuelta.'),
    recordar(v) { J.i = +v; J.recuerda = true; papel(); },
    echar: v => echar(+v), bala: v => final(!v, v ? 'Con un pie fuera y la ha clavado.' : J.pista ? 'Ni con pista.' : 'Ni se ha acercado.'),
    tema, mecha, equipo, crono,
    jugada(v) { if (Date.now() >= J.fin) return; J.puntos[J.turno % 2] = Math.max(0, J.puntos[J.turno % 2] + +v); carta(); },
    carta: v => siguiente(+v),
  };
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || !J || b.disabled) return;
    // Un doble toque sin querer no puede saltarse un papel ni una carta. En los ajustes no hace falta esperar
    const ahora = Date.now(); if (J.fase !== 'reglas' && ahora < tocado) return; tocado = ahora + 350;
    apuntarNombres(); HACER[b.dataset.a](b.dataset.v);
  });
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && /^dr-/.test(e.target.id)) e.target.blur(); if (e.key === 'Enter' && e.target.id === 'ju-nombre') { e.preventDefault(); if (e.target.value.trim()) nuevoJugador(); else e.target.blur(); } });
  d.addEventListener('close', () => { apuntarNombres(); J = null; clearTimeout(tic); d.innerHTML = ''; audio?.suspend().catch(() => {}); luz?.release().catch(() => {}); luz = null; });
  $('#juegos').addEventListener('click', e => { const b = e.target.closest('[data-juego]'); if (b) abrir(b.dataset.juego); });

  return () => {
    $('#juegos').innerHTML = `<div class="cab"><h2>Juegos</h2></div><p class="ju-intro">Para la mesa del bar, con un solo móvil. Aquí se pierde la dignidad, pero no se bebe por perder.</p>
      <div class="ju-lista">${MESA.map(m => `<button data-juego="${m.id}" data-j="${m.id}">${DIBUJO[m.id]}<b>${m.n}</b><span>${m.q}</span><small>${m.de}</small></button>`).join('')}</div>`;
  };
})();
