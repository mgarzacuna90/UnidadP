# Base de datos (Supabase, proyecto UnidadP, región us-east-1)

Versión: V16 (2026-12-05): migración 0005 aplicada y acceso del socio verificado. Versión V15 (2026-12-05). Versión V14 (2026-12-04). Cambios sobre V12: nueva tabla `prestamos_socio` con su política, función y trigger (migración 0004, aplicada el 2026-12-04 y verificada con una consulta: 1 fila). Estado de la BD verificado el 2026-12-04 solo en lo que se indica abajo.

Verificado en la BD real el 2026-11-28. El esquema base se creó a mano (`supabase/migrations/0001_baseline.sql` es una reconstrucción, NO aplicada). Migraciones aplicadas: `0002_respaldo_versiones` (2026-11-29), `0003_permisos` (2026-12-01), `0004_acceso_socio` (2026-12-04), `0005_search_path_vacio` (2026-12-05), `0006_respaldo_semanal` (2026-12-06) y `0007_comprobantes_storage` (2026-12-06).

## Tabla `public.prestamos_datos` (RLS activa)
| Columna | Tipo | Notas |
|---|---|---|
| id | integer PK | default 1, CHECK `id = 1` (una sola fila) |
| json | jsonb | todo el estado de la app |
| version | integer | default 1; bloqueo optimista |
| updated_at | timestamptz | default now() |

Estado al 2026-12-01: 1 fila, versión 116; 0 préstamos y 31 clientes, historial vacío. Los 19 préstamos demo se borraron el 2026-11-30 (copia previa en `prestamos_respaldos`, versión 112) y el historial global se reinició el 2026-12-01.
Estado al aplicar 0004 (2026-12-04): versión 136 (copiada a `prestamos_socio`), 31 clientes y 1 préstamo.

## RLS
Una política `solo las 2 cuentas de prestamos`: ALL, rol `authenticated`, USING y WITH CHECK `auth.jwt()->>'email' = ANY(<2 correos fijos>)`. Los correos están escritos en la política (no se listan aquí). Agregar o cambiar una cuenta exige editar la política.
Permisos de tabla (migración 0003): `anon` sin privilegios; `authenticated` solo SELECT/INSERT/UPDATE en `prestamos_datos` y SELECT en `prestamos_respaldos`; `guardar_respaldo` sin EXECUTE para la API (el trigger sigue funcionando; verificado el 2026-12-01).

## Tabla `public.prestamos_socio` (RLS activa) — migración 0004
Copia REDUCIDA y de solo lectura del estado, para la cuenta del socio (una sola fila: `id` 1 con CHECK, `json` jsonb not null, `version`, `updated_at`). Contiene `fondo`, `ancla`, `clientes [{id, nombre}]` y `loans [{id, cid, monto, tasa, fecha, tr, rs, rs0, mx [{h}], pagos [{id, fecha, monto}]}]`. NO contiene teléfonos, `banks`, comprobantes (`img`), `hist`, `log`, `env`, `nota`/`u` de multas ni correos.
Política `solo el socio lee`: SELECT, rol `authenticated`, `auth.jwt()->>'email' = '<correo del socio>'` (el correo está escrito en la política, no se lista aquí). `anon` sin permisos; `authenticated` solo SELECT; nadie escribe por la API. El socio NO tiene política en `prestamos_datos` ni en `prestamos_respaldos`.
Se llena con el trigger `trg_socio` (AFTER INSERT o UPDATE OF json en `prestamos_datos`) que llama a `sync_socio()` (security definer, sin EXECUTE para la API), y ésta a `reducir_para_socio(jsonb)` (inmutable, sin EXECUTE para la API). Si `sync_socio` falla, emite un warning y NO bloquea el guardado principal (la copia del socio quedaría atrasada). La migración incluye una carga inicial y las líneas para deshacerla.
Verificado el 2026-12-04: tras aplicarla, `prestamos_socio` tenía 1 fila con versión 136, 31 clientes y 1 préstamo. Verificado por el usuario el 2026-12-04: un cambio hecho con su cuenta completa aparece en la vista del socio al recargar (el trigger `trg_socio` funciona en un guardado real). Verificado el 2026-12-05 simulando la sesión del socio (rol `authenticated` con su correo): ve 0 filas de `prestamos_datos`, 0 de `prestamos_respaldos` y 1 de `prestamos_socio`.
No está en la publicación realtime: el socio ve los datos al entrar o recargar.

## Tabla `public.prestamos_respaldos` (RLS activa) — migración 0002
Guarda la versión ANTERIOR de `prestamos_datos` en cada UPDATE (trigger `trg_respaldo`, función `guardar_respaldo`, security definer) y conserva las últimas 200. Columnas: `id` bigserial, `version`, `json`, `creado`. Misma política de acceso que `prestamos_datos` (copiada de la real); `anon` sin permisos. Incluye una copia inicial de la versión 99.
Restaurar (manual, con cuidado): `update public.prestamos_datos set json = (select json from public.prestamos_respaldos where version = <N> order by id desc limit 1) where id = 1;` Después, recargar la app en ambas cuentas (la versión de la fila no cambia el contador del cliente).
Verificado el 2026-11-29: el trigger guarda una copia en cada guardado.

