// Catálogo de bebidas. Para añadir una cerveza basta con una línea más en CERVEZAS.
// id | nombre | texto etiqueta ("/" = salto de línea) | origen | vidrio (v verde, m marrón, t transparente)
// | color etiqueta | color texto | color chapa | emblema | tono (r rubia, t tostada, n negra, w trigo) | formatos | extra
// extra: "sin" = sin alcohol, "lisa" = botella sin etiqueta (texto en relieve)
const FORMATOS = {
  cana:   { n: 'Caña', cl: 20, v: 'cana' },
  bot20:  { n: 'Botellín', cl: 20, v: 'botella' },
  bot25:  { n: 'Botellín 25', cl: 25, v: 'botella' },
  tercio: { n: 'Tercio', cl: 33, v: 'botella' },
  lata:   { n: 'Lata', cl: 33, v: 'lata' },
  doble:  { n: 'Doble', cl: 40, v: 'pinta' },
  lata50: { n: 'Latón', cl: 50, v: 'lata' },
  bot50:  { n: 'Botella', cl: 50, v: 'botella' },
  jarra:  { n: 'Jarra', cl: 50, v: 'jarra' },
  pinta:  { n: 'Pinta', cl: 57, v: 'pinta' },
  bot75:  { n: 'Botella', cl: 75, v: 'botella' },
  litro:  { n: 'Litrona', cl: 100, v: 'botella' },
  maceta: { n: 'Mini / cachi', cl: 100, v: 'mini' },
  mass:   { n: 'Jarra alemana', cl: 100, v: 'jarra' },
  tubo:   { n: 'Tubo', cl: 30, v: 'vaso' },
  balon:  { n: 'Copa balón', cl: 35, v: 'balon' },
  sidra:  { n: 'Vaso', cl: 30, v: 'vaso' },
  copa:   { n: 'Copa', cl: 15, v: 'copa' },
  vermut: { n: 'Vasito', cl: 10, v: 'vaso' },
  coctel: { n: 'Copa', cl: 25, v: 'balon' },
  chupito:{ n: 'Chupito', cl: 4, v: 'vaso' },
  sojin:  { n: 'Chupito', cl: 5, v: 'vaso' },
  bot36:  { n: 'Botella', cl: 36, v: 'botella' },
  culin:  { n: 'Culín', cl: 10, v: 'vaso' },
  jarra1: { n: 'Jarra entera', cl: 100, v: 'jarra' },
};
const JUEGOS = {
  es:  ['tercio','cana','bot20','bot25','lata','doble','lata50','jarra','litro','maceta'],
  pr:  ['tercio','cana','lata','doble','jarra'],
  im:  ['tercio','bot25','lata','lata50','cana','doble','pinta'],
  be:  ['tercio','bot25','bot75','cana','doble'],
  de:  ['bot50','lata50','tercio','jarra','mass'],
  cub: ['tubo','balon','maceta','chupito'],
  tin: ['sidra','jarra','lata','maceta','jarra1'],
  vin: ['copa'], ver: ['vermut','sidra'], pac: ['vermut','chupito','sidra'], coc: ['coctel','sidra'], chu: ['chupito'], soj: ['sojin','bot36'], sid: ['culin','sidra','bot75'],
};
const CERVEZAS = `
mahou-verde|Mahou Clásica (verde)|Mahou/Clásica|Madrid|m|#0B7A3B|#fff|#0B7A3B|estrella|r|es
mahou-roja|Mahou Cinco Estrellas (roja)|Mahou/5 ★|Madrid|m|#C8102E|#fff|#C8102E|estrella|r|es
mahou-tostada|Mahou 0,0 Tostada|Mahou/0,0|Madrid|m|#7A3B1D|#fff|#C98A4B|estrella|t|es|sin
mahou-sin|Mahou Sin|Mahou/Sin|Madrid|m|#1E5FA8|#fff|#1E5FA8|estrella|r|es|sin
mahou-singluten|Mahou Cinco Estrellas Sin Gluten|Mahou/sin gluten|Madrid|m|#C8102E|#fff|#E9C46A|espiga|r|es
mahou-maestra|Mahou Maestra Doble Lúpulo|Maestra|Madrid|m|#5B1A1A|#F2D49B|#5B1A1A|lupulo|t|pr
mahou-ipa|Mahou Cinco Estrellas IPA|Mahou/IPA|Madrid|m|#E07A1F|#fff|#C8102E|lupulo|t|pr
mahou-radler|Mahou Mixta|Mixta|Madrid|m|#F4D21F|#0B7A3B|#0B7A3B|limon|r|es
eg-especial|Estrella Galicia|Estrella/Galicia|Galicia|m|#F4F1E8|#C8102E|#C8102E|estrella|r|es
eg-00|Estrella Galicia 0,0|Estrella/G. 0,0|Galicia|m|#1C5FAF|#fff|#1C5FAF|estrella|r|es|sin
eg-00tostada|Estrella Galicia 0,0 Tostada|E.G. 0,0/Tostada|Galicia|m|#8A4B22|#fff|#8A4B22|estrella|t|es|sin
eg-singluten|Estrella Galicia Sin Gluten|E. Galicia/sin gluten|Galicia|m|#F4F1E8|#C8102E|#D8A436|espiga|r|es
1906-reserva|1906 Reserva Especial|1906|Galicia|m|#EBD9A8|#6B1D1D|#6B1D1D|escudo|t|pr
1906-red|1906 Red Vintage|1906/Red|Galicia|m|#A3161D|#F3DDA7|#A3161D|escudo|t|pr
1906-black|1906 Black Coupage|1906/Black|Galicia|m|#1A1A1A|#E2C078|#1A1A1A|escudo|n|pr
1906-galician|1906 Galician Irish Red Ale|1906/Irish|Galicia|m|#7C2A1A|#F3DDA7|#2F5D3A|escudo|t|pr
alhambra-verde|Alhambra Reserva 1925 (verde)|Alhambra/1925|Granada|v|#0E6B45|#BFE8CF|#0E6B45|estrella8|r|pr|lisa
alhambra-roja|Alhambra Reserva Roja|Alhambra/Roja|Granada|m|#8E1B1B|#F0C9A0|#8E1B1B|estrella8|t|pr|lisa
alhambra-especial|Alhambra Especial|Alhambra/Especial|Granada|v|#F3EAD0|#0E6B45|#D0A441|estrella8|r|es
alhambra-trad|Alhambra Tradicional|Alhambra|Granada|m|#C22B2B|#fff|#C22B2B|estrella8|r|es
alhambra-sin|Alhambra Sin|Alhambra/Sin|Granada|v|#2B6CB0|#fff|#2B6CB0|estrella8|r|es|sin
cruzcampo|Cruzcampo|Cruz/campo|Sevilla|m|#D3202A|#fff|#D3202A|cruz|r|es
cruzcampo-especial|Cruzcampo Especial|Cruzcampo/Especial|Sevilla|m|#F0E3BE|#B3151E|#B3151E|cruz|r|es
cruzcampo-tremenda|Cruzcampo Tremenda|Tremenda|Sevilla|m|#F29F1F|#7A1010|#D3202A|cruz|r|es
cruzcampo-00|Cruzcampo 0,0|Cruz/0,0|Sevilla|m|#1D66B2|#fff|#1D66B2|cruz|r|es|sin
cruzcampo-granreserva|Cruzcampo Gran Reserva|Gran/Reserva|Sevilla|m|#23211F|#E3B85B|#23211F|cruz|t|pr
estrella-damm|Estrella Damm|Estrella/Damm|Barcelona|m|#C8102E|#FFE08A|#D9A32B|estrella|r|es
voll-damm|Voll-Damm|Voll/Damm|Barcelona|m|#0F6B3C|#F3D67A|#0F6B3C|escudo|t|es
free-damm|Free Damm|Free/Damm|Barcelona|m|#1D74C4|#fff|#1D74C4|estrella|r|es|sin
free-damm-tostada|Free Damm Tostada|Free/Tostada|Barcelona|m|#99541F|#fff|#99541F|estrella|t|es|sin
damm-lemon|Damm Lemon|Damm/Lemon|Barcelona|m|#F6DC2E|#0D7A40|#0D7A40|limon|r|es
inedit|Inedit|Inedit|Barcelona|m|#101010|#E9D9A7|#101010|estrella|w|be
daura|Daura|Daura|Barcelona|m|#F0E1B5|#B32025|#D9A32B|espiga|r|pr
bock-damm|Bock-Damm|Bock/Damm|Barcelona|m|#201512|#E5B862|#C8102E|escudo|n|pr
ak-damm|AK Damm|AK/Damm|Barcelona|m|#F4F0E3|#1F3E73|#1F3E73|corona|r|pr
complot|Complot IPA|Complot|Barcelona|m|#E85D2A|#fff|#2A2A2A|lupulo|t|pr
moritz|Moritz Original|Moritz|Barcelona|m|#F6C915|#1B2F7A|#1B2F7A|escudo|r|es
moritz-7|Moritz 7|Moritz/7|Barcelona|m|#1B2F7A|#F6C915|#F6C915|escudo|r|es
moritz-epidor|Moritz Epidor|Epidor|Barcelona|m|#8C1F28|#F6C915|#8C1F28|escudo|t|pr
moritz-00|Moritz 0,0|Moritz/0,0|Barcelona|m|#F4F4F4|#1B2F7A|#7FB4E0|escudo|r|es|sin
sm-especial|San Miguel Especial|San/Miguel|Málaga|m|#0C6B3E|#F4DE9B|#0C6B3E|barco|r|es
sm-00|San Miguel 0,0|San Miguel/0,0|Málaga|m|#1F63AE|#fff|#1F63AE|barco|r|es|sin
sm-selecta|San Miguel Selecta|Selecta|Málaga|m|#6E1322|#EFCB86|#6E1322|barco|t|pr
sm-manila|San Miguel Manila|Manila|Málaga|m|#F1E3C0|#183E6B|#183E6B|barco|r|pr
sm-magna|San Miguel Magna|Magna|Málaga|m|#1D1D1D|#E3B65A|#C9962E|barco|t|pr
sm-gluten|San Miguel Gluten Free|San Miguel/sin gluten|Málaga|m|#0C6B3E|#fff|#E2B344|espiga|r|es
victoria|Victoria Málaga|Victoria|Málaga|m|#1550A0|#FFD23C|#1550A0|sol|r|es
victoria-pasos|Victoria Pasos Largos|Pasos/Largos|Málaga|m|#C2581B|#fff|#1550A0|sol|t|pr
ambar-especial|Ambar Especial|Ambar|Zaragoza|m|#E3A11C|#4B1A0D|#E3A11C|corona|r|es
ambar-export|Ambar Export|Ambar/Export|Zaragoza|m|#3B1411|#EAB94D|#3B1411|corona|t|pr
ambar-1900|Ambar 1900|Ambar/1900|Zaragoza|m|#EDE0BC|#7A2B12|#7A2B12|corona|t|pr
ambar-00|Ambar 0,0|Ambar/0,0|Zaragoza|m|#2A7ABF|#fff|#2A7ABF|corona|r|es|sin
ambar-triplezero|Ambar Triple Zero|Triple/Zero|Zaragoza|m|#EFEFEF|#1C1C1C|#1C1C1C|corona|r|es|sin
estrella-levante|Estrella de Levante|Estrella/Levante|Murcia|m|#0D7345|#fff|#C8102E|estrella|r|es
levante-punta|Estrella de Levante Punta Este|Punta/Este|Murcia|m|#14314F|#F3C867|#14314F|estrella|t|pr
keler|Keler|Keler|San Sebastián|m|#16407E|#fff|#C8102E|corona|r|es
oro|Oro|Oro|Bilbao|m|#E8B62D|#7B1218|#7B1218|corona|r|es
bilbao-la-salve|La Salve|La/Salve|Bilbao|m|#C4182D|#fff|#1C1C1C|escudo|r|pr
turia|Turia Märzen|Turia|Valencia|m|#A92520|#F3DEB0|#A92520|sol|t|es
amstel|Amstel Original|Amstel|Valencia|m|#C9202B|#fff|#D9A941|escudo|r|es
amstel-oro|Amstel Oro 0,0 Tostada|Amstel/Oro 0,0|Valencia|m|#B77A21|#fff|#B77A21|escudo|t|es|sin
amstel-radler|Amstel Radler|Radler|Valencia|m|#F5D90A|#C9202B|#C9202B|limon|r|es
tropical|Tropical|Tropical|Gran Canaria|m|#D6202F|#FFDE59|#D6202F|sol|r|es
dorada|Dorada Pilsen|Dorada|Tenerife|m|#E2AC2A|#9A1017|#C8102E|sol|r|es
dorada-especial|Dorada Especial|Dorada/Especial|Tenerife|m|#8E1622|#F4D27B|#8E1622|sol|t|pr
dorada-sin|Dorada Sin|Dorada/Sin|Tenerife|m|#2473B9|#fff|#2473B9|sol|r|es|sin
rosablanca|Rosa Blanca|Rosa/Blanca|Mallorca|m|#F5F0E4|#1F4F8B|#1F4F8B|flor|r|es
islena|Isleña|Isleña|Ibiza|m|#28A0A8|#fff|#F2B632|sol|r|pr
el-aguila|El Águila Dorada|El/Águila|Madrid|m|#EFD48B|#8C1A1E|#8C1A1E|corona|r|es
el-aguila-sinfiltrar|El Águila Sin Filtrar|El Águila/Sin Filtrar|Madrid|m|#20433A|#F0D58E|#20433A|corona|w|pr
la-virgen|La Virgen Madrid Lager|La/Virgen|Madrid|m|#F3EFE6|#E4572E|#2E2E2E|corona|r|pr
la-virgen-jamonera|La Virgen Jamonera|Jamonera|Madrid|m|#B0302E|#fff|#B0302E|corona|t|pr
la-cibeles|Cibeles Rubia|Cibeles|Madrid|m|#D7B25A|#23395B|#23395B|corona|r|pr
mica|Mica Oro|Mica|Burgos|m|#C99A2E|#1B1B1B|#1B1B1B|espiga|r|pr
san-martin|Cerveza San Martín|San/Martín|Ourense|m|#F2E6C9|#2C5C3F|#2C5C3F|escudo|r|es
alcazar|El Alcázar|El/Alcázar|Jaén|m|#F0E2B8|#A3171E|#A3171E|escudo|r|es
skol|Skol|Skol|España|m|#0C7D49|#fff|#C8102E|corona|r|es
steinburg|Steinburg|Stein/burg|Mercadona|m|#1B4F9C|#fff|#E1B53B|corona|r|es
argus|Argus|Argus|Lidl|m|#B5121B|#fff|#D8B04C|escudo|r|es
xibeca|Xibeca|Xibeca|Barcelona|m|#D92B2B|#fff|#2C7A3F|corona|r|es
heineken|Heineken|Heineken|Países Bajos|v|#0A7A35|#fff|#C8102E|estrella|r|im
heineken-00|Heineken 0.0|Heineken/0.0|Países Bajos|v|#1F6FC0|#fff|#1F6FC0|estrella|r|im|sin
heineken-silver|Heineken Silver|Heineken/Silver|Países Bajos|v|#D7DCE0|#0A7A35|#0A7A35|estrella|r|im
grolsch|Grolsch|Grolsch|Países Bajos|v|#0E5B34|#F2E3B3|#D8B04C|corona|r|im
bavaria|Bavaria|Bavaria|Países Bajos|m|#1C4DA1|#fff|#1C4DA1|escudo|r|im
la-trappe|La Trappe Quadrupel|La/Trappe|Países Bajos|m|#EADFC0|#5A2A17|#5A2A17|cruz|t|be
coronita|Coronita / Corona|Corona|México|t|#F7F3E3|#1C3C78|#E4B021|corona|r|im
modelo|Modelo Especial|Modelo|México|t|#F0DFA8|#1E3565|#D3A62F|escudo|r|im
negra-modelo|Negra Modelo|Negra/Modelo|México|m|#20140E|#E8BE57|#E8BE57|escudo|t|im
sol|Sol|Sol|México|t|#F4C51C|#B3131B|#B3131B|sol|r|im
desperados|Desperados|Despe/rados|Francia|t|#C6271E|#FFD94A|#E0B02C|estrella|r|im
kronenbourg|Kronenbourg 1664|1664|Francia|v|#17315E|#F3E1A8|#C8102E|escudo|r|im
1664-blanc|1664 Blanc|1664/Blanc|Francia|v|#2769B8|#fff|#2769B8|flor|w|im
budweiser|Budweiser (Bud)|Bud|EE. UU.|m|#C8102E|#fff|#C8102E|corona|r|im
budvar|Budweiser Budvar|Budvar|Chequia|v|#F6F0DE|#B3151E|#C9A04A|escudo|r|de
pilsner-urquell|Pilsner Urquell|Pilsner/Urquell|Chequia|m|#F1E8CF|#0C6B3E|#D1A73C|escudo|r|de
staropramen|Staropramen|Staro/pramen|Chequia|m|#BF1E2E|#F7E2A8|#D1A73C|escudo|r|im
miller|Miller Genuine Draft|Miller|EE. UU.|t|#1B1B1B|#E3BD5A|#1B1B1B|estrella|r|im
brooklyn|Brooklyn Lager|Brooklyn|EE. UU.|m|#16734A|#fff|#16734A|escudo|t|im
lagunitas|Lagunitas IPA|Lagunitas/IPA|EE. UU.|m|#F0E6CB|#1F1F1F|#1F1F1F|lupulo|t|im
founders|Founders All Day IPA|All Day/IPA|EE. UU.|m|#3C7F8F|#fff|#E0B54A|lupulo|t|im
stella|Stella Artois|Stella/Artois|Bélgica|v|#F7F3EA|#B31921|#D9B65B|estrella|r|im
leffe|Leffe Blonde|Leffe|Bélgica|m|#E3B445|#3A1D12|#E3B445|escudo|r|be
leffe-brune|Leffe Brune|Leffe/Brune|Bélgica|m|#5A2A17|#F1D28A|#5A2A17|escudo|n|be
grimbergen|Grimbergen Double|Grim/bergen|Bélgica|m|#7C1E22|#F1D28A|#7C1E22|sol|t|be
duvel|Duvel|Duvel|Bélgica|m|#F6F1E4|#A7121D|#A7121D|escudo|r|be
chimay-azul|Chimay Azul|Chimay|Bélgica|m|#254C8D|#F2E2B0|#254C8D|escudo|n|be
chimay-roja|Chimay Roja|Chimay|Bélgica|m|#A3252E|#F2E2B0|#A3252E|escudo|t|be
westmalle|Westmalle Tripel|West/malle|Bélgica|m|#E9DDBB|#1E2F58|#D8B04C|cruz|r|be
orval|Orval|Orval|Bélgica|m|#D8E3EA|#234B80|#234B80|escudo|t|be
delirium|Delirium Tremens|Delirium|Bélgica|m|#5FA3C7|#fff|#E26A8D|estrella|r|be
kwak|Kwak|Kwak|Bélgica|m|#B4231F|#F4D58A|#B4231F|escudo|t|be
hoegaarden|Hoegaarden|Hoe/gaarden|Bélgica|m|#EDF1F2|#1E4D90|#1E4D90|escudo|w|be
judas|Judas|Judas|Bélgica|m|#1A1A1A|#E8B62D|#1A1A1A|escudo|r|be
paulaner|Paulaner Hefe-Weissbier|Paulaner|Alemania|m|#F1D691|#1B3D7D|#1B3D7D|escudo|w|de
franziskaner|Franziskaner|Franzis/kaner|Alemania|m|#E7C263|#6B3315|#D7A62E|escudo|w|de
erdinger|Erdinger Weissbier|Erdinger|Alemania|m|#1F4F9C|#F1D691|#D7A62E|espiga|w|de
weihenstephaner|Weihenstephaner|Weihen/stephan|Alemania|m|#1E5AA8|#fff|#1E5AA8|escudo|w|de
augustiner|Augustiner Lagerbier Hell|Augus/tiner|Alemania|m|#F4EBCF|#1E5A42|#1E5A42|escudo|r|de
becks|Beck's|Beck's|Alemania|v|#F4F2EC|#B3151E|#C0C5C9|escudo|r|im
warsteiner|Warsteiner|Warsteiner|Alemania|m|#F2EAD2|#A88323|#A88323|corona|r|im
krombacher|Krombacher Pils|Krom/bacher|Alemania|m|#F2EAD2|#7A1420|#C79C35|escudo|r|im
bitburger|Bitburger|Bitburger|Alemania|m|#F3EBD4|#8A6417|#C9A33F|corona|r|im
guinness|Guinness Draught|Guinness|Irlanda|m|#111|#E3C77C|#111|arpa|n|im
murphys|Murphy's Irish Stout|Murphy's|Irlanda|m|#2A1713|#F0D9A2|#C8102E|escudo|n|im
kilkenny|Kilkenny|Kilkenny|Irlanda|m|#8B1F23|#F0D9A2|#8B1F23|arpa|t|im
carlsberg|Carlsberg|Carlsberg|Dinamarca|v|#F1F5EE|#0A7B47|#0A7B47|corona|r|im
tuborg|Tuborg|Tuborg|Dinamarca|v|#0F6D3A|#F0D16B|#C8102E|corona|r|im
peroni|Peroni Nastro Azzurro|Peroni|Italia|v|#F5F6F8|#1D3E85|#1D3E85|corona|r|im
moretti|Birra Moretti|Moretti|Italia|m|#EFD27A|#1F4B8F|#C8102E|escudo|r|im
ichnusa|Ichnusa|Ichnusa|Italia|m|#F4EEDC|#1F4F92|#C8102E|cruz|r|im
super-bock|Super Bock|Super/Bock|Portugal|m|#C8102E|#fff|#D8B04C|corona|r|im
sagres|Sagres|Sagres|Portugal|m|#F2EBD6|#A91E22|#D8B04C|escudo|r|im
asahi|Asahi Super Dry|Asahi|Japón|t|#D9DDE0|#1B1B1B|#C8102E|corona|r|im
kirin|Kirin Ichiban|Kirin|Japón|m|#F2E9CF|#A3171E|#D8B04C|sol|r|im
sapporo|Sapporo Premium|Sapporo|Japón|m|#D7DADD|#1B1B1B|#D8B04C|estrella|r|im
singha|Singha|Singha|Tailandia|m|#F5F0E0|#B78A1E|#D8B04C|sol|r|im
chang|Chang|Chang|Tailandia|v|#0E6B4A|#F2D379|#0E6B4A|sol|r|im
tsingtao|Tsingtao|Tsing/tao|China|v|#F2F4EE|#0C7A4C|#C8102E|escudo|r|im
cobra|Cobra|Cobra|Reino Unido|m|#E3B34A|#7B1218|#7B1218|corona|r|im
punk-ipa|BrewDog Punk IPA|Punk/IPA|Reino Unido|m|#2C9FD6|#fff|#2C9FD6|lupulo|t|im
newcastle|Newcastle Brown Ale|Newcastle|Reino Unido|t|#E3BB4B|#1F3565|#1F3565|estrella|t|im
quilmes|Quilmes|Quilmes|Argentina|m|#2D7DC1|#fff|#2D7DC1|corona|r|im
polar|Polar Pilsen|Polar|Venezuela|t|#F3F6F8|#1C4C9A|#1C4C9A|estrella|r|im
presidente|Presidente|Presi/dente|R. Dominicana|v|#0D6E3E|#F0D46C|#D8B04C|escudo|r|im
otra-artesana|Artesana de las raras|Arte/sana|Vete a saber|m|#F06C4F|#fff|#222|lupulo|t|pr
otra-blanca|Marca blanca sin nombre|Cerve/za|El súper|m|#F2F2F2|#333|#999|corona|r|es
otra-grifo|Caña de lo que haya|De/grifo|El bar|m|#F0B323|#4B1A0D|#F0B323|corona|r|es`;
// Destilados: id|nombre|etiqueta|familia|color botella|color etiqueta|color texto|refresco habitual
const CUBATAS = `
barcelo|Barceló|Barceló|Ron|#8A3F12|#F4E6C5|#7A1B1B|cola
brugal|Brugal|Brugal|Ron|#A9551A|#F7F1E1|#1F3F7C|cola
havana|Havana Club|Havana/Club|Ron|#B4611D|#F6EEDB|#B3151E|cola
cacique|Cacique|Cacique|Ron|#7A3512|#C8202B|#FFE08A|cola
bacardi|Bacardí|Bacardí|Ron|#DCEAEF|#F7F7F7|#B3151E|cola
matusalem|Matusalem|Matu/salem|Ron|#7C3410|#EBDCB4|#3A1C0C|cola
legendario|Legendario|Legen/dario|Ron|#6E2C0E|#E9C761|#7A1218|cola
arehucas|Arehucas|Arehucas|Ron|#A2551A|#F5E9C9|#1D5B3A|cola
pampero|Pampero|Pampero|Ron|#7A3512|#E7D6A6|#2A1A10|cola
negrita|Negrita|Negrita|Ron|#5C230C|#D5302B|#fff|cola
malibu|Malibú|Malibú|Ron|#F7F7F5|#F7F7F5|#C2561B|pina
beefeater|Beefeater|Beef/eater|Ginebra|#E6F0F2|#C8102E|#fff|tonica
larios|Larios|Larios|Ginebra|#E8F0EC|#F2C230|#8A1118|limon
seagrams|Seagram's|Sea/gram's|Ginebra|#CFE4E8|#F4F0E0|#17406B|tonica
tanqueray|Tanqueray|Tanque/ray|Ginebra|#1E8A55|#F4F0E0|#A3171E|tonica
bombay|Bombay Sapphire|Bombay|Ginebra|#4FA9DB|#EAF5FB|#1D3E85|tonica
puerto-indias|Puerto de Indias Fresa|Puerto/Indias|Ginebra|#F08CA5|#FFF4F6|#B02A52|lima
gordons|Gordon's|Gordon's|Ginebra|#1F7F4B|#F3D13A|#A3171E|tonica
hendricks|Hendrick's|Hen/drick's|Ginebra|#2A2523|#EFE4C8|#2A2523|tonica
nordes|Nordés|Nordés|Ginebra|#F3F6F8|#F3F6F8|#1E66A8|tonica
gin-mare|Gin Mare|Gin/Mare|Ginebra|#BFE0E6|#EAF6F8|#1B5A78|tonica
mg|MG|MG|Ginebra|#E8F0EC|#C8102E|#fff|limon
ballantines|Ballantine's|Ballan/tine's|Whisky|#B5651D|#EFE2BE|#1F3F6B|cola
jb|J&B|J&B|Whisky|#2F7A47|#F5CF1E|#C8102E|cola
dyc|DYC|DYC|Whisky|#A5561A|#F3E9CC|#A3171E|cola
johnnie|Johnnie Walker|Johnnie/Walker|Whisky|#A5561A|#C8102E|#F6E1A0|cola
jack|Jack Daniel's|Jack/Daniel's|Whisky|#8A3F12|#151515|#fff|cola
white-label|White Label|White/Label|Whisky|#B5651D|#F7F4EA|#A3171E|cola
jameson|Jameson|Jameson|Whisky|#2C6B40|#F2E9CD|#7A1B1B|gingerale
absolut|Absolut|Absolut|Vodka|#E4EFF4|#E4EFF4|#1D4FA0|limon
smirnoff|Smirnoff|Smir/noff|Vodka|#E8EEF0|#C8102E|#fff|limon
eristoff|Eristoff|Eristoff|Vodka|#E8EEF0|#1B1B1B|#fff|limon
moskovskaya|Moskovskaya|Mosko/vskaya|Vodka|#E8EEF0|#2C8A4A|#fff|naranja
grey-goose|Grey Goose|Grey/Goose|Vodka|#E3EDF3|#8FB2C9|#fff|limon
jagermeister|Jägermeister|Jäger|Licor|#1C4A2C|#E2752A|#fff|cola
licor43|Licor 43|43|Licor|#E8B62D|#C8202B|#fff|pina
garrafon|Garrafón de confianza|???|Misterio|#C9CDD0|#fff|#333|cola`;
const REFRESCOS = {
  cola: { n: 'Cola', c: '#5A2413' }, zero: { n: 'Cola zero', c: '#3D1A10' }, limon: { n: 'Limón', c: '#F5E27A' },
  naranja: { n: 'Naranja', c: '#F79A2E' }, tonica: { n: 'Tónica', c: '#DDEFF3' }, lima: { n: 'Lima-limón', c: '#E3F3DC' },
  gingerale: { n: 'Ginger ale', c: '#E9C77B' }, pina: { n: 'Piña', c: '#F7DB62' }, solo: { n: 'A palo seco', c: '#C98B45' },
};
// Tintos y más: id|nombre|descripción|color líquido|adorno|formatos|recipiente del dibujo|extra
const OTRAS = `
tinto-verano|Tinto de verano|Con limón|#A3183A|limon|tin|vaso
tinto-casera|Tinto con Casera|Con gaseosa|#B32148|limon|tin|vaso
clara-limon|Clara con limón|Media de cada|#F7D23E|limon|es|pinta
clara-casera|Clara con Casera|La de toda la vida|#F5C93A|espuma|es|pinta
calimocho|Kalimotxo|Vino y cola|#4A1020|hielo|tin|mini
sangria|Sangría|Con tropezones|#B01B36|naranja|tin|vaso
rebujito|Rebujito|De feria|#EDEBB0|menta|tin|vaso
vermut-rojo|Vermut rojo|De grifo y con aceituna|#7E2416|aceituna|ver|vaso
vermut-blanco|Vermut blanco|Con aceituna|#EBDD9D|aceituna|ver|vaso
vino-tinto|Vino tinto|Una copita|#7A1230|nada|vin|copa
vino-blanco|Vino blanco|Fresquito|#F0E29A|nada|vin|copa
vino-rosado|Vino rosado|Sin complejos|#F08FA0|nada|vin|copa
cava|Cava|Para brindar|#F3DE92|burbujas|vin|flauta
champan|Champán|Día de paga|#F1D777|burbujas|vin|flauta
manzanilla|Manzanilla o fino|Muy frío|#F1E6A8|nada|vin|copa
sidra|Sidra|Escanciada|#E9C84E|espuma|sid|vaso
mojito|Mojito|Con su menta|#DCEFC9|menta|coc|vaso
aperol|Aperol Spritz|Naranja radiactivo|#F9772B|naranja|coc|balon
gin-lemon|Gin lemon|Sin marca|#F5E68A|limon|cub|balon
margarita|Margarita|Con sal|#E5EFA6|limon|coc|balon
agua-valencia|Agua de Valencia|De agua, poco|#F8B133|naranja|coc|balon
pina-colada|Piña colada|Con sombrillita|#FBF1C7|naranja|coc|balon
soju|Soju|Coreano y traicionero|#E4F1EC|nada|soj|vaso
pacharan|Pacharán|Con hielo|#A3202C|hielo|pac|vaso`;
// Chupitos: id|nombre|descripción|color, o colores de arriba abajo separados por "/"|adorno|extra
// Los de ron, ginebra, whisky, vodka y demás salen solos de CUBATAS, que llevan todos el tamaño chupito
const CHUPITOS = `
tequila|Tequila|Sal, limón y adentro|#EBD28A|limon
tequila-reposado|Tequila reposado|Con naranja y canela|#C98B2E|naranja
tequifresa|Tequifresa|El rosa que engaña|#F2708F|fresa
tequimango|Tequimango|Sabe a zumo. No lo es|#F9A21B|nada
tequipina|Tequila de piña|Vacaciones en un trago|#F7DB62|nada
tequisandia|Tequila de sandía|Verano concentrado|#EE4F5E|nada
tequilimon|Tequila de limón|El limón ya viene dentro|#D9E36A|limon
tequimelocoton|Tequila de melocotón|Con piel suave|#F7B27A|nada
tequicafe|Tequila de café|Despierta y tumba|#3A1D10|cafe
mezcal|Mezcal|Sabe a hoguera|#E9E2C4|naranja
orujo|Orujo blanco|Gallego y sin bromas|#EAF2F2|nada
hierbas|Orujo de hierbas|Invita la casa|#D9D943|nada
orujo-crema|Crema de orujo|La que repite tu suegra|#DDB98C|nada
orujo-miel|Orujo de miel|Para la garganta, dices|#E5A32B|nada
licor-cafe|Licor café|De Ourense al cielo|#2A130B|cafe
aguardiente|Aguardiente|Quita el frío y el habla|#EDF3F0|nada
cazalla|Cazalla|De barra a las siete|#F1F4EE|nada
anis|Anís|Huele a Navidad|#EEF4F6|nada
ron-miel|Ron miel|Acento canario|#C9781F|nada
hierbas-ibiza|Hierbas ibicencas|Con la isla dentro|#C9B52F|menta
limoncello|Limoncello|El final de toda pizza|#F4E23A|limon
licor-mora|Licor de mora|Tiñe la lengua|#5A1846|nada
licor-manzana|Licor de manzana|Verde semáforo|#8CCB3F|nada
licor-melocoton|Licor de melocotón|Dulce y a traición|#F6A968|nada
licor-avellana|Licor de avellana|Postre líquido|#A9662C|nada
licor-bellota|Licor de bellota|De Extremadura|#8A5424|nada
licor-platano|Licor de plátano|Amarillo sospechoso|#F3D64A|nada
licor-regaliz|Licor de regaliz|Negro y dulzón|#1E1416|nada
licor-fresa|Licor de fresa|Rojo piruleta|#E23A50|fresa
vodka-caramelo|Vodka caramelo|Como una chuche|#C9842F|nada
vodka-negro|Vodka negro|Ya verás los dientes|#17141C|nada
baileys|Baileys|El postre de los que no piden postre|#D2A981|nada
fireball|Whisky de canela|Fireball para los amigos|#CF6A1C|canela
amaretto|Amaretto|Almendra italiana|#A6501C|nada
sambuca|Sambuca|Con sus granos de café|#EFF3F2|cafe
grappa|Grappa|El orujo que veranea en Italia|#EFEBD2|nada
absenta|Absenta|El hada verde|#A8D65C|fuego
ratafia|Ratafía|Catalana y de nuez|#5B2E17|nada
cointreau|Cointreau|Naranja con apellidos|#F4EFE2|naranja
ponche|Ponche|El de la botella plateada|#8E4A1C|naranja
brandy|Brandy|Voz de abuelo|#A75A1D|nada
conac|Coñac|Brandy con idiomas|#B4651F|nada
sake|Sake|Japonés y templado|#F1F2E4|nada
pisco|Pisco|Que lo discutan Perú y Chile|#F0F1DF|limon
cachaza|Cachaza|La caipiriña sin rodeos|#EEF1E2|limon
b52|B-52|Tres pisos sin ascensor|#D98A2B/#E3C7A0/#3A1D10|fuego
kamikaze|Kamikaze|El nombre ya avisa|#DDEBC2|limon
semaforo|Semáforo|Tres colores, ninguna norma|#E0383E/#F5C52C/#3F9E4D|nada
chupito-casa|Chupito de la casa|Mejor no preguntar|#B9C84A|nada
chupito-sin|Chupito sin alcohol|De manzana o melocotón|#F2C46B|nada|sin`;

const tabla = t => t.trim().split('\n').map(l => l.split('|'));
const CATALOGO = [
  ...tabla(CERVEZAS).map(([id, n, l, o, g, c, tx, ch, e, tono, f, x]) => ({
    id, n, l, o, g, c, tx, ch, e, tono, k: 'cerveza', f: JUEGOS[f], sin: x === 'sin', lisa: x === 'lisa',
  })),
  ...tabla(CUBATAS).map(([id, n, l, o, b, c, tx, m]) => ({ id, n, l, o, b, c, tx, m, k: 'cubata', f: JUEGOS.cub })),
  ...tabla(OTRAS).map(([id, n, o, liq, ad, f, v]) => ({ id, n, o, liq, ad, v, k: 'otra', f: JUEGOS[f] })),
  ...tabla(CHUPITOS).map(([id, n, o, liq, ad, x]) => ({ id, n, o, liq, ad, k: 'chupito', f: JUEGOS.chu, sin: x === 'sin' })),
];
const DE_SIEMPRE = ['mahou-verde', 'mahou-roja', 'eg-especial', 'alhambra-verde', 'tinto-verano'];
