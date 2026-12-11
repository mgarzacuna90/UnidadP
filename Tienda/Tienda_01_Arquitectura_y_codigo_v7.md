# Tienda — 01 Arquitectura y código

*Verificado contra el ZIP descargado del repositorio nuevo `tienda-main` (noviembre de 2026), ya con la limpieza de los botones Volver aplicada, y confirmado por el usuario en el celular. Los permisos por rol en la base (noviembre de 2026) no cambiaron el código del sitio. Si el código cambia, el código manda.*

*Actualizado el 26 de noviembre de 2026 con la pantalla Configuración (dentro de Historial), la tabla de Gastos y el resumen por semana, mes o año. Se partió del ZIP del repositorio de ese día (15 archivos, igual a lo documentado antes). Los archivos nuevos y cambiados se revisaron con Node (sintaxis), se probaron en un navegador simulado de 360 y 390 px con un Supabase falso, y el usuario confirmó «todo bien» al usarlos en el celular.*

*Actualizado de nuevo el 26 de noviembre de 2026 (Entrega 1): pantalla Por cliente y dinero invertido calculado. Los archivos nuevos y cambiados se revisaron con Node y se probaron en el navegador simulado (108 comprobaciones); el usuario confirmó «todo funciona».*

*Actualizado el 28 de noviembre de 2026 (Entrega 2): Por comprar como tabla, caducidad por lotes y la pantalla Por caducar. Los archivos se revisaron con Node (sintaxis), se comprobó que cada `$("id")` literal tiene su elemento en `index.html` (sin identificadores repetidos) y se probaron en el navegador simulado (70 comprobaciones de esta entrega más la regresión de las anteriores); el usuario confirmó «todo funciona bien» tras correr el SQL y probar.*

## 1. Resumen técnico

Sitio estático (HTML, CSS y JavaScript sin framework, sin compilador y sin módulos) en GitHub Pages. Habla con Supabase desde el navegador con `supabase-js@2.45.4` (CDN jsDelivr) usando la clave pública `sb_publishable_…` (está en `app.js` y `catalogo.html`; es pública por diseño). Todo el código está en español. No usa `innerHTML`, `eval` ni `localStorage`. El código **no contiene teléfonos reales, correos ni claves secretas**: se revisó con búsquedas automáticas en el ZIP descargado del repositorio nuevo (la única coincidencia es el número de ceros del comentario de ejemplo de `clientes.js`, y la única clave es la pública).

## 2. Archivos del repositorio

| Archivo | Líneas | Función |
| --- | --- | --- |
| `index.html` | 462 | Todas las pantallas (secciones ocultas), barra inferior y carga de archivos |
| `styles.css` | 177 | Estilos base: variables de color, botones, paneles, formularios |
| `historial.css` | 19 | Filas de resumen del historial |
| `vender.css` | 96 | Fotos, cuadrícula, carrito (versión inicial) |
| `extras.css` | 263 | Estilos más recientes: cuadritos, carrito compacto, rol vendedor, modo compacto del dueño, tabla de gastos y filtro del resumen. **Va al final y manda sobre los demás** |
| `app.js` | 192 | Conexión, estado global, rol, navegación |
| `productos.js` | 479 | Productos, fotos, edición (inventario, fechas de caducidad, lotes), alta |
| `ventas.js` | 283 | Cuadrícula de venta, carrito, cobro |
| `clientes.js` | 332 | Clientes, abonos, teléfonos, enlaces de WhatsApp |
| `cuenta.js` | 226 | Estado de cuenta, datos de pago, mensaje de WhatsApp |
| `comprar.js` | 267 | Por comprar (tabla con inventario, comprados y caducidad), costo y pago de la compra, Lista de faltantes (lee los destinatarios de Supabase) |
| `pendientes.js` | 101 | Compras sin pagar |
| `historial.js` | 293 | Historial por día, eliminar ventas y abonos, reiniciar (el botón vive en Configuración) |
| `resumen.js` | 157 | Resumen del Historial: cuentas por cobrar, dinero invertido (calculado), dinero a mano y ventas por semana, mes o año |
| `configuracion.js` | 60 | Pantalla Configuración (solo dueño): dinero en cuenta y en efectivo |
| `gastos.js` | 108 | Tabla de gastos: todas las recompras con fecha, cantidad, producto y costo |
| `porcliente.js` | 146 | Por cliente (solo dueño): compras a crédito de cada cliente en un año |
| `caducidad.js` | 123 | Por caducar (solo dueño): lotes que vencen en 7 días o menos y Retirar |
| `inicio.js` | 60 | Entrar, salir y arranque (debe cargarse al final) |
| `catalogo.html` | 179 | Catálogo público, página independiente con su propio estilo y script |

