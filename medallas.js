'use strict';
/* ---------- Medallas: premian variedad, costumbres y descanso, nunca beber más en un día ---------- */
// Son de cada año. Muchas dan un accesorio para el personaje, que ya no se pierde (premios.js, por el id de la medalla).
// Para añadir otra: una línea en medallas(): id, emoji, nombre, qué hay que hacer, color y si está. Con [van, hacen falta] enseña la cuenta.
const SECCIONES = [['cerveza', '🍺', 'Cervezas'], ['vino', '🍷', 'Vinos y tintos'], ['cubata', '🥃', 'Cubatas'], ['coctel', '🍹', 'Cócteles'], ['chupito', '🧪', 'Chupitos'], ['calma', '💧', 'Con cabeza'], ['momento', '🎉', 'Momentos']];
function rachaDe(a) {
  const dias = new Set([...S.tragos.map(x => isoDe(diaDe(x.t))), ...S.agua.map(x => isoDe(diaDe(x))), ...S.limpios].filter(d => +d.slice(0, 4) === a));
  let mejor = 0, va = 0, antes = 0;
  for (const d of [...dias].sort()) { const t = Date.parse(d); va = t - antes === DIA ? va + 1 : 1; antes = t; mejor = Math.max(mejor, va); }
  return mejor;
}
// De viernes a domingo sin alcohol, y ya acabado
function findeSeco({ total, mojados, ini, fin }) {
  if (!total) return false;
  const m = new Set(mojados), mas = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
  for (let t = ini; mas(t, 2) <= fin; t = mas(t, 1)) if (new Date(t).getDay() === 5 && ![0, 1, 2].some(n => m.has(mas(t, n)))) return true;
  return false;
}
function medallas(a) {
  const t = delAnio(a), ds = new Set(t.map(x => x.d)), l = [...ds].map(bebida), s = secos(a), hoy = Date.now(), r = ranking(t);
  const f = fn => t.some(x => fn(new Date(x.t), bebida(x.d), x)), dia = (m, ...d) => t.some(x => { const q = new Date(diaDe(x.t)); return q.getMonth() === m && d.includes(q.getDate()); });
  const cuantas = fn => l.filter(fn).length, cerveza = fn => cuantas(d => d.k === 'cerveza' && !d.propia && fn(d)), de = (...o) => cerveza(d => o.includes(d.o)), con = (...ids) => ids.filter(i => ds.has(i)).length;
  const casa = o => cuantas(d => d.k === 'cubata' && !d.coctel && d.o === o), coctel = cuantas(d => d.coctel && !d.sin), chupito = new Set(t.filter(x => tipoDe(x) === 'chupito').map(x => x.d)).size;
  const zonas = new Set(l.filter(d => d.k === 'cerveza' && ESPANA.test(d.o) && d.o !== 'España').map(d => d.o)).size;
  const paises = new Set(l.filter(d => d.k === 'cerveza' && !d.propia && !ESPANA.test(d.o) && !/Mercadona|Lidl|Vete|súper|bar/.test(d.o)).map(d => d.o)).size;
  const sin = t.filter(x => { const d = bebida(x.d); return d.sin && d.k === 'cerveza'; }).length, agua = S.agua.filter(x => anioDe(x) === a).length, lugares = sitios(t).length;
  const meses = new Set(t.map(x => new Date(x.t).getMonth())).size, tiempos = new Set(t.map(x => estacionDe(new Date(x.t)))).size, clases = new Set(t.map(x => { const d = bebida(x.d), k = tipoDe(x); return k === 'cubata' && d.coctel ? 'coctel' : k; })).size;
  const refrescos = new Set(t.filter(x => x.m && conMezcla(bebida(x.d), x)).map(x => x.m)).size, familias = ['Ron', 'Ginebra', 'Whisky', 'Vodka'].filter(casa).length;
  const eneroSeco = hoy >= new Date(a, 1, 1).getTime() && Math.min(S.desde, ...S.tragos.map(x => x.t)) < new Date(a, 0, 8).getTime() && !t.some(x => new Date(x.t).getMonth() === 0 && moja(x));
  const enTinto = d => /^tinto-/.test(d.id);
  const grupos = {
    cerveza: [
      ['guinness', '🍀', 'La suerte del irlandés', 'Probar una Guinness', '#0F6B3C', ds.has('guinness')],
      ['patricio', '☘️', 'Irlandés por un día', 'Una cerveza negra el 17 de marzo', '#0F6B3C', f((d, x) => x.tono === 'n' && d.getMonth() === 2 && d.getDate() === 17)],
      ['vuelta', '🚲', 'La vuelta a España', 'Cervezas de sitios', '#E07A1F', [zonas, 8]],
      ['guiri', '🧳', 'La vuelta al mundo', 'Cervezas de países', '#16407E', [paises, 6]],
      ['madrid', '🐈', 'Gato, gato', 'Cervezas de Madrid', '#C8102E', [de('Madrid'), 4]],
      ['barna', '🥖', 'Con pan y tomate', 'Cervezas de Barcelona', '#C99A2E', [de('Barcelona'), 4]],
      ['galicia', '🐚', 'Camino de Santiago', 'Cervezas gallegas', '#1C5FAF', [de('Galicia', 'Ourense'), 3]],
      ['andalucia', '💃', 'Qué arte', 'Cervezas andaluzas', '#0E6B45', [de('Granada', 'Sevilla', 'Málaga', 'Jaén'), 4]],
      ['norte', '🌧️', 'Aúpa el norte', 'Una Keler, una Oro o una La Salve', '#16407E', de('San Sebastián', 'Bilbao') > 0],
      ['zaragoza', '🌬️', 'Con cierzo y sin prisa', 'Una cerveza de Zaragoza', '#E3A11C', de('Zaragoza') > 0],
      ['islas', '🏝️', 'Aislado, dichoso', 'Una cerveza canaria o balear', '#28A0A8', de('Gran Canaria', 'Tenerife', 'Mallorca', 'Ibiza') > 0],
      ['alemania', '🥨', 'Oktoberfest en casa', 'Cervezas alemanas', '#1E5AA8', [de('Alemania'), 3]],
      ['belgica', '🍟', 'Misa de abadía', 'Cervezas belgas', '#7C1E22', [de('Bélgica'), 3]],
      ['mexico', '🌵', 'Ándale, ándale', 'Una cerveza mexicana', '#0B7A3B', de('México') > 0],
      ['japon', '🎎', 'Kampai', 'Una cerveza japonesa', '#C8102E', de('Japón') > 0],
      ['chequia', '🏰', 'Bohemia y rubia', 'Una cerveza checa', '#0C6B3E', de('Chequia') > 0],
      ['portugal', '🐓', 'Buenos vecinos', 'Una Super Bock o una Sagres', '#A91E22', de('Portugal') > 0],
      ['italia', '🛵', 'Ciao, bella', 'Una cerveza italiana', '#1F4B8F', de('Italia') > 0],
      ['negras', '🦇', 'El lado oscuro', 'Cervezas negras', '#2A1713', [cerveza(d => d.tono === 'n'), 3]],
      ['trigo', '🌾', 'Entre trigales', 'Cervezas de trigo', '#C99A2E', [cerveza(d => d.tono === 'w'), 3]],
      ['tostadas', '🍞', 'En su punto de tostado', 'Cervezas tostadas', '#8E4A1C', [cerveza(d => d.tono === 't'), 5]],
      ['lupulo', '🌿', 'Amargo, pero feliz', 'Una cerveza con mucho lúpulo', '#2C8A4A', cerveza(d => d.e === 'lupulo') > 0],
      ['artesana', '🧔', 'Barba de cervecero', 'Una artesana de las raras', '#F06C4F', ds.has('otra-artesana')],
      ['clara', '🍋', 'Más limón que cerveza', 'Una clara o una radler', '#C99A2E', con('clara-limon', 'clara-casera', 'mahou-radler', 'damm-lemon', 'amstel-radler') > 0],
      ['grifo', '🚰', 'De lo que haya', 'Una caña sin preguntar la marca', '#E07A1F', ds.has('otra-grifo')],
      ['envases', '📏', 'De todas las tallas', 'Tamaños distintos de cerveza', '#5B3A8C', [new Set(t.filter(x => bebida(x.d).k === 'cerveza').map(x => x.f)).size, 5]],
      ['maestro', '🎓', 'Maestro cervecero', 'Cervezas distintas', '#6B4A2B', [cerveza(() => true), 20]],
    ],
    vino: [
      ['vino', '🍇', 'Con cuerpo', 'Una copa de vino', '#7A1230', con('vino-tinto', 'vino-blanco', 'vino-rosado') > 0],
      ['tresvinos', '🍷', 'Los tres colores', 'Tinto, blanco y rosado', '#7A1230', [con('vino-tinto', 'vino-blanco', 'vino-rosado'), 3]],
      ['burbujas', '🥂', 'Chinchín', 'Brindar con cava o champán', '#C99A2E', con('cava', 'champan') > 0],
      ['corcho', '🍾', 'Ojo con el corcho', 'Cava y también champán', '#B8860B', [con('cava', 'champan'), 2]],
      ['jerez', '🐎', 'Ole tú', 'Una manzanilla o un fino', '#C2581B', ds.has('manzanilla')],
      ['rebujito', '🎠', 'De caseta en caseta', 'Un rebujito', '#2C8A4A', ds.has('rebujito')],
      ['sangria', '🍊', 'Con tropezones', 'Una sangría', '#B01B36', ds.has('sangria')],
      ['kalimotxo', '🎸', 'Fiestas del pueblo', 'Un kalimotxo', '#4A1020', ds.has('calimocho')],
      ['verano', '☀️', 'Ha llegado el verano', 'Un tinto de verano entre junio y septiembre', '#A3183A', f((d, x) => enTinto(x) && d.getMonth() > 4 && d.getMonth() < 9)],
      ['invierno', '⛄', 'Negacionista del frío', 'Un tinto de verano en pleno invierno', '#3E8FB5', f((d, x) => enTinto(x) && (d.getMonth() < 2 || d.getMonth() === 11))],
      ['debate', '⚖️', 'El gran debate', 'Tinto con limón y también con Casera', '#B32148', [con('tinto-verano', 'tinto-casera'), 2]],
      ['vermut', '🫒', 'La hora del vermut', 'Un vermut entre las 12 y las 4', '#7E2416', f((d, x) => /^vermut-/.test(x.id) && d.getHours() >= 12 && d.getHours() < 16)],
      ['vermuts', '🎭', 'Ni rojo ni blanco', 'Los dos vermuts', '#7E2416', [con('vermut-rojo', 'vermut-blanco'), 2]],
      ['sidra', '🍏', 'Escanciar sin mojarse', 'Una sidra', '#7E9B3A', ds.has('sidra')],
      ['pacharan', '🫐', 'La sobremesa se alarga', 'Un pacharán', '#A3202C', ds.has('pacharan')],
      ['vendimia', '🧺', 'Vendimia', 'Un vino en septiembre', '#5B3A8C', f((d, x) => /^vino-/.test(x.id) && d.getMonth() === 8)],
      ['sumiller', '👃', 'Notas de madera', 'Vinos, tintos y demás distintos', '#6B1D3A', [cuantas(d => d.k === 'otra' && !d.propia), 10]],
    ],
    cubata: [
      ['copazo', '🧊', 'Ponme una copa', 'Un cubata', '#1D74C4', f((d, x, q) => tipoDe(q) === 'cubata' && !x.coctel)],
      ['ron', '🏴‍☠️', 'Pirata de agua dulce', 'Rones distintos', '#7A3512', [casa('Ron'), 3]],
      ['ginebra', '🧐', 'Muy inglés todo', 'Ginebras distintas', '#17406B', [casa('Ginebra'), 3]],
      ['whisky', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 'Con falda y a lo loco', 'Whiskies distintos', '#A5561A', [casa('Whisky'), 3]],
      ['vodka', '🐻', 'Frío siberiano', 'Vodkas distintos', '#1D4FA0', [casa('Vodka'), 3]],
      ['jager', '🦌', 'La berrea', 'Un Jägermeister', '#1C4A2C', ds.has('jagermeister')],
      ['jack', '🤠', 'Salvaje oeste', 'Un Jack Daniel’s', '#2A1713', ds.has('jack')],
      ['rosa', '🍓', 'La vida en rosa', 'Un Puerto de Indias', '#E26A8D', ds.has('puerto-indias')],
      ['malibu', '🥥', 'Vigilante de la playa', 'Un Malibú', '#28A0A8', ds.has('malibu')],
      ['cuarentaytres', '🔢', 'Cuarenta y tres razones', 'Un Licor 43', '#C99A2E', ds.has('licor43')],
      ['gintonic', '🫧', 'Un clásico moderno', 'Ginebra con tónica', '#4FA9DB', f((d, x, q) => x.o === 'Ginebra' && q.m === 'tonica')],
      ['familias', '⛓️', 'Barra libre', 'Ron, ginebra, whisky y vodka', '#B8860B', [familias, 4]],
      ['mezclas', '⚗️', 'Laboratorio', 'Refrescos distintos para mezclar', '#5B3A8C', [refrescos, 5]],
      ['palo', '😬', 'A palo seco', 'Una copa sin refresco', '#8A3F12', t.some(x => x.m === 'solo' && conMezcla(bebida(x.d), x))],
      ['tardeo', '🌇', 'Tardeo', 'Una copa entre las 4 y las 8 de la tarde', '#E07A1F', f((d, x, q) => tipoDe(q) === 'cubata' && !x.sin && d.getHours() >= 16 && d.getHours() < 20)],
      ['misterio', '💀', 'Valiente', 'Sobrevivir a un garrafón', '#4A4A4A', ds.has('garrafon')],
    ],
    coctel: [
      ['sombrillita', '🍹', 'Con sombrillita', 'Un cóctel', '#F06C4F', coctel > 0],
      ['coctelera', '🍸', 'Agitado', 'Cócteles distintos', '#E26A8D', [coctel, 5]],
      ['barman', '🤵', 'La carta, por favor', 'Cócteles distintos', '#5B3A8C', [coctel, 15]],
      ['bond', '🕴️', 'Con licencia', 'Un dry martini o un Vesper', '#2A2A2A', con('dry-martini', 'vesper') > 0],
      ['aperitivo', '🇮🇹', 'Aperitivo italiano', 'Spritz, Negroni y compañía', '#C1301F', [con('aperol', 'campari-spritz', 'hugo', 'limoncello-spritz', 'negroni', 'negroni-sbagliato', 'white-negroni', 'americano', 'garibaldi', 'bellini', 'rossini'), 3]],
      ['tiki', '🗿', 'Isla desierta', 'Cócteles tropicales', '#8A5424', [con('mai-tai', 'zombie', 'hurricane', 'pina-colada', 'painkiller', 'jungle-bird', 'bahama-mama', 'planters-punch', 'blue-lagoon'), 3]],
      ['habana', '🎺', 'Noche en La Habana', 'Mojito, daiquiri y cuba libre', '#2C8A4A', [con('mojito', 'daiquiri', 'cuba-libre'), 3]],
      ['brasil', '🦜', 'Samba en el sofá', 'Una caipiriña', '#0B7A3B', ds.has('caipirinha')],
      ['margaritas', '🧂', 'Con sal en el borde', 'Margaritas distintas', '#7E9B3A', [con('margarita', 'margarita-fresa', 'margarita-mango', 'margarita-picante', 'tommys', 'mezcalita'), 2]],
      ['nota', '🎳', 'El Nota aprueba', 'Un White Russian', '#6B4A2B', ds.has('white-russian')],
      ['cosmo', '👠', 'Cuatro amigas y una copa', 'Un Cosmopolitan', '#E8587A', ds.has('cosmopolitan')],
      ['tomate', '🍅', 'Gazpacho de mayores', 'Un Bloody Mary', '#C5301F', ds.has('bloody-mary')],
      ['cafes', '☕', 'Dormir está sobrevalorado', 'Un cóctel con café', '#3A1D10', con('carajillo', 'carajillo-43', 'irish-coffee', 'espresso-martini', 'barraquito') > 0],
      ['queimada', '🧙', 'Conxuro', 'Una queimada', '#4A2A6B', ds.has('queimada')],
      ['valencia', '🥘', 'De agua, poco', 'Un agua de Valencia', '#E07A1F', ds.has('agua-valencia')],
      ['bourbon', '🎷', 'Voz rota', 'Clásicos con whisky', '#A33A1A', [con('old-fashioned', 'manhattan', 'whisky-sour', 'new-york-sour', 'mint-julep', 'boulevardier', 'sazerac'), 2]],
    ],
    chupito: [
      ['chupito', '👆', 'Arriba, abajo', 'Un chupito', '#C8102E', chupito > 0],
      ['chupitos', '🌈', 'Al centro y p’adentro', 'Chupitos distintos', '#5B3A8C', [chupito, 5]],
      ['tequila', '🪇', 'Sal, limón y adentro', 'Tequilas distintos', '#0B7A3B', [cuantas(d => /^tequi/.test(d.id)), 3]],
      ['mezcal', '🐛', 'Con gusano', 'Un mezcal', '#7E9B3A', ds.has('mezcal')],
      ['orujo', '🫖', 'Sobremesa gallega', 'Orujos y licor café', '#1C5FAF', [con('orujo', 'hierbas', 'orujo-crema', 'orujo-miel', 'licor-cafe', 'aguardiente'), 3]],
      ['fuego', '🔥', 'Escupefuegos', 'Un B-52, una absenta o un whisky de canela', '#D9482E', con('b52', 'absenta', 'fireball') > 0],
      ['pizza', '🍕', 'El final de toda pizza', 'Un limoncello', '#C99A2E', ds.has('limoncello')],
      ['asia', '🥢', 'Con palillos', 'Un soju o un sake', '#C8102E', con('soju', 'sake') > 0],
      ['anis', '🎄', 'Huele a Navidad', 'Un anís en diciembre o enero', '#A3171E', f((d, x) => x.id === 'anis' && [11, 0].includes(d.getMonth()))],
      ['semaforo', '🚦', 'En ámbar', 'Un semáforo', '#C99A2E', ds.has('semaforo')],
      ['invita', '🎁', 'Invita la casa', 'Un chupito de la casa', '#7E9B3A', ds.has('chupito-casa')],
      ['suegra', '🍮', 'El postre líquido', 'Un Baileys o una crema de orujo', '#A9662C', con('baileys', 'orujo-crema') > 0],
    ],
    calma: [
      ['sin', '😇', 'Cero coma cero', 'Cervezas sin', '#1D74C4', [sin, 5]],
      ['sines', '🆓', 'Cero complejos', 'Cervezas sin distintas', '#1D74C4', [cerveza(d => d.sin), 5]],
      ['conductor', '🚗', 'Hoy conduzco yo', 'Un cóctel o un chupito sin alcohol', '#16407E', cuantas(d => d.sin && d.k !== 'cerveza') > 0],
      ['camello', '🐪', 'Camello honorífico', 'Vasos de agua', '#28A0A8', [agua, 25]],
      ['pez', '🐟', 'Pez en el agua', 'Vasos de agua', '#1FA6D9', [agua, 100]],
      ['finde', '🛋️', 'Manta y peli', 'Un viernes, sábado y domingo sin beber', '#7E9B3A', findeSeco(s)],
      ['semana', '🧘', 'Semana de retiro', 'Días seguidos sin beber', '#7E9B3A', [s.mejor, 7]],
      ['mes', '🔔', 'Monje de clausura', 'Días seguidos sin beber', '#6B4A2B', [s.mejor, 30]],
      ['enero', '📅', 'Enero seco', 'Enero entero sin alcohol', '#4C7F99', eneroSeco],
      ['cien', '🏛️', 'Vida de atleta', 'Días sin beber en el año', '#B8860B', [s.secos, 200]],
      ['aldia', '🧾', 'Cuentas claras', 'Días seguidos con la cuenta al día', '#E07A1F', [rachaDe(a), 30]],
    ],
    momento: [
      ['primera', '⭐', 'La primera', 'Estrenar el año', '#C8102E', t.length > 0],
      ['uvas', '🍇', 'Doce uvas y una caña', 'Apuntar algo antes de las 6 el 1 de enero', '#1B2F7A', f(d => d.getMonth() === 0 && d.getDate() === 1 && d.getHours() < 6)],
      ['valentin', '💘', 'Amor y tapas', 'Apuntar algo el 14 de febrero', '#E26A8D', dia(1, 14)],
      ['halloween', '👻', 'Truco o trago', 'Apuntar algo la noche del 31 de octubre', '#E07A1F', dia(9, 31)],
      ['crespo', '🎂', 'Felicidades, Crespo', 'Apuntar algo el 8 de diciembre', '#1D74C4', dia(11, 8)],
      ['navidad', '🎅', 'El cuñado ha hablado', 'Apuntar algo en Nochebuena o Navidad', '#A3171E', dia(11, 24, 25)],
      ['martes', '🤷', 'Un martes cualquiera', 'Una caña en martes. Sin motivo', '#C99A2E', t.some(x => x.f === 'cana' && new Date(diaDe(x.t)).getDay() === 2)],
      ['catador', '👅', 'Paladar curioso', 'Bebidas distintas', '#2C8A4A', [ds.size, 10]],
      ['enciclopedia', '📚', 'Enciclopedia líquida', 'Bebidas distintas', '#5B3A8C', [ds.size, 30]],
      ['fiel', '❤️', 'Amor verdadero', 'Veces la misma', '#E26A8D', [r[0]?.n || 0, 20]],
      ['clases', '🗂️', 'De todo un poco', 'Cerveza, vino, cubata, cóctel y chupito', '#16407E', [clases, 5]],
      ['propia', '💡', 'De tu cosecha', 'Una bebida inventada por ti', '#F06C4F', cuantas(d => d.propia) > 0],
      ['critico', '✍️', 'Crítico implacable', 'Bebidas con tus estrellas', '#4C7F99', [[...ds].filter(i => S.notas[i]).length, 10]],
      ['ruta', '🚐', 'De ruta', 'Sitios distintos', '#C2581B', [lugares, 10]],
      ['estaciones', '🍂', 'Las cuatro estaciones', 'Algo en cada estación', '#8E4A1C', [tiempos, 4]],
      ['meses', '🗓️', 'Abono anual', 'Meses con algo', '#B70F26', [meses, 12]],
    ],
  };
  return SECCIONES.flatMap(([g]) => grupos[g].map(([id, e, n, d, c, v]) => Array.isArray(v) ? { g, id, e, n, c, d: `${d}: ${num(Math.min(...v))} de ${num(v[1])}`, ok: v[0] >= v[1] } : { g, id, e, n, c, d, ok: !!v }));
}
// Las conseguidas en cualquier año: lo que dan ya no se pierde
function ganadas() {
  const act = anioDe(Date.now()), ini = Math.max(act - 15, Math.min(act, anioDe(S.desde), ...S.tragos.map(x => anioDe(x.t)))), l = new Set();
  for (let a = ini; a <= act; a++) for (const m of medallas(a)) if (m.ok) l.add(m.id);
  return l;
}

