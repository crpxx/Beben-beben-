'use strict';
// Segunda tanda de cartas (2027-01-02): se suman a las de cartas.js, con las mismas normas de la casa.
// Salen de bancos de preguntas con licencia libre (MIT), escogidas, traducidas y reescritas, y de cartas propias.
// Los autores y sus licencias están en cartas-licencias.txt. Antes de añadir otro banco, comprobar que su licencia lo permite.
const sumar = (mazo, nivel, t, leer = renglones) => { mazo[nivel].push(...leer(t)); };
const sumarPalabras = l => { for (const [c, t] of Object.entries(l)) PALABRAS[c] = PALABRAS[c] ? `${PALABRAS[c]}|${t}` : t; };

/* ---------- El impostor ---------- */
sumarPalabras({
  'Comida y bebida': 'Cachopo|Fabada|Torrijas|Salmorejo|Huevos rotos|Boquerones en vinagre|Arroz con leche|Cochinillo|Fideuá|Callos|Horchata|Algodón de azúcar|Chicle|Guacamole|Ramen|Percebes|Morcilla|Brócoli|Piña|Ajo|Coco|Sopa|Nuggets|Gofre|Lasaña|Tarta de cumpleaños|Perrito caliente|Queso azul|Polvorón|Mojito|Setas|Natillas|Potito|Espárragos|Wasabi|Alcachofa|Mazapán|Ostras|Pan de molde|Huevo frito|Cacahuetes|Sidra',
  Sitios: 'Las Vegas|Venecia|Tanatorio|Chiringuito|Plaza de toros|Polo Norte|Parque acuático|Estación de esquí|Mercadillo|Notaría|Quirófano|Lavandería|Vertedero|Faro|Desguace|Japón|Vaticano|Hollywood|Gibraltar|Sala de espera|Azotea|Trastero|Guardería|Área de servicio|Balneario|Submarino|Isla desierta|Castillo|Tienda de campaña|Bazar|Estanco|Asturias|Roma|Convento|Juzgado|Centro comercial|Cabina de avión|Bolera|Sala de escape|Probador',
  'Gente famosa': 'Ana Obregón|Isabel Pantoja|David Bisbal|Alejandro Sanz|Joaquín Sabina|Lola Flores|Camarón|Santiago Segura|Andreu Buenafuente|Pau Gasol|Alexia Putellas|Jordi Hurtado|Pablo Motos|Jesús Calleja|Chenoa|Aitana|Melendi|Estopa|Will Smith|Brad Pitt|Madonna|Lady Gaga|Elon Musk|El Papa|Charles Chaplin|Mozart|Colón|Frida Kahlo|Tutankamón|Maradona|Usain Bolt|Mike Tyson|Britney Spears|Freddie Mercury|Steve Jobs|Sherlock Holmes',
  'Cine y series': 'El juego del calamar|Cars|Médico de familia|Los Serrano|Cuéntame|El hormiguero|Gran Hermano|Pasapalabra|Supervivientes|La isla de las tentaciones|Masterchef|Crepúsculo|Avatar|Grease|Dirty Dancing|Indiana Jones|Piratas del Caribe|E.T.|King Kong|Drácula|Los Vengadores|Los Cazafantasmas|Scary Movie|Regreso al futuro|El exorcista|Ocho apellidos vascos|Mary Poppins|Los Picapiedra|Doraemon|Mario Bros|Shin Chan|Los Teletubbies|House|The Office|Peppa Pig|Chucky',
  Animales: 'Capibara|Ornitorrinco|Mofeta|Mapache|Caracol|Koala|Gorila|Hiena|Armadillo|Pavo real|Buitre|Cigüeña|Gaviota|Piraña|Pez globo|Caballito de mar|Langosta|Mejillón|Sanguijuela|Tarántula|Escorpión|Garrapata|Luciérnaga|Abeja|Mantis religiosa|Camaleón|Dragón de Komodo|Cobra|Búho|Ballena|Foca|Oso polar|Burro|Oveja|Cabra|Jabalí|Hámster|Topo|Ajolote|Bogavante',
  Cosas: 'Peine|Tendedero|Colador|Sacacorchos|Porrón|Flotador|Cojín|Paracaídas|Báscula|Linterna|Hucha|Candado|Columpio|Bolsa de basura|Sobre|Dado|Cometa|Pinza de la ropa|Calculadora|Muleta|Ventilador|Grapadora|Silbato|Corona|Bola de discoteca|Estropajo|Felpudo|Váter|Plancha|Alfombra|Brújula|Ataúd|Chupete|Extintor|Imán|Cremallera|Bombona de butano|Cinta adhesiva|Servilleta|Palillo',
  Oficios: 'Notario|Tatuador|Monja|Apicultor|Paparazzi|Antidisturbios|Deshollinador|Ginecólogo|Forense|Inspector de Hacienda|Opositor|Trapecista|Buzo|Cartero|Basurero|Domador|Sumiller|Arqueólogo|Mayordomo|Cajero|Niñera|Repartidor|Churrero|Sepulturero|Carcelero|Modelo|Teleoperador|Afilador|Minero|Humorista|Psicólogo|Cazatalentos|Juez|Masajista|Podólogo|Alcalde',
  'Muy de aquí': 'El aperitivo|La sobremesa|El botellón|La cabalgata|El Rocío|La paga extra|Las croquetas de la abuela|Un encierro|La persiana|El brasero|La mesa camilla|El tupper de tu madre|El chiringuito|Las oposiciones|La charanga|Un tablao|El Cola Cao|La quiniela|El gotelé|El cordón del teléfono|La Vuelta a España|El toro de Osborne|Una romería|El bingo|El tute|Un chotis|La jota|Los carnavales de Cádiz|El Pilar|La Diada|El anís|Una capea|Las migas|Pedir la vez',
  'Ropa y complementos': 'Tanga|Tacones|Bañador|Calzoncillos|Sujetador|Gorro de lana|Corbata|Pajarita|Bufanda|Vestido de novia|Disfraz|Chándal|Pijama|Vaqueros|Riñonera|Kimono|Liguero|Pasamontañas|Zuecos|Alpargatas|Poncho|Faja|Traje de flamenca|Traje de luces|Albornoz|Camisa hawaiana|Calcetines con sandalias|Mallas|Pendientes|Anillo de compromiso|Minifalda|Gabardina|Manoplas|Capa|Boina|Chaleco reflectante|Pestañas postizas|Cinturón|Uniforme|Tirantes',
  'Deporte y juego': 'Penalti|Tarjeta roja|Boxeo|Sumo|Petanca|Futbolín|Billar|Dardos|Ajedrez|Póker|Parchís|Monopoly|Escondite|Yoga|Surf|Pádel|Golf|Esquí|Maratón|Natación sincronizada|Salto con pértiga|Karaoke|Comba|Dominadas|Agujetas|Buceo|Puenting|Lucha libre|Kárate|Curling|Patinaje sobre hielo|Ciclismo|Gol en propia puerta|Fuera de juego|Trampolín|Piedra, papel o tijera|Tres en raya|Strip póker|La gallinita ciega|Twister',
  'Cosas que no se tocan': 'Amor|Celos|Envidia|Resaca|Vergüenza|Karma|Lunes|Herencia|Secreto|Mentira|Divorcio|Infancia|Pesadilla|Hipoteca|Chantaje|Venganza|Silencio|Nostalgia|Suerte|Maldición|Cotilleo|Orgullo|Aburrimiento|Hambre|Cosquillas|Despedida|Milagro|Jubilación|Fama|Traición|Pereza|Propina|Excusa|Fracaso|Puntualidad|Ironía|Pánico|Huelga|Mudanza|Apodo',
  'Picantes (+18)': 'Azotes|Masturbación|Dominatriz|Mordaza|Pinzas para pezones|Masaje erótico|Bolas chinas|Sexo telefónico|Club de intercambio|Mirón|Porno casero|Sugar daddy|Infidelidad|Dirty talk|Cama de agua|Sexo en la playa|Chocolate líquido|Ropa interior comestible|Muñeca hinchable|Primera vez|Polvo mañanero|Cuarto oscuro|Nudes|Bondage|Bata de médico sexi|Gemido|Condón roto|Test de embarazo|Sexo tántrico|Morderse el labio|Glory hole|Sesenta y nueve|Voyeur|Body de encaje|Paja|Exhibicionista|Línea erótica|Ligar en el gimnasio|Vecinos ruidosos|Aceite de masaje',
  'Raras y extremas': 'Sonambulismo|Trasplante de pelo|Enema|Liposucción|Reencarnación|Vudú|Embalsamar|Hormigas en la cama|Lobotomía|Sudor de axila|Uñas del pie|Cera en los oídos|Gusano en la manzana|Despertar en una morgue|Casarse con un peluche|Urna con cenizas|Tercer pezón|Sanguijuelas|Necrológica|Eructo|Juanete|Silla eléctrica|Alienígena|Búnker nuclear|Clonar a tu ex|Muñeca de porcelana|Payaso asesino|Viaje astral|Leche caducada|Verruga|Ojo de cristal|Cadáver en el maletero|Amputación|Hipnosis|Espiritismo|Sacamuelas|Lavado de estómago|Comer tierra',
});

