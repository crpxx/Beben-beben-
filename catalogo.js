// Catálogo de bebidas. Para añadir una cerveza basta con una línea más en CERVEZAS; un cóctel, en COCTELES.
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
  martini:{ n: 'Copa pequeña', cl: 12, v: 'copa' },
  corto:  { n: 'Vaso bajo', cl: 12, v: 'vaso' },
  taza:   { n: 'Taza', cl: 20, v: 'vaso' },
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
  vin: ['copa'], ver: ['vermut','sidra'], pac: ['vermut','chupito','sidra'], coc: ['coctel','sidra','maceta'], mar: ['martini','coctel'], baj: ['corto','sidra'], lar: ['sidra','coctel','maceta'], fla: ['copa','coctel'], taz: ['taza','corto','sidra'], chu: ['chupito'], soj: ['sojin','bot36'], sid: ['culin','sidra','bot75'],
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

// Cócteles, dentro de Cubatas: id|nombre|descripción|color, o colores de arriba abajo separados por "/"|adornos|vaso|extra
// extra: "una" = se pide en femenino, "sin" = sin alcohol, o los formatos de JUEGOS si no son los de su vaso
const COCTELES = `
mojito|Mojito|Con su menta|#DCEFC9|menta lima|largo|coc
aperol|Aperol Spritz|Naranja radiactivo|#F9772B|naranja|balon
gin-lemon|Gin lemon|Sin marca|#F5E68A|limon|balon|cub
margarita|Margarita|Con sal|#E5EFA6|sal lima|margarita|una
agua-valencia|Agua de Valencia|De agua, poco|#F8B133|naranja|balon|una
pina-colada|Piña colada|Con sombrillita|#FBF1C7|pina sombrilla|huracan|una coc
daiquiri|Daiquiri|Ron, lima y listo|#EEF3D2|lima|coupe
daiquiri-fresa|Daiquiri de fresa|Un granizado con carrera|#EE4B62|fresa|coupe
hemingway|Hemingway Daiquiri|Sin azúcar y con novela|#F4C9B8|lima|coupe
cuba-libre|Cuba libre|El abuelo del cubata|#5A2413|lima|largo|cub
mai-tai|Mai Tai|Hawái en vaso bajo|#C9621F/#F3B04A|menta lima|bajo
zombie|Zombie|El nombre es literal|#C8322B/#F29A2E|menta cereza|largo
hurricane|Hurricane|De Nueva Orleans|#E0413A/#F58A3C|naranja cereza|huracan
dark-stormy|Dark 'n' Stormy|Tormenta con jengibre|#6B2E12/#E2B765|lima|largo
planters-punch|Planter's Punch|Ponche de Jamaica|#D9482E/#F7A93B|naranja cereza|largo
painkiller|Painkiller|No sale en el prospecto|#F8DE9A|pina canela|huracan
el-presidente|El Presidente|Cubano y de traje|#D9772E|naranja|coupe
mary-pickford|Mary Pickford|Cine mudo en rosa|#F29AA0|cereza|coupe|una
jungle-bird|Jungle Bird|Pájaro de cuidado|#C4362B|pina|bajo
bahama-mama|Bahama Mama|Suena a canción de verano|#E4572E/#F9B53C|pina cereza|huracan|una
canchanchara|Canchánchara|La cubana con miel|#EBCB74|lima|bajo|una
ti-punch|Ti' punch|Martinica en tres tragos|#EFE9B8|lima|bajo
hot-buttered-rum|Ron caliente con mantequilla|Con manta y sofá|#C98438|canela|taza-cafe
caipirinha|Caipiriña|Brasil a golpe de lima|#DDECB0|lima|bajo|una
caipiroska|Caipiroska|La prima rusa|#E6F0C6|lima|bajo|una
batida-coco|Batida de coco|Playa sin arena|#FAF7EC|canela|largo|una
gin-fizz|Gin fizz|Con su espumita|#F6EFB4|espuma limon|largo
ramos-fizz|Ramos Gin Fizz|Doce minutos agitando|#FAF3DC|espuma|largo
tom-collins|Tom Collins|Limonada de mayores|#F3EFC0|limon cereza|largo
john-collins|John Collins|El hermano de Tom|#EFDFA0|limon cereza|largo
dry-martini|Dry martini|Agitado, no revuelto|#EFF1DC|aceituna|martini
dirty-martini|Dirty martini|Con el agua de las aceitunas|#D9D9A0|aceituna|martini
gibson|Gibson|Martini con cebolleta|#EFF1DC|cebolleta|martini
negroni|Negroni|Amargo y elegante|#C1301F|naranja|bajo
negroni-sbagliato|Negroni sbagliato|Error con burbujas|#D9482E|naranja burbujas|bajo
white-negroni|White Negroni|El rubio de la familia|#EEDF8E|limon|bajo
gimlet|Gimlet|Detective privado|#DDEBB4|lima|coupe
clover-club|Clover Club|Rosa y con bigote|#EE8FA2|espuma frambuesa|coupe
white-lady|White Lady|Señora de blanco|#F6F2DE|espuma limon|coupe|una
singapore-sling|Singapore Sling|Largo como el vuelo|#E8505B/#F7A07A|pina cereza|largo
french-75|French 75|Burbujas con mala idea|#F4E9A8|burbujas limon|flauta
bramble|Bramble|Mora sobre hielo picado|#7A2352/#EFE3E8|mora limon|bajo
aviation|Aviation|Color cielo al anochecer|#B9B0DC|cereza|coupe
last-word|Last Word|La última palabra|#CFE09A|lima|coupe
bees-knees|Bee's Knees|Ginebra con miel|#F2D272|limon|coupe
southside|Southside|Mojito con corbata|#DDEBC0|menta|coupe
corpse-reviver|Corpse Reviver n.º 2|Levanta muertos, dicen|#F2EDC8|naranja|coupe
vesper|Vesper|El de James Bond|#F1EFD2|limon|martini
hanky-panky|Hanky Panky|Travieso y londinense|#A8401F|naranja|coupe
pink-lady|Pink Lady|Rosa sin disculpas|#F58FA5|espuma cereza|coupe|una
basil-smash|Gin Basil Smash|Albahaca a mazazos|#A9CC6A|menta|bajo
porn-star|Pornstar Martini|Con maracuyá y chupito de cava|#F6B02E|espuma maracuya|coupe
cosmopolitan|Cosmopolitan|Cuatro amigas en Nueva York|#E8587A|naranja|martini
bloody-mary|Bloody Mary|Gazpacho con vodka|#C5301F|apio limon|largo
moscow-mule|Moscow Mule|En su taza de cobre|#E9D9A0|menta lima|taza
sex-beach|Sex on the Beach|Mejor en vaso que en la arena|#E5484A/#F9A83A|naranja|huracan
espresso-martini|Espresso Martini|El café de las once de la noche|#2E160C|crema cafe|martini
black-russian|Black Russian|Café, vodka y noche|#2A130B|nada|bajo
white-russian|White Russian|El del Gran Lebowski|#F3E6D0/#4A2414|nada|bajo
screwdriver|Destornillador|Vodka con naranja|#F9A530|naranja|largo
harvey-wallbanger|Harvey Wallbanger|Destornillador con Galliano|#F7B733|naranja cereza|largo
blue-lagoon|Blue Lagoon|Azul piscina|#1FA6D9|limon cereza|huracan
sea-breeze|Sea Breeze|Arándano y brisa|#E3546A|lima|largo
greyhound|Greyhound|Vodka con pomelo|#F6B79C|pomelo|largo
salty-dog|Salty Dog|El galgo, con sal|#F6B79C|sal pomelo|largo
lemon-drop|Lemon Drop|Caramelo de limón|#F6E86E|sal limon|martini
appletini|Appletini|Verde manzana|#A9D653|manzana|martini
french-martini|French Martini|Piña y frambuesa|#D9607A|espuma frambuesa|martini
long-island|Long Island Iced Tea|De té no lleva nada|#A9561F|limon|largo
tequila-sunrise|Tequila Sunrise|Amanece en el vaso|#FBC23A/#F58A2E/#D9263E|naranja cereza|largo
paloma|Paloma|La favorita de México|#F7B7A6|sal pomelo|largo|una
michelada|Michelada|Cerveza con picante|#D9822B|sal lima|largo|una
margarita-fresa|Margarita de fresa|Rosa y con sal|#EF5870|sal fresa|margarita|una
margarita-mango|Margarita de mango|Tropical y con sal|#F9A72B|sal lima|margarita|una
margarita-picante|Margarita picante|Con jalapeño|#D9E68E|sal guindilla|margarita|una
tommys|Tommy's Margarita|Con sirope de agave|#EBE7A2|sal lima|bajo|una
charro-negro|Charro negro|Tequila con cola|#4A1E10|sal lima|largo
diablo|El Diablo|Tequila, cassis y jengibre|#A8264A/#EBC27A|lima|largo
naked-famous|Naked and Famous|Mezcal con descaro|#F2A04E|nada|coupe
oaxaca|Oaxaca Old Fashioned|Clásico con humo|#C4742A|naranja|bajo
mezcalita|Mezcalita|Margarita de hoguera|#E9E3A0|sal naranja|margarita|una
old-fashioned|Old Fashioned|Clásico hasta en el nombre|#C2691F|naranja cereza|bajo
manhattan|Manhattan|Rascacielos con cereza|#A33A1A|cereza|martini
whisky-sour|Whisky sour|Con su espumita|#F0B848|espuma cereza|bajo
new-york-sour|New York Sour|Con sombrero de vino|#7E1A33/#F0B848|limon|bajo
mint-julep|Mint Julep|Carreras de caballos|#DDB56A|menta|bajo
boulevardier|Boulevardier|El Negroni del whisky|#B0361C|naranja|bajo
sazerac|Sazerac|Nueva Orleans, 1850|#CF7A2C|limon|bajo
penicillin|Penicillin|Para el catarro no vale|#EBC362|limon|bajo
rob-roy|Rob Roy|Manhattan con falda|#A84A1E|cereza|martini
rusty-nail|Rusty Nail|Clavo oxidado|#C9782A|limon|bajo
godfather|Godfather|Una oferta con amaretto|#BE6A24|nada|bajo
irish-coffee|Café irlandés|Con su capa de nata|#2E160C|crema|taza-cafe
hot-toddy|Hot Toddy|El remedio de la abuela escocesa|#DDA044|limon canela|taza-cafe
horses-neck|Horse's Neck|Con la piel del limón|#E0A848|limon|largo
paper-plane|Paper Plane|A partes iguales|#EF7F3C|nada|coupe
gold-rush|Gold Rush|Fiebre del bourbon|#EBB445|limon|bajo
lynchburg|Lynchburg Lemonade|Limonada de Tennessee|#F2D574|limon|largo|una
sidecar|Sidecar|En moto y con coñac|#EDB65A|sal limon|coupe
brandy-alexander|Brandy Alexander|Batido con apellido|#E6CDA8|crema canela|coupe
stinger|Stinger|Pica a menta|#D79A48|menta|coupe
between-sheets|Between the Sheets|Entre sábanas|#F0C878|limon|coupe
pisco-sour|Pisco sour|Perú en copa|#F3EDB8|espuma canela|coupe
chilcano|Chilcano|Pisco con ginger ale|#EFDC9C|lima|largo
piscola|Piscola|Chile un viernes|#5A2413|lima|largo|una
fernandito|Fernandito|Fernet con cola, a la argentina|#2E130A|espuma|largo
terremoto|Terremoto|Chileno y con helado|#EBCF7A|crema fresa|largo
amaretto-sour|Amaretto sour|Almendra con limón|#E9A94A|espuma cereza|bajo
grasshopper|Grasshopper|Menta con chocolate|#A9DDB4|menta|coupe
golden-cadillac|Golden Cadillac|Dulce y con chófer|#F3E08C|canela|coupe
alexander|Alexander|Ginebra con nata|#F2E6CF|canela|coupe
barracuda|Barracuda|Ron, piña y cava|#F6CE4A|lima cereza|balon|una
campari-spritz|Campari Spritz|El amargo de la terraza|#D9322B|naranja|balon
hugo|Hugo Spritz|Saúco y menta|#E6EDC2|menta lima|balon
limoncello-spritz|Limoncello Spritz|Amalfi con burbujas|#F6E45E|limon menta|balon
americano|Americano|Italiano, pese al nombre|#C23A28|naranja|largo
garibaldi|Garibaldi|Campari con naranja|#F26A3A|naranja|largo
bellini|Bellini|Melocotón de Venecia|#F9BE93|burbujas|flauta
rossini|Rossini|El Bellini de fresa|#EE5E70|burbujas fresa|flauta
mimosa|Mimosa|Excusa para el desayuno|#FBB83E|burbujas naranja|flauta|una
kir|Kir|Vino blanco con cassis|#D98A96|nada|flauta
kir-royale|Kir Royale|El Kir, con champán|#C24A66|burbujas mora|flauta
champagne-cocktail|Cóctel de champán|Con terrón de azúcar|#F0C566|burbujas cereza|flauta
black-velvet|Black Velvet|Cerveza negra y champán|#25120C|burbujas|flauta
leche-pantera|Leche de pantera|Legionaria y con canela|#F8F1E2|canela|largo|una
carajillo|Carajillo|Café con intenciones|#34180C|canela cafe|taza-cafe|baj
carajillo-43|Carajillo 43|A la mexicana, con hielo|#DFA64A/#34180C|cafe|bajo
barraquito|Barraquito|Tenerife por capas|#FBF3E2/#8A4F28/#2E160C/#F2E2BE|limon canela|taza-cafe|baj
sol-y-sombra|Sol y sombra|Anís y brandy|#F0E6CC/#8A4A1C|nada|bajo
queimada|Queimada|Con conxuro y fuego|#C98A3E|fuego|taza-cafe|una
porto-tonico|Porto tónico|Oporto en terraza|#F0EBC4|naranja menta|balon
pimms|Pimm's Cup|Wimbledon con pepino|#B9572A|pepino fresa|largo
pantera-rosa|Pantera rosa|Batido con ron|#F6A9BC|fresa|huracan|una
san-francisco|San Francisco|Todo zumo y sombrilla|#F9B53C/#E8404A|naranja sombrilla|huracan|sin
mojito-sin|Mojito sin alcohol|La menta, intacta|#DCEFC9|menta lima|largo|sin
colada-sin|Piña colada sin alcohol|Toda la playa, nada de ron|#FBF1C7|pina sombrilla|huracan|una sin
shirley-temple|Shirley Temple|Granadina y rizos|#F2A65A/#E0303E|cereza limon|largo|sin
virgin-mary|Virgin Mary|El Bloody sin vodka|#C5301F|apio limon|largo|sin
limonada-menta|Limonada con menta|La sensata de la mesa|#EFF0B0|limon menta|largo|una sin`;

