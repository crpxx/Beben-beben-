'use strict';
// Lo que sale en los juegos (juegos.js). Para añadir algo basta con escribir una línea más: el orden da igual.
// Norma de la casa: ninguna carta manda beber, ni premia haber bebido más.
const renglones = t => t.trim().split('\n').map(x => x.trim()).filter(Boolean);

/* ---------- El impostor: palabras por categoría, separadas por | ---------- */
const PALABRAS = {
  'Comida y bebida': 'Tortilla de patatas|Croquetas|Jamón serrano|Paella|Gazpacho|Churros|Patatas bravas|Calamares|Aceitunas|Ensaladilla|Pizza|Sushi|Hamburguesa|Kebab|Turrón|Helado|Sangría|Vermut|Café con hielo|Pulpo|Gambas|Chocolate|Queso manchego|Cocido|Bocadillo|Lentejas|Sandía|Aguacate|Mayonesa|Roscón de Reyes|Pan con tomate|Empanada|Pimientos de Padrón|Flan|Pipas|Macarrones|Caracoles|Palomitas',
  Sitios: 'Playa|Aeropuerto|Gimnasio|Hospital|Supermercado|Discoteca|Peluquería|Iglesia|Zoo|Ikea|Benidorm|Ibiza|Nueva York|París|Biblioteca|Cementerio|Gasolinera|Estadio de fútbol|Museo del Prado|Piscina|Cárcel|Camping|Metro|Ascensor|Karaoke|Casino|Parque de atracciones|Farmacia|Instituto|Pueblo|Egipto|La Luna|Comisaría|Sauna|Dentista|Crucero',
  'Gente famosa': 'Rosalía|Rafa Nadal|Messi|Cristiano Ronaldo|Shakira|Bad Bunny|Andrés Iniesta|Penélope Cruz|Antonio Banderas|Julio Iglesias|Belén Esteban|David Broncano|Karlos Arguiñano|Taylor Swift|Leonardo DiCaprio|Carlos Alcaraz|Fernando Alonso|Picasso|Cervantes|Einstein|Napoleón|Cleopatra|Elvis Presley|Michael Jackson|Chiquito de la Calzada|Raphael|Beyoncé|Lamine Yamal|Ibai Llanos|Pedro Almodóvar|Dalí|Marilyn Monroe',
  'Cine y series': 'Titanic|Harry Potter|La casa de papel|Aquí no hay quien viva|La que se avecina|Star Wars|El Señor de los Anillos|Shrek|Los Simpson|Juego de tronos|Friends|Spiderman|Batman|El rey león|Jurassic Park|Torrente|Breaking Bad|Buscando a Nemo|Toy Story|Matrix|Barbie|Frozen|Rocky|El Padrino|Stranger Things|Pokémon|Dragon Ball|Tiburón|Gladiator|James Bond|Solo en casa|Bob Esponja',
  Animales: 'Pingüino|Jirafa|Tiburón|Pulpo|Gato|Perro|Loro|Vaca|Mosquito|Elefante|Canguro|Cocodrilo|Oso panda|Camello|Gallina|Murciélago|Perezoso|Delfín|Serpiente|Tortuga|Medusa|Mono|Paloma|Erizo|Toro|Hormiga|León|Avestruz|Flamenco|Rana|Cucaracha|Dinosaurio',
  Cosas: 'Paraguas|Sofá|Cepillo de dientes|Mando a distancia|Lavadora|Chanclas|Bicicleta|Almohada|Papel higiénico|Gafas de sol|Mochila|Microondas|Guitarra|Reloj|Llaves|Cargador del móvil|Escoba|Espejo|Botijo|Abanico|Sombrilla|Despertador|Tijeras|Maleta|Freidora de aire|Patinete|Fregona|Sartén|Calcetín|Tupper|Altavoz|Tatuaje|Peluca|Mechero',
  Oficios: 'Camarero|Bombero|Torero|Médico|Profesor|Policía|Astronauta|Peluquero|Fontanero|Cura|Payaso|DJ|Taxista|Panadero|Detective|Socorrista|Árbitro|Mago|Carpintero|Piloto|Cocinero|Dentista|Influencer|Espía|Pastor|Portero de discoteca|Abogado|Presidente|Jardinero|Veterinario|Electricista|Azafato',
  'Muy de aquí': 'La siesta|Las doce uvas|El gordo de Navidad|San Fermín|Las Fallas|La Feria de Abril|El Camino de Santiago|Una despedida de soltero|El tapeo|El mus|Las rebajas|La Tomatina|Eurovisión|Un puente|Una boda|Hacienda|La ITV|La operación bikini|Semana Santa|Los Reyes Magos|El flamenco|Las fiestas del pueblo|La verbena|El Black Friday|El amigo invisible|La cena de empresa|El derbi|Una comunión|La operación salida|El menú del día',
};

