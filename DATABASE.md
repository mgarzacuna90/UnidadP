# Base de datos (Supabase)

Proyecto Supabase: `UnidadP`. La app usa **Auth** (correo y contraseña), **Postgres** y **Realtime**.

## Tablas
### `prestamos_datos` (la que importa)
| Columna | Uso |
|---|---|
| `id` | Siempre `1`: hay **una sola fila**. |
| `json` | Todo el estado de la app (ver abajo). |
| `version` | Número que sube con cada guardado. Sirve para detectar choques entre 2 usuarios. |
| `updated_at` | Fecha del último guardado. |

La app hace `SELECT`, `INSERT` (solo si falta la fila) y `UPDATE … WHERE id=1 AND version=<la que tenía>`. Realtime está activo para avisar cuando otro usuario guarda.

### `prestamos_respaldos`
Copias de versiones anteriores, escritas por el trigger `guardar_respaldo` en cada guardado. Las cuentas solo pueden **leerlas**. *(Sus columnas no están documentadas aquí; consultarlas en Supabase. El script de creación, `0002_respaldo_versiones.sql`, no está en este repositorio.)*

### `prestamos_socio` (propuesta)
Copia reducida y de solo lectura para un socio. Está en `supabase/migrations/0004_acceso_socio.sql`. **No asumas que está aplicada:** confírmalo en Supabase.

## Seguridad
- **RLS** activo: solo 2 cuentas autorizadas leen y escriben `prestamos_datos`. No hay registro de usuarios en la app.
- `0003_permisos.sql` (aplicada el 2026-12-01): `anon` sin permisos sobre `prestamos_datos`; `authenticated` sin `DELETE`, `TRUNCATE`, `REFERENCES` ni `TRIGGER`; respaldos solo lectura; la función `guardar_respaldo` no se puede llamar por la API.
- La clave `anon` en `config.js` es pública por diseño. **Nunca** subir la clave `service_role`.

## Formato del JSON (`S`)
```
{
  fondo: número,                        // capital inicial
  ancla: 'AAAA-MM-DD',                  // fecha ancla de catorcenas
  banks:    [{ id, banco, titular, cuenta }],
  clientes: [{ id, nombre, tel }],
  loans: [{
    id, cid,                            // cid = id del cliente
    monto, tasa, fecha,                 // datos originales
    modo, ab, n,                        // simulación: 'interes' o abono a capital, cuántas catorcenas
    tr: [{ f, m, t }],                  // tramos (fecha, monto, tasa); si falta, se arma con monto/tasa/fecha
    pagos: [{ id, fecha, monto, img }], // img = comprobante en base64 o null
    mx: [{ h, f, nota, u }],            // multas quitadas (h = hasta qué fecha)
    hist: [{ f, txt }],                 // notas del préstamo
    rs, rs0, prev,                      // enlaces de reestructura
    demo                                // préstamos de ejemplo (se pueden quitar)
  }],
  log: [{ t, u, txt }],                 // bitácora (máx. 1000 entradas)
  env: { 'idPréstamo|fecha': { t, u } } // cobros marcados como enviados
}
```
- `S.sim` (simulador) es temporal y **no se guarda** (`snap` lo quita).
- Las fechas son texto `AAAA-MM-DD`.
- Hay banderas viejas (`seed1…seed5`, `mig6`) que se pueden ignorar.
- Los comprobantes van **dentro del mismo JSON**: la fila crece con cada abono con imagen.

## Respaldo manual
Configuración → respaldo descarga `respaldo-prestamos-AAAA-MM-DD.json`. Restaurar valida el formato, descarga primero una copia de lo actual y reemplaza todos los datos.