/* ---------- La bomba ---------- */
sumar(TEMAS, 'suave', `
Cosas que se hacen con los ojos cerrados
Cosas que pinchan
Cosas que hacen ruido de noche
Cosas que tienen ruedas
Cosas que se pueden abrir
Cosas que llevan pilas
Cosas que vuelan y no son animales
Cosas que pesan más que tú
Cosas que se hinchan
Cosas que se derriten
Cosas que se regalan cuando no sabes qué regalar
Cosas que solo usas una vez al año
Cosas que dirías a un extraterrestre
Cosas que nunca prestarías
Cosas que están siempre pegajosas
Cosas que encuentras debajo del sofá
Cosas que dice el médico y asustan
Cosas que dice un profesor
Cosas que se dicen en un ascensor
Cosas que se gritan en un campo de fútbol
Cosas que salen mal en un viaje
Cosas que hace la gente en un atasco
Cosas que harías con un millón de euros
Cosas que meterías en una maleta para un mes
Cosas que te dan en una boda
Cosas que hay en el bolso de una abuela
Cosas que sabe hacer cualquier niño y tú ya no
Cosas que se comen con las manos
Cosas que se untan
Cosas que se comen frías
Cosas que se ponen encima de una tostada
Platos de cuchara
Postres
Salsas
Verduras que odiabas de pequeño
Ingredientes de una ensalada
Chuches de cuando eras pequeño
Marcas de galletas o cereales
Platos típicos de otros países
Animales que viven en el agua
Animales con más de cuatro patas
Animales que te encontrarías en un pueblo
Razas de perro
Árboles y flores
Ríos y montañas
Islas
Ciudades de Estados Unidos
Países que no salen nunca en las noticias
Comunidades autónomas
Playas
Monumentos famosos
Idiomas
Inventos
Personajes históricos
Villanos de película
Parejas famosas, reales o inventadas
Presentadores de televisión
Programas de televisión de antes
Concursos y realities
Dibujos animados de tu infancia
Videojuegos
Grupos de música
Canciones que se cantan en una verbena
Canciones con un nombre de persona
Juegos del patio del colegio
Asignaturas
Excusas para no hacer los deberes
Herramientas
Electrodomésticos
Muebles
Prendas de abrigo
Cosas que se ponen en la cabeza
Deportes con pelota
Deportes de los Juegos Olímpicos
Equipos de fuera de España
Palabras que empiezan por «zu»
Palabras que empiezan por «gua»
Palabras con «ñ»
Palabras que terminan en «eta»
Palabras que terminan en «azo»
Palabras que riman con «botella»
Palabras en inglés que usamos todos los días
Palabras que solo usan los mayores
Profesiones que no querrías tener
Supersticiones
Cosas que se dicen antes de soplar las velas
Propósitos de Año Nuevo que no se cumplen
Cosas que traen mala suerte
Cosas que siempre están ocupadas cuando las necesitas
`);
sumar(TEMAS, 'extremo', `
Cosas que no quieres oír de tu dentista
Cosas que no quieres oír de tu piloto de avión
Cosas que se pueden lamer
Cosas que no caben, aunque empujes
Cosas que se hacen mejor a oscuras
Cosas que empiezan bien y acaban en urgencias
Cosas que usarías de condón en una isla desierta
Cosas que dirías justo después de acabar
Cosas que se dicen cuando no se te levanta
Excusas para irte a casa después de un polvo
Ruidos que hace la gente en la cama
Motes para tus genitales
Famosos con los que te liarías
Personajes de dibujos que dan un morbo inexplicable
Profesiones con las que se liga
Olores que arruinan una cita
Señales de que tu cita es un asesino
Señales de que te están poniendo los cuernos
Maneras de decir «estoy cachondo» sin decirlo
Formas de decir «vomitar»
Formas de decir que alguien se ha muerto
Cosas que hace un borracho
Cosas que te pueden contagiar
Cosas que pueden salir de un cuerpo humano
Comidas que dan gases
Disfraces sexis que no deberían existir
Cosas que no quieres que tengan pelo
Cosas que esconderías antes de morirte
Cosas que pondrías en la lápida de un ex
Regalos pésimos para un aniversario
Canciones para echar un polvo
Canciones que bajarían cualquier erección
Sitios donde no se debe llevar tanga
Cosas que no quieres ver hacer a tus padres
Cosas que se pueden hacer en tres minutos
Delitos que cometerías si nadie se enterara
Cosas que dice alguien que miente fatal
Armas que podrías improvisar en este bar
Últimas palabras ridículas antes de morir
Cosas que dirías para que te echen de una boda
Cosas que no deberías hacer delante de un cura
Títulos para tu biografía sexual
Cosas que le pedirías a un esclavo por un día
Objetos de la cocina que dan malas ideas
`);
sumar(PRENDAS, 'suave', `
Cuenta la mentira más tonta que les colaste a tus padres.
Explica tu talento más inútil y haz una demostración.
Cuenta el regalo más raro que te han hecho.
Di qué comida odias y siempre finges que te gusta.
Cuenta el sitio más raro donde te has quedado dormido.
Confiesa el mote que te pusieron en casa.
Haz una lista rápida: tres manías tuyas que nadie ha notado.
Di la canción que te sabes entera y te da vergüenza.
Cuenta tu peor desastre en la cocina.
Di qué harías el primer día si fueras invisible.
Narra lo que pasa en la mesa como en un documental de animales.
Canta una canción infantil como si fuera heavy.
Haz el anuncio de lo que estás bebiendo.
Habla sin enseñar los dientes hasta la próxima bomba.
Di el abecedario al revés hasta donde llegues.
Inventa un eslogan para la persona de enfrente.
Acaba todas tus frases con «mi capitán» hasta la próxima bomba.
Cuenta cómo te ha ido el día en rima.
Haz de estatua hasta que alguien de la mesa se ría.
Explica una película en diez segundos y que la adivinen.
Cuenta la mayor bronca que te cayó de pequeño.
Enseña el último emoji que has usado y justifícalo.
Da un pronóstico del tiempo sobre el humor de la mesa.
Di a quién de la mesa le dejarías las llaves de casa y a quién no.
Habla de ti en tercera persona hasta la próxima bomba.
Haz la entrevista de después del partido: acabas de perder 7-0.
Cuenta la compra por internet de la que más te arrepientes.
Pide perdón a un objeto de la mesa. Con sentimiento.
Traduce a «idioma de abuela» lo último que ha dicho alguien.
Di quién de la mesa sobreviviría menos en el pueblo y por qué.
Imita a un famoso sin decir quién es.
Cuenta tu peor corte de pelo con todo detalle.
Inventa una palabra nueva y úsala hasta que cuele.
Da un discurso de agradecimiento: has ganado el premio a la siesta del año.
Recomienda este bar como si te pagaran por ello.
`);
sumar(PRENDAS, 'extremo', `
Cuenta tu peor beso, con olores incluidos.
Di a quién de la mesa elegirías para casarte, para un lío y para huir del país.
Confiesa la mayor tontería que has hecho por echar un polvo.
Cuenta tu peor lío de una noche sin decir el nombre.
Di qué es lo que te corta el rollo al instante.
Confiesa con qué famoso has tenido un sueño que no se cuenta.
Cuenta la vez que casi te pillan.
Ponle nota a tu último ex, como en una reseña de restaurante.
Lee la última búsqueda vergonzosa de tu móvil o invéntate una peor.
Cuenta lo más asqueroso que has aguantado por amor.
Di en voz alta la frase que peor te ha funcionado para ligar.
Confiesa de quién de la mesa has hablado mal y en qué consistía.
Cuenta tu mayor arrepentimiento amoroso en tres palabras.
Describe tu cuerpo desnudo como un agente inmobiliario.
Haz un anuncio de contactos brutalmente sincero sobre ti.
Di qué película porno se haría con tu profesión. Con título.
Cuenta el ridículo más grande que has hecho intentando seducir.
Confiesa un secreto que juraste no contar. Sin nombres.
Gime el estribillo de «Cumpleaños feliz».
Explica cómo se pone un condón usando la voz de tu profesor más serio.
Di qué tres cosas borrarían tus amigos de tu móvil si te murieras hoy.
Cuenta la mentira más gorda que has dicho en una cita.
Escribe en voz alta el mensaje que le mandarías hoy a tu ex. Sin enviarlo.
Di qué parte de tu cuerpo venderías y por cuánto.
Cuenta tu vómito más memorable.
Haz de sexólogo: la mesa te consulta un problema y lo resuelves.
Di quién de la mesa crees que tiene el cajón más peligroso.
Seduce a una croqueta, una aceituna o lo que haya en la mesa.
Confiesa algo que hayas robado, por pequeño que sea.
Lee la carta del bar con voz de línea erótica.
Cuenta la mayor locura que has hecho por celos.
Redacta tu esquela. Tiene que aparecer un motivo ridículo.
Di a quién de la mesa te comerías primero en un accidente de avión. Con guarnición.
Cuenta tu récord, el que sea, del que no presumirías ante tu madre.
Confiesa tu placer culpable más difícil de explicar.
Haz de cura: cada uno te confiesa un pecado y tú pones la penitencia. Nada de beber.
Di qué es lo más raro que te han pedido en la cama. O fuera.
Defiende en treinta segundos que Shrek es sexi.
Cuenta qué harías si te despertaras con el cuerpo de la persona de tu derecha.
Explica tu última ruptura como si fuera un parte de tráfico.
`);