/* ---------- La bomba ---------- */
const TEMAS = renglones(`
Cosas que hay en un bar
Tapas y raciones
Marcas de cerveza
Excusas para llegar tarde
Cosas que llevas en los bolsillos
Pueblos de España
Capitales de Europa
Cosas que dice una madre
Canciones de verano
Equipos de fútbol
Cosas que hay en una boda
Cosas que se pierden siempre
Nombres de abuela
Nombres de perro
Series de televisión
Cosas de color rojo
Cosas de color verde
Animales con cuatro patas
Animales que vuelan
Cosas que haces en el baño
Marcas de coche
Marcas de ropa
Ingredientes de una pizza
Cosas que llevas a la playa
Cosas que huelen mal
Cosas que huelen bien
Películas de miedo
Películas de dibujos
Superhéroes
Cantantes españoles
Actores y actrices
Partes del cuerpo
Cosas redondas
Cosas que se dicen por teléfono
Palabras que empiezan por «ca»
Palabras que empiezan por «pa»
Palabras que terminan en «ón»
Palabras que terminan en «illo»
Palabras de tres letras
Oficios
Deportes sin balón
Cosas que se compran en un bazar
Cosas que hay en la nevera
Frutas
Quesos, embutidos y fiambres
Cosas que haces con resaca
Frases para ligar que nunca funcionan
Cosas que haces en Nochevieja
Cosas que dice un camarero
Cosas que dice un cuñado
Insultos que podrías decir delante de tu abuela
Refranes
Apellidos muy españoles
Países que empiezan por «a»
Instrumentos de música
Aplicaciones del móvil
Sabores de helado
Cosas que hay en un hotel
Motivos para dejar a alguien
Cosas que dan vergüenza ajena
Juegos de mesa
Personajes de Disney
Cosas que haces cuando no hay wifi
Cosas que puedes romper
`);
const PRENDAS = renglones(`
Te toca ir a por servilletas.
Cuenta tu última búsqueda en Google.
Habla con acento de otro sitio hasta la próxima bomba.
Enseña la foto número diez de tu galería.
Haz un brindis de diez segundos por la persona de tu izquierda.
Imita a alguien de la mesa hasta que lo adivinen.
Cuenta tu peor cita en una frase.
La próxima ronda de aceitunas la pides tú.
Canta el estribillo que elija la mesa.
Di algo bonito de cada uno. De verdad.
Baila sentado hasta que estalle la siguiente.
Cuenta un chiste. Si nadie se ríe, otro.
Habla como un narrador de fútbol durante un minuto.
Deja que la mesa te elija la foto de perfil de esta noche.
Confiesa el último mensaje que dejaste sin contestar.
No puedes decir «no» hasta la próxima bomba.
Haz tu mejor imitación de un animal que elija la mesa.
Explica a qué te dedicas usando solo gestos.
`);

