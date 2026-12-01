# Despliegue de Casino Sra. Pilar en Vercel

## Proyecto y dominios

La arquitectura utiliza un único proyecto Next.js para servir la vitrina y el CMS. Ambos consumen la misma base de datos de su entorno. La configuración de hosts está en lib/domains.ts y el enrutamiento en proxy.ts.

| Host | Comportamiento |
|---|---|
| casinosrapilar.com | Vitrina, sitemap y contenido publicado. Una visita GET a /admin conduce al acceso privado. |
| www.casinosrapilar.com | Redirección permanente HTTP 308 al dominio principal. Conserva ruta y consulta. |
| admin.casinosrapilar.com | La raíz abre la pantalla de acceso o el panel del miembro autenticado. Las respuestas llevan X-Robots-Tag. robots.txt bloquea todo el host y sitemap.xml devuelve 404. |
| URL exacta de despliegue en Vercel Preview | Vitrina en / y CMS en /admin, con cabecera noindex en ambos. Se identifica mediante VERCEL_URL. |
| localhost o 127.0.0.1 | Vitrina en / y CMS en /admin. Para probar cookies separadas se admiten vitrina.localhost y admin.localhost en el mismo puerto. |

Los hosts ajenos que por error lleguen a esta aplicación reciben 404. POS, empresas y pedidos siguen bajo la responsabilidad de sus respectivos sistemas.

## Preparación de entornos

1. Usar proyectos Supabase independientes por entorno. Aplicar el historial completo de supabase/migrations y cargar el contenido inicial siguiendo la [guía de Supabase y GitHub](supabase-y-repositorio.md).
2. En Supabase Auth configurar el origen del administrador como Site URL de producción. Para las pruebas usar el origen propio del entorno. Crear las cuentas de correo confirmado y asignar el primer administrador según la guía de Supabase y GitHub. El inicio de sesión por contraseña comprueba la pertenencia al equipo antes de admitir la sesión. Las acciones vuelven a verificar permisos en el servidor.
3. Cuando se autorice la conexión, seleccionar la raíz del repositorio y el preset Next.js en Vercel. El proyecto fija Node 22.x, usa npm ci para una instalación reproducible y npm run build para compilar. El directorio de salida se gestiona mediante el preset. La aplicación necesita el runtime de Node para sus rutas dinámicas.
4. Introducir las variables de .env.example en sus entornos correspondientes. SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY y LEAD_HASH_SECRET son obligatorias en Vercel. Generar el secreto de hash por entorno, por ejemplo con openssl rand -hex 32. Vercel inyecta VERCEL, VERCEL_ENV y VERCEL_URL con las variables de sistema habilitadas. SQLite queda reservado al equipo local.
5. GA4_ID, GTM_ID y GOOGLE_SITE_VERIFICATION son opcionales. Mantener los identificadores de medición de producción en Production para que las pruebas no alteren sus estadísticas.

## Primera comprobación en Preview

Para controlar el entorno del primer despliegue, vincular esta carpeta a un proyecto nuevo o dedicado mediante `vercel link` sin conectar todavía el repositorio a la integración Git. La importación desde GitHub puede activar un despliegue al conectar la rama principal.

1. Iniciar sesión en Vercel en el equipo propietario del proyecto. Elegir Next.js y Node 22.x. Mantener el proyecto sin dominios personalizados durante esta comprobación.
2. En **Settings → Environment Variables**, cargar las cuatro variables de restaurantcsp-staging con alcance **Preview**. Añadir los valores desde el gestor de variables de Vercel. El archivo local .env.staging.local está excluido de Git y de las cargas con Vercel CLI.
3. Activar la protección de acceso del Preview. Para revisar la configuración antes de desplegar, ejecutar `vercel pull --environment=preview` y `vercel build`. Cuando se autorice crear la vista previa, ejecutar `vercel deploy` y usar la URL única devuelta por la CLI, que coincide con VERCEL_URL.
4. En la URL generada comprobar la vitrina en /, el CMS en /admin y la cabecera X-Robots-Tag. Repetir el ciclo de borrador, publicación e imagen privada con usuarios de staging.

Referencias oficiales. [Primer despliegue desde Vercel CLI](https://vercel.com/docs/projects/deploy-from-cli) · [Variables por entorno de Vercel](https://vercel.com/docs/environment-variables)

## Validación antes del lanzamiento

- Ejecutar npm run typecheck, npm run lint y npm run build. Para probar el build local, iniciar LOCAL_DEMO=1 npm run start -- --hostname 127.0.0.1.
- En admin.localhost entrar al panel y crear una página de prueba como borrador. En una sesión independiente de vitrina.localhost, su ruta debe devolver 404. Publicarla como administrador y volver a solicitar la ruta. Debe devolver 200, mostrar el título nuevo y figurar en sitemap.xml. La vitrina consulta la versión publicada en el servidor en cada petición. Una pestaña ya abierta refleja el cambio al volver a cargarla.
- Repetir el flujo en Preview con las credenciales de Supabase de pruebas. Confirmar que el editor puede guardar borradores y que el administrador puede publicarlos. Revisar la lectura de medios privados, la revocación de permisos y el registro de cotizaciones con cuentas de prueba.
- Comprobar que /robots.txt del CMS devuelve Disallow: / y que el formulario de acceso y el panel incluyen noindex. Los datos administrativos se sirven con caché privada y no-store. Las cookies de autenticación son exclusivas del host, HttpOnly y Secure en Vercel.
- Una vez aprobado el lanzamiento, asociar individualmente los tres nombres indicados al mismo proyecto. Configurar www para que la aplicación gestione la redirección canónica. Limitar cualquier futura intervención en IONOS a los registros concretos autorizados; no usar comodines ni trasladar la zona. La vinculación del repositorio a producción y la activación del dominio requieren aprobación previa.

La publicación entre el CMS y la vitrina se verificó con Next.js ejecutado localmente y Supabase alojado en restaurantcsp-staging. La validación específica del runtime Vercel Preview y de los certificados de los dominios reales corresponde a los despliegues autorizados.

Referencia de la plataforma para identificar el entorno y la URL del despliegue. [Variables de sistema de Vercel](https://vercel.com/docs/environment-variables/system-environment-variables)
