# restaurantcsp · Instalación, staging y repositorio

## Entornos

El proyecto de pruebas es **restaurantcsp-staging**, en Uvit, São Paulo. La referencia es `edxadexuulsryqaohdee`. El coste adicional cotizado al crearlo fue de USD 0 al mes. El navegador se conecta a Next.js y el servidor habla con Supabase. Las variables de la aplicación carecen de prefijo NEXT_PUBLIC_.

| Función | Desarrollo SQLite | Supabase |
|---|---|---|
| Activación | Sin SUPABASE_URL en desarrollo. En next start local se requiere LOCAL_DEMO=1. | SUPABASE_URL selecciona el adaptador. Las cuatro variables de servidor son obligatorias en Vercel. |
| Identidad | Cuentas ficticias por correo, clave local compartida, sesión aleatoria de ocho horas. | Supabase Auth con contraseña individual, correo confirmado y renovación de sesión por cookies. |
| Autorización | Las acciones consultan el rol en la base local. | Se comprueba el rol en servidor y RLS aplica permisos a cada operación del usuario. members.id referencia auth.users.id. |
| Contenido | Una fila por clave con columnas draft y live. | drafts y published independientes. save_document guarda el borrador y, si publica un administrador, actualiza la publicación en la misma transacción. |
| Imágenes | Bytes en SQLite o recursos incluidos en public/images. | Bucket privado cms-media, máximo 3 MiB por archivo. El equipo puede subir. Un visitante puede leer únicamente archivos referenciados por una publicación. |
| Cotizaciones | INSERT condicionado al límite local por origen. | RPC accept_quote de servidor, límite por origen protegido por bloqueo transaccional. El administrador gestiona el estado. |
| Lectura de listas | Consultas locales. | Consultas paginadas para documentos, usuarios, imágenes y cotizaciones, compatibles con el límite de filas de la Data API. |

SQLite se mantiene como demo independiente. Los datos se cargan por entorno y los secretos, sesiones, usuarios y cotizaciones locales quedan fuera de las migraciones.

## Migraciones y cuentas

Instalar Node 22.17 o superior de la rama 22 y ejecutar `npm ci`. La CLI oficial está fijada en el lockfile. Las migraciones canónicas están en `supabase/migrations/`. La primera crea las tablas, las funciones, RLS y el bucket. La siguiente separa los permisos de inserción y actualización de las publicaciones. El historial de staging usa las mismas versiones que el repositorio.

Para un proyecto **nuevo y vacío**, preparar las migraciones con la CLI desde la raíz. Iniciar sesión con `npx supabase login`. Sustituir REF_DEL_PROYECTO por la referencia confirmada del entorno. Revisar la simulación antes de aplicar.

```sh
npx supabase db push --remote=REF_DEL_PROYECTO --dry-run
npx supabase db push --remote=REF_DEL_PROYECTO
```

Para staging, `supabase/seed.sql` carga los documentos de muestra de forma idempotente. Ejecutarlo en el SQL Editor del proyecto identificado o añadir `--include-seed` al comando de carga de un staging nuevo. La vitrina necesita los documentos iniciales; para producción revisar los contenidos y sustituir las muestras antes de habilitar tráfico. En instalaciones que hubieran ejecutado manualmente el esquema anterior, cotejar el esquema y el historial de migraciones antes de adoptar esta base. El staging creado para este proyecto ya está migrado y sembrado.

El esquema expuesto por la Data API es public. csp_private contiene funciones auxiliares. En el Dashboard del proyecto alojado, desactivar los registros abiertos, configurar el Site URL de Auth para el host del administrador del entorno y crear el primer usuario de equipo con correo confirmado. Establecer su permiso inicial desde el SQL Editor sustituyendo el correo.

```sql
insert into public.members(id,email,role)
select id,email,'admin' from auth.users where email='CORREO_DEL_ADMIN'
on conflict (id) do update set role=excluded.role;
```