/* ---------- Prohibido decirlo ---------- */
sumar(PROHIBIDAS, 'suave', `
Camaleón|color|cambiar|lengua|animal
Abanico|calor|mano|aire|flamenco
Vertedero|basura|tirar|camión|oler
Volcán|lava|montaña|erupción|fuego
Bufanda|cuello|frío|lana|invierno
Iglú|hielo|casa|esquimal|frío
Tatarabuelo|abuelo|familia|viejo|padre
Sonámbulo|dormir|andar|noche|despertar
Paracaídas|avión|saltar|caer|abrir
Momia|Egipto|vendas|muerto|pirámide
Chicle|masticar|globo|pegar|menta
Podio|ganar|medalla|primero|tres
Botijo|agua|barro|fresco|beber
Espantapájaros|campo|paja|cuervos|pájaro
Espejo|reflejo|cristal|mirarse|cara
Mudo|hablar|voz|callado|signos
Penalti|fútbol|portero|falta|gol
Vegano|carne|comer|animales|verdura
Eco|sonido|repetir|montaña|voz
Mochila|espalda|colegio|llevar|libros
Hipnosis|péndulo|dormir|ojos|mente
Gemelos|hermanos|iguales|dos|nacer
Buzón|carta|cartero|amarillo|correo
Karma|malo|volver|pasar|justicia
Hormiga|pequeña|reina|trabajar|insecto
Estatua|piedra|quieto|parque|museo
Campana|iglesia|sonar|metal|tocar
Nube|cielo|lluvia|blanca|algodón
Pulpo|tentáculos|mar|ocho|gallega
Extintor|fuego|rojo|apagar|incendio
Domingo|semana|misa|descansar|lunes
Turista|viajar|cámara|extranjero|visitar
Robot|máquina|metal|futuro|humano
Peluca|pelo|calvo|cabeza|falso
Embajador|país|representar|extranjero|político
Alergia|estornudar|polen|primavera|gato
Nido|pájaro|huevos|árbol|rama
Brújula|norte|aguja|perderse|dirección
Ventrílocuo|muñeco|voz|boca|hablar
Árbitro|silbato|tarjeta|partido|fútbol
Escondite|contar|buscar|jugar|niños
Aplauso|manos|teatro|ruido|público
Faro|luz|mar|barco|costa
Agujetas|deporte|doler|músculos|gimnasio
Crucigrama|palabras|letras|periódico|casillas
Rascacielos|alto|edificio|Nueva York|plantas
Telón|teatro|obra|abrir|escenario
Koala|eucalipto|Australia|árbol|dormir
Herencia|morir|dinero|familia|testamento
Carnaval|disfraz|febrero|Cádiz|fiesta
Ajo|vampiro|aliento|cocina|diente
Cremallera|pantalón|subir|abrir|botón
Hámster|rueda|jaula|ratón|mascota
Náufrago|isla|barco|solo|mar
Gazpacho|tomate|frío|sopa|verano
Ronquido|dormir|ruido|noche|nariz
Marciano|verde|planeta|espacio|extraterrestre
Bingo|números|cartón|cantar|línea
Mayordomo|servir|casa|rico|asesino
Huella|dedo|pie|policía|pisar
Flequillo|pelo|frente|cortar|peinado
Hoguera|fuego|San Juan|leña|quemar
Mimo|silencio|cara|blanca|gestos
Vergüenza|rojo|cara|ridículo|tímido
Parchís|dado|fichas|comer|tablero
Colchoneta|hinchar|piscina|flotar|gimnasia
Mapache|antifaz|basura|animal|cola
Sordo|oír|oreja|audífono|sonido
Trabalenguas|decir|tigres|rápido|lengua
Molino|viento|aspas|Quijote|harina
Canguro|saltar|Australia|bolsa|niños
Estornudo|nariz|resfriado|salud|moco
Cigüeña|bebé|París|pájaro|campanario
Mentira|verdad|nariz|Pinocho|engañar
Lunes|semana|trabajo|domingo|odiar
Persiana|ventana|bajar|luz|subir
`, leerProhibidas);
sumar(PROHIBIDAS, 'extremo', `
Erección|dura|levantar|pene|hombre
Masaje|espalda|manos|aceite|relajar
Cornudo|cuernos|engañar|pareja|infiel
Exhibicionista|gabardina|enseñar|desnudo|parque
Azote|culo|mano|pegar|cachete
Sobaco|axila|oler|brazo|pelo
Sugar daddy|viejo|dinero|joven|pagar
Eyaculación|semen|terminar|precoz|hombre
Virgen|primera|María|sexo|nunca
Swinger|pareja|intercambio|club|cambiar
Morbo|excitar|atraer|dar|prohibido
Estreñimiento|cagar|baño|fibra|ir
Eructo|boca|gas|ruido|cerveza
Gonorrea|enfermedad|sexo|contagiar|condón
Embarazo|nueve|barriga|bebé|meses
Escote|pecho|vestido|tetas|mirar
Dominatriz|látigo|cuero|mandar|sumiso
Fetiche|pies|gustar|raro|excitar
Muñeca hinchable|aire|plástico|sexo|mujer
Infierno|demonio|fuego|malo|cielo
Cementerio|muerto|tumba|enterrar|flores
Verdugo|hacha|matar|cabeza|capucha
Veneno|matar|beber|serpiente|manzana
Secuestro|rescate|dinero|persona|policía
Cadáver|muerto|cuerpo|asesino|enterrar
Ataúd|muerto|madera|enterrar|caja
Próstata|hombre|médico|dedo|culo
Bragas|ropa|interior|mujer|culo
Calentón|ganas|sexo|caliente|cachondo
Morreo|beso|lengua|boca|largo
Ex|pareja|novio|antes|dejar
Polvo|sexo|limpiar|echar|cama
Posturitas|sexo|cama|yoga|perrito
Ligue|noche|discoteca|conocer|cita
Arnés|cuero|correa|atar|escalada
Piojos|cabeza|picar|pelo|colegio
Sarna|picar|piel|perro|gusto
Bidé|baño|agua|culo|lavar
Cistitis|mear|escocer|orina|infección
Pagafantas|invitar|amigo|ligar|película
`, leerProhibidas);

