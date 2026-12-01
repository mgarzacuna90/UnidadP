# Control de préstamos (UnidadP)

App web (HTML + JavaScript, sin build) para llevar préstamos personales con cobro de interés por catorcena: clientes, préstamos, abonos con comprobante, cobros, mensajes de WhatsApp y reportes (PDF, Excel, CSV).

- Frontend: sitio estático. Archivos: `index.html`, `config.js`, `app1.js` … `app4.js`.
- Backend: Supabase (Auth + Postgres + Realtime). Proyecto Supabase: `UnidadP` (región us-east-1).
- Datos: una sola fila JSON en la tabla `prestamos_datos` (ver `docs/DATABASE.md`).
- Acceso: solo 2 cuentas autorizadas por RLS. No hay registro de usuarios en la app.
- Sin package.json ni proceso de build. Pruebas del motor de intereses con Node (sin dependencias): `node tests/motor.test.js`, `node tests/instantanea.js` y `node tests/guardado.test.js`, `node tests/pantallas.js` y `node tests/acciones.test.js` (ver `tests/`).

## Documentación
- `CLAUDE.md`: reglas de trabajo e instrucciones de arranque.
- `docs/ARCHITECTURE.md`: estructura, carga de scripts, estado, vistas.
- `docs/BUSINESS_RULES.md`: reglas de interés, reestructura, límites.
- `docs/DATABASE.md`: tabla, RLS, formato del JSON.
- `docs/FEATURES_AND_ISSUES.md`: funcionalidades, pendientes, riesgos, decisiones.
- `supabase/migrations/0001_baseline.sql`: esquema reconstruido (no aplicado).
- `supabase/migrations/0002_respaldo_versiones.sql`: respaldo de versiones (aplicada el 2026-11-29).
- `supabase/migrations/0003_permisos.sql`: permisos mínimos por rol (aplicada el 2026-12-01).

## Configuración
`config.js` define `window.SB_URL` y `window.SB_KEY` (clave anon). Cualquier otra clave (service_role) NUNCA debe ir en el repositorio.

## Despliegue
No verificado (probablemente hosting estático, p. ej. GitHub Pages). Confirmar y documentar aquí.
