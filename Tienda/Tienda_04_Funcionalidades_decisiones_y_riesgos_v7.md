# Tienda — 04 Funcionalidades, decisiones y riesgos

*Verificado en noviembre de 2026 contra el ZIP del repositorio y el volcado real de Supabase, y actualizado después de la auditoría de teléfonos, de la prueba del script de instalación, de la prueba en el celular de las entregas recientes, de la limpieza de código muerto y de los permisos por rol en la base. **Confirmado** significa que el usuario dijo que funcionó o lo dio por hecho en su siguiente petición. Actualizado el 26 de noviembre de 2026 con Configuración, Gastos y el resumen por semana, mes o año, y de nuevo con la Entrega 1 (Por cliente y dinero invertido calculado) y la Entrega 2 (caducidad por lotes, Por comprar y Por caducar).*

## 1. Funcionalidades

### Implementadas y confirmadas por el usuario

- Login con correo y contraseña (Supabase Auth); dos usuarios creados a mano.
- Productos: alta, edición, eliminación, inventario mínimo, «llegó mercancía» y fotos (reducidas a 320 px en el navegador).
- Vender: cuadrícula de 3 por fila con los 9 primeros productos en lugares elegidos (1 a 9) y el resto en orden alfabético; carrito editable; contado o a crédito; inventario negativo permitido; pesos enteros.
- Clientes: alta, edición, eliminación (no permite si debe dinero), crédito y abonos; primero salen los que deben.
- Estado de cuenta por cliente (solo lo posterior al último saldo en cero) y datos de pago (tabla `ajustes`).
- Historial por día, resúmenes semanal, mensual y anual, y eliminar ventas o abonos con ajuste de inventario y cuentas.
- Por comprar: lista por inventario mínimo y captura de varias compras a la vez (desde la Entrega 2, en una tabla con la fecha de caducidad de cada compra; ya no existe «Llenar con lo que falta»).
- **Enviar la lista de compras por WhatsApp a uno de los destinatarios, que ahora se leen de la tabla `destinatarios_lista` de Supabase** (confirmado en noviembre de 2026).
- Roles dueño y vendedor, «Vendió: correo» en cada venta.
- Deudas anteriores de la otra aplicación: ya se cargaron (el usuario pidió quitar el botón).
- Respaldo semanal por correo: configurado, y el correo del 18 de noviembre de 2026 llegó (la tarea corrió con `succeeded`).
- **Repositorio recreado sin historial** (noviembre de 2026): la app sigue funcionando igual que antes desde la misma dirección, según el usuario.
- **Script de instalación (documento 03) probado en un proyecto nuevo** (noviembre de 2026): las Partes 1 a 6 corrieron sin error tras añadir la Parte 2b; el usuario confirmó las Consultas D, E y F, la venta de prueba y `texto_respaldo()`. El proyecto de prueba ya se borró.
- **Permiso de tablas revocado a `anon` en el proyecto real** (noviembre de 2026): el usuario confirmó que el catálogo y las ventas siguen funcionando y que `anon_lee = false` en las 11 filas.
- **Confirmadas en el celular, como dueño y como vendedor (noviembre de 2026):** historial completo para el vendedor; cuadritos de Vender simétricos, con la foto completa y altura fija; carrito compacto; botón atrás del celular como única forma de regresar; teléfono de cada cliente y envío de la cuenta por WhatsApp directo al número; costo y pago de cada compra y pantalla Compras sin pagar; catálogo público (`catalogo.html`) y enlace copiable; etiqueta «Cuentas por cobrar» y botón arriba en Vender para el vendedor, sin barra inferior, con ✕ roja para salir (pide confirmación). **Aclaración:** el reinicio del historial se probó solo hasta las pantallas de confirmación, sin ejecutarlo; lo confirmado es la doble confirmación, no el borrado.
- **Limpieza de código muerto del sitio** (noviembre de 2026): se eliminaron los 8 botones Volver (HTML, oyentes en 6 archivos JavaScript y regla de CSS) y la variable `pagoVolverA` de `cuenta.js`. El usuario confirmó en el celular que todo sigue funcionando. `deudas.js` no está en el repositorio nuevo (confirmado por el usuario y por el ZIP descargado).
- **Permisos por rol en la base** (noviembre de 2026): el vendedor solo lee productos, clientes, ventas y abonos, y escribe únicamente con `registrar_venta` y `eliminar_venta`; escribir directo, leer los datos de pago, las compras y los destinatarios, y subir fotos es solo del dueño. Probado en un proyecto de prueba (7 pruebas, todas dieron lo esperado) y aplicado en el proyecto real; el usuario confirmó que la lista de políticas quedó como se esperaba, que las funciones tienen los permisos correctos (Consulta E) y que la app funciona como vendedor y como dueño.
- **Configuración, Gastos y resumen por semana, mes o año** (26 de noviembre de 2026): botón Configuración en Historial, solo para el dueño, con Datos de pago (ya no está en Clientes ni en el estado de cuenta), Gastos (tabla de todas las recompras con fecha, cantidad, producto y costo), Dinero (en cuenta, en efectivo e invertido, escritos a mano) y Reiniciar historial (movido desde Historial). El resumen del Historial muestra cuentas por cobrar, dinero invertido, en cuenta y en efectivo, y las ventas del periodo con filtro Semana / Mes / Año (el filtro por día se conserva). Probado en navegador simulado (360 y 390 px, dueño y vendedor) y el usuario confirmó «todo bien» en el celular, tras una lista de pruebas que incluía guardar el dinero, ver el resumen, Gastos, el filtro y que el vendedor no ve Configuración. Las 3 columnas de `ajustes` se añadieron en el proyecto real.
- **Entrega 1: Por cliente y dinero invertido calculado** (26 de noviembre de 2026): botón **Por cliente** en Historial (solo dueño): eliges el año y ves cada cliente con su número de compras y total, y «Ver compras» muestra fecha, productos y total (solo ventas a crédito, sin saldos anteriores). El **dinero invertido** ya no se escribe: suma el costo de las recompras **pagadas** desde la fecha de inicio (`invertido_desde`, la del día en que se ejecutó el SQL); lo anterior no cuenta y una recompra sin pagar suma cuando se marca pagada. Configuración solo guarda dinero en cuenta y en efectivo. Probado en navegador simulado (108 comprobaciones, 360 y 390 px, dueño y vendedor) y el usuario confirmó «todo funciona» tras correr el SQL en el proyecto real y subir los 6 archivos.
- **Entrega 2: caducidad por lotes, Por comprar como tabla y Por caducar** (28 de noviembre de 2026): cada compra se registra con su fecha de caducidad y forma un **lote**; los lotes anteriores se conservan y cuentan en el inventario. Al vender, la base descuenta primero del lote que vence antes; al eliminar una venta, devuelve las piezas a los mismos lotes. **Por comprar** es una tabla de 4 columnas (Producto, Inventario, Comprados, Caducidad); todos los productos piden fecha (en gris sale «Vence primero: …»); se quitó «Llenar con lo que falta»; el botón de WhatsApp se llama «Lista de faltantes». **Por caducar** (botón con contador en Productos, solo dueño): lotes que vencen en 7 días o menos y vencidos (en rojo), con **Retirar** (descuenta el lote completo del inventario). **Editar producto** muestra «Con fecha de caducidad: X · Sin fecha: Y», permite poner fecha a las piezas sin fecha y a lo que llegó; si se baja el inventario a mano, se descuenta primero de los lotes que vencen antes (si se sube, quedan piezas sin fecha). El alta de un producto nuevo ya no pide caducidad. Probado en navegador simulado (70 comprobaciones, 360 y 390 px, dueño y vendedor) y con 16 pruebas SQL que no guardan nada (documento 03, Parte 11); el usuario confirmó «todo funciona bien».

