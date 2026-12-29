# Te Acompaño

Plataforma de orientación en salud para personas mayores y sus familias en Lima. El directorio reúne 20 sedes con sus fuentes institucionales. Permite revisar los servicios, la cobertura, los requisitos y la ruta en Google Maps.

## Desarrollo y publicación

Ejecuta `python -m http.server 8000 --directory public` y abre `http://localhost:8000`. Usa `npm test` para las pruebas y `npm run build` para copiar el sitio a `dist/`. GitHub Pages sirve el contenido de `public/` desde la raíz de la rama `gh-pages`. Los enlaces internos son relativos.

## Datos y cuentas

Las fichas de `public/js/facilities.js` incluyen el alcance del horario, el canal de atención y los enlaces oficiales. Las guías por seguro están en `public/js/coverage.js`. Cada establecimiento administra su agenda. Una visita guardada en Te Acompaño es un recordatorio que la persona registra tras obtener su turno.

El perfil, las visitas y sus listas se conservan en IndexedDB en el navegador de origen. La sesión pertenece a la pestaña. La cuenta de demostración de Juan Carlos conserva sus citas de ejemplo. Las cuentas nuevas pueden crearse en «Iniciar sesión» → «Registrarme gratis». Un perfil personal preparado se activa con su archivo cifrado y su contraseña. Mantén estos archivos personales fuera del repositorio.

El formulario de reportes usa FormSubmit con confirmación inicial del buzón receptor. Si el servicio no confirma la solicitud, el formulario conserva los datos y permite redactar el mismo reporte en la aplicación de correo.

## Rediseño web — interfaz y rendimiento

Abre la carpeta completa en Visual Studio Code
(o Abrir carpeta en Visual Studio Community). Usa Node.js y Python ya instalados.

1. Abre una terminal dentro del proyecto.
2. Ejecuta `python -m http.server 8000 --directory public` (en Windows puede ser `py -m http.server 8000 --directory public`).
3. Abre http://localhost:8000 en el navegador.
4. Ejecuta `npm test` y `npm run build` en otra terminal.
5. Publica solamente tras realizar las verificaciones manuales de docs/PRUEBAS.md.

No abras index.html con file://; usa el servidor local.
No necesitas npm install para las pruebas originales ni para el build.

### Funciones implementadas en esta copia

- Portada guinda con búsqueda predictiva inmediata, tamaño de texto adaptable y tema claro/oscuro con superficies de contraste.
- Directorio paginado (8 fichas por lote), filtros sincronizados y mapa bajo demanda; tarjetas de categoría uniformes. La comparación conserva la selección sin regenerar el directorio.
- Centro de ayuda con preguntas desplegables, sin buscador redundante, y pie de página reorganizado.
- Simulador de atención y farmacia en diálogo independiente, no agenda real.
- Guía del establecimiento con alternativas compatibles, identificación del seguro, requisitos y acceso a fuentes oficiales.
- Mapa MapLibre GL JS + OpenFreeMap con atribución y 20 marcadores individuales basados en las coordenadas publicadas en Google Maps. Fotos y enlaces de fuente en las tarjetas, ventanas de los marcadores y vista de preparación de visitas; zoom automático al filtrar, ubicación con permiso, dirección manual y salida a Google Maps con Place ID.
- Registro local, edición del perfil y guardado de visitas por cuenta. Dos perfiles de prueba independientes.
- Mockups conceptuales de la app (pantalla en blanco) y Alim, sin prometer una descarga ni un servicio de IA activo.

### Lo que necesita configuración o investigación adicional

