# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versionado [SemVer](https://semver.org/lang/es/).

## [1.0.0] - 2026-12-20
### Añadido
- Panel `/admin/` para celular: tomar foto, girarla, tipo/talla/precio con botones rápidos, modo ráfaga, marcar vendida, editar, borrar y compartir.
- Catálogo sincronizado en tiempo real con Supabase (con respaldo en `data/products.js`).
- Etiqueta NUEVO (10 días) y orden "Más recientes" funcional.
- Miniaturas WebP (480 px) y vistas medias (1000 px) para carga rápida.
- Animaciones, aparición al hacer scroll y corazones giratorios con la paleta de la marca.
- Despliegue en Vercel con variables de entorno y scripts de build y respaldo.

### Cambiado
- Login del panel rediseñado (ver/ocultar contraseña, estado de carga, aviso por demasiados intentos).
- La clave consecutiva (LR-###) se calcula con lo que hay en la base al guardar.
- Nuevo `supabase/endurecer.sql` para que solo el correo del dueño pueda escribir.
- Panel: botón "Ver tienda", botón "Ver" por prenda y compartir con enlace directo (`/#LR-104`).
- Panel: formulario y botones de girar visibles desde el inicio, íconos incluidos en el código y librería de Supabase local (sin CDN). Modo demostración cuando falta configurar Supabase.
- Rediseño visual manteniendo colores y tipografías (`theme.css`).

### Eliminado
- Banner que apuntaba a una URL que ya no existe.