### Parciales

- **Roles:** protegidos en la base para escritura y para los datos de pago, compras y destinatarios. El vendedor sigue **leyendo** productos, clientes (con teléfonos), ventas y abonos; el usuario lo aceptó.
- **Compras sin pagar:** no permite editar ni borrar una compra, no guarda historial de las pagadas, no relaciona el costo con cada producto y no entra en los resúmenes.
- **Deudas anteriores:** sin pantalla ni archivo `deudas.js`. Siguen la columna `es_saldo_anterior` y la función `fijar_deudas_anteriores` en la base.
- **Destinatarios de la lista de compras:** se agregan, cambian o quitan solo desde Supabase (Table Editor o SQL Editor); la app no tiene pantalla para eso.
- **Dinero en cuenta y en efectivo:** son cifras escritas a mano; la app no las actualiza con ventas, abonos ni recompras, y no hay historial de cambios. **Dinero invertido:** se calcula solo (recompras pagadas desde `invertido_desde`); no hay forma de corregirlo a mano.
- **Por cliente:** solo cuenta ventas **a crédito**, porque una venta de contado no guarda cliente (las de contado pasadas no se pueden recuperar). Solo año; sin filtro por mes. Solo dueño.
- **Gastos:** muestra las últimas 200 recompras (con su total); el costo es de toda la compra, no de cada producto; no tiene filtro por fecha; las recompras sin pagar también cuentan y salen marcadas «Sin pagar».
- **Caducidad por lotes:** no hay historial de lotes ni de retiros (Retirar no se puede deshacer y no registra quién ni cuándo); Retirar actúa sobre el lote completo, no sobre una parte; los lotes con 0 piezas no se borran; las piezas sin fecha (producto nuevo, inventario subido a mano) no avisan hasta que se les pone fecha en Editar producto; las ventas anteriores a la Entrega 2 no recuerdan de qué lote salieron (al eliminarlas solo se devuelve el inventario general); el vendedor no ve la caducidad.
- **Restauración completa:** el script del documento 03 está probado en su versión anterior (Partes 1 a 6) y los permisos por rol se probaron aparte; falta probar el script actualizado completo de principio a fin, la importación de CSV (Parte 7) y la app conectada a un proyecto nuevo.