No hay README, manifest ni service worker. El sitio no funciona sin conexión.

- **`deudas.js`** (obsoleto) **no está en el repositorio nuevo**: el usuario lo confirmó revisando la lista de archivos de GitHub, y el ZIP descargado tenía 15 archivos, sin él (hoy son 20, con `resumen.js`, `configuracion.js`, `gastos.js`, `porcliente.js` y `caducidad.js`).
- Los números de líneas son los del ZIP del repositorio nuevo (limpieza de noviembre de 2026) para los archivos que no cambiaron, y los de los archivos entregados el 26 de noviembre de 2026 (contados con `wc -l`) para `index.html`, `app.js`, `cuenta.js`, `extras.css`, `historial.js` y los 3 nuevos. Los de `index.html`, `app.js`, `resumen.js`, `configuracion.js`, `extras.css` y `porcliente.js` son de la Entrega 1 (también contados con `wc -l`).

## 3. Orden de carga y versiones

`index.html` carga: `styles.css` → `historial.css` → `vender.css` → `extras.css` → supabase-js (CDN) → `app.js` → `productos.js` → `ventas.js` → `clientes.js` → `cuenta.js` → `comprar.js` → `pendientes.js` → `historial.js` → `resumen.js` → `configuracion.js` → `gastos.js` → `porcliente.js` → `caducidad.js` → `inicio.js`.

- Son scripts clásicos que **comparten el ámbito global**. Un archivo puede llamar en cualquier momento a funciones de otros, pero su código de nivel superior solo puede usar lo definido en archivos anteriores.
- `inicio.js` va al final porque arranca la sesión y llama a `mostrar()`.
- **Cache:** cada archivo lleva `?v=N` en `index.html`. Hay que subir ese número a mano al cambiar el archivo.
- Versiones actuales: `styles.css` v1, `historial.css` v1, `vender.css` v2, `extras.css` **v12**, `app.js` **v11**, `productos.js` **v7**, `ventas.js` **v6**, `clientes.js` **v10**, `cuenta.js` **v5**, `comprar.js` **v9**, `pendientes.js` v1, `historial.js` **v8**, `resumen.js` **v2**, `configuracion.js` **v2**, `gastos.js` v1, `porcliente.js` v1, `caducidad.js` **v2**, `inicio.js` v3.
- **Orden seguro al subir cambios que quitan elementos del HTML:** primero los `.js` y `.css`, y `index.html` al final. Un `.js` nuevo con un `index.html` viejo funciona; un `.js` viejo con un `index.html` nuevo puede dar pantalla en blanco.
- **Cuando `index.html` y varios `.js` dependen entre sí** (como al añadir Configuración y Gastos, que cambian `app.js`, `historial.js` y el HTML a la vez), subir **todos los archivos en un solo commit**: con el `app.js` nuevo y el `index.html` viejo (o al revés) la navegación se rompe.

## 4. Estado global (`app.js`)

- **Variables:** `productos`, `clientes`, `carrito` (id → cantidad), `aCredito`, `abonandoId`, `editandoId`, `compras` (cantidades escritas en Por comprar), `vistaActual`, `esDueno`, `correoActual`, `posicion`.
- **Constantes:** `SUPABASE_URL`, `SUPABASE_KEY`, `db` (cliente de Supabase), `$` (atajo de `getElementById`), `vistas`, `PESTANA`, `VISTAS_VENDEDOR`, `pilaVistas`, `dinero` (formato MXN sin centavos, `es-MX`), `redondear` (a peso entero).
- **Ayudas:** `aviso(idMensaje, texto, tipo)` muestra mensajes (`tipo` = `ok` o `error`); `crearCampo(...)` arma etiqueta e input.

## 5. Pantallas y navegación

Cada pantalla es una `<section id="vista-…">` de `index.html`. Se muestra una sola a la vez con `irA(nombre)`.