/* ---------- Yo nunca ---------- */
sumar(NUNCA, 'suave', `
me he inventado una excusa médica para librarme de un plan.
he creado un grupo de WhatsApp igual que otro, pero sin una persona.
he contado la misma anécdota dos veces a la misma gente.
he hecho trampas al Monopoly.
he terminado una partida de Monopoly.
he presumido de algo que en realidad hizo otro.
me he cruzado de acera para no saludar.
he puesto los ojos en blanco pensando que no me veían.
he discutido con un amigo por una chorrada y hemos estado días sin hablarnos.
me ha caído fatal la pareja de un amigo y he sonreído.
he devuelto ropa prestada con una mancha y cara de póker.
he estrenado ropa con la etiqueta puesta para devolverla.
he escrito una carta de amor que nunca mandé.
he cambiado de ruta para cruzarme «por casualidad» con alguien.
he ensayado delante del espejo lo que le iba a decir a alguien.
he escrito y borrado el mismo mensaje veinte veces.
me he enamorado de alguien en el transporte público durante tres paradas.
he dejado a alguien por mensaje.
he tenido una cita a ciegas.
me han dejado plantado.
he mirado el horóscopo de alguien para ver si pegábamos.
he dormido una siesta en el baño del trabajo.
he ido a una reunión sin saber de qué iba.
he culpado a un compañero de un error mío.
he mandado al grupo del trabajo un mensaje que no era para ese grupo.
he buscado otro trabajo en horas de trabajo.
he fingido que se me cortaba la videollamada.
me he llevado bolígrafos, folios o algo peor de la oficina.
he estado en una reunión en pijama de cintura para abajo.
he apuntado cosas muy serio sin estar apuntando nada.
he llorado en el baño del trabajo.
he fingido haber visto una película que todo el mundo adora.
le he reventado el final de una serie a alguien.
me ha gustado un personaje de dibujos animados.
he dormido con la luz encendida por una película de miedo.
he comprado un disco, un libro o un juego solo por la portada.
me he aprendido una coreografía entera en mi cuarto.
he perdido un zapato de fiesta.
he despertado en un sitio y he tardado en saber dónde estaba.
he pedido comida a las cinco de la mañana.
he bailado solo en mitad de la pista.
he llamado a alguien por otro nombre durante toda una noche.
he visto amanecer sin haberme acostado.
he perdido las llaves y he despertado a media casa.
me he olvidado de dónde había aparcado.
he bailado encima de una mesa.
me he montado en el tren o en el autobús equivocado.
he echado el combustible que no era.
me he quedado tirado por no echar gasolina.
he falsificado una firma.
me he colado en el metro.
he copiado en un examen.
he ido a clase o al trabajo un día que era fiesta.
me he cortado el pelo yo solo y se ha notado.
he llorado al salir de la peluquería.
me he teñido de un color que no debía.
he gritado por una araña.
he tocado una valla electrificada.
me he subido encima de un animal que no era un caballo.
he probado la comida del perro o del gato.
me he comido un bicho a propósito.
he metido comida a escondidas en el cine.
he visto la misma película varias veces en el cine.
me he quedado dormido en un concierto, en el teatro o en misa.
me he duchado con ropa.
he hablado con un peluche siendo adulto.
he intentado eructar el abecedario.
me he hecho daño intentando impresionar a alguien.
he pintado la cara a alguien mientras dormía.
he criticado a alguien que estaba justo detrás.
he corregido una falta de ortografía por ganar una discusión.
he dado un teléfono falso.
he pedido un teléfono y luego no he llamado.
he mentido sobre mi edad, mi altura o mi peso.
he fingido hablar un idioma mejor de lo que lo hablo.
he cumplido un propósito de Año Nuevo entero.
he dejado el gimnasio antes de que llegara el segundo recibo.
he limpiado detrás de la nevera.
he metido todo en un armario porque venían visitas.
he pasado un día entero en la cama sin estar enfermo.
he salido en la tele.
he hablado con un famoso y he hecho el ridículo.
me he presentado a un casting.
he cantado delante de mucha gente.
he saltado en paracaídas, en parapente o de un puente con cuerda.
me he roto un hueso de la forma más tonta posible.
he pasado una noche en un hospital.
he caminado dormido.
he saludado efusivamente a un desconocido creyendo que era otra persona.
he preguntado de cuánto estaba a alguien que no estaba embarazada.
he sonreído a alguien que miraba al de detrás.
me he reído tanto que se me ha salido la bebida por la nariz.
me he peleado con una máquina expendedora.
he dicho «qué bebé tan guapo» sin pensarlo.
he tirado un regalo nada más irse quien me lo dio.
he llegado a una fiesta el día que no era.
me he quedado encerrado fuera de casa en pijama.
me he hecho el dormido para no dejar el asiento.
he hecho como que buscaba la cartera muy despacio.
he dicho «a ver si quedamos» deseando no quedar.
he comido en un bufé hasta ponerme malo.
me he quemado la lengua con una croqueta y lo he vuelto a hacer con la siguiente.
he colgado a mi madre y he dicho que no había cobertura.
he llamado a la puerta que no era con toda la confianza.
he mentido en este juego.
he descubierto jugando a esto algo que prefería no saber.
`);
sumar(NUNCA, 'extremo', `
he fantaseado con un profesor, un jefe o alguien a quien trato de usted.
me he acostado con alguien cuyo nombre no supe nunca.
me he acostado con alguien a quien conocía desde hacía menos de una hora.
me he acostado con alguien en la primera cita.
me he acostado con alguien diez años mayor que yo.
me he acostado con mi ex después de jurar que nunca más.
me he despertado, he mirado al lado y he pensado «madre mía».
me he hecho el dormido para librarme del sexo.
he estrenado ropa interior para alguien que ni se fijó.
he quedado con alguien de una aplicación y me he dado la vuelta al verle.
he besado a alguien solo para dar celos.
he besado a alguien de mi mismo sexo.
he besado a alguien y me ha entrado la risa.
he eructado en pleno morreo.
he tenido que disimular delante de mi pareja al cruzarme con un ex.
me ha gustado el hermano o la hermana de un amigo.
me ha puesto el padre o la madre de un amigo.
he tenido una videollamada sin ropa.
he ensayado poses para mandar una foto.
he tenido sexo por teléfono.
he llamado a una línea erótica por hacer la gracia.
he hecho un striptease para alguien.
he jugado al strip póker.
he estado en un sex shop y me he puesto a probar botones.
se me ha encendido un juguete en el peor momento posible.
he usado como juguete algo que no lo era.
he escondido un juguete a toda prisa porque venía alguien.
he usado esposas, cuerdas o una corbata.
he dado un azote y me he arrepentido del volumen.
he usado nata, chocolate o algo de la nevera.
he probado un afrodisíaco y solo me ha dado ardor.
he probado más posturas de las que sé nombrar.
me he lesionado por una postura.
he roto una cama.
he tirado una lámpara en plena faena.
lo he hecho con los calcetines puestos.
lo he hecho con la tele puesta y me he enterado de la trama.
lo he hecho en la ducha y ha sido mucho peor que en las películas.
lo he hecho en la cocina y luego se ha comido allí.
lo he hecho en un tren o en un avión.
lo he hecho en el monte y he vuelto con picaduras donde no se cuenta.
lo he hecho en un festival sin haberme duchado en dos días.
lo he hecho en una boda.
lo he hecho con alguien solo por su casa, su coche o su perro.
me han pillado mis padres.
he pillado yo a mis padres.
he pillado a un compañero de piso y he dicho «perdón, seguid».
he hablado de la lista de la compra en mitad del sexo.
he mirado la hora en mitad del sexo.
he llorado después del sexo.
he aplaudido o chocado los cinco al terminar.
me han dicho «¿ya?».
he durado menos que un anuncio.
he tenido que fingir un tirón para parar.
se me ha roto un preservativo y he envejecido diez años.
he comprado preservativos con la cara más seria del mundo.
me he hecho la prueba de embarazo, o la he esperado detrás de una puerta.
he tenido ladillas, hongos o algo que tampoco voy a contar.
he enseñado a un médico algo que me daba mucha vergüenza.
me he mirado ahí abajo con un espejo.
me he medido algo con una regla.
les he puesto nombre a mis genitales.
me he depilado yo solo y ha acabado en tragedia.
me he masturbado en el trabajo.
me he masturbado pensando en alguien de esta mesa.
me he masturbado por puro aburrimiento.
he visto porno con alguien que no era mi pareja.
he reconocido a alguien en un vídeo porno.
he intentado copiar algo del porno y ha sido un desastre.
he dejado porno a todo volumen sin los auriculares conectados.
he ido a un club de striptease.
he ido a una playa nudista y he mirado más de la cuenta.
he fantaseado con ir a un club de intercambio.
he propuesto un trío y me han dicho que no.
he estado con dos personas distintas el mismo fin de semana.
he cubierto los cuernos de un amigo.
he espiado la ubicación de alguien.
he abierto un perfil falso para cotillear.
he dicho «solo somos amigos» y era mentirísima.
he tenido un follamigo y he acabado pillado hasta las trancas.
he dicho «no busco nada serio» y quería boda.
he pensado en cómo sería besar a la persona de mi derecha.
he visto desnudo a alguien de esta mesa.
me he liado con alguien y a la mañana siguiente he bloqueado su número.
me he escapado por una ventana, una terraza o un patio.
he olvidado una prenda íntima en casa de alguien.
he vuelto a casa con ropa interior que no era mía.
he abierto la puerta medio desnudo a un repartidor.
me he quedado desnudo en público sin querer.
he corrido desnudo por una apuesta.
he enseñado el culo desde un coche.
me he tirado un pedo y ha salido algo más.
me he tirado un pedo en un ascensor lleno y he mirado mal a otro.
me he meado de la risa.
he meado en una botella.
he meado en un lavabo.
he meado contra el viento y he aprendido.
he atascado un váter ajeno y he huido.
me he limpiado con algo que no era papel.
he usado los mismos calzoncillos o bragas del derecho y del revés.
he vomitado en un taxi.
he vomitado y justo después he besado a alguien.
he dormido abrazado a un váter.
he escrito a un ex y me ha contestado su nueva pareja.
he mirado el perfil de un ex hasta encontrar a su prima.
me he alegrado de una ruptura ajena por interés propio.
he robado algo de un hotel que no era un champú.
he robado algo solo por la adrenalina.
he corrido delante de la policía.
he mentido a un policía.
he dormido en un calabozo, aunque fuera «por un malentendido».
me han echado de un bar.
me he pegado con alguien y he perdido.
me he reído en un funeral.
he ligado en un funeral.
he mandado a la mierda a un jefe y me he quedado en la gloria.
he dicho «eres lo mejor que me ha pasado» a más de una persona.
he apostado algo de lo que no estoy orgulloso.
he contado en una cena un secreto de alguien que estaba delante.
me he callado en esta partida algo que sí he hecho.
`);

