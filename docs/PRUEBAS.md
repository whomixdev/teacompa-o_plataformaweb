# Pruebas de aceptación antes de publicar

## Comandos
- npm test
- npm run build
- node --check para cada archivo public/js/*.js

## En navegador (PC y celular)
1. Abrir la portada y escribir Surco. La fotografía no se debe desplazar; las sugerencias aparecen debajo de la búsqueda.
2. Cambiar el tamaño del texto desde A+; refrescar y revisar que se conserva. Probar 160%, modo oscuro, teclado y reducción de movimiento.
3. Abrir Centros de salud. Elegir una cobertura por chips, combinar con distrito y especialidad y limpiar filtros. Verificar selección marcada.
4. Abrir una categoría Bento; confirmar que expande información sin autoavance y que su botón filtra directorio.
5. Cambiar Lista/Mapa. Comprobar carga real, pan/zoom y atribución. Las 20 sedes actuales deben tener marcadores individuales, con foto, coordenadas y enlace a Google Maps. Los grupos de distrito se reservan para futuras sedes sin coordenadas verificadas.
6. Abrir una visita HEVES con EsSalud: no debe indicar aceptación, y debe mostrar alternativas documentadas para el servicio cuando existan. Seleccionar SIS: revisar referencia REFCON. Elegir No lo sé: debe ofrecer la consulta oficial SUSALUD.
7. Expandir Cómo llegar en la guía; usar ubicación solo voluntariamente, denegar permiso y escribir un punto de partida. Comprobar que la navegación externa usa la coordenada y el Place ID correctos incluso si falta la configuración de rutas integradas.
8. Abrir Simular mi visita; comprobar datos claramente señalados como ficticios y cerrar la ventana.
9. Probar búsqueda de preguntas frecuentes, reporte (sin enviar datos reales), navegación y enlaces del pie.
10. Entrar en ambas cuentas de prueba, crear una tercera, guardar una visita ficticia, cerrar sesión y verificar que la cuenta correcta recupera su propia visita. No mezclar historial entre cuentas.
11. Abrir con ancho 390 px y 760 px, comprobar que no hay desbordamiento horizontal, que los controles son accesibles y que el mapa no bloquea el desplazamiento.
12. Desactivar Internet: debe seguir disponible el directorio local y aparecer mensajes útiles si el mapa no carga.
13. Configurar Supabase en un proyecto de pruebas separado. Registrar dos usuarios, iniciar uno desde otro dispositivo, probar confirmación de correo, acceso con Google y recuperación. Verificar que ningún usuario pueda leer ni modificar filas ajenas, incluso mediante peticiones REST directas. No publicar si falla.
14. Verificar que las coordenadas y fotos de las sedes se correspondan con la evidencia original. Para rutas integradas comprobar dos trayectos reales, uno por geolocalización y otro por dirección escrita.

## Evidencia en el entorno de desarrollo
- 14 pruebas automatizadas Node ejecutadas correctamente.
- Build y sintaxis JavaScript correctos.
- La prueba de interfaz Chromium no pudo ejecutarse: el ejecutable de este entorno no estaba disponible. Las comprobaciones visuales, con dispositivo móvil, mapas externos y Supabase son pendientes; no deben considerarse validadas para producción.

## Actualización de fotografías y ubicaciones · 28/12/2026

- Ejecutar `npm test`: también valida las 20 coordenadas distintas, sus Place IDs, fuentes, imágenes y rutas.
- En Lista, abrir la foto original y Datos y fuentes. En Mapa, seleccionar las sedes y comprobar que el zoom se ajusta al filtro.
- Si una foto externa falla, la tarjeta ofrece un acceso al original y el marcador usa un símbolo; no se presenta una foto de otro centro.
- Realizar comprobación visual en PC y móvil con conexión a Internet. La carga de fotografías de terceros y la disponibilidad de Street View dependen de cada proveedor.


## Rediseño integral · verificación 29/12/2026

- Ejecutar `npm test` y `npm run build`, comprobar sintaxis de todos los módulos ES.
- Verificar 320 / 390 / 768 / 1366 / 1920 px en claro y oscuro. Cambiar tamaño al 160 %, menú y scroll; debe quedar texto legible sin desbordamientos.
- Escribir «Surco», «Oftalmolgoía», y elegir una sugerencia con teclado. Abrir búsqueda reciente. En directorio filtrar, limpiar, comparar hasta tres, marcar favorito y volver a consultar.
- Probar selectores personalizados del directorio, registro, guía y simulador; selección por teclado, búsqueda interna, cierre Escape, campos obligatorios y actualización de servicios.
- En simulador abrir calendario, cambiar mes, seleccionar fecha no pasada, comparar, aplicar una fecha favorable si existe, elegir turno y avanzar recorrido de farmacia. Revisar etiquetas ficticias.
- Denegar geolocalización, elegir sede y escribir «Surco, Bolichera». Debe actualizar el estado y abrir Google Maps con origen y destino. Al permitir geolocalización, revisar listado por distancia en línea recta.
- Abrir inicio de sesión/registro, mostrar y ocultar contraseña, validar tres reglas, guardar una visita ficticia, editar/cancelar recordatorio y exportar calendario. Cuentas de ejemplo dentro de un acordeón.
- Las pruebas de Node no sustituyen las verificaciones visuales y de servicios externos. El servicio de nube y el enrutador integrado están sin configurar.