### Pendientes o ideas ofrecidas que no se hicieron

- Ocultar productos del catálogo público o mostrar solo los que tienen existencias.
- Pantalla para pegar una lista de nombres y agregar muchos clientes a la vez.
- Probar una restauración completa con datos (CSV) y con la app conectada a un proyecto nuevo.
- Una pantalla en la app para administrar los destinatarios (solo si el usuario la pide).
- Opcional: borrar de la base las funciones SQL `sumar_inventario` y `fijar_deudas_anteriores` (se decidió conservarlas; borrar es irreversible, hacerlo con respaldo previo).
- Opcional: que el vendedor no lea los teléfonos de clientes (el usuario decidió que por ahora los siga viendo).
- Opcional: filtro por semana, mes o año en Gastos (hoy muestra las últimas 200 recompras).
- Opcional: ocultar «Cuentas por cobrar» del resumen al vendedor (hoy lo ve, igual que ya ve esos saldos en su pantalla).
- Opcional: poder deshacer un retiro o registrar quién retiró qué y cuándo.
- Opcional: retirar solo una parte de un lote.
- Opcional: borrar de la base los lotes en 0 y las columnas/funciones sin uso (`productos.caduca`, `retirar_vencidos`); hacerlo con respaldo previo.
- Opcional: avisar también de las piezas sin fecha, o mostrar los lotes de un producto en Editar producto.
- Opcional: guardar el cliente también en las ventas de contado (hoy Por cliente solo cuenta crédito); cambiaría el flujo del vendedor.

### Quitado a propósito por decisión del usuario

Buscadores de productos, clientes y ventas; pantalla de deudas anteriores; botón «Copiar para WhatsApp» (ahora abre WhatsApp directo); «Copiar lista» (ahora «Enviar lista de productos»); botones Volver (primero se ocultaron y en noviembre de 2026 se eliminaron); el botón Datos de pago de Clientes y del estado de cuenta (ahora solo está en Configuración); los tres bloques de resumen semanal, mensual y anual a la vez (sustituidos por un filtro); el campo «inversión anterior» que se propuso para el dinero invertido; el campo manual de «Dinero invertido» en Configuración (desde la Entrega 1 se calcula); en Por comprar, el botón «Llenar con lo que falta», el texto «Faltan» con el mínimo y la foto, y el nombre «Enviar lista de productos» (ahora «Lista de faltantes»); la pregunta de caducidad al agregar un producto nuevo y la opción «No tiene caducidad» (todos los productos caducan); la versión intermedia de una sola fecha por producto.

## 2. Quién puede hacer qué (interfaz y base real)

| Acción | Interfaz dueño | Interfaz vendedor | Base de datos real |
| --- | --- | --- | --- |
| Vender | Sí | Sí | Cualquier usuario con sesión (función `registrar_venta`) |
| Ver clientes y saldos | Sí | Sí (como Cuentas por cobrar) | Cualquier usuario con sesión (lectura) |
| Abonar, editar clientes | Sí | No se muestra | **Solo dueño** |
| Datos de pago (`ajustes`) | Sí (Historial → Configuración) | No se muestra | **Solo dueño** (lectura y escritura) |
| Configuración, Gastos y dinero a mano | Sí | No se muestra (ni forzando la navegación) | **Solo dueño** (`ajustes`, `compras`, `compra_items`) |
| Resumen: cuentas por cobrar | Sí | Sí | Cualquier usuario con sesión (lectura de `saldo_clientes`) |
| Resumen: dinero invertido, en cuenta y en efectivo | Sí | No se muestra | **Solo dueño** (`ajustes`; el invertido, con la función `invertido_total`) |
| Por cliente (compras a crédito por año) | Sí (Historial → Por cliente) | No se muestra (ni forzando la navegación) | **Solo dueño** (la función `compras_por_cliente` exige `es_dueno()`) |
| Por caducar (lotes) y Retirar | Sí (Productos → Por caducar) | No se muestra (ni forzando la navegación) | **Solo dueño** (`lotes` y la función `retirar_lote`) |
| Fecha de caducidad al comprar, al editar y al cambiar el inventario | Sí | No se muestra | **Solo dueño** (`registrar_compra`, `agregar_lote`, `fijar_inventario`) |
| Vender descuenta del lote que vence antes | Sí | Sí (no lo ve) | Cualquier usuario con sesión (`registrar_venta`, `SECURITY DEFINER`) |
| Productos (alta, edición, eliminar, fotos) | Sí | No se muestra | **Solo dueño** para escribir; el vendedor puede leer productos |
| Por comprar, Compras sin pagar | Sí | No se muestra | **Solo dueño** (lectura y escritura) |
| Enviar la lista de compras (leer destinatarios) | Sí | No se muestra | **Solo dueño** |
| Historial y resúmenes | Sí | Sí, completo | Cualquier usuario con sesión (lectura) |
| Eliminar venta | Cualquiera | Solo su última | La función `eliminar_venta` lo valida; la API ya no permite borrar directo al vendedor |
| Eliminar abono | Sí | No se muestra | **Solo dueño** |
| Reiniciar historial | Sí | No se muestra | **La función exige ser dueño** |
| Catálogo público | Sí | Sí | Cualquiera, sin sesión |