| Nombre | Pantalla | Pestaña marcada |
| --- | --- | --- |
| `vender` | Vender (cuadrícula 3×3 + resto) | Vender |
| `carrito` | Carrito, forma de pago y cobro | Vender |
| `historial` | Historial por día y Resumen (semana, mes o año) | Vender |
| `configuracion`, `gastos`, `porcliente`, `pago` | Configuración (solo dueño), tabla de gastos, compras por cliente y datos de pago | Vender |
| `clientes` | Clientes (para el vendedor: Cuentas por cobrar) | Clientes |
| `nuevocliente`, `editarcliente`, `cuenta` | Alta, edición y estado de cuenta | Clientes |
| `productos` | Lista de productos | Productos |
| `nuevoproducto`, `comprar`, `pendientes`, `caducar` | Alta, por comprar, compras sin pagar y por caducar (solo dueño) | Productos |

- **Botón atrás del celular:** `irA` guarda cada pantalla nueva con `history.pushState` y una pila propia (`pilaVistas`, `posicion`). Si se pide la pantalla **anterior**, `irA` usa `history.back()` en lugar de apilar otra (así, después de guardar un formulario, atrás no vuelve al formulario). `irA(nombre, true)` cambia de pantalla sin tocar el historial. El manejador `popstate` muestra la pantalla guardada. Al cargar, `history.replaceState` fija Vender como posición 0. Al cerrar sesión se reinicia la pila.
- **Los botones Volver ya no existen** (se eliminaron en noviembre de 2026; antes estaban ocultos por CSS). Para regresar solo se usa el botón atrás del celular.

## 6. Roles en la interfaz

- `cargarRol()` lee `duenos` en Supabase: si el correo de la sesión está ahí, es **dueño**; en cualquier otro caso (o si la consulta falla) es **vendedor**.
- `body` empieza con la clase `rol-vendedor` y se la quita si es dueño. Las clases `solo-dueno` y `solo-vendedor` muestran u ocultan elementos con CSS.
- `VISTAS_VENDEDOR` = vender, carrito, clientes, historial. Si el vendedor pide otra pantalla, `irA` lo manda a Vender. `configuracion`, `gastos`, `porcliente`, `caducar` y `pago` **no** están en esa lista: son solo del dueño (se comprobó que el vendedor no entra ni forzando `irA`).
- **Botón Configuración:** está en Historial con la clase `solo-dueno`. El correo del dueño **no** está en el código: el rol sale de la tabla `duenos`.
- **Vendedor:** sin barra de pestañas abajo; botón **Cuentas por cobrar** arriba a la izquierda en Vender (en lugar del título); Salir se ve como una ✕ roja y pide confirmación; ve el historial completo; solo puede eliminar **su última venta** (la regla real vive en la función SQL `eliminar_venta`).
- **Qué hace el vendedor en la base:** lee `productos`, `clientes` (con la vista `saldo_clientes`), `ventas` (con sus renglones) y `abonos`, y escribe solo con las funciones `registrar_venta` y `eliminar_venta`. Al entrar, `mostrar` solo carga los datos de pago y las compras sin pagar si es dueño.
- **Aviso:** desde noviembre de 2026 el rol **también está protegido en la base**: las políticas de RLS dejan escribir directo solo al dueño, y `ajustes`, `compras`, `compra_items` y `destinatarios_lista` solo los lee el dueño (ver documentos 02 y 04). El vendedor sigue leyendo productos, clientes, ventas y abonos, incluidos los teléfonos de clientes. **No cambió ningún archivo del sitio** por este motivo.

## 7. Funciones por archivo

**`app.js`:** `cargarRol` (define dueño o vendedor y los nombres de la pestaña Clientes), `mostrar` (muestra login o app; carga productos, clientes, pago y pendientes), `irA` (navegación), oyente `popstate`.

**`productos.js`:** `rutaDeFoto`, `reducirFoto` (recorta a 320×320 JPEG con canvas), `subirFoto`, `borrarFoto`, `crearMiniatura` (foto o inicial), `estaBajo` (menos del mínimo o inventario ≤ 0), `lotesPorProducto` y `cargarLotes` (el dueño lee `lotes` con piezas, del que vence primero al último; si falla, la app sigue sin esa información; el vendedor no los lee), `piezasConFecha`, `cargarProductos` (al terminar llama a `cargarLotes`, repinta y llama a `actualizarContadorCaducar`), `pintarLista`, `crearFormularioProducto` (editar: foto, precio, inventario, «llegó mercancía», mínimo, lugar 1–9, eliminar; usa la función `asignar_lugar`; muestra «Con fecha de caducidad: X · Sin fecha: Y»; la cantidad ya no se manda en el `update`: el inventario escrito a mano se guarda con la función `fijar_inventario`, la fecha de las piezas sin fecha y de lo que llegó con `agregar_lote`, en ese orden), alta de producto (ya no pide caducidad) y botones de pantallas.