/* ---------- ¿Quién es más probable…? ---------- */
sumar(PROBABLE, 'suave', `
que se enfade jugando al Monopoly?
que entre en una estafa piramidal y nos quiera meter a todos?
que le roben los datos por pinchar en «has ganado un iPhone»?
que sea descendiente de un rey y no pare de decirlo?
que le ponga a su hijo un nombre absurdo?
que se compre un barco sin saber navegar?
que se vaya a vivir a una furgoneta?
que acabe de monologuista?
que empiece un pódcast que no escucha nadie?
que se olvide de su propio cumpleaños?
que mate un cactus?
que haga saltar la alarma de incendios cocinando?
que se quede atrapado en un ascensor?
que se quede fuera de casa sin llaves?
que se coma el postre antes que la cena?
que se acabe una tarrina entera de helado de una sentada?
que pida piña en la pizza y la defienda?
que mire la carta del restaurante tres días antes?
que deje la mejor propina?
que se queje del tiempo haga el que haga?
que te diga «te lo dije»?
que pregunte algo cuando la reunión ya se acababa?
que se lleve todos los bolígrafos de la oficina?
que le despidan por algo que ha escrito en un grupo?
que se pelee con un desconocido en internet?
que se trague una serie entera en una noche y lo niegue?
que se duerma en el tren y acabe en otra provincia?
que se monte en el avión equivocado?
que le paren siempre en el control del aeropuerto?
que lleve dos maletas para un fin de semana?
que se queme en la playa el primer día?
que le pique un bicho en cuanto sale al campo?
que se pierda en el monte a doscientos metros del coche?
que se caiga de un patinete eléctrico?
que se rompa algo haciendo el tonto?
que se apunte a una maratón y la acabe andando?
que se haga vegano durante una semana?
que se meta en crossfit y no hable de otra cosa?
que se líe a comprar criptomonedas?
que se arruine en un casino?
que gane la lotería y pierda el boleto?
que encuentre dinero por la calle?
que te pida dinero y se le olvide para siempre?
que escriba un libro?
que gane un Nobel por accidente?
que llegue a presidente del Gobierno?
que invente algo útil?
que salga de extra en una película y lo cuente toda la vida?
que acabe en un musical?
que se ponga a cantar sin que nadie se lo pida?
que corrija una falta de ortografía en una carta de amor?
que llore de rabia montando un mueble?
que rompa un mando en un ataque de ira?
que hable con voz de bebé a su perro?
que pare a acariciar a todos los perros de la calle?
que acabe con más hijos?
que no se case nunca?
que se case con alguien de otro continente?
que descubra que tiene un hermano secreto?
que le lean el tarot y se lo crea?
que se vaya el primero de la fiesta?
que apague las luces de la fiesta?
que llegue antes de la hora y moleste?
que compre los regalos de Navidad el día 24 por la tarde?
que se beba un yogur caducado para no tirarlo?
que no se duche en todo un festival?
que se le olvide comer?
que guarde mejor un secreto?
que cuente un chiste de padre y se ría solo?
que se sepa la capital de cualquier país?
que gane un concurso de pulsos?
que haga llamadas sin querer con el culo?
que le multen en el autobús?
que cruce en rojo con el abuelo mirándole mal?
que discuta con el GPS?
que se cambie de nombre?
que se haga amigo del camarero en cinco minutos?
que monte una banda sin saber tocar nada?
que aprenda un idioma solo para ligar?
que se gaste el dinero del alquiler en una tontería?
que ronque más fuerte?
que ponga diez alarmas y no oiga ninguna?
que acabe viviendo en el bosque?
que le mangoneen sus propias mascotas?
que se tatúe algo con una falta de ortografía?
que haga un drama porque se ha roto una uña?
que pida «lo de siempre» en un sitio nuevo?
que se cuele en una boda y salga en las fotos?
que se ponga malo justo el día de la mudanza de otro?
que tarde una hora en elegir película y se duerma en diez minutos?
`);
sumar(PROBABLE, 'extremo', `
que lo haga en el baño de un avión?
que acabe en una playa nudista sin saber que lo era?
que acabe en la cama de quien no debe en una boda?
que se grabe y luego no encuentre el vídeo?
que tenga la lista más larga?
que cobre por una foto de sus pies?
que acabe con un sugar daddy o una sugar mommy?
que se case con alguien treinta años mayor?
que acabe en un club de intercambio «solo para mirar»?
que llame a su ex a las cinco de la mañana?
que le echen de un bar por pesado?
que le echen de un karaoke?
que llore en el baño de una discoteca?
que vaya directo de la fiesta al trabajo?
que se pelee con un portero de discoteca?
que pase la noche en un calabozo?
que defraude a Hacienda y le pillen por un comentario?
que robe algo en una tienda y se sienta culpable diez años?
que le secuestren y le devuelvan por pesado?
que se líe con su casero para no pagar?
que se líe con el camarero antes de irnos?
que se líe con dos personas esta noche y no se lo cuente a ninguna?
que se enamore de alguien que le ha insultado?
que le pongan los cuernos y sea el último en enterarse?
que esté en una aplicación de ligar ahora mismo?
que haga «match» con un primo?
que mande un audio guarro al grupo de padres del cole?
que le dé un ataque de risa en pleno polvo?
que llore después del sexo?
que pida nota al terminar?
que pare a mitad para contestar un mensaje?
que se deje los calcetines puestos?
que proponga disfrazarse?
que diga «te quiero» en la primera noche?
que salga corriendo si le dicen «te quiero»?
que salga por la ventana para no dar explicaciones?
que tenga un juguete con nombre propio?
que se lesione en la cama y diga que fue jugando al pádel?
que gima más falso?
que tenga un Instagram secreto?
que lea los mensajes de su pareja mientras duerme?
que rompa con alguien mediante un emoji?
que invite a todos sus ex a su boda?
que arruine una boda con el discurso?
que vomite en el bolso de otra persona?
que se mee por no dejar de bailar?
que salga del baño con el papel pegado y triunfe igual?
que eche a perder una cita con un pedo?
que se coma lo que se ha caído al suelo del metro?
que huela hoy peor de lo que cree?
que sepa deshacerse de un cadáver sin buscarlo en internet?
que confiese un crimen con solo mirarle fijamente?
que nos delate a todos por una rebaja de condena?
que venda a un amigo por un bocadillo?
que muera por hacerse un selfi?
que vuelva de entre los muertos solo para cotillear?
que pacte con el diablo por una tontería?
que acabe exorcizado por error?
que dé más miedo enfadado?
que tenga un plan de venganza ya escrito?
que haya pensado en todos los de esta mesa desnudos?
que esté mintiendo en este juego desde el principio?
`);

