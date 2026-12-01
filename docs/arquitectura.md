# Casino Sra. Pilar · Arquitectura de la primera versión

## Topología y repositorio
Una aplicación Next.js App Router en Vercel compartirá componentes y despliegue. El dominio www redirige con HTTP 308 al principal conservando ruta y consulta. El host público sirve páginas SSR; el host admin enruta a /admin. Localhost admite ambas rutas para evaluación. IONOS, POS y el portal empresas quedan fuera del proyecto.
- app/ contiene rutas públicas, metadatos, acciones servidor y consola privada.
- components/ contiene navegación, tarjetas, menú, formularios y editor.
- lib/ contiene contratos, validación, autenticación y adaptadores de datos.
- database/ contiene el esquema SQL instalable en un proyecto Supabase dedicado.
- public/images/ contiene logo y fotografías de muestra.
- .github/workflows/ verifica tipos, lint y compilación.

## Datos y publicación
Cada documento tiene clave estable, título, descripción, secciones y campos específicos según su tipo. Una tabla de trabajo guarda borradores. Una tabla distinta guarda la última versión publicada para que editar una oferta o el menú jamás altere lo que ve un visitante hasta su publicación. Los días del menú se identifican por día de semana. Las solicitudes comerciales conservan empresa, contacto, correo, número de comensales, mensaje y estado. Los miembros del equipo vinculan el identificador de Auth a su rol. Los medios se almacenan en un bucket privado y se sirven mediante una ruta que comprueba su uso publicado o la sesión del equipo.

## Seguridad
Auth valida la identidad en servidor. Las acciones vuelven a verificar el rol. RLS concede lectura de publicaciones, trabajo editorial a miembros activos y publicación, gestión comercial y permisos al administrador. Las solicitudes entran a través de una acción validada, con campo trampa y límite de frecuencia. Las claves privilegiadas solo se leen en servidor. La demo local usa almacenamiento privado persistente y una sesión local independiente; se desactiva fuera del equipo de desarrollo.

## Diseño
Sitio editorial gastronómico en blanco cálido, carbón y naranja del logo. Titulares serif de alto contraste, fotografías a sangre, navegación compacta, menú legible y cotización visible. La consola utiliza formularios con etiquetas, navegación por tareas y estados explícitos. Ambos se adaptan a móvil, teclado y movimiento reducido.

## Entregas
1. Definición de arquitectura, estructura, esquema, seguridad y diseño (fase documental).
2. Primera versión integrada: sitio, navegación, menú semanal, cotizaciones, CMS con vista previa y publicación, componentes SEO y medición. Cierre con TypeScript, ESLint, build y pruebas locales.
3. Activación posterior: validar datos comerciales, cargar fotografías reales, probar RLS/Auth/Storage en entorno dedicado, configurar cuentas y analítica, medir rendimiento real. Publicación y cambios de DNS sujetos a autorización expresa.

## Resultado de la fase integrada · 1 de diciembre de 2026

TypeScript estricto, ESLint y build de producción completados. Las pruebas en Chrome local cubrieron las rutas públicas, navegación móvil, formulario comercial, bandeja privada, edición de borrador, publicación y creación de una página con aparición en el sitemap. Se retiraron los datos de las pruebas de la demo.

El esquema y los datos iniciales se ejecutaron en PostgreSQL embebido (PGlite) con roles y tablas de Auth y Storage simulados. Se comprobaron la lectura pública, el aislamiento de borradores y cotizaciones, los permisos editoriales, el acceso a medios publicados y el límite de cuatro envíos. La verificación contra las API reales de Supabase requiere un proyecto de pruebas dedicado. Las métricas de campo de Core Web Vitals y las conversiones de Google requieren tráfico y cuentas configuradas.

Las fotografías de esta versión son ilustraciones gastronómicas generadas. Antes del lanzamiento deben revisarse con la empresa, junto con los textos, ofertas y enlaces comerciales. Los botones a terceros se muestran cuando el administrador publica un enlace oficial válido.

## Platos del día y platos habituales
Cada documento menu-lunes a menu-viernes contiene un número variable de platos alternativos. El documento menu-habituales se edita y publica una sola vez; la portada y cada día del menú semanal leen esa misma publicación. Las fotografías, nombres y descripciones se editan por plato. Los habituales y la distribución de platos del martes al viernes son ejemplos de demostración. En instalaciones previas de Supabase con datos de muestra, database/actualizar-menu-demo.sql actualiza los registros originales y respeta por separado los borradores y las publicaciones personalizados.

El enrutamiento por host, los entornos y las comprobaciones de publicación están documentados en [Despliegue en Vercel](despliegue-vercel.md).

## Verificación con servicios alojados

La verificación inicial en PostgreSQL embebido se complementó con pruebas reales de Supabase Auth, Data API, RLS y Storage en restaurantcsp-staging. El alcance y las instrucciones reproducibles se encuentran en [Supabase y repositorio](supabase-y-repositorio.md).