**`ventas.js`:** `actualizarTarjeta`, `crearTarjeta`, `pintarVender` (los 9 primeros: cada producto con lugar fijo va en su lugar y los huecos se llenan con los demás en orden alfabético; el resto debajo), `cambiarCantidad`, `calcularCarrito`, `actualizarCobro` (barra inferior), `pintarCarrito`, `ponerTipoDePago`, `llenarSelectClientes`, cobro (llama a `registrar_venta`).

**`clientes.js`:** `soloDiez`, `formatoTelefono`, `enlaceWhatsApp`, `cargarClientes` (vista `saldo_clientes`), `pintarClientes` (primero los que deben, luego por orden alfabético), `crearFormularioAbono`, alta de cliente (pide teléfono de 10 dígitos, opcional), edición (`clienteElegido`, `mostrarFormularioEditar`, `llenarSelectEditar`), eliminar cliente (no permite si debe dinero). El comentario de ejemplo de la línea 11 usa un número ficticio de ceros.

**`cuenta.js`:** `fechaCorta`, `cargarPago`, `abrirPago` (sin parámetros; abre la pantalla de datos de pago; lo llama el botón «Datos de pago» de Configuración, `ir-pago`; ya no hay botón en Clientes ni en el estado de cuenta), `abrirCuenta` (une compras a crédito y abonos del cliente por fecha y muestra solo lo posterior al último saldo en cero), `pintarCuenta`, `textoParaWhatsApp`, enviar por WhatsApp, guardar datos de pago (tabla `ajustes`, fila única).

**`comprar.js`:** `fechasCaducidad` (fecha escrita para cada producto comprado), `textoFechaCorta`, `productosPorComprar`, `pintarComprar` (tabla de 4 columnas: Producto, Inventario, Comprados y Caducidad; todos los productos piden fecha; en gris «Vence primero: …» con el lote que vence antes, tomado de `lotesPorProducto`), `ponerPagada`, guardar compras (exige fecha para cada producto comprado y llama a `registrar_compra` con costo total, si ya se pagó y la fecha de cada renglón: cada una forma un lote), `textoLista`, `cerrarDestinatarios`, y el botón **Lista de faltantes** (antes «Enviar lista de productos», con la misma función): al tocarlo, consulta la tabla `destinatarios_lista` (solo filas con `activo = true`, ordenadas por `orden`; solo el dueño puede leerla) y crea un botón por destinatario que abre WhatsApp con `enlaceWhatsApp`. Si la consulta falla o no devuelve filas, muestra «No se pudieron cargar los destinatarios. Intenta otra vez.». **Ya no existe la constante `DESTINATARIOS_LISTA`.** Se quitó el botón «Llenar con lo que falta».

**`pendientes.js`:** `cargarPendientesPago`, `pintarPendientes`, `marcarPagada` (actualiza `compras`).

**`historial.js`:** `hoyTexto`, `limitesDelDia`, `horaDe`, `cargarHistorial` (al terminar llama a `cargarResumenes`), `pintarHistorial`, `eliminarVenta`, `eliminarAbono` (solo el dueño ve ese botón), `reiniciarHistorial` (confirmación y luego escribir BORRAR; sus botones están en Configuración: los avisos de error salen en `msg-config` y, al terminar bien, vuelve al Historial con «Historial reiniciado ✓»).

**`resumen.js`:** `periodoResumen` (semana, mes o anio), `pedidoResumen` (ignora respuestas viejas), `corto`, `periodosDe` (semana de lunes a domingo, mes y año del día elegido arriba), `filaResumen`, `leerPorCobrar` (suma de saldos positivos de `saldo_clientes`), `leerDinero` (dinero en cuenta y en efectivo de `ajustes`; devuelve nulo si falla), `leerInvertido` (llama a la función SQL `invertido_total`; nulo si falla y entonces se muestra «—»), `leerDesde` (fecha `invertido_desde`), `cargarResumenes` (llama a `resumen_periodo` solo para el periodo elegido; el vendedor no ve el dinero) y el oyente del filtro Semana/Mes/Año.