Comprobar que se asignó exactamente una cuenta. Crear los demás usuarios en Auth y asignar sus permisos en el CMS. La clave secreta se usa en la aplicación para la recepción de solicitudes. Las acciones editoriales usan la sesión del miembro. El asesor de seguridad de staging señaló que la protección de contraseñas filtradas está desactivada. Revisar esta opción según el plan antes del lanzamiento. [Configuración de contraseñas de Supabase](https://supabase.com/docs/guides/auth/password-security)

## Repetir la verificación con Supabase real

1. Crear dos usuarios **de pruebas** en Auth, uno admin y otro editor en members. Copiar .env.example a .env.staging.local y rellenar las cuatro variables del servidor, STAGING_PROJECT_REF y las cuatro variables QA de esas cuentas. Usar un secreto aleatorio independiente para LEAD_HASH_SECRET.
2. Ejecutar `npm run build` y `node --env-file=.env.staging.local node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3021`. Chromium resuelve admin.localhost y vitrina.localhost a la interfaz local.
3. En otra terminal ejecutar `npx playwright install chromium` y `npm run test:staging`. Opcionalmente QA_CHROME_PATH permite usar un Chromium existente. La prueba crea identificadores únicos y limpia sus documentos, archivo y cotización en staging. Las cuentas destinadas a repetir la prueba se administran por separado.
4. En esta validación, la sesión del editor subió una imagen y guardó un borrador. RLS rechazó su intento de publicación. La página y la imagen respondieron 404 para el visitante. Tras pulsar Publicar en el CMS con el administrador, la vitrina devolvió 200, los bytes de la imagen coincidieron y el sitemap incluyó la página. El formulario público guardó una cotización ficticia, visible en la bandeja del administrador y privada para el visitante y el editor.

La demo SQLite puede seguir funcionando en otro puerto sin las variables de staging. Para desarrollo con el conjunto local de servicios Supabase, instalar Docker e iniciar `npx supabase start`. El nombre del conjunto local es restaurantcsp. El archivo config.jsonc configura el entorno local. Los ajustes del Dashboard alojado se revisan por separado.

## Integración futura con POS

Los bloques del menú son contenido editorial de demostración y contienen solo los campos que se muestran en la web. El proyecto no introduce tablas maestras de platos, códigos de venta, stock, precios ni claves foráneas hacia el POS. La selección diaria y los clásicos se leen en MenuSection y a través de lib/backend.ts.

Antes de implementar la integración, acordar con el equipo POS el identificador estable de plato, el contrato de consulta autorizado, la propiedad de los campos, las fechas de vigencia y el comportamiento ante bajas o indisponibilidad. El adaptador podrá resolver referencias externas y combinar los datos autorizados con textos e imágenes editoriales. La publicación seguirá utilizando una versión pública explícita para evitar mostrar borradores. La forma final del catálogo depende de ese contrato.

## GitHub y Vercel

- **GitHub.** El remoto configurado es https://github.com/Uvitx/restaurantcsp.git. Mantener la visibilidad Private. Autorizar a la cuenta que realizará el primer push, confirmar la rama principal y ejecutar `git push -u origin main` cuando se decida subir el proyecto. Si GitHub ya contiene commits, revisar y conciliar el historial. GitHub Actions ejecuta tipos, lint y build. El chequeo que se puede exigir en main se llama checks. La CI básica puede correr sin credenciales de staging.
- **Supabase.** Reemplazar la clave secreta de staging compartida en el chat. Crear su sustituta, actualizar .env.staging.local y los consumidores autorizados, comprobar el acceso y revocar la anterior. Introducir la nueva clave únicamente en el almacén local o en el gestor de secretos correspondiente.
- **Vercel.** Cuando se autorice una vista previa, dar a la integración GitHub acceso únicamente a restaurantcsp. Elegir Next.js, raíz del repositorio y Node 22.x. Configurar Preview con las cuatro variables de staging y proteger la URL de prueba. LOCAL_DEMO y las credenciales QA son de uso local. La importación de un repo puede iniciar un despliegue; revisar primero los disparadores de Git y el entorno de destino. Reservar Production para su proyecto Supabase independiente y para el lanzamiento autorizado. Las variables e instrucciones de dominios se detallan en [Despliegue en Vercel](despliegue-vercel.md).