## Otros objetos
- Realtime: `prestamos_datos` está en la publicación `supabase_realtime`.
- Funciones y triggers: `guardar_respaldo` / `trg_respaldo` (0002) y `sync_socio` / `trg_socio` / `reducir_para_socio` (0004). Cron: `respaldo-semanal` (0006). Edge Function: `bright-service` (visible como «respaldo-semanal»). Storage: bucket `comprobantes` creado por la migración 0007 (aplicada el 2026-12-06; ver sección abajo). Extensiones: pg_stat_statements, uuid-ossp, pgcrypto, supabase_vault, pg_net, pg_cron.
- Auth: 3 usuarios: 2 cuentas completas y 1 de solo lectura (socio; creada el 2026-12-04); correo + contraseña. Verificado el 2026-12-05: las 3 cuentas están confirmadas y no hay usuarios anónimos. Panel de Auth (revisado por el usuario el 2026-12-05): registro abierto APAGADO; Site URL `https://mgarzacuna90.github.io/UnidadP` (antes tenía localhost). Advisor de seguridad (2026-12-05): único aviso, protección contra contraseñas filtradas desactivada: requiere plan Pro de Supabase, riesgo aceptado (solo 3 cuentas; usar contraseñas largas y únicas). SMTP: se deja el predeterminado; no se usan correos de recuperación (si alguien olvida su contraseña, se cambia desde Authentication → Users).

## Formato del JSON (`json`)
```
{
  fondo: number,                       // capital inicial
  banks: [{id, banco, titular, cuenta}],
  clientes: [{id, pid, nombre, tel}],   // pid = id de la fila en la tabla compartida `personas` (desde 2026-12-12)
  loans: [{
    id, cid,                           // cid = id de cliente
    monto, tasa, fecha,                // fecha 'YYYY-MM-DD'
    modo:'interes', ab:0, n:12,        // campos heredados, sin uso real
    pagos: [{id, fecha, monto, img, liq, ix}], // liq:1 e ix = abono de «Liquidar préstamo» (ix = interés pagado por adelantado); el abono automático de una reestructura (`auto:1`) también lleva `ix` desde el 2026-12-11; img = ruta en Storage 'idPrestamo/idAbono.ext' (0007), o data URL (comprobante viejo), o null
    tr: [{f, m, t}],                   // tramos (monto, tasa por fecha)
    hist: [{f, txt}],                  // historial del préstamo
    prev, rs, rs0, demo,               // reestructura / ejemplo (opcionales)
    mx: [{h, f, nota, u}]              // multa quitada hasta la fecha h (opcional; f = día en que se quitó, u = correo)
  }],
  ancla, corte,                        // ancla se pisa desde el código
  log: [{t, u, txt}],                  // historial global (máx. 1000)
  env: { 'idPrestamo|fecha': {t, u} }, // mensajes de cobro enviados
  seed1..seed5, mig6                   // banderas de migraciones/precarga viejas
}
```
Los ids son cadenas aleatorias (`Math.random().toString(36)`).

## Migración 0005 (aplicada el 2026-12-05)
`supabase/migrations/0005_search_path_vacio.sql`: `search_path` vacío en `reducir_para_socio` y `sync_socio`. Verificado: `proconfig` quedó `search_path=""` en ambas y una actualización de prueba (con rollback) dejó `prestamos_socio` al día (versión 136, 31 clientes, 1 préstamo).

## Respaldo semanal por correo (migración 0006 y Edge Function) — APLICADA el 2026-12-06
`supabase/migrations/0006_respaldo_semanal.sql` activa `pg_net` y `pg_cron` y crea la tarea `respaldo-semanal` (domingos 14:00 UTC), que llama con `net.http_post` a la Edge Function `supabase/functions/respaldo-semanal/index.ts`. La función lee `prestamos_datos` con la `service_role` (inyectada por Supabase, no se guarda en el repo), quita `img` de los abonos y envía el JSON por Resend al Gmail de la dueña (adjunto `respaldo-prestamos-sin-comprobantes-AAAA-MM-DD.json`; si pasa de 15 MB se manda el aviso sin adjunto). En el panel la función se ve como «respaldo-semanal» pero su ruta real es `/functions/v1/bright-service` (así la nombró Supabase al crearla desde el editor). Se despliega con «Verify JWT» apagado y se protege con la cabecera `x-respaldo-key`, cuya clave está en el Vault (`respaldo_key`) y en el secreto `RESPALDO_KEY`. Secretos de la función: `RESPALDO_KEY`, `RESEND_API_KEY`, `RESPALDO_TO`, `RESPALDO_FROM`. No cambia tablas ni RLS. Aplicada con autorización de la dueña: extensiones `pg_net` y `pg_cron` activas y tarea `respaldo-semanal` (jobid 1, `0 14 * * 0`, activa) verificada. Deshacer: `select cron.unschedule('respaldo-semanal');`. Probada el 2026-12-06 con Supabase y Resend reales: respondió 200 y el correo llegó a Gmail. Falta ver el primer envío automático del cron (domingo 2026-12-13).
Aviso: el archivo del correo es válido para «Restaurar respaldo». Desde el 2026-12-06 (versión 5 de la función, desplegada con la conexión a Supabase) quita solo los comprobantes base64 (`data:`) y conserva las rutas de Storage; los archivos de Storage no van en el correo. El texto del correo lo explica. Contiene datos personales.