## 3. Decisiones técnicas y de producto

- Sitio estático sin framework ni compilador, con archivos globales cargados en orden (el usuario edita todo desde el celular).
- Pesos enteros, moneda MXN (`es-MX`), con el redondeo hecho en el navegador.
- El inventario puede quedar negativo; una venta nunca se bloquea.
- Ventas y compras se guardan con una sola función SQL, que bloquea las filas de producto. El correo de quien vende se toma del token de sesión.
- La deuda no se guarda: se calcula con ventas a crédito menos abonos (vista `saldo_clientes`).
- Un saldo anterior es una venta a crédito marcada; no cuenta como venta en los resúmenes.
- El estado de cuenta solo muestra lo posterior al último saldo en cero; todo sigue guardado en el Historial.
- Los 9 productos principales se eligen con `posicion` 1 a 9, única, y se intercambian al reasignar.
- Dueño = correo en la tabla `duenos`; cualquier otro es vendedor, y si falla la consulta también.
- Fotos reducidas en el navegador a 320×320 JPEG en un bucket público.
- Navegación con historial del navegador y pila propia.
- Catálogo público mediante una función `SECURITY DEFINER` que entrega solo nombre, precio, foto y lugar.
- WhatsApp con `wa.me` y código de país 52.
- Respaldos: ZIP del repositorio, CSV de las tablas y script SQL, más un correo semanal solo con las cuentas por cobrar.
- Versionado de caché manual con `?v=N`.
- **(Nov 2026) Los destinatarios de la lista de compras viven en la tabla `destinatarios_lista`, no en el código.** La tabla tiene una política propia solo para el dueño, porque guardar un teléfono en Supabase no lo hace privado.
- **(Nov 2026) Para eliminar los teléfonos del historial público se eligió recrear el repositorio** (opción A) en lugar de dejar el historial o pasarlo a privado. Se hizo con el mismo nombre para conservar la dirección de Pages, con respaldo previo y borrando el viejo solo al final.
- **(Nov 2026) No se sube `deudas.js` al repositorio nuevo** (obsoleto, nada lo carga). Confirmado que no está.
- **(Nov 2026) Se quitó a `anon` el permiso sobre las tablas del proyecto real**, aunque RLS ya le daba 0 filas, para que la protección no dependa de una sola capa. El proyecto real queda igual que uno nuevo creado con el documento 03.
- **(Nov 2026) Se eliminaron los botones Volver del código** en lugar de dejarlos ocultos. Al subir cambios que quitan elementos del HTML, se suben primero los `.js` y `.css` e `index.html` al final.
- **(Nov 2026) Se conservan en la base las funciones `sumar_inventario` y `fijar_deudas_anteriores`** aunque el sitio no las llame: borrarlas es irreversible y no estorban.
- **(Nov 2026) Permisos por rol en la base:** lectura abierta a quien tenga sesión en productos, clientes, ventas, venta_items y abonos; escritura directa y fotos solo para el dueño; `ajustes`, `compras` y `compra_items` solo para el dueño. `registrar_venta` y `eliminar_venta` pasaron a `SECURITY DEFINER` para que el vendedor pueda vender sin permiso directo de escritura. Se eligió **no cerrar la lectura de teléfonos de clientes** al vendedor, por decisión del usuario. Se probó primero en un proyecto de prueba, con el SQL para deshacerlo listo (documento 03, Parte 8).
- **(Nov 2026) Configuración solo para el dueño, sin escribir su correo en el código.** El botón usa la clase `solo-dueno` y el rol sale de la tabla `duenos`; el repositorio es público. En la base ya estaba protegido con `es_dueno()`.
- **(Nov 2026) El dinero en cuenta y en efectivo se escribe a mano** en columnas de `ajustes` (tabla solo del dueño). El usuario descartó calcularlo con ventas y abonos. **El dinero invertido se escribía a mano, pero el mismo día pasó a calcularse** (ver abajo); la columna `dinero_invertido` quedó sin uso.
- **(Nov 2026) Gastos no usa tabla nueva:** lee `compras` y `compra_items`. Cuenta todas las recompras, también las no pagadas (decisión del usuario).
- **(Nov 2026) El filtro semana/mes/año es solo del resumen;** el filtro por día de Historial se queda.
- **(Nov 2026) Datos de pago, Gastos y Reiniciar historial viven en Configuración,** no en Clientes ni en Historial. Reiniciar muestra sus errores en Configuración y, al terminar, regresa al Historial.
- **(Nov 2026) Todos los archivos que dependen entre sí se suben en un solo commit** (`index.html`, `app.js`, `historial.js`, etc.).
- **(Nov 2026) Migración mínima:** solo se añadieron 3 columnas a `ajustes`, sin cambiar permisos, así que no hizo falta proyecto de prueba (documento 03, Parte 9, con su SQL para deshacerlo).
- **(Nov 2026) Dinero invertido calculado con las recompras pagadas** (decisión del usuario): una recompra suma cuando queda pagada (`pagada_el`), y la cuenta empieza en la fecha `invertido_desde` (el día que se ejecutó el SQL), sin lo invertido antes. Se calcula en una función SQL solo del dueño (`invertido_total`), no se guarda, así que no puede desfasarse. Se descartó el campo manual y un campo de «inversión anterior».
- **(Nov 2026) Por cliente solo cuenta ventas a crédito** (decisión del usuario), solo para el dueño, y suma en la base (`compras_por_cliente`) para no chocar con el límite de 1000 filas de la API. No se cambió Vender: una venta de contado sigue sin guardar cliente.
- **(Nov 2026) Se conservó la columna `dinero_invertido`** aunque ya no se usa, porque borrar columnas es irreversible.
- **(Nov 2026) Las entregas grandes se parten en dos:** la Entrega 1 (sin cambiar funciones existentes) y la Entrega 2 (caducidad, que sí toca ventas) con prueba aparte.
- **(Nov 2026) Caducidad por lotes** (decisión del usuario, tras probar antes una sola fecha por producto): cada compra con fecha forma un lote, los anteriores se conservan y se vende primero lo que vence antes. Se aceptó que fuera la opción más compleja porque el usuario necesita que la lista Por caducar no olvide lo que ya había.
- **(Nov 2026) Todos los productos tienen caducidad:** no existe la opción «No tiene caducidad»; Por comprar exige fecha para cada producto comprado, y el alta de un producto nuevo no la pide (solo ocurre la primera vez; sus piezas iniciales quedan sin fecha hasta ponérsela en Editar producto).
- **(Nov 2026) Inventario escrito a mano con lotes (regla B):** si baja, se descuenta primero de los lotes que vencen antes; si sube, las piezas nuevas quedan sin fecha. Se hace con la función `fijar_inventario`, no con un `update` directo, para que sea atómico.
- **(Nov 2026) Retirar** descuenta el lote completo del inventario y deja el lote en 0 (el lote no se borra, para conservar el vínculo con las ventas).
- **(Nov 2026) Por caducar avisa 7 días antes** y también muestra los vencidos.
- **(Nov 2026) Por comprar como tabla de 4 columnas** (Producto, Inventario, Comprados, Caducidad), con letra chica para que quepa en 360 px; se quitó «Llenar con lo que falta»; «Enviar lista de productos» pasó a llamarse «Lista de faltantes» sin cambiar su función.
- **(Nov 2026) Pruebas SQL con un producto de nombre único:** las primeras pruebas de la Entrega 2 usaban «el primer producto de la tabla» y, al correrlas en el proyecto real, actuaron sobre un producto real (sin guardar nada, por el `rollback`). Se reescribieron con un producto de prueba llamado `ZZ prueba caducidad`.