**`configuracion.js`:** `pesosDeTexto` (acepta `$` y comas, vacío = 0, redondea a pesos enteros, rechaza letras y negativos), `abrirConfiguracion` (carga el dinero y muestra la nota con la fecha desde la que se cuenta el dinero invertido; mientras no cargue, Guardar queda bloqueado) y el guardado con `upsert` a `ajustes` solo de `dinero_cuenta` y `dinero_efectivo` (no toca los datos de pago ni `dinero_invertido`). Al guardar vuelve a llamar a `cargarResumenes`.

**`gastos.js`:** `LIMITE_GASTOS` (200), `celdaFecha`, `celda`, `pintarGastos` (tabla con Fecha, Cant., Producto y Costo; una compra con varios productos ocupa varios renglones; marca «Sin pagar») y `abrirGastos` (lee `compras` con sus `compra_items`, de la más reciente a la más antigua).

**`caducidad.js`:** `DIAS_AVISO` (7), `textoFecha`, `diasPara`, `textoVence`, `leerPorCaducar` (consulta `lotes` con piezas y fecha hasta dentro de 7 días, incluidos los vencidos; nulo si falla), `actualizarContadorCaducar` (texto «Por caducar (N)» del botón en Productos; solo dueño), `pintarCaducar` (un renglón por lote; los vencidos en rojo; botón **Retirar**, que confirma y llama a `retirar_lote` con el lote completo, y recarga productos y lista) y `cargarCaducar`.

**`porcliente.js`:** `llenarAnios` (el año actual y los 4 anteriores), `limitesDelAnio`, `alternarCompras` (botón «Ver compras»: consulta `ventas` con sus `venta_items` del cliente y el año, solo a crédito y sin saldos anteriores), `pintarPorCliente`, `cargarPorCliente` (llama a la función SQL `compras_por_cliente`; ignora respuestas viejas) y `abrirPorCliente`. Sin sesión de dueño la función SQL da error.

**`inicio.js`:** entrar con correo y contraseña, salir (el vendedor confirma), botón Cuentas por cobrar, recarga de productos y clientes al volver a la app (`visibilitychange`), enlace copiable del catálogo, y arranque con `getSession`. `onAuthStateChange` usa `setTimeout` para evitar un bloqueo de supabase-js.

**`catalogo.html`:** `crearTarjeta` y `cargarCatalogo` (llama a la función `catalogo` sin sesión).

## 8. Flujos clave

- **Venta:** tocar cuadritos (suma 1 por toque) → Ver carrito → ajustar cantidades → contado o a crédito (con cliente) → Cobrar → `registrar_venta`. El inventario puede quedar negativo; nunca se bloquea una venta.
- **Compra:** Por comprar muestra productos con inventario menor al mínimo (o ≤ 0) en una tabla (Producto, Inventario, Comprados, Caducidad) → escribir cuántos se compraron y la fecha de caducidad de lo comprado (obligatoria) → costo total y si ya se pagó (Sí/No, obligatorio) → `registrar_compra`, que suma el inventario y crea un lote por cada renglón con fecha. Si no se pagó, se abre Compras sin pagar.
- **Lista de faltantes (WhatsApp):** Por comprar → Lista de faltantes → la app lee `destinatarios_lista` → se elige a quién → se abre `wa.me` con el texto de la lista. Solo el dueño ve esta pantalla y solo el dueño puede leer la tabla.
- **Caducidad por lotes:** cada compra con fecha crea un lote (`lotes`); los anteriores se conservan. Al vender, `registrar_venta` descuenta primero del lote que vence antes y lo anota en `venta_lotes`; `eliminar_venta` devuelve las piezas a esos mismos lotes. Las piezas sin fecha son la diferencia entre el inventario y la suma de los lotes. Si el dueño baja el inventario a mano, `fijar_inventario` descuenta primero de los lotes que vencen antes; si lo sube, las piezas nuevas quedan sin fecha. Por caducar lista los lotes que vencen en 7 días o menos y los vencidos; Retirar descuenta un lote completo del inventario.
- **Estado de cuenta:** muestra compras a crédito, saldos anteriores y abonos desde el último saldo en cero. Se envía por WhatsApp con el saldo, los movimientos y los datos de pago.
- **WhatsApp:** `https://wa.me/52<10 dígitos>?text=…`. Sin teléfono guardado, se abre WhatsApp para elegir el chat.
- **Fotos:** se reducen en el navegador, se suben al bucket público `productos` con nombre `marca-de-tiempo-aleatorio.jpg` y se guarda la URL en `productos.imagen_url`. Al cambiar o quitar la foto, o eliminar el producto, se borra la anterior. Solo el dueño puede subir, cambiar o borrar fotos.
- **Historial:** el día se calcula con la hora local del navegador. El filtro por día se conserva; el Resumen de abajo tiene su propio filtro.
- **Resumen (Historial):** arriba, cuentas por cobrar (todos los usuarios), y solo para el dueño dinero invertido (calculado por `invertido_total`: recompras pagadas desde la fecha de inicio), en cuenta y en efectivo (estos dos los escribe él en Configuración). Abajo, las ventas del periodo elegido (semana, mes o año, según el día elegido arriba).
- **Configuración (solo dueño):** Historial → Configuración → Datos de pago, Gastos, Dinero (en cuenta y en efectivo, a mano) y Reiniciar historial.
- **Gastos:** lista todas las recompras (también las sin pagar) con fecha, cantidad, producto y costo. El costo es de toda la compra, no de cada producto. Muestra las últimas 200 y su total.
- **Por cliente (solo dueño):** Historial → Por cliente → año → cada cliente con número de compras y total, de mayor a menor; «Ver compras» muestra fecha, productos y total. Solo cuenta ventas **a crédito** (una venta de contado no guarda cliente) y no cuenta saldos anteriores.
- **Dinero invertido:** `invertido_total()` suma el costo de las recompras pagadas (`pagada_el`) desde `ajustes.invertido_desde`. Una recompra sin pagar no suma hasta que se marca pagada.