## Comprobantes en Storage (migración 0007) — APLICADA el 2026-12-06
`supabase/migrations/0007_comprobantes_storage.sql` crea el bucket PRIVADO `comprobantes` (máx. 1 MB por archivo; JPG, PNG, WEBP, GIF y PDF) y 3 políticas sobre `storage.objects` (select, insert y delete) solo para las 2 cuentas completas; en la BD real las políticas copiaron la condición de los 2 correos de la política `solo las 2 cuentas de prestamos` (en el .sql quedan como `<CORREO_1>` y `<CORREO_2>`). Verificado el 2026-12-06: bucket privado (1 MB; JPG, PNG, WEBP, GIF, PDF), 3 políticas (select, insert, delete) para `authenticated` y RLS activa en `storage.objects`; antes no había buckets ni políticas de Storage. No hay update (un comprobante no se sobrescribe) ni acceso del socio. La app guarda en cada abono solo la ruta `idPrestamo/idAbono.ext` y abre el archivo con un enlace firmado de 10 minutos. No existe ninguna tabla nueva ni cambia `prestamos_datos`, `prestamos_socio` ni sus políticas (`reducir_para_socio` ya excluye `img`). Al 2026-12-06 no hay ningún comprobante guardado, así que no hace falta migrar datos. Cuota del plan gratis: 1 GB de Storage, aparte de los 500 MB de la base. Deshacer: ver las últimas líneas del .sql.

## Migración 0008 — APLICADA (verificada el 2026-12-11)
`supabase/migrations/0008_socio_ix.sql`: reemplaza `reducir_para_socio` para que la copia del socio incluya `ix` en cada abono y regenera `prestamos_socio`. Verificado el 2026-12-11 en la BD real con consultas de solo lectura: la definición de `reducir_para_socio` ya trae `'ix'` en los abonos (idéntica a la del .sql) y `prestamos_socio` y `prestamos_datos` estaban en la misma versión (152) con 3 préstamos cada una. Al momento de verificar ningún abono tenía `ix` todavía; la primera liquidación o reestructura con interés para completar el paquete lo llenará. No cambia tablas, RLS ni permisos.

## Riesgos de este diseño
- Cada guardado reescribe todo el JSON y el evento realtime lo reenvía completo; con 0007 los comprobantes ya no van dentro (solo su ruta). Hasta que se suba el código nuevo a GitHub, la app publicada sigue guardando comprobantes en base64 dentro del JSON.
- Un bug en el cliente puede sobrescribir todos los datos; el historial de 200 versiones lo mitiga, pero no hay exportación de respaldo fuera de Supabase.
- Autorización por correo escrito en la política (en `prestamos_datos` los 2 correos; en `prestamos_socio` el del socio). Agregar otro socio exige editar la política de `prestamos_socio`.
- La copia del socio depende del trigger: si falla queda atrasada sin avisar (solo un warning en los logs de Postgres).
- La migración 0004 se aplicó sin haberla probado antes en un Postgres local; después se verificó con una consulta.

## Tabla compartida `personas` (la usa esta app desde 2026-12-12)
Creada el 2026-12-12 con la migración `personas_y_acceso_apps` (también `acceso_apps` y la función `tiene_rol`). Columnas: `id` uuid, `nombre`, `telefono` (10 dígitos o vacío), `activo`, `id_prestamos` (el id que la persona tiene en `S.clientes`), `id_aportaciones` (el que tiene en Aportaciones). Permisos (RLS): solo las cuentas con rol `dueno` en `acceso_apps` la leen y editan; el socio no la ve (por eso no ve teléfonos); no se borra, se desactiva. Los clientes de esta app se cargaron ahí el 2026-12-12 (31 personas, todas enlazadas con préstamos y con Aportaciones). El socio recibe `clientes {id, nombre}`: el campo `pid` no se copia a `prestamos_socio` (la función `reducir_para_socio` arma cada cliente con claves explícitas).