## 4. Riesgos

### Altos

1. **Datos personales en el código público — resuelto en el código y en el historial, con riesgo residual.** Se encontraron 3 teléfonos escritos en el código (2 en `comprar.js`, con nombre completo, y 1 en un comentario de `clientes.js`, de un cliente real) en un repositorio público (confirmado). Hoy: `comprar.js` lee los destinatarios de la base, el comentario usa un ejemplo ficticio, el repositorio viejo (con el historial) se borró sin forks, y el ZIP descargado del **repositorio nuevo** se revisó con búsquedas automáticas (teléfonos, correos y claves secretas): sin datos personales ni claves secretas; la única coincidencia es el número de ceros del comentario de ejemplo. **Residual:** no se pueden revisar copias externas hechas antes (cachés de buscadores, sitios de archivo).
2. **Respaldos.** El plan gratis no ofrece descarga automática. El script de instalación (documento 03) se probó en noviembre de 2026 en un proyecto nuevo en su versión anterior; el script actual, con permisos por rol, no se ha ejecutado completo en un proyecto nuevo, y falta probar la importación de CSV y la app conectada a un proyecto nuevo. El correo semanal incluye nombres y montos y pasa por Resend.

### Medios

3. **Lectura amplia del vendedor:** puede leer productos, clientes (con teléfonos), ventas, venta_items y abonos usando la API. El usuario lo aceptó mientras solo existan dos cuentas de confianza. Es un dato personal de terceros (teléfonos de clientes).
4. Borrar un cliente borra sus abonos y deja sus ventas sin cliente. Borrar un producto impide devolver inventario al eliminar ventas viejas.
5. Editar un producto guarda la cantidad completa, y puede pisar una venta simultánea.
6. La API devuelve máximo 1000 filas y no hay paginación (puede afectar cuentas con historial muy largo).
7. La lógica del «último saldo en cero» está duplicada en JavaScript y en SQL, con criterios de empate distintos.
8. Versiones y pegado manuales, sin git: puede quedar una mezcla de archivos viejos y nuevos, o un pegado cortado.
9. Dependencia de jsDelivr y Google Fonts, sin verificación de integridad.
10. **Tablas nuevas pueden heredar permiso para `anon`.** El proyecto real es antiguo y Supabase da por defecto permisos a `anon` en las tablas nuevas. Al crear una tabla nueva: repetir el `revoke` de la sección 7 del documento 02, activar su RLS y escribir sus políticas con `es_dueno()`. Comprobar con las Consultas F y G.
11. **Una función nueva puede quedar abierta a `anon` por defecto.** Repetir la revocación y comprobar con la Consulta E.
12. **El dinero en cuenta y en efectivo, escritos a mano, pueden quedar desactualizados o no coincidir con la realidad:** nada los corrige solo ni guarda historial. Son cifras que el dueño debe mantener.
13. **Gastos y «Dinero invertido» son datos distintos:** Gastos lista todas las recompras (también las sin pagar); «Dinero invertido» suma solo las pagadas desde `invertido_desde`. Pueden no coincidir.
14. **`invertido_desde` es la fecha en que se ejecutó el SQL.** Si se borra y se vuelve a crear la columna, la fecha cambia y el dinero invertido vuelve a empezar. No hay pantalla para cambiarla.
15. **El costo de una recompra es de toda la compra,** no de cada producto: ni Gastos ni el dinero invertido pueden separarlo por producto.
16. **Las funciones de venta ahora también mueven lotes:** `registrar_venta` y `eliminar_venta` (las que usa el vendedor) bloquean y descuentan lotes. Un error en ellas afectaría el cobro. Quedan probadas con 16 pruebas SQL y con el uso real; el SQL para volver a las versiones anteriores está en el documento 03, Parte 11.
17. **Los lotes pueden desacomodarse del inventario:** subir el inventario a mano deja piezas sin fecha, y vender más de lo que hay en lotes (inventario negativo) deja el resto sin lote. Las piezas sin fecha no aparecen en Por caducar.
18. **Retirar no se puede deshacer** y no deja registro de quién retiró ni cuándo.
19. **La fecha de caducidad es obligatoria al comprar:** si se compra por error con una fecha equivocada, se forma un lote equivocado; no hay pantalla para corregir un lote (solo bajar el inventario, que descuenta de los lotes que vencen antes, o retirarlo).

