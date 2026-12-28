# Apúntamela

Contador de cervezas, cubatas y tintos del año. Web estática, sin compilación ni servidor: los apuntes se guardan solo en el móvil.

**Instalar en el iPhone:** abre la web en Safari, pulsa Compartir y luego «Añadir a pantalla de inicio».

**Añadir una cerveza al catálogo:** una línea más en `CERVEZAS`, dentro de `catalogo.js`. El dibujo se genera solo a partir de los colores.

**Publicar:** GitHub Pages desde la rama `main`, carpeta raíz. En cada cambio hay que subir el número de `CACHE` en `sw.js`: así los móviles que ya la tienen se actualizan solos sin perder sus apuntes.

**Privacidad:** bebidas y sitios se guardan solo en cada móvil. El fondo del mapa se descarga de OpenStreetMap, que recibe la zona que se está mirando, nunca los apuntes. Quien da permiso guarda el sitio aproximado al apuntar, y esa ubicación no sale del móvil. Si el sitio se escribe a mano, al pulsar Buscar ese texto (y nada más) va al buscador [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) de OpenStreetMap y, si falla o no encuentra nada, a [Photon](https://photon.komoot.io). Ambos son gratuitos y para uso ocasional: Nominatim prohíbe buscar en cada tecla y limita a una consulta por segundo entre todos los usuarios de la app.

Los contornos de los países de `mundo.json` salen de [Natural Earth](https://www.naturalearthdata.com), de dominio público, con `herramientas/mundo.cjs`.

Las ilustraciones son propias y no usan logotipos. Las marcas pertenecen a sus dueños.

El mapa usa [Leaflet](https://leafletjs.com) (licencia en `leaflet/LICENSE`) y datos de © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright).

**Seguridad:** `index.html` lleva una política que solo deja ejecutar los archivos de la app y conectar con el mapa y los dos buscadores. Si se añade otro servicio, hay que añadirlo ahí. Todo lo que se lee del móvil o de una copia pasa por `normal()`, en `app.js`, que lo rehace campo a campo: un dato nuevo que no se añada allí se pierde al recargar.

**Probar:** `node herramientas/pruebas.cjs` recorre la app entera en un navegador (necesita Playwright con Chromium).

**La penúltima:** el resumen del año en pantallas animadas (`resumen.js`). Está siempre en La cuenta y se anuncia en la barra del 15 de diciembre al 31 de enero.
