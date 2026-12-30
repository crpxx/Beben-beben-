// Genera ciudades.json (nombre y posición de cada ciudad) desde GeoNames, con licencia CC BY 4.0.
// Uso, en una carpeta aparte: npm i all-the-cities && NODE_PATH=node_modules node ruta/ciudades.cjs ciudades.json
const fs = require('fs'), todas = require('all-the-cities').filter(c => !['PPLX', 'PPLH', 'PPLW', 'PPLQ'].includes(c.featureCode));
// Los nombres que en español se dicen de otra manera, o que vienen sin acento
const NOMBRES = Object.fromEntries(`ES:Cadiz=Cádiz|ES:Javea=Jávea|ES:Denia=Dénia|ES:Alora=Álora|ES:Illora=Íllora|ES:Mengibar=Mengíbar|ES:Ceuti=Ceutí|ES:Gasteiz / Vitoria=Vitoria|ES:Donostia / San Sebastián=San Sebastián|ES:Arrasate / Mondragón=Mondragón|ES:Laudio / Llodio=Llodio|ES:Agurain / Salvatierra=Salvatierra|ES:Oion / Oyón=Oyón|ES:Urduña / Orduña=Orduña|ES:Bastida / Labastida=Labastida|ES:Tamarit de Llitera / Tamarite de Litera=Tamarite de Litera|ES:Eskuernaga / Villabuena de Álava=Villabuena de Álava|ES:Moreda Araba / Moreda de Álava=Moreda de Álava|ES:Mequinensa / Mequinenza=Mequinenza|ES:Benavarri / Benabarre=Benabarre|ES:Chert/Xert=Xert|ES:Sangüesa/Zangoza=Sangüesa|ES:Arenys de Lledó / Arens de Lledó=Arens de Lledó|ES:Areny de Noguera / Arén=Arén|ES:el Torricó / Altorricon=Altorricón|ES:Arganda=Arganda del Rey|ES:Caravaca=Caravaca de la Cruz|ES:Castelló de la Plana=Castellón
PT:Lisbon=Lisboa|PT:Porto=Oporto|PT:Coimbra=Coímbra|PT:Braga=Braga|FR:Paris=París|FR:Marseille=Marsella|FR:Bordeaux=Burdeos|FR:Toulouse=Toulouse|FR:Nice=Niza|FR:Strasbourg=Estrasburgo|FR:Avignon=Aviñón|FR:Perpignan=Perpiñán|FR:Bayonne=Bayona
IT:Rome=Roma|IT:Milan=Milán|IT:Naples=Nápoles|IT:Turin=Turín|IT:Genoa=Génova|IT:Bologna=Bolonia|IT:Florence=Florencia|IT:Padova=Padua|IT:Venice=Venecia|IT:Siracusa=Siracusa
DE:Berlin=Berlín|DE:Hamburg=Hamburgo|DE:Munich=Múnich|DE:Köln=Colonia|DE:Frankfurt am Main=Fráncfort|DE:Dresden=Dresde|DE:Nürnberg=Núremberg|DE:Freiburg=Friburgo|DE:Regensburg=Ratisbona|DE:Bremen=Bremen|DE:Aachen=Aquisgrán
GB:London=Londres|GB:Edinburgh=Edimburgo|GI:Gibraltar=Gibraltar|IE:Dublin=Dublín|IE:Luimneach=Limerick|IE:Gaillimh=Galway|IE:Loch Garman=Wexford|NL:Amsterdam=Ámsterdam|NL:Rotterdam=Róterdam|NL:The Hague=La Haya|NL:Almere Stad=Almere
BE:Brussels=Bruselas|BE:Antwerpen=Amberes|BE:Gent=Gante|BE:Brugge=Brujas|BE:Liège=Lieja|BE:Leuven=Lovaina|BE:Ostend=Ostende|CZ:Prague=Praga|AT:Vienna=Viena|AT:Salzburg=Salzburgo|CH:Zürich=Zúrich|CH:Genève=Ginebra|CH:Basel=Basilea|CH:Bern=Berna|CH:Lausanne=Lausana|CH:Luzern=Lucerna
GR:Athens=Atenas|GR:Thessaloníki=Salónica|GR:Pátra=Patras|GR:Piraeus=El Pireo|GR:Irákleion=Heraclión|GR:Ródos=Rodas|DK:Copenhagen=Copenhague|SE:Stockholm=Estocolmo|SE:Göteborg=Gotemburgo|IS:Reykjavík=Reikiavik|PL:Warsaw=Varsovia|PL:Kraków=Cracovia|PL:Gdańsk=Gdansk|PL:Wrocław=Breslavia|HU:Budapest=Budapest|RO:Bucharest=Bucarest|BG:Sofia=Sofía|RS:Belgrade=Belgrado|EE:Tallinn=Tallin|LT:Vilnius=Vilna|SI:Ljubljana=Liubliana|MK:Skopje=Skopie|AL:Tirana=Tirana|LU:Luxembourg=Luxemburgo|MC:Monaco=Mónaco|VA:Vatican City=El Vaticano|RU:Moscow=Moscú|RU:Saint Petersburg=San Petersburgo|UA:Kyiv=Kiev|TR:Istanbul=Estambul|CY:Nicosia=Nicosia
MA:Fès=Fez|MA:Marrakesh=Marrakech|MA:Tangier=Tánger|MA:Meknès=Mequinez|MA:Tétouan=Tetuán|MA:Al Hoceïma=Alhucemas|MA:Sale=Salé|MA:Larache=Larache|EG:Cairo=El Cairo|EG:Alexandria=Alejandría|TN:Tunis=Túnez|DZ:Algiers=Argel|KE:Nairobi=Nairobi|ZA:Cape Town=Ciudad del Cabo|ZA:Johannesburg=Johannesburgo
US:New York City=Nueva York|US:Los Angeles=Los Ángeles|US:Washington, D.C.=Washington|US:Philadelphia=Filadelfia|US:New Orleans=Nueva Orleans|US:Honolulu=Honolulú|MX:Mexico City=Ciudad de México|MX:Juárez=Ciudad Juárez|MX:León de los Aldama=León|MX:Acapulco de Juárez=Acapulco|MX:Santiago de Querétaro=Querétaro|CU:Havana=La Habana|PA:Panama City=Ciudad de Panamá|GT:Guatemala City=Ciudad de Guatemala|CO:Bogotá=Bogotá|PE:Cusco=Cuzco|CL:Santiago=Santiago de Chile|BR:Brasília=Brasilia
JP:Tokyo=Tokio|JP:Kyoto=Kioto|KR:Seoul=Seúl|CN:Beijing=Pekín|CN:Shanghai=Shanghái|SG:Singapore=Singapur|IN:New Delhi=Nueva Delhi|IN:Mumbai=Bombay|NP:Kathmandu=Katmandú|MV:Male=Malé|AE:Dubai=Dubái|AE:Abu Dhabi=Abu Dabi|IL:Jerusalem=Jerusalén|IL:Tel Aviv=Tel Aviv|JO:Amman=Ammán|ID:Jakarta=Yakarta|PH:Manila=Manila|AU:Sydney=Sídney|AU:Adelaide=Adelaida|TW:Taipei=Taipéi|TH:Bangkok=Bangkok`.split(/[|\n]/).map(x => x.split('=')));
const lat = c => c.loc.coordinates[1], lng = c => c.loc.coordinates[0];
const km = (a, b) => Math.hypot((lng(a) - lng(b)) * Math.cos((lat(a) + lat(b)) / 2 * Math.PI / 180), lat(a) - lat(b)) * 111.2;
const radio = c => 1.5 + Math.sqrt(c.population) / 180; // lo mismo que en pasaporte.js
// España: un sitio por municipio, más los pueblos apartados de su cabecera (Maspalomas, Playa Blanca…)
const munis = {}; for (const c of todas) if (c.country === 'ES' && c.population >= 1000) (munis[c.muni || c.cityId] ||= []).push(c);
let sale = Object.values(munis).flatMap(l => { l.sort((a, b) => b.population - a.population); return l.filter((c, i) => !i || c.population >= 2500 && km(c, l[0]) > radio(l[0]) + 3); });
// Fuera: en Europa desde 15.000 habitantes, en el resto desde 50.000 y las capitales. Los barrios que vienen como ciudad se quitan
const EUROPA = 'PT FR IT DE GB IE NL BE LU CH AT CZ SK PL HU SI HR BA RS ME MK AL GR BG RO DK SE NO FI IS EE LV LT MT CY MC SM VA LI GI AD MD UA'.split(' ');
const chica = c => c.featureCode === 'PPLC' || c.country === 'AD' || c.population >= (EUROPA.includes(c.country) ? 15000 : 50000);
const fuera = todas.filter(c => c.country !== 'ES' && chica(c)).sort((a, b) => b.population - a.population), casillas = {};
for (const c of fuera) {
  const X = Math.floor(lng(c)), Y = Math.floor(lat(c)); let barrio = false;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) barrio ||= (casillas[(X + i) + ',' + (Y + j)] || []).some(g => g.country === c.country && g.population > c.population * 3 && km(g, c) < radio(g) * .9);
  if (barrio && c.featureCode !== 'PPLC') continue;
  (casillas[X + ',' + Y] ||= []).push(c); sale.push(c);
}
// Por país: nombre, latitud y longitud en centésimas de grado, y miles de habitantes
const r = {};
for (const c of sale.sort((a, b) => b.population - a.population)) {
  const n = NOMBRES[c.country + ':' + c.name] || c.name.replace(/ \/.*| \(.*/, '');
  (r[c.country] ||= []).push([n[0].toUpperCase() + n.slice(1), Math.round(lat(c) * 100), Math.round(lng(c) * 100), Math.max(1, Math.round(c.population / 1000))].join('|'));
}
fs.writeFileSync(process.argv[2], JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, l]) => [k, l.join(';')]))));
console.log(sale.length, 'ciudades,', r.ES.length, 'en España');
for (const k of Object.keys(NOMBRES)) if (!todas.some(c => c.country + ':' + c.name === k)) console.log('sin usar:', k);