/* ---------- ¿Qué prefieres? ---------- */
sumar(PREFIERES, 'suave', `
Estornudar confeti|Eructar purpurina
Sudar sirope|Tener espaguetis por pelo
Pies en lugar de manos|Manos en lugar de pies
Una banda sonora que suene cuando entras|Risas enlatadas cada vez que hablas
Hablar como un pirata|Hablar como un telediario
Llegar siempre veinte minutos antes|Llegar siempre diez minutos tarde
Un picor al que no llegas|Una canción pegada todo el día
Ser rico y que nadie lo sepa|Ser famoso y estar sin un duro
Pelear contra un avestruz|Pelear contra diez gallinas
Un cisne enfadado|Una oca con una misión
Un gato del tamaño de un oso|Un oso del tamaño de un gato
Un botón de pausa para la vida|Un botón de rebobinar
Saber siempre cuándo te mienten|Que no te pillen nunca mintiendo
Perder el gusto|Perder el olfato
Perder todas tus fotos|Perder todos tus mensajes
Internet lentísimo|Móvil siempre al 5 %
Solo poder escribir mensajes|Solo poder llamar
Una hora de atasco|Una hora de musiquita de espera
Todos los días lunes|Todos los días domingo por la noche
Dormir en una tienda helada|Dormir en un coche a cuarenta grados
Compartir cama con quien da patadas|Compartir cama con quien ronca
Una semana sin agua caliente|Una semana sin internet
Casa normal con ratones|Castillo con fantasmas
Vivir al lado de un gallo|Vivir al lado de una discoteca
Fregar los platos toda la vida|Tender la ropa toda la vida
Solo comida a domicilio|Solo lo que cocines tú
Ver una sola película para siempre|Oír una sola canción para siempre
Saber cómo acaban todas las películas|No ver nunca el final de ninguna
Una semana en el bosque|Una semana en un centro comercial
Ser un villano con nombre molón|Ser un héroe con nombre ridículo
Nariz de payaso para siempre|Zapatos de payaso para siempre
Ir de esmoquin a todo|Ir en chándal a todo
Calcetines con sandalias siempre|Corbata con bañador siempre
Ir en burro a todas partes|Ir en monopatín a todas partes
Un pato que te sigue a todas partes|Una paloma que te mira mal desde lejos
Un perro que habla y no para|Un gato que sabe todos tus secretos
Un robot que hace las tareas y te juzga|Hacerlas tú sin que nadie opine
Hablar con tu yo del pasado|Hablar con tu yo del futuro
Ser niño otra vez un día|Tener ochenta años un día
No sentir nunca cansancio|No sentir nunca aburrimiento
Un abrazo de un cactus|Un apretón de manos de un cangrejo
Bañarte en una piscina de gelatina|Bañarte en una piscina de gazpacho
Cereales con zumo|Café con sal
Comerte un limón entero|Comerte una cebolla como una manzana
Vivir sin pan|Vivir sin postre
Vivir sin aceite de oliva|Vivir sin jamón
Pizza fría|Pizza recalentada en el microondas
Kétchup en todo|Mostaza en todo
Ventanilla sin poder levantarte|Pasillo y que te pidan paso cada diez minutos
Viajar a lo grande una vez en la vida|Una escapadita cutre cada mes
Tiempo de sobra para viajar|Dinero de sobra para viajar
Ser el hermano mayor|Ser el hermano pequeño
Cien primos|Ninguno
Ser buenísimo en algo inútil|Ser mediocre en todo
Cantar de maravilla|Bailar de maravilla
Las rodillas al revés|Los codos al revés
Un tercer brazo|Un ojo en la nuca
Cabeza gigante|Manos diminutas
Oír todo lo que dicen de ti|No enterarte nunca de nada
Que se rían de tus chistes por pena|Que nadie se ría nunca
Un jefe que es un pato|Un compañero que es un caballo
Ganar un concurso de comer croquetas|Ganar un Nobel
Cenar con tu cuñado todos los viernes|Comer solo todos los domingos
Camarero que no te ve|Camarero que se sienta contigo
Ser el que elige el restaurante|Ser el que divide la cuenta
Audios de nueve minutos|Mensajes de una palabra
Que se te olvide su nombre en una cena|Que se le olvide a todos el tuyo
Quedarte en blanco en un discurso|Que te dé la risa en un minuto de silencio
Saludar con dos besos a desconocidos|No poder abrazar a tus amigos
Una boda al mes durante un año|Un bautizo cada sábado de verano
Sorpresa de cumpleaños con cincuenta personas|Que nadie se acuerde
Vivir en una cabaña sin vecinos|Vivir encima de tu bar favorito
Una cicatriz con una gran historia|Un tatuaje del que no recuerdas nada
Dormir con calcetines mojados|Dormir con arena en la cama
Leer la mente, pero solo a los perros|Ver el futuro, pero solo diez segundos
Teletransportarte y llegar sin zapatos|Volar y que te persigan las gaviotas
Viajar en el tiempo sin poder volver|No salir nunca de tu ciudad
Que tu vida la narre un comentarista de fútbol|Que la narre tu madre
Un ascensor con tu jefe parado dos horas|Un ascensor con tu ex parado media hora
Caerte delante de tu crush|Llamar «mamá» a tu crush
Ser el que llora en todas las bodas|Ser el que baila fatal en todas
Operación bikini perpetua|Cena de Navidad perpetua
Que tu perro te ponga nota|Que tu abuela vea tu Instagram
Un minuto de fama ridícula|Una vida entera sin que nadie te recuerde
`, leerPares);
sumar(PREFIERES, 'extremo', `
Teletransportarte y llegar siempre desnudo|Andar, pero oír pensar a todos
Hipo cada vez que te pones cachondo|Estornudar en cada orgasmo
Que se te oiga el estómago en la cama|Que te cruja todo a cada movimiento
Sexo solo en silencio absoluto|Sexo solo cantando
Sexo solo en tu cama de niño|Sexo solo en un coche de dos plazas
Sexo con los ojos vendados siempre|Sexo con un espejo en el techo siempre
Que tu pareja no quiera nunca|Que tu pareja quiera cada tres horas
Una lengua de gato|Unas manos siempre heladas
Un beso con ajo|Un beso con sabor a cenicero
Genitales que brillan en la oscuridad|Genitales que silban con el viento
Que tu apodo en la cama sea «Notario»|Que sea «Gordito de mamá»
Que te pillen viendo porno|Que te pillen llorando con porno
Que tu móvil lea en alto tus mensajes picantes|Que los proyecte en la pared
Que tu abuela encuentre tu juguete|Encontrar tú el de tu abuela
Que tu abuela te pida explicaciones|Que te lo devuelva limpio
Que tu ex te puntúe en Google|Que te puntúe tu suegra
Liarte con tu jefe y que mole|Liarte con tu amor platónico y que sea horrible
Saber cada vez que alguien fantasea contigo|No saber nunca si gustas
Saber con quién sueña tu pareja|Que tu pareja sepa con quién sueñas tú
Que te dejen por mensaje|Que te dejen en directo en la tele
Pareja celosa que te rastrea|Pareja que no nota si faltas una semana
Una pareja que huele a fritura|Una pareja que habla de sí misma en tercera persona
Un año sin sexo|Un año sin móvil
Un año sin masturbarte|Un año sin quesos, carnes ni dulces
Que te depilen entero con cera|Que te afeite el cuerpo un desconocido borracho
Un tercer pezón que pita|Un ombligo que huele a queso
Cagar una vez al mes|Cagar doce veces al día
No poder cagar fuera de casa nunca|Solo poder cagar en baños públicos
Un pedo sonoro en una cita|Uno silencioso y letal
Que se te escape en una reunión|Que se te escape en un masaje
Quedarte sin papel en casa de tu suegra|Atascarle el váter
Vomitar en tu primer día de trabajo|Mearte en el último
Lamer un pomo del metro|Lamer la suela de tu zapato
Beberte el agua de un florero|Beberte el agua de una fregona limpia, dicen
Comerte un moco ajeno|Comerte un pelo de ducha ajeno
Masticar un chicle ya usado|Usar un cepillo de dientes ajeno
Un grano enorme en la nariz en tu boda|Un grano enorme en el culo en la luna de miel
Ir a tu boda con resaca|Ir a tu boda con diarrea
Que en tu boda hable tu ex|Que en tu boda hable tu mejor amigo sin filtro
Casarte con quien tienes a la derecha|Casarte con quien tienes a la izquierda
Intercambiar el móvil desbloqueado con la mesa|Contar tu mayor secreto en alto
Que publiquen tus búsquedas|Que publiquen tus notas de voz
Que se filtren tus fotos|Que se filtren tus opiniones sobre tus amigos
Diez minutos de cárcel con un psicópata|Diez horas de autobús con tu ex
Esconder un cadáver|Que te escondan a ti un mes
Ser el asesino|Ser el primer muerto de la película
Morir el primero en un apocalipsis|Quedarte solo con quien peor te cae
Que te entierren con tu ex|Que te incineren con su canción de fondo
Ir a tu propio funeral y que no vaya nadie|Que vayan todos y se rían
Una muerte heroica que nadie vio|Una muerte tonta con vídeo
Reencarnarte en mosca|Reencarnarte en el váter de una gasolinera
Vender tu alma por dinero|Alquilarla por fines de semana
Pasar una noche en un cementerio|Pasar una noche en la casa de tus suegros sin ropa
Tener de mascota una cucaracha cariñosa|Un gato que te odia y te vigila en el sexo
Que una paloma te cague cada día|Que un perro te monte la pierna cada día
Dedos de salchicha|Dientes de pipas
Tetas en la espalda|Culo en la barriga
Oler a sexo todo el día|Oler a lejía todo el día
Una erección o un calentón en cada entierro|Un ataque de risa en cada entierro
Orgasmo cada vez que te dan la razón|Calambre cada vez que mientes
Que tu madre te busque pareja|Que te la busque tu ex
Salir de fiesta con tus padres desatados|Que tus padres vean un vídeo tuyo desatado
Cobrar mucho por fotos de tus pies|Cobrar poco por algo respetable
Ser amante toda la vida|Ser cornudo toda la vida
Un polvo perfecto que no recuerdas|Uno malísimo que recuerdas cada noche
Decirle a tu pareja todo lo que piensas|Oír todo lo que piensa tu pareja
Perdonar unos cuernos|Que te los perdonen y te lo recuerden siempre
`, leerPares);