- La base inicial conserva las 20 fichas existentes. La cobertura es documentada por sede, no una garantía de elegibilidad. Para ampliar Lima, incorporar datos comprobados en fuentes institucionales con fecha y evidencia.
- Las 20 sedes del directorio actual tienen coordenadas de sus fichas de Google Maps y una fotografía identificada con enlace a su fuente (ver `docs/SEDES-VERIFICADAS.md`). Las fotografías son vistas previas remotas, no una licencia de redistribución; antes de publicar a producción, confirmar los derechos y la disponibilidad de cada imagen o sustituir por fotos propias/autorizadas. No se han añadido nuevos establecimientos. Los marcadores de distrito quedan solo como reserva para futuras sedes sin coordenadas verificadas.
- El mapa utiliza CDN y OpenFreeMap; si falla o no hay WebGL, la lista y el enlace de navegación siguen disponibles. Para cálculo de rutas integrado configurar un geocodificador y enrutador autorizados, con políticas de privacidad y cuotas. No se usa la API pública Nominatim para direcciones personales ni autocompletado.
- Supabase no está configurado. Localmente, usar datos ficticios. Para sincronizar:
  - Crear un proyecto Supabase y ejecutar `database/schema.sql` en SQL Editor.
  - Configurar autenticación por correo y, opcionalmente, proveedor Google en Supabase.
  - Autorizar las URL de retorno de desarrollo y producción exactas.
  - Completar `public/js/cloud-config.js` con la URL pública y la clave publishable/anon. Nunca incluir service_role, tokens secretos o contraseñas.
  - Activar confirmación por correo, revisar las reglas RLS y realizar las pruebas de separación de cuentas siguiendo docs/PRUEBAS.md.
  - La configuración y conexión en vivo no se verificaron con un proyecto Supabase real.
- La app móvil, la IA Alim y la conexión con sistemas hospitalarios de citas quedan fuera de esta entrega web; no se presenta ninguna visita como una reserva real en un hospital.
- Se emplean fuentes del sistema para evitar descargas y cambios de tamaño de texto. El mapa y el SDK de nube requieren conexión. Para producción, considera alojar y versionar las dependencias en un proceso de build reproducible.

### Cuentas locales de demostración

Los valores son ficticios. Se puede acceder con los botones de prueba sin escribir credenciales.

- Juan: UsuarioPrueba@gmail.com — TeAcompanoDemo26 (cita de simulación anterior).
- María: maria.demo@example.com — TeAcompanoDemo27 (recordatorio de demostración sobre Chorrillos).
- Tercera cuenta: crea una con datos ficticios para comprobar que no ve las visitas de las otras.

Para Supabase, crear cuentas de prueba reales mediante el flujo de registro; no usar contraseñas compartidas en producción.


## Rediseño integral · 29/12/2026

La edición usa una única hoja de estilos, navegación adaptable y un menú de accesibilidad independiente (100–160 %, claro/oscuro/sistema y reducción de movimiento). Los selectores y calendarios personalizados conservan los campos HTML originales para la validación y el envío de formularios. No se importan bibliotecas nuevas al inicio.

- Catálogo de las mismas 20 sedes: paginación, búsqueda con tildes y tolerancia de pequeños errores, últimos términos y favoritos locales. Se respetan las fuentes y coordenadas existentes. La ampliación del directorio requiere investigar y validar cada nueva ficha.
- Geolocalización voluntaria: muestra hasta cinco sedes por distancia en línea recta, no por tiempo de viaje. La ruta con dirección escrita abre Google Maps con origen y destino. La API integrada sigue siendo opcional: configurar geocoder y router en `public/js/map-config.js` si se dispone de proveedores autorizados.
- El simulador presenta etapas de atención, comparación, turno y visita; las métricas están rotuladas como ficticias. Solo se recomienda otra fecha si no empeora ni tráfico ni ocupación.
- Cuenta local: control para ver contraseña, requisitos, sugerencias de correo, prefijo peruano y ejemplos plegados. Favoritos y búsquedas son locales al navegador (no sincronizados). Los recordatorios personales pueden buscarse por identificador, editarse, cancelarse y exportarse al calendario. Cancelar un recordatorio no cancela una cita hospitalaria. Google, recuperación, correo y nube requieren un proyecto Supabase y proveedor Google configurados.
- Mockups conceptuales de la app y Alim, sin funciones ni descarga ficticia.
- Para publicar: ejecutar `npm test`, `npm run build` y subir el contenido de `public/` a la raíz de `gh-pages`. Los módulos de esta versión usan un identificador de caché común.

No hay cambios en la base de datos de las sedes ni en el esquema de seguridad RLS.