/* ---------- Prohibido decirlo: palabra | cuatro que no se pueden decir ---------- */
const PROHIBIDAS = renglones(`
Paella|arroz|Valencia|marisco|domingo
Siesta|dormir|tarde|sofá|comer
Resaca|cabeza|beber|dolor|ayer
Camarero|bar|servir|mesa|bandeja
Tortilla|patata|huevo|cebolla|sartén
Playa|arena|mar|toalla|sol
Suegra|madre|pareja|familia|política
Boda|novia|casarse|iglesia|anillo
Gimnasio|pesas|músculos|entrenar|enero
Karaoke|cantar|micrófono|canción|letra
Taxi|coche|conductor|llevar|Uber
Wifi|internet|contraseña|conexión|router
Tatuaje|piel|tinta|aguja|dibujo
Fantasma|sábana|miedo|muerto|casa
Pingüino|frío|hielo|blanco|negro
Vampiro|sangre|Drácula|colmillos|noche
Semáforo|rojo|verde|coche|calle
Churros|chocolate|desayuno|freír|madrugada
Ascensor|subir|piso|botón|edificio
Pelota|redonda|jugar|botar|fútbol
Ajedrez|rey|tablero|reina|jugar
Abuela|madre|mayor|nietos|comida
Astronauta|espacio|Luna|cohete|traje
Biblioteca|libros|silencio|leer|estudiar
Mosquito|picar|verano|sangre|volar
Paraguas|lluvia|mojarse|abrir|mango
Nochevieja|uvas|año|diciembre|campanadas
Lotería|ganar|número|Navidad|dinero
Despertador|mañana|sonar|levantarse|hora
Cuñado|hermana|familia|saber|cena
Hacienda|impuestos|dinero|renta|pagar
Selfi|foto|móvil|cara|cámara
Dentista|dientes|boca|doler|caries
Sandía|fruta|roja|verde|verano
Sirena|mar|cola|pez|mujer
Croqueta|bechamel|jamón|freír|redonda
Pirata|barco|parche|tesoro|loro
Bigote|pelo|cara|afeitar|labio
Aeropuerto|avión|volar|maleta|viajar
Fregona|suelo|limpiar|agua|cubo
Peluquero|pelo|cortar|tijeras|champú
Tortuga|lenta|caparazón|animal|verde
Autobús|parada|transporte|conductor|billete
Zombi|muerto|cerebro|comer|película
Piscina|agua|nadar|verano|cloro
Guitarra|cuerdas|tocar|música|flamenco
Aceituna|hueso|verde|aceite|tapa
Discoteca|bailar|música|noche|fiesta
Chanclas|pies|playa|verano|zapatos
Divorcio|casarse|separar|pareja|abogado
Propina|dinero|camarero|dejar|bar
Kebab|carne|salsa|turco|madrugada
Dieta|comer|adelgazar|peso|verano
Cotilla|vida|vecina|contar|saber
Ikea|muebles|sueco|montar|albóndigas
Nevera|frío|comida|cocina|hielo
Tiburón|mar|dientes|película|aleta
Pueblo|fiestas|pequeño|abuelos|ciudad
Unicornio|cuerno|caballo|fantasía|arcoíris
Examen|estudiar|nota|suspender|profesor
Bostezo|sueño|boca|abrir|aburrido
Cosquillas|reír|tocar|pies|manos
Colchón|cama|dormir|blando|muelles
Celos|pareja|envidia|otro|amor
Sombrilla|playa|sol|clavar|sombra
Payaso|circo|nariz|reír|maquillaje
Mudanza|casa|cajas|cambiar|muebles
Bikini|playa|baño|piezas|verano
Jirafa|cuello|largo|animal|África
Hipo|beber|susto|respirar|ruido
Portero|puerta|discoteca|edificio|fútbol
Horóscopo|signo|futuro|estrellas|Leo
Mando|tele|canal|botones|pilas
Maleta|viaje|ropa|ruedas|avión
Pijama|dormir|ropa|cama|noche
Vecino|casa|lado|ruido|edificio
`).map(l => { const [p, ...no] = l.split('|'); return { p, no }; });