## 9. Constantes configurables

| Dónde | Constante | Valor y uso |
| --- | --- | --- |
| `clientes.js` | `CODIGO_PAIS` | `52` (México) para WhatsApp |
| `comprar.js` | (ninguna) | Los destinatarios de la lista ya **no** están en el código: viven en la tabla `destinatarios_lista`. Para cambiar un nombre o teléfono: Supabase → Table Editor (en el celular, la lista de tablas está en el menú ☰) o SQL Editor |
| `productos.js` | `BUCKET` y tamaño de foto | `productos` y 320 px |
| `gastos.js` | `LIMITE_GASTOS` | `200`: cuántas recompras recientes se piden a Supabase |
| `caducidad.js` | `DIAS_AVISO` | `7`: un lote entra a Por caducar cuando faltan 7 días o menos |
| `catalogo.html` | `NOMBRE_TIENDA` | Nombre que aparece arriba del catálogo |
| `app.js` | formato de dinero | `es-MX`, `MXN`, sin decimales |

## 10. CSS

Variables de color en `styles.css` (`--acento`, `--borde`, `--error`, `--ok`, etc.). Tamaño base de 20 px (`html`), letra Atkinson Hyperlegible (Google Fonts). Los cuadritos de Vender usan la variable `--alto-tarjeta` (basada en `100svh`, que no cambia al desplazarse). `extras.css` contiene: botones de acción en fila, cuadrícula y tarjetas, carrito compacto, reglas de rol (`solo-dueno`, `solo-vendedor`, `body.rol-vendedor …`) y modo compacto de las pantallas de administración (clase `admin`, solo dueño); además, desde noviembre de 2026, la tabla de gastos (`.tabla-gastos`, `.sin-pagar`) el filtro del resumen (`.filtro-resumen`) y las compras por cliente (`.detalle-compras`, `.linea-compra`), la tabla de Por comprar (`.tabla-comprar`, `.fecha-anterior`) y Por caducar (`.vence`, `.vencido`).

## 11. Convenciones

