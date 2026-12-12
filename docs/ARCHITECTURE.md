# Arquitectura

## Visión general
App web de una sola página, sin build. El navegador carga `index.html`, que muestra el login, se conecta a Supabase y luego **carga los archivos de `js/` uno por uno, en orden**. Todo el estado vive en una variable global `S` que se guarda como un solo JSON en Supabase.

```
Navegador ──► index.html (login + carga de scripts)
                 │
                 ├─ config.js        URL y clave anon de Supabase
                 ├─ css/estilos.css  estilos
                 └─ js/…             lógica (ver abajo)
Supabase ──► Auth (2 cuentas) + tabla prestamos_datos (1 fila JSON) + Realtime + Storage (bucket privado «comprobantes», migración 0007 aplicada el 2026-12-06)
```

## Estructura de archivos
| Carpeta | Qué contiene |
|---|---|
| `js/nucleo/` | `utilidades` (`$`, `uid`, `M` moneda, `D` fecha, `iso`, `P`, `today`, `esc`), `nube` (guardado y fusión), `comprobantes` (subir, ver, bajar y borrar comprobantes en Storage), `estado` (`S`), `router` (`go`, `render`), `modales` |
| `js/motor/` | `catorcenas` (calendario y 1a catorcena), `intereses` (interés, multa, atraso, proyección). **Sin DOM.** |
| `js/vistas/` | Funciones que devuelven HTML de cada pantalla: `inicio`, `cobros`, `calendario`, `clientes`, `prestamos`, `configuracion` |
| `js/acciones/` | Lo que se ejecuta al pulsar un botón: `abonos`, `prestamos` (crear/editar/eliminar/reestructurar), `multas`, `historial` |
| `js/reportes/` | `mensajes` (WhatsApp), `pdf` (informes), `excel` (Excel/CSV), `respaldo` (JSON), `zipcomprobantes` (ZIP de comprobantes) |
| `js/arranque.js` | Última línea que corre: `render()` |
| `tests/` | Pruebas con Node + `cargar.js` (simula el navegador) y `ayuda.js` |
| `supabase/migrations/` | Scripts SQL |

## Orden de carga (importa)
Se define en `_parts` dentro de `index.html`:

1. `utilidades` → `motor/catorcenas` → `motor/intereses`: funciones puras, no dependen de nada más.
2. `nube` → `comprobantes` → `estado`: `nube` declara la versión y `snap`; `comprobantes` solo usa `window.sb` al ejecutarse; `estado` crea `S` y usa `snap`.
3. `router` → `modales`: navegación y ventanas. Aquí se registran los primeros listeners de `popstate`.
4. `vistas/*`, luego `acciones/*`, luego `reportes/*`.
5. `arranque.js`: dibuja la primera pantalla cuando todo ya existe.

Los scripts son **scripts clásicos** (no módulos): lo declarado con `function`, `const` o `let` en un archivo es visible en los siguientes. Por eso las funciones se llaman entre archivos sin importar nada.

## Estado `S`
Objeto global con todos los datos (forma completa en `docs/DATABASE.md`). Se modifica directamente (`S.loans.push(...)`) y luego se llama a `save()`, que programa el guardado en la nube (con espera de 700 ms) y no bloquea la pantalla. `render()` vuelve a dibujar la pantalla actual completa.

## Navegación
`V` guarda la pantalla actual y `go(v)` cambia de pantalla y llama a `render()`. Valores de `V`: `home`, `cob` (cobros), `cal` (calendario), `proy` (proyección), `cli`, `bank`, `cfg`, `fondo`, `loans`, `new` (nuevo préstamo) y `loan:<id>` (detalle). `loan:liq` (préstamos liquidados) y `loan:hlog` (historial) son casos especiales. El botón “atrás” del teléfono usa `history.pushState` y `popstate`.

## Lista compartida de personas (`js/nucleo/personas_nube.js`, desde 2026-12-12)
Los clientes son personas de la tabla compartida `personas` (la misma que usa Aportaciones). `S.clientes` sigue siendo la copia local `{id, pid, nombre, tel}`; `pid` es el id de la fila en `personas`.
- `syncPersonas()` corre al arrancar y después de cada `integrar()` (cambios de otro usuario): actualiza nombre y teléfono, agrega a quien venga de otra app y quita a quien esté desactivado, salvo que tenga préstamos. Un teléfono que es el mismo número con otro formato no se toca. Si hay cambios, los guarda con `save()`. La cuenta del socio no lo usa.
- Agregar, editar y quitar clientes (`addCli`, `saveCli`, `doDelCli`) escriben primero en `personas` y solo si sale bien cambian `S.clientes`; sin internet o sin sesión no se permiten. Quitar desactiva la fila (`activo=false`), no la borra, y los préstamos del cliente se conservan.
- Teléfono: 10 dígitos con lada (quita símbolos y el +52); no deja guardar otra longitud ni dos personas activas con el mismo teléfono.

## Guardado en la nube y 2 usuarios (`js/nucleo/nube.js`)
- Una sola fila (`id=1`) con `json` y `version`. Cada guardado hace `UPDATE … WHERE version = <la que yo tenía>` (bloqueo optimista).
- Si otro usuario guardó antes, no se pisa: se baja el estado del servidor y se **fusiona en 3 vías** (`m3`, `mezclaId`) entre lo último sincronizado (`BASE`), lo local y lo del servidor. Los registros con `id` se combinan por `id`; `log` e `hist` se unen sin duplicar. Si ambos cambiaron lo mismo, **gana el servidor** y se avisa.
- Realtime: si otro usuario guarda, la app se actualiza sola. Si falla el guardado, reintenta con espera creciente y muestra un aviso.
- Al cerrar la pestaña con cambios sin guardar, el navegador pide confirmación.

## Modo socio (solo lectura)
Si la cuenta no tiene acceso a `prestamos_datos` pero sí a `prestamos_socio`, la app arranca con `window.__SOCIO = true`: oculta Configuración, solo permite `home`, `loans` y `loan:liq`, y `cloudSave()` no guarda nada. La tabla `prestamos_socio` está definida en `supabase/migrations/0004_acceso_socio.sql` (migración aplicada el 2026-12-04 y probada por el usuario).

## Pruebas
`tests/cargar.js` crea un “navegador falso” con `vm`, carga los archivos en el orden de `index.html` y deja ejecutar funciones reales. `tests/ayuda.js` junta los archivos del motor para las pruebas que no necesitan pantalla. Detalle de qué se prueba en `docs/FEATURES_AND_ISSUES.md`.

## Cómo agregar algo
- **Nueva pantalla**: función en `js/vistas/`, nombre nuevo en el `render()` de `js/nucleo/router.js`.
- **Nueva acción de botón**: función en `js/acciones/` y `onclick="…"` en la vista.
- **Nuevo archivo**: crear en la carpeta que corresponda y agregarlo a `_parts` en `index.html`.
- **Nueva regla de dinero**: en `js/motor/`, con prueba en `tests/`.