/* ---------- Yo nunca: se lee detrás de «Yo nunca» ---------- */
const NUNCA = { suave: renglones(`
he fingido que me sonaba el móvil para escapar de alguien.
he dicho «ya estoy llegando» sin salir de casa.
me he quedado dormido en el metro o en el autobús.
he stalkeado a alguien de esta mesa.
he mandado un mensaje a la persona de la que hablaba.
he llorado con una película de dibujos.
me he colado en una boda o en una fiesta.
he dicho que había leído un libro sin abrirlo.
he saludado a alguien que no me saludaba a mí.
he regalado algo que me habían regalado.
he fingido estar enfermo para no ir a trabajar o a clase.
he roto algo en casa ajena y me he callado.
me he ido de un sitio sin despedirme.
he comido algo que se había caído al suelo.
he olvidado el nombre de alguien mientras hablaba con esa persona.
he perdido el móvil teniéndolo en la mano.
he cantado en un karaoke.
me he reído en un momento muy serio.
he empujado una puerta que ponía «tirar».
he dicho «yo invito» y me he arrepentido.
me he hecho un tatuaje del que no estoy tan seguro.
he hablado mal de un regalo delante de quien lo hizo.
he suspendido el carné de conducir.
me he quedado encerrado en un baño.
he visto una serie entera en un fin de semana.
he mentido en mi currículum.
he perdido un avión o un tren.
he hecho la compra con hambre y me he pasado.
he usado la misma camiseta tres días seguidos.
he llamado «mamá» a una profesora.
he hecho como que entendía un chiste.
he montado un mueble y me han sobrado piezas.
he ido al gimnasio una sola vez en todo el mes.
he aplaudido cuando aterriza el avión.
me he comido lo de otra persona en la nevera de casa.
he salido «a tomar una» y he vuelto de día.
he pedido lo mismo que el de al lado por no leer la carta.
he hablado con un perro como si fuera una persona.
he bloqueado a un familiar.
he llevado al trabajo la ropa del día anterior.
he fingido saber de vinos.
he ganado una apuesta absurda.
me he caído delante de un montón de gente.
he grabado un vídeo bailando y lo he borrado.
he contestado «igualmente» cuando no pegaba nada.
he ensayado una discusión en la ducha.
he pagado un año de algo que no he usado.
me he enterado de un secreto y no he aguantado ni un día.
he buscado mi propio nombre en internet.
he puesto una excusa para no venir a una quedada como esta.
`), picante: renglones(`
he besado a alguien de esta mesa.
he tenido un lío con alguien del trabajo.
he vuelto con un ex. Más de una vez.
he escrito a un ex de madrugada.
me ha gustado la pareja de un amigo.
he fingido que no me gustaba alguien de este grupo.
he mandado una foto subida de tono.
he mandado una foto subida de tono a quien no era.
he salido con dos personas a la vez.
me he ido de una casa antes de que se despertara la otra persona.
he ligado para que me invitaran a algo.
he mirado el móvil de mi pareja.
me han pillado en pleno asunto.
he olvidado el nombre de alguien con quien me había liado.
he tenido una cita tan mala que me he escapado.
he dicho «te quiero» sin sentirlo.
he tenido un sueño subido de tono con alguien de aquí.
me he liado con alguien en un baño público.
he usado una aplicación de ligar teniendo pareja.
he besado a dos personas la misma noche.
me he bañado sin ropa en el mar o en una piscina.
he tenido algo con un vecino o una vecina.
me he liado con el ex de alguien que conozco.
he hecho algo en un coche que no era conducir.
he borrado una conversación por si acaso.
`) };

/* ---------- ¿Quién es más probable…? ---------- */
const PROBABLE = renglones(`
que acabe saliendo en las noticias?
que se haga famoso por una tontería?
que se case en Las Vegas?
que llegue tarde a su propia boda?
que pierda el móvil esta noche?
que se duerma en el cine?
que sobreviva a un apocalipsis zombi?
que caiga el primero en un apocalipsis zombi?
que se gaste el sueldo en una semana?
que se haga rico?
que se vaya sin despedirse?
que diga «la última» y sea mentira?
que llore en una boda?
que acabe viviendo en otro país?
que se meta en una secta por el bufé?
que conteste un mensaje tres semanas después?
que adopte siete gatos?
que hable con desconocidos en la cola del baño?
que se pierda con el GPS puesto?
que se apunte a un reality?
que gane un concurso de la tele?
que mande un audio de ocho minutos?
que vuelva con su ex?
que robe patatas del plato de otro?
que se caiga esta noche?
que tenga una vida secreta?
que se deje la cartera «sin querer»?
que le ría los chistes al jefe?
que acabe de alcalde de su pueblo?
que le escriba a quien no debe?
que se crea todo lo que lee en internet?
que discuta con un árbitro desde el sofá?
que monte un bar?
que se ponga a dieta el lunes y la deje el martes?
que cuente un secreto sin darse cuenta?
que se enamore en un aeropuerto?
que haga trampas en este juego?
que saque a todos a bailar?
que se quede sin batería a las siete de la tarde?
que llame a su madre para preguntar cómo se fríe un huevo?
que se haga influencer?
que salga en un meme?
que acabe hablando de política en la cena?
que lea las instrucciones antes de montar un mueble?
que organice el viaje del grupo?
que no aparezca el día del viaje del grupo?
que se ría en un entierro?
que le tenga miedo a una paloma?
que recuerde el cumpleaños de todos?
que pida postre después de decir que no quería postre?
que se tatúe el nombre de alguien?
que viva hasta los cien años?
que le hable a las plantas?
que pague la cuenta y nunca lo reclame?
que reclame dos euros con quince por Bizum?
`);