- Cada archivo empieza con un comentario `// ===== archivo: propósito =====` y secciones numeradas o con títulos.
- Los mensajes al usuario van en español, cortos y con ✓ cuando algo se guardó.
- Se usa `textContent` y `createElement`, nunca `innerHTML`.
- Los identificadores del HTML están en español con guiones (`btn-cobrar`, `lista-clientes`).
- Las escrituras importantes pasan por funciones SQL (ventas, compras, lugares, reinicio); el navegador solo escribe directo en productos, clientes, abonos, compras (marcar pagada) y ajustes, y la base solo lo permite al dueño. Además lee `destinatarios_lista` (solo dueño).
- Se usan `window.confirm` y `window.prompt` para confirmaciones.
- **No poner datos personales en el código** (teléfonos, nombres, correos), ni siquiera en comentarios de ejemplo: usar números ficticios de ceros. El repositorio es público.
- **Si se quita un elemento del HTML, quitar también el código que lo busca con `$("id")`**: un `$()` que no encuentra el elemento devuelve nulo y rompe el archivo entero.
- **Si el vendedor necesita una escritura nueva**, no se le da permiso directo en la tabla: se hace con una función SQL `SECURITY DEFINER` que valide lo que puede hacer (como `registrar_venta`).

## 12. Código muerto o sin uso

- **En el sitio:** ninguno conocido. Los botones Volver (8) y sus oyentes se eliminaron en noviembre de 2026, y `deudas.js` no está en el repositorio.
- **En la base:** las funciones SQL `sumar_inventario` y `fijar_deudas_anteriores` siguen en la base, pero el sitio no las llama. Se decidió **conservarlas**: borrarlas es irreversible y no estorban. Si se borran más adelante, hacerlo con respaldo previo.

## 13. Despliegue

Se edita en el sitio web de GitHub desde el celular (Add file → Create new file, Add file → Upload files, o el lápiz del archivo) y se confirma con Commit changes. GitHub Pages tarda 1 o 2 minutos. Para ver los cambios hay que cerrar la app por completo y volver a abrirla, y haber subido el `?v=` en `index.html`. Si el cambio quita elementos del HTML, subir primero los `.js` y `.css` y `index.html` al final.

**Si hay que recrear el repositorio** (así se hizo en noviembre de 2026 para eliminar el historial público): respaldar el ZIP; renombrar el repositorio viejo y dejarlo privado; crear `tienda` público con el mismo nombre (misma dirección de Pages); descomprimir el ZIP en el celular y subir los archivos con Add file → Upload files; activar Settings → Pages → Deploy from a branch → `main` → `/ (root)`; probar; y solo al final borrar el repositorio viejo. La app queda caída unos minutos, así que conviene hacerlo cuando nadie venda.

## 14. Pruebas

No hay pruebas automáticas en el repositorio. En la conversación original se revisó la sintaxis con Node y se probó la interfaz en un navegador simulado (Playwright con un Supabase falso, pantallas de 360 y 390 px). Esas pruebas no están guardadas en el repositorio. En noviembre de 2026 se revisó de nuevo la sintaxis de todos los `.js` con Node, y para la limpieza se comprobó además que cada `$("id")` literal del JavaScript tiene su elemento en `index.html`. La limpieza no se probó en un navegador simulado; la probó el usuario en el celular. Los permisos por rol se probaron con SQL en un proyecto de prueba (documento 03, Parte 8) y con la app real. En noviembre de 2026 (Configuración, Gastos y resumen) se revisó la sintaxis de todos los `.js` con Node, se comprobó que cada `$("id")` literal tiene su elemento en `index.html` (sin identificadores repetidos) y se probó en un navegador simulado (Playwright con Supabase falso, 360 y 390 px): dueño, vendedor, guardado del dinero, tabla de gastos, filtro, reinicio contra el Supabase falso y fallas de carga. Esa prueba no está guardada en el repositorio. El usuario confirmó «todo bien» en el celular. En la Entrega 1 (Por cliente y dinero invertido) se repitió con 108 comprobaciones, incluidas las fallas de `invertido_total` y de Por cliente, y el vendedor sin acceso; el usuario confirmó «todo funciona». En la Entrega 2 (caducidad por lotes, Por comprar y Por caducar) se repitió con 70 comprobaciones: alta de producto sin caducidad, edición con lotes y sus funciones, tabla de Por comprar con fechas obligatorias, Por caducar y Retirar, el vendedor sin acceso y sin consultar `lotes`. El SQL de esa entrega se probó en el proyecto real con 16 pruebas que no guardan nada (documento 03, Parte 11).

## 15. Cambios de esta actualización (28 de noviembre de 2026: Entrega 2, caducidad por lotes y Por comprar)

