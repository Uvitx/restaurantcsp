# Casino Sra. Pilar

Sitio comercial y CMS en español de Chile. Arquitectura, esquema, seguridad, diseño y roadmap en [docs/arquitectura.md](docs/arquitectura.md).

## Ejecutar la demo

Requiere Node 22.17 o superior con node:sqlite. Ejecutar npm ci y npm run dev -- --hostname 127.0.0.1. Abrir http://localhost:3000 y http://localhost:3000/admin. La primera visita al panel genera una contraseña aleatoria en .demo/clave-local. Usar admin@demo.local. Los editores creados en la demo comparten esta clave local. La demo conserva contenido, imágenes, solicitudes y sesiones en .demo/ (excluido de Git). Para probar la compilación local con next start, establecer LOCAL_DEMO=1. La demo está bloqueada en Vercel. Introducir exclusivamente datos ficticios.

## Uso del CMS

En Páginas y SEO, elegir una página o crear un borrador con una URL propia, editar campos o secciones y comprobar la vista previa. El administrador puede publicar directamente la versión que está editando. Las páginas nuevas aparecen en el pie del sitio y en el sitemap al publicarse. Un editor puede guardar borradores y subir medios. En Menú semanal se editan los platos alternativos de cada día. En la pestaña Nuestros clásicos se publican las opciones disponibles toda la semana; la portada usa el día en Santiago, y en fin de semana muestra el próximo lunes. En Redes sociales completar las URL oficiales de WhatsApp, Instagram y PedidosYa. Las cotizaciones se reciben en una bandeja privada que permite gestionar su estado. Estadísticas calcula el embudo sobre solicitudes reales del entorno seleccionado.

## Supabase y Vercel

La [guía de despliegue en Vercel](docs/despliegue-vercel.md) describe los tres dominios, Preview, las variables por entorno y la prueba de publicación entre hosts.

La [guía de Supabase y GitHub](docs/supabase-y-repositorio.md) contiene el procedimiento de migraciones versionadas, la configuración del primer administrador, las diferencias con SQLite, el contrato pendiente con POS y la prueba de publicación con staging real.

## Validación

npm run typecheck, npm run lint y npm run build. GitHub Actions repite las tres comprobaciones. El repositorio se puede conectar a GitHub y Vercel con autorización. No contiene credenciales ni un destino de despliegue. Para regenerar los datos iniciales usar node --experimental-strip-types scripts/seed.ts > supabase/seed.sql.