### Bajos

Dos funciones SQL sin uso conservadas a propósito (`sumar_inventario`, `fijar_deudas_anteriores`); México y +52 fijos; sin pruebas automáticas; sin modo sin conexión; 2 llamadas a `window.open` sin `noopener`; funciones guardadas con sangrías acumuladas por el pegado; nombres largos que se parten en varias líneas en Cuentas por cobrar del vendedor. Si la consulta de `destinatarios_lista` falla (por ejemplo, el correo del dueño no está en `duenos` en minúsculas), no se puede enviar la lista; no hay copia local de los destinatarios. **Además:** por cómo está escrita `eliminar_venta`, el vendedor puede borrar sus ventas una tras otra, de la más reciente a la más antigua, porque al borrar la última la anterior pasa a serlo (deducido de la función; no probado). Si el correo del dueño no está en `duenos` en minúsculas, también quedaría tratado como vendedor y perdería sus permisos de escritura.

### Resuelto

- El registro abierto de usuarios está **desactivado** (confirmado por el usuario).
- Los teléfonos escritos en el código y en el historial público (ver riesgo 1, con su residual).
- Se confirmó que el repositorio era público (ya no importa su historial: se recreó).
- (Nov 2026) Permiso de ejecución a `anon` revocado en las 8 funciones de negocio; el usuario probó después el catálogo público, el historial y las ventas, y todo funcionó.
- (Nov 2026) Permiso de lectura de `anon` sobre las tablas y la vista, heredado por defecto, revocado en el proyecto real. Antes se comprobó que `anon` veía 0 filas (RLS), así que no hubo fuga. Verificado con la Consulta F y con el uso real (catálogo y ventas).
- (Nov 2026) El script del documento 03 no daba permisos de tabla a `authenticated` (error `42501` en un proyecto nuevo). Corregido con la Parte 2b y probado.
- (Nov 2026) Código muerto del sitio (botones Volver y `deudas.js`): eliminado; el usuario confirmó que todo funciona.
- **(Nov 2026) Permisos demasiado amplios (antes riesgo alto):** el vendedor podía saltarse la pantalla y leer o modificar casi todo usando la API. Resuelto con los permisos por rol (sección 3). Queda la lectura amplia (riesgo 3).
- **(Nov 2026) Cualquier usuario con sesión podía subir, cambiar y borrar fotos de productos.** Ahora solo el dueño (políticas de `storage.objects`). La política existe y se verificó en la lista de políticas del script; el bloqueo directo con la API no se probó una por una.