/* ---------- La página ---------- */
const chapa = m => `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${puntas(21, 50, 50, 48, 43)}" fill="${m.c}"/><circle cx="50" cy="50" r="34" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/><text x="50" y="50" font-size="36" text-anchor="middle" dominant-baseline="central">${m.e}</text></svg>`;
const chapas = l => `<div class="chapas">${l.map(x => `<button class="chapa ${x.ok ? '' : 'no'}" data-medalla="${x.id}">${chapa(x)}<b>${x.n}</b>${x.d}${PREMIOS[x.id] ? `<em>🎁 ${PREMIOS[x.id][1]}</em>` : ''}</button>`).join('')}</div>`;
function pintarMedallas() {
  viajar(); if (hoja === 'pasaporte') return pintarPasaporte();
  const a = anioVisto, pasado = a < anioDe(Date.now()), m = medallas(a), si = m.filter(x => x.ok), s = SECCIONES.find(x => x[0] === hoja);
  if (s) {
    const l = m.filter(x => x.g === hoja), van = l.filter(x => x.ok), no = l.filter(x => !x.ok);
    $('#medallas').innerHTML = `<div class="cab"><button class="atras" data-hoja="" aria-label="Volver a Medallas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button><h2>${s[2]}</h2>${flechas()}</div>`
      + (van.length ? `<h3>Conseguidas, ${van.length} de ${l.length}</h3>${chapas(van)}` : '') + (no.length ? `<h3${van.length ? ' class="luego"' : ''}>${pasado ? 'Se quedaron sin conseguir' : 'Por conseguir'}</h3>${chapas(no)}` : '');
    return;
  }
  const g = ganadas(), dan = Object.keys(PREMIOS), tengo = dan.filter(i => g.has(i)).length;
  $('#medallas').innerHTML = `<div class="cab"><h2>Medallas</h2>${flechas()}</div>` + portada()
    + `<button class="cartel armario" data-espejo>${personaje({ yo: true, nombre: P?.nombre || 'Tú' }, 'bien')}<b>Mi personaje</b><span>${num(tengo)} de ${num(dan.length)} accesorios</span></button>`
    + `<div class="secciones">${SECCIONES.map(([k, e, n]) => { const l = m.filter(x => x.g === k), v = l.filter(x => x.ok).length; return `<button data-hoja="${k}"><i aria-hidden="true">${e}</i><b>${n}</b><span>${v} de ${l.length}</span><u aria-hidden="true"><i style="width:${v / l.length * 100}%"></i></u></button>`; }).join('')}</div>`
    + (si.length ? `<h3>Conseguidas, ${si.length} de ${m.length}</h3>${chapas(si)}` : pasado ? `<p>Ninguna en ${a}.</p>` : '<p>Ninguna todavía. La primera es fácil.</p>');
}
// Una medalla de cerca, con lo que da puesto en tu personaje
function abrirMedalla(id) {
  const m = medallas(anioVisto).find(x => x.id === id), p = PREMIOS[id]; if (!m) return;
  const mia = miCara(), sitio = p && lugarDe(id), tengo = p && ganadas().has(id), puesta = p && mia[sitio[0]] === sitio[1];
  $('#sello').innerHTML = `<div class="asa"><h2>${m.n}</h2><button class="cerrar" aria-label="Cerrar">✕</button></div>
  <div class="luna">${p ? conCara(mia.map((z, i) => i === sitio[0] ? sitio[1] : z)) : `<div class="chapa ${m.ok ? '' : 'no'}">${chapa(m)}</div>`}</div>
  <p><b>${m.d}</b></p>${p ? `<p>${tengo ? 'Has desbloqueado' : 'Desbloquea'} para tu personaje: ${p[1].toLowerCase()}.</p>${tengo ? `<button class="boton" data-ponme="${id}" ${puesta ? 'disabled' : ''}>${puesta ? 'Ya lo llevas' : 'Ponérmelo'}</button>` : ''}` : ''}`;
  $('#sello').showModal();
}
$('#medallas').addEventListener('click', e => {
  const x = e.target.closest('button')?.dataset; if (!x) return;
  if (x.anio) { anioVisto += +x.anio; pintarMedallas(); }
  if (x.medalla) abrirMedalla(x.medalla);
  if ('espejo' in x) abrirEspejo();
});
$('#sello').addEventListener('click', e => {
  const id = e.target.closest('[data-ponme]')?.dataset.ponme; if (!id) return;
  const [i, j] = lugarDe(id); quedarse(miCara().map((z, k) => k === i ? j : z)); $('#sello').close(); avisar('Te queda de escándalo.');
});
