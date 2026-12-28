# Apúntamela

Contador de cervezas, cubatas y tintos del año. Web estática, sin compilación ni servidor: los apuntes se guardan solo en el móvil.

**Instalar en el iPhone:** abre la web en Safari, pulsa Compartir y luego «Añadir a pantalla de inicio».

**Añadir una cerveza al catálogo:** una línea más en `CERVEZAS`, dentro de `catalogo.js`. El dibujo se genera solo a partir de los colores.

**Publicar:** GitHub Pages desde la rama `main`, carpeta raíz. En cada cambio hay que subir el número de `CACHE` en `sw.js`: así los móviles que ya la tienen se actualizan solos sin perder sus apuntes.

**Privacidad:** bebidas y sitios se guardan solo en cada móvil. El fondo del mapa se descarga de OpenStreetMap, que recibe la zona que se está mirando, nunca los apuntes.

Las ilustraciones son propias y no usan logotipos. Las marcas pertenecen a sus dueños.

El mapa usa [Leaflet](https://leafletjs.com) (licencia en `leaflet/LICENSE`) y datos de © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright).