const tabla = t => t.trim().split('\n').map(l => l.split('|'));
// El vaso de cada cóctel y los tamaños en que se sirve
const COPAS = { martini: 'mar', coupe: 'mar', margarita: 'coc', bajo: 'baj', largo: 'lar', huracan: 'lar', balon: 'coc', flauta: 'fla', taza: 'lar', 'taza-cafe': 'taz' };
const CATALOGO = [
  ...tabla(CERVEZAS).map(([id, n, l, o, g, c, tx, ch, e, tono, f, x]) => ({
    id, n, l, o, g, c, tx, ch, e, tono, k: 'cerveza', f: JUEGOS[f], sin: x === 'sin', lisa: x === 'lisa',
  })),
  ...tabla(CUBATAS).map(([id, n, l, o, b, c, tx, m]) => ({ id, n, l, o, b, c, tx, m, k: 'cubata', f: JUEGOS.cub })),
  ...tabla(COCTELES).map(([id, n, o, liq, ad, v, x = '']) => {
    const e = x.split(' ');
    return { id, n, o, liq, ad: ad.split(' '), v, k: 'cubata', coctel: 1, una: e.includes('una'), sin: e.includes('sin'), f: JUEGOS[e.find(q => JUEGOS[q]) || COPAS[v]] };
  }).sort((a, b) => a.sin - b.sin || a.n.localeCompare(b.n, 'es')),
  ...tabla(OTRAS).map(([id, n, o, liq, ad, f, v]) => ({ id, n, o, liq, ad, v, k: 'otra', f: JUEGOS[f] })),
  ...tabla(CHUPITOS).map(([id, n, o, liq, ad, x]) => ({ id, n, o, liq, ad, k: 'chupito', f: JUEGOS.chu, sin: x === 'sin' })),
];
const DE_SIEMPRE = ['mahou-verde', 'mahou-roja', 'eg-especial', 'alhambra-verde', 'tinto-verano'];