/* ---------- ¿Qué prefieres?: una cosa | otra ---------- */
const PREFIERES = renglones(`
No volver a comer queso|No volver a comer chocolate
Hablar siempre a gritos|Hablar siempre en susurros
Saber cuándo vas a morir|Saber cómo vas a morir
Vivir sin música|Vivir sin series ni películas
Poder volar, pero a dos por hora|Ser invisible, pero solo si nadie mira
Tener siempre un poco de frío|Tener siempre un poco de calor
Que tu madre lea tus mensajes|Que tu jefe lea tus mensajes
Un mes sin móvil|Un mes sin ducharte
Volver al instituto un año|Saltar diez años hacia delante
Ganar siempre las discusiones|Encontrar siempre aparcamiento
Reírte como una hiena|Estornudar como un trombón
Cenar con tu ex|Cenar con el ex de tu pareja
Una casa enorme en mitad de la nada|Un piso enano en el centro
Que todos sepan lo que piensas|Saber lo que piensan todos
Llevar siempre un calcetín mojado|Llevar siempre una piedrecita en el zapato
Vivir en verano eterno|Vivir en invierno eterno
No poder mentir nunca|Que nadie crea tus verdades
Croquetas gratis de por vida|Conciertos gratis de por vida
Hablar todos los idiomas|Hablar con los animales
Quedarte sin cejas|Quedarte sin uñas
Ser el más listo de la mesa|Ser el más gracioso de la mesa
Bailar cada vez que oigas música|Cantar todo lo que dices
Cama de matrimonio con migas|Cama individual impecable
Mil euros ahora|Diez mil dentro de cinco años
Olvidar todos los nombres|Olvidar todas las caras
Luchar contra un pato del tamaño de un caballo|Luchar contra cien caballos del tamaño de un pato
Ser famoso y que te odien|Ser desconocido y que te quieran cuatro
Desayunar siempre lo mismo|Cenar siempre lo mismo
Ver tu boda dentro de veinte años|Ver a tus hijos dentro de veinte años
Semana de cuatro días|Tres meses de vacaciones
Tortilla con cebolla|Tortilla sin cebolla
Terraza en enero|Interior sin aire en agosto
Que se te caiga el móvil al váter|Que se te caigan las llaves por una alcantarilla
Viajar al pasado|Viajar al futuro
No volver a usar WhatsApp|No volver a usar Instagram
Tener una cola de mono|Tener orejas de elefante
Perder el equipaje a la ida|Perder el vuelo a la vuelta
Que te toque la lotería una vez|No tener que trabajar, pero con lo justo
Saber tocar cualquier instrumento|Saber cocinar cualquier plato
Contar tu peor vergüenza a la mesa|Que la cuente tu mejor amigo
Tener que correr a todas partes|Tener que ir a la pata coja
Repetir el mismo día una semana|Perder una semana de golpe
Playa con viento|Montaña con mosquitos
Tener un doble que trabaje por ti|Tener un doble que vaya a tus compromisos
Ser siempre el que organiza|Ser siempre el que se entera tarde
`).map(l => l.split('|'));