- **Por comprar** pasó a ser una tabla de 4 columnas (Producto, Inventario, Comprados, Caducidad). Se quitó el texto «Faltan», la foto y el mínimo, el botón «Llenar con lo que falta» y la opción «No tiene caducidad»: todos los productos piden fecha al comprar. El botón «Enviar lista de productos» se llama ahora «Lista de faltantes» (misma función).
- **Caducidad por lotes:** cada compra con fecha forma un lote y los anteriores se conservan; al vender se descuenta primero del lote que vence antes. Editar producto muestra las piezas con y sin fecha y permite fechar las piezas sin fecha y lo que llegó; bajar el inventario a mano descuenta de los lotes que vencen antes.
- **Nueva pantalla Por caducar** (solo dueño), con botón y contador en Productos: lotes que vencen en 7 días o menos y vencidos, con Retirar.
- **Alta de producto** ya no pide caducidad.
- **Archivos:** nuevo `caducidad.js` v2; cambiados `index.html`, `app.js` v11 (pantalla `caducar`), `productos.js` v7, `comprar.js` v9, `extras.css` v12.
- **Base de datos:** tablas `lotes` y `venta_lotes`, 3 funciones cambiadas y 3 nuevas (ver documentos 02 y 03, Parte 11).

### Actualización anterior (26 de noviembre de 2026: Entrega 1, Por cliente y dinero invertido)

- **Nuevo botón Por cliente** en Historial (solo dueño, junto a Configuración) y pantalla `porcliente` con año, lista de clientes y «Ver compras».
- **Dinero invertido calculado:** se quitó el campo manual de Configuración; el resumen lo pide a la función SQL `invertido_total`. Configuración solo guarda dinero en cuenta y en efectivo y muestra una nota con la fecha de inicio.
- **Archivos:** nuevo `porcliente.js` v1; cambiados `index.html`, `app.js` v10 (pantalla `porcliente`), `resumen.js` v2, `configuracion.js` v2, `extras.css` v10. `historial.js`, `gastos.js`, `cuenta.js` y `clientes.js` no cambiaron.
- **Base de datos:** columna `invertido_desde` en `ajustes` y 2 funciones nuevas (ver documentos 02 y 03, Parte 10).

### Actualización anterior (26 de noviembre de 2026: Configuración, Gastos y resumen)

- **Nuevo botón Configuración** en Historial (solo dueño). Dentro: Datos de pago (se quitó de Clientes y del estado de cuenta; se eliminó `ir-pago-cuenta` del HTML y su oyente en `cuenta.js`), Gastos, Dinero y Reiniciar historial (se movió desde Historial).
- **Resumen del Historial** con filtro Semana / Mes / Año en lugar de los tres bloques a la vez. Se movió de `historial.js` al archivo nuevo `resumen.js`.
- **Archivos nuevos:** `resumen.js` v1, `configuracion.js` v1, `gastos.js` v1. **Cambiados:** `index.html`, `app.js` v9 (pantallas `configuracion` y `gastos`; `pago` ahora marca la pestaña Vender), `cuenta.js` v5, `historial.js` v8, `extras.css` v9.
- **Base de datos:** 3 columnas nuevas en `ajustes` (ver documentos 02 y 03, Parte 9).
- `clientes.js` no cambió: el botón «Datos de pago» de Clientes solo se quitó del HTML (su oyente vive en `cuenta.js` y ahora usa el botón de Configuración con el mismo identificador `ir-pago`). La barra de botones de Clientes dejó de llevar la clase `tres`.

### Actualización anterior (noviembre de 2026: limpieza y permisos)

- Se eliminaron los 8 botones Volver de `index.html`, sus oyentes en `clientes.js` (2), `comprar.js`, `cuenta.js` (2), `historial.js`, `productos.js` y `ventas.js`, y la regla que los ocultaba en `extras.css`.
- `cuenta.js`: se quitó la variable `pagoVolverA` y `abrirPago` ya no recibe parámetro.
- Versiones: `extras.css` v8, `productos.js` v5, `ventas.js` v6, `clientes.js` v10, `cuenta.js` v4, `comprar.js` v6, `historial.js` v7.
- Se confirmó que `deudas.js` no está en el repositorio nuevo.
- Los permisos por rol en la base no cambiaron ningún archivo del sitio; solo se documentó qué hace el vendedor en la base (sección 6).
- Antes (misma ronda de noviembre de 2026): `comprar.js` v5 dejó de tener `DESTINATARIOS_LISTA` y lee la tabla `destinatarios_lista`; `clientes.js` v9 cambió el comentario de ejemplo; se recreó el repositorio sin historial.
