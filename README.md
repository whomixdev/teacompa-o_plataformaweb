# Te Acompaño

Te Acompaño es un proyecto académico de orientación en salud para adultos mayores y sus familias. Surgió de una dificultad que identificamos durante el desarrollo del curso: muchas personas llegan a un establecimiento sin conocer los requisitos, la cobertura o el canal por el que deben solicitar su cita.

**Plataforma:** https://whomixdev.github.io/teacompa-o_plataformaweb/

## Qué desarrollamos

- Directorio de establecimientos de Lima, con búsqueda por distrito, tipo, especialidad y cobertura.
- Comparación de sedes y consulta de referencias, horarios, documentos y canales oficiales.
- Orientación para preparar una visita propia o de un familiar, con recordatorios, lista de preparación y descarga al calendario.
- Ubicación y rutas utilizando MapLibre y enlaces de Google Maps.
- Cuenta personal, edición de perfil, preferencias de lectura y experiencias de la comunidad.
- Registro e inicio de sesión mediante Supabase; integración con el proveedor Google, sujeto a su configuración.
- Formulario de contacto privado y acceso directo al correo del equipo.

## Desarrollo

Utilizamos HTML, CSS y JavaScript sin un framework para el sitio. Supabase gestiona el inicio de sesión y el almacenamiento. Los perfiles y los recordatorios están protegidos por usuario; las opiniones publicadas son visibles para todos. Las fuentes de información se registran en [docs/SEDES-VERIFICADAS.md](docs/SEDES-VERIFICADAS.md).

La plataforma facilita la preparación de una visita; no administra los turnos de los hospitales. Cada establecimiento confirma sus citas a través de sus propios canales.

## Ejecutar el proyecto

Necesitas Node.js y un servidor HTTP local. Desde la raíz:

```bash
npm test
npm run build
```

Abre la carpeta `dist` con un servidor web. La URL pública se mantiene en GitHub Pages. El archivo de configuración del cliente contiene únicamente la clave publicable de Supabase; nunca se deben incluir secretos de servidor en el repositorio.

## Equipo

Proyecto del grupo 3 — Metodología Agilizada para la Innovación.

Juan Jose Llontop · Camila Fernanda Moreno · Anthoni Lucas Silvano · Juan Carlos Sernaque · Ariana Idelfonso · Angie Guadalupe Garavito.
