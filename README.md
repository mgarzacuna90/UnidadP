# Control de préstamos (UnidadP)

App web (HTML + JavaScript, sin build) para llevar préstamos personales con cobro de interés por catorcena: clientes, préstamos, abonos con comprobante, cobros, mensajes de WhatsApp y reportes (PDF, Excel, CSV).

- Frontend: sitio estático. Archivos: `index.html`, `config.js`, `css/estilos.css` y la carpeta `js/` (ver «Estructura»).
- Backend: Supabase (Auth + Postgres + Realtime). Proyecto Supabase: `UnidadP` (región us-east-1).
- Datos: una sola fila JSON en la tabla `prestamos_datos` (ver `docs/DATABASE.md`).
- Acceso: solo 2 cuentas autorizadas por RLS. No hay registro de usuarios en la app.
- Sin package.json ni proceso de build. Pruebas del motor de intereses con Node (sin dependencias): `node tests/catorcenas.test.js`, `node tests/multa.test.js`, `node tests/primer_cargo.test.js`, `node tests/socio.test.js` y `node tests/abonos_capital.test.js`, `node tests/reestructura.test.js`, `node tests/acciones.test.js` y `node tests/comprobantes.test.js`, `node tests/liquidar.test.js` y `node tests/personas.test.js` (usa datos de ejemplo inventados en `tests/datos_demo.json`).

## Estructura
```
index.html, config.js, css/estilos.css
js/nucleo/     utilidades, nube (Supabase), personas_nube (lista compartida de clientes), comprobantes (Storage), estado (S), router (go/render), modales
js/motor/      catorcenas, intereses  (reglas puras, sin pantalla; las pruebas las cargan directo)
js/vistas/     inicio, cobros, calendario, clientes, prestamos, configuracion  (arman el HTML)
js/acciones/   abonos, prestamos (crear/editar/reestructurar), multas, historial
js/reportes/   mensajes, pdf, excel, respaldo, zipcomprobantes
js/arranque.js dibuja la primera pantalla (siempre al final)
tests/         pruebas con Node (+ cargar.js, ayuda.js)
supabase/migrations/   scripts SQL
supabase/functions/    Edge Functions (respaldo-semanal)
```
**Orden de carga:** la lista `_parts` de `index.html` es la única fuente de verdad (las pruebas la leen de ahí). Si agregas un archivo, agrégalo ahí; `utilidades` y `motor` van primero y `arranque.js` al final.
Las funciones siguen siendo globales a propósito: los `onclick="..."` del HTML las llaman por nombre.

## Documentación
- `CLAUDE.md`: reglas de trabajo e instrucciones de arranque.
- `docs/ARCHITECTURE.md`: estructura, carga de scripts, estado, vistas.
- `docs/BUSINESS_RULES.md`: reglas de interés, reestructura, límites.
- `docs/DATABASE.md`: tabla, RLS, formato del JSON.
- `docs/FEATURES_AND_ISSUES.md`: funcionalidades, pendientes, riesgos, decisiones.
- `supabase/migrations/0003_permisos.sql`: permisos mínimos por rol (aplicada el 2026-12-01).
- `supabase/migrations/0004_acceso_socio.sql`: acceso de solo lectura para un socio (aplicada el 2026-12-04).
- `supabase/migrations/0005_search_path_vacio.sql`: `search_path` vacío en las funciones del socio (aplicada el 2026-12-05).
- `supabase/migrations/0008_socio_ix.sql`: copia del socio con el interés de liquidación (APLICADA; verificada el 2026-12-11).
- `supabase/migrations/0007_comprobantes_storage.sql`: bucket privado de comprobantes en Storage (aplicada el 2026-12-06).
- `supabase/migrations/0006_respaldo_semanal.sql` + `supabase/functions/respaldo-semanal/`: respaldo semanal por correo sin comprobantes (aplicada y desplegada el 2026-12-06).
- `0001_baseline.sql` y `0002_respaldo_versiones.sql` (esta aplicada el 2026-11-29) no están en el repositorio.

## Configuración
`config.js` define `window.SB_URL` y `window.SB_KEY` (clave anon). Cualquier otra clave (service_role) NUNCA debe ir en el repositorio.

## Despliegue
Sitio estático publicado en GitHub Pages: `https://mgarzacuna90.github.io/UnidadP` (es también el Site URL configurado en Supabase Auth). Para actualizar: subir los archivos al repositorio y recargar con Ctrl+F5.