## 5. Problemas ya resueltos en las conversaciones

- Cuenta de GitHub «restringida temporalmente».
- Errores de SQL por pegar paréntesis de más o mezclar bloques: se resolvió con bloques cortos en hojas nuevas.
- «productos no existe»: la tabla se había creado con mayúsculas y se recreó.
- Páginas en blanco por pegados cortados (610 de 889 líneas): se resolvió dividiendo el código en archivos y comparando conteos de líneas.
- Los cuadritos de Vender cambiaban de tamaño al desplazarse: se cambió `dvh` por `svh`.
- El botón Salir del dueño se salía de la pantalla de 360 px: corregido.
- (Nov 2026) En el celular, el Table Editor de Supabase parecía vacío: la lista de tablas está dentro del menú ☰. Los datos también se pueden cargar con el SQL Editor. En el proyecto de prueba, además, las tablas recién creadas tardaron en aparecer: recargar la página y revisar que el esquema sea `public`.
- (Nov 2026) El SQL Editor solo muestra el resultado de la última consulta de la hoja: una prueba con dos resultados debe separarse en dos hojas.
- (Nov 2026) Error `42501` al probar el documento 03 en un proyecto nuevo: faltaban los permisos de tabla para `authenticated`. Se añadió la Parte 2b.
- (Nov 2026) Error `42P01` («la relación no existe») al consultar `cron.job_run_details`: la consulta se había corrido en otro proyecto de Supabase. Antes de cada consulta, revisar el nombre del proyecto arriba.
- (Nov 2026) En un proyecto de prueba, el correo del dueño quedó como el texto de ejemplo `PON_AQUI_TU_CORREO` por no cambiarlo antes de ejecutar la Parte 2. Se corrigió con un `update` a `duenos`. En un proyecto real habría dejado al dueño tratado como vendedor.

## 6. Cambios de decisión del usuario (para no confundirse)

- El teléfono de clientes se quitó al inicio y luego se volvió a pedir para WhatsApp directo. **Hoy sí hay teléfono.**
- El segundo usuario empezó solo vendiendo y viendo clientes; hoy también ve el historial completo y puede borrar su última venta.
- «Copiar para WhatsApp» y «Copiar lista» pasaron a abrir WhatsApp directamente.
- Los botones Volver se pidió quitarlos; primero solo se ocultaron y **en noviembre de 2026 se eliminaron del código**.
- (Nov 2026) Los destinatarios de la lista de compras pasaron del código a la base de datos.
- (Nov 2026) El usuario eligió recrear el repositorio sin historial (opción A).
- (Nov 2026) El usuario decidió revocar de inmediato el permiso de tablas a `anon` en el proyecto real, en lugar de dejarlo pendiente.
- (Nov 2026) El usuario eligió hacer primero los permisos por rol (en lugar de probar CSV) y aceptó que el vendedor siga viendo los datos de clientes tal como estaban.
- (Nov 2026) Pidió un botón Configuración solo para el dueño y mover allí Datos de pago, Gastos, Reiniciar historial y el dinero; quitó Datos de pago de Clientes y del estado de cuenta.
- (Nov 2026) Primero pidió configurar el dinero invertido a mano y luego, en el resumen, una suma de lo gastado en reinvertir; al preguntarle eligió **a mano**, con Gastos aparte.
- (Nov 2026) Pidió recibir solo las líneas a agregar cuando se pueda; para cambios con muchos puntos de edición se entregan archivos completos.
- (Nov 2026) Sobre el dinero invertido: primero a mano, luego calculado con los gastos «una vez que se cobró», empezando desde cero sin lo invertido anterior; eligió **calculado**. Sobre Por cliente: solo a crédito y solo dueño. Sobre la caducidad: **una fecha por cada lote** (la opción más compleja) y que la app pregunte si el producto tiene caducidad.
- (Nov 2026) La caducidad cambió de decisión tres veces: primero una fecha por lote; luego, al ver que los productos nuevos no necesitan preguntarlo, **una sola fecha por producto** que se reemplazaba en cada compra (se llegó a aplicar una versión así en el proyecto real); y finalmente, al necesitar conservar la fecha del lote anterior, **de nuevo lotes**. Hoy mandan los lotes. Además: el alta de un producto nuevo ya no pregunta por la caducidad, se quitó la opción «No tiene caducidad», se quitó «Llenar con lo que falta» y «Enviar lista de productos» pasó a llamarse «Lista de faltantes».

## 7. Plan de acción propuesto

Hecho en noviembre de 2026:

- Mover los destinatarios de la lista de compras a la base de datos.
- Quitar el teléfono del comentario de `clientes.js`.
- Confirmar que el repositorio era público y recrearlo sin historial.
- Revocar el permiso de ejecución a `anon` en las 8 funciones de negocio (todas salvo `catalogo()` y las del respaldo).
- Probar el script del documento 03 (Partes 1 a 6) en un proyecto de prueba, que ya se borró; añadir la Parte 2b.
- Revocar a `anon` el permiso sobre las tablas del proyecto real.
- Confirmar que el correo semanal del 18 de noviembre llegó (la tarea corrió con `succeeded`).
- Confirmar en el celular, como dueño y como vendedor, las entregas que estaban «sin confirmación de uso» (el reinicio del historial solo hasta las confirmaciones).
- Revisar el ZIP del repositorio nuevo (sin teléfonos, correos ni claves secretas; sin `deudas.js`).
- Eliminar los botones Volver del código y confirmarlo en el celular.
- **Permisos por rol en la base:** probados en un proyecto de prueba (ya borrado, o por borrar) y aplicados en el real, con la app confirmada como vendedor y como dueño.
- Configuración, Gastos y resumen por semana, mes o año: columnas nuevas en `ajustes`, 8 archivos del sitio, probado en navegador simulado y confirmado por el usuario en el celular.
- Entrega 1 (26 de noviembre de 2026): Por cliente y dinero invertido calculado. Columna y 2 funciones en Supabase, 6 archivos del sitio; probado en navegador simulado y confirmado por el usuario.
- Entrega 2 (28 de noviembre de 2026): caducidad por lotes, Por comprar como tabla y Por caducar. Tablas `lotes` y `venta_lotes`, 3 funciones cambiadas y 3 nuevas en Supabase, 6 archivos del sitio; probado en navegador simulado, con 16 pruebas SQL en el proyecto real y confirmado por el usuario.
- Actualizar los documentos 00, 01, 02, 03 y 04 (también después de las Entregas 1 y 2).

Pendiente, de menos a más esfuerzo:

1. Probar el script actualizado completo, la importación de CSV (Parte 7 del documento 03) y la app conectada a un proyecto nuevo.
2. Opcional: borrar de la base `sumar_inventario` y `fijar_deudas_anteriores`, con respaldo previo.
3. Opcional: cerrar al vendedor la lectura de los teléfonos de clientes (hoy aceptada).

## 8. Lo que no está verificado

- Que el reinicio del historial borre correctamente (solo se probaron sus confirmaciones, sin ejecutarlo contra la base real; el botón ahora está en Configuración y, en el navegador simulado con Supabase falso, llamó a la función con el parámetro correcto).
- Los datos mismos (no se leyeron).
- Configuración de Auth distinta del registro abierto (por ejemplo, confirmación de correo).
- El historial (commits) del repositorio nuevo: empieza con la subida de los archivos, que venían limpios.
- Copias externas del código anterior (cachés, sitios de archivo).
- Un volcado completo nuevo de la estructura de la base: lo posterior al volcado (`destinatarios_lista`, permisos de `anon`, `es_dueno()` y permisos por rol) se comprobó con consultas de solo lectura, pruebas con SQL y el uso real.
- Que el vendedor reciba error al subir, cambiar o borrar fotos directo con la API (las políticas existen; no se probó una por una).
- Que el vendedor pueda borrar sus ventas en cadena (deducido de la función, no probado).
- El script del documento 03 actual ejecutado completo en un proyecto nuevo, con importación de CSV (Parte 7), con la app conectada a un proyecto nuevo y con el envío real del correo (en las pruebas se usaron valores falsos).
- La limpieza de los botones Volver no se probó en un navegador simulado; la probó el usuario en el celular.
- Configuración, Gastos y el resumen: el usuario respondió «todo bien» a la lista de pruebas, sin detallar punto por punto; no se probó con muchos datos (más de 200 recompras o más de 1000 filas).
- Que un vendedor reciba error al leer `ajustes` o `compras` directo con la API (las políticas existen y se probó con SQL en una ronda anterior; el dinero nuevo vive en `ajustes`, ya protegida).
- Entrega 1: el usuario confirmó «todo funciona» sin detallar punto por punto, y no sé si corrió las pruebas SQL de lectura (documento 03, Parte 10). No se probó con muchos clientes ni con más de 1000 ventas a crédito en un año (la suma se hace en la base, pero «Ver compras» usa la API con su límite de 1000 filas por cliente y año). El SQL no se ejecutó en el entorno de desarrollo; solo se probó en el proyecto real.
- Entrega 2: el usuario confirmó «todo funciona bien» sin detallar punto por punto. No se probó con muchos productos ni con muchos lotes (la lista de lotes usa la API con su límite de 1000 filas). No sé si ya se ejecutó el Bloque C (quitar `retirar_vencidos`). El SQL no se ejecutó en el entorno de desarrollo; solo se probó en el proyecto real. El Bloque A dio «ya existe» en el real porque las tablas se habían creado antes; se comprobó que estaban correctas.
