# Tienda — 00 Guía para nuevas conversaciones

*Estado verificado en noviembre de 2026, con el código del ZIP del repositorio (`tienda-main`) y un volcado real de la estructura de Supabase. Actualizado después de la auditoría de teléfonos, la limpieza de código muerto y los permisos por rol en la base. Actualizado el 26 de noviembre de 2026 con Configuración, Gastos y el resumen por semana, mes o año, con la Entrega 1 (Por cliente y dinero invertido calculado) y con la Entrega 2 (caducidad por lotes, Por comprar y Por caducar).*

## 1. Qué es esta aplicación

App web propia para una tienda, que reemplaza a Kyte: inventario, ventas con carrito, clientes con crédito y abonos, historial y resúmenes, lista de compras y catálogo público. La usan **dos personas**: el dueño y un vendedor (persona mayor, para quien todo debe ser muy cómodo). Se usa desde el celular, como página web.

- **Frontend:** HTML, CSS y JavaScript sin framework ni compilador, en GitHub Pages (repositorio `tienda`, rama `main`, **público**). El repositorio se recreó en noviembre de 2026 sin historial, con el mismo nombre y la misma dirección de Pages.
- **Backend:** Supabase (Postgres, Auth, Storage, funciones SQL).
- **Correo semanal:** pg\_cron + pg\_net + Vault + Resend.
- **WhatsApp:** enlaces `wa.me`.

## 2. Cómo usar estos documentos

| Documento | Para qué sirve |
| --- | --- |
| **00 Guía** (este) | Reglas de trabajo y cómo arrancar una conversación nueva |
| **01 Arquitectura y código** | Archivos, orden de carga, navegación, roles, funciones JavaScript |
| **02 Base de datos** | Tablas, relaciones, permisos (RLS), funciones SQL, tareas programadas |
| **03 Script de instalación SQL** | Todo el SQL para recrear la base desde cero |
| **04 Funcionalidades, decisiones y riesgos** | Qué existe, qué se decidió y por qué, riesgos y pendientes |

Cuando haya diferencias entre estos documentos y el código o la base reales, **mandan el código y la base**. Los documentos deben actualizarse cuando algo cambie (ver sección 6).

## 3. Estado en una mirada

- **Código y base coinciden** entre sí: toda columna y función que usa el sitio existe en Supabase, con los mismos parámetros. Esto se verificó con el ZIP y el volcado de noviembre de 2026. Lo posterior (la tabla `destinatarios_lista`, los permisos de `anon`, los permisos por rol con la función `es_dueno()`, las 3 columnas de dinero de `ajustes`, la columna `invertido_desde`, las funciones `invertido_total` y `compras_por_cliente`, y desde la Entrega 2 las tablas `lotes` y `venta_lotes` y las funciones `agregar_lote`, `retirar_lote` y `fijar_inventario`) se comprobó con consultas de solo lectura, pruebas con SQL y el uso real de la app, **no con un volcado nuevo**.
- **Permisos por rol (noviembre de 2026):** en la base, el vendedor solo puede **leer** productos, clientes, ventas y abonos, y **escribir** únicamente con las funciones `registrar_venta` y `eliminar_venta` (su última venta). Escribir directo en las tablas, leer los datos de pago, las compras y los destinatarios, y subir fotos es solo del dueño. Probado en un proyecto de prueba (7 pruebas) y aplicado en el proyecto real, donde el usuario confirmó que la app funciona como vendedor y como dueño.
- **Confirmado por el usuario (noviembre de 2026):** el repositorio es público y se recreó sin historial; el repositorio anterior se borró y no tenía forks; las entregas recientes funcionan en el celular como dueño y como vendedor; el correo semanal del 18 de noviembre llegó; el script del documento 03 se probó en un proyecto nuevo (Partes 1 a 6); `deudas.js` no está en el repositorio; los botones Volver se eliminaron y todo sigue funcionando.
- **Confirmado por el usuario (26 de noviembre de 2026):** Configuración (solo dueño) con Datos de pago, Gastos, Dinero a mano y Reiniciar historial; resumen del Historial con cuentas por cobrar, dinero invertido, en cuenta y en efectivo, y filtro Semana / Mes / Año; Datos de pago ya no está en Clientes. Respondió «todo bien» a la lista de pruebas. Detalle en los documentos 01, 02, 03 (Parte 9) y 04.
- **Confirmado por el usuario (26 de noviembre de 2026, Entrega 1):** botón Por cliente en Historial (solo dueño: compras a crédito por cliente y año) y dinero invertido calculado con las recompras pagadas desde la fecha de inicio. Respondió «listo todo funciona».
- **Confirmado por el usuario (28 de noviembre de 2026, Entrega 2):** caducidad por lotes (cada compra con fecha forma un lote, se conservan los anteriores y se vende primero lo que vence antes), Por comprar como tabla (Producto, Inventario, Comprados, Caducidad), botón «Lista de faltantes» y pantalla Por caducar con Retirar (solo dueño). Respondió «listo todo funciona bien» tras correr el SQL en el proyecto real y las pruebas. Cambia las funciones de venta (`registrar_venta`, `eliminar_venta`); su SQL para deshacer está en el documento 03, Parte 11. Detalle en los documentos 01, 02, 03 y 04.
- **No verificado todavía:** que el reinicio del historial borre correctamente (solo se probaron sus confirmaciones; ahora el botón está en Configuración); la importación de CSV y la app conectada a un proyecto nuevo; los datos mismos; copias externas del código anterior.
- **Riesgo principal:** el vendedor aún **lee** casi todo, incluidos los teléfonos de clientes (el usuario lo aceptó), y la restauración completa con CSV no está probada. Ver documento 04.

## 4. Reglas de trabajo con este usuario (observadas en las conversaciones)

1. **Todo se hace desde el celular.** Los archivos se entregan como **archivos descargables** (los documentos `.md` y los archivos del repositorio, con el mismo nombre que tienen). Para subirlos a GitHub: Add file → Upload files (un archivo con el mismo nombre reemplaza al anterior). Si la descarga falla, se entregan **completos, en bloques de código**, para pegarlos en el editor web de GitHub (Add file → Create new file, o el lápiz del archivo existente). Si el lápiz no aparece, se puede abrir el editor directo con la dirección del repositorio terminada en `/edit/main/<archivo>`.
2. **Indicar siempre** el nombre del archivo, si es nuevo o reemplazo, y el **número de líneas esperado** que GitHub debe mostrar. Un pegado largo se cortó una vez a las \~610 líneas de 889; por eso se dividió el código en varios archivos. Evitar archivos de más de \~400 líneas.
3. **Cada cambio de un archivo exige subir su `?v=N`** en `index.html` (cache del celular). Si solo cambia un archivo, avisar qué número subir.
4. **Orden al subir cambios que quitan elementos del HTML:** primero los `.js` y `.css`, y `index.html` al final.
5. **SQL en bloques cortos**, cada uno para pegar en una **hoja nueva en blanco** del SQL Editor de Supabase, y ejecutar el SQL **antes** de pegar los archivos que lo necesitan. Un paréntesis de más o un bloque mezclado produjo errores varias veces.
6. **Avisar de riesgos antes de acciones destructivas** (borrar clientes, reiniciar historial, borrar un repositorio, etc.).
7. **Cambios de permisos o de funciones en el proyecto real:** primero se prueban en un proyecto de prueba nuevo, se deja listo el SQL para deshacerlos y se aplican cuando nadie esté vendiendo. El proyecto de prueba se borra al final (confirmando que el nombre sea el de prueba).
8. **Probar antes de entregar:** revisar la sintaxis de todo el JavaScript y, cuando se pueda, probar en un navegador simulado con tamaño de celular (360 y 390 px). Nunca decir que algo funciona si el usuario no lo ha confirmado.
9. **No inventar ni suponer.** Separar siempre: verificado en el código, verificado en la base, confirmado por el usuario, y no verificado.
10. **Respuestas cortas y claras:** pasos numerados y una lista de «Para probar» al final.
11. **Español de México:** moneda MXN, pesos enteros, sin centavos.
12. **Datos personales:** no escribir nombres, teléfonos ni correos reales de clientes o usuarios en el código ni en documentos. Esos datos viven solo en la base. Al revisar código, mostrar los resultados **enmascarados** (nunca un teléfono completo). Los destinatarios de la lista de compras viven en la tabla `destinatarios_lista` (solo dueño).
13. **Seguridad:** nunca pedir ni guardar contraseñas, claves secretas (service\_role) ni claves de Resend en el chat o en documentos. La clave `sb_publishable_…` del sitio es pública por diseño.
14. **Indicar siempre dónde se hace cada cosa** (Supabase o GitHub) y en qué pantalla; el usuario ha confundido ambos sitios. **Antes de cada consulta en Supabase, revisar el nombre del proyecto arriba** (una consulta corrida en otro proyecto ya dio el error `42P01`). En el celular, la lista de tablas del Table Editor de Supabase está dentro del menú ☰ de arriba a la derecha. El SQL Editor solo muestra el resultado de la **última** consulta de la hoja, así que cada prueba va en su propia hoja. «Success» solo significa que la consulta corrió: lo que importa son las filas del resultado.
15. **Datos personales que hay que cargar en la base:** que el usuario los escriba desde su pantalla (Table Editor o SQL Editor, con marcadores como `<nombre>` y `<10 dígitos>`); no pasan por el chat. Al crear un proyecto nuevo, cambiar `PON_AQUI_TU_CORREO` por el correo real (en pruebas, uno ficticio) antes de ejecutar; si se olvida, se corrige con un `update` a `duenos`.
16. **Acciones irreversibles en orden seguro:** primero un respaldo, luego renombrar y dejar privado, probar, y solo al final borrar (así se hizo con el repositorio anterior).
17. **Explicar paso a paso, sin suponer conocimientos técnicos.** El usuario sabe poco de programación y lo ha pedido expresamente.
18. **Cuánto código entregar (nov 2026):** el usuario prefiere recibir solo las líneas a agregar cuando se pueda. Si hay muchos puntos de edición, o `index.html` y varios `.js` dependen entre sí, entregar los archivos completos y pedir subirlos **todos en un solo commit** (con Add file → Upload files, eligiendo todos a la vez). `index.html` ya pasa de 400 líneas: se sube como archivo, no se pega.
19. **El dueño lo decide la tabla `duenos`:** no escribir su correo en el código ni en los documentos (el repositorio es público); los botones solo del dueño usan la clase `solo-dueno`.
20. **Cambios que solo añaden columnas** (sin tocar permisos ni funciones) no exigen proyecto de prueba, pero sí SQL en bloque corto, comprobación de solo lectura y SQL para deshacer.
21. **Pruebas SQL que no guardan nada:** terminan en `rollback`, usan correos ficticios y un producto de prueba con **nombre único** (`ZZ prueba caducidad`), y filtran el resultado por ese nombre. Nunca «el primer producto de la tabla» (`limit 1`): en el proyecto real eligen un producto real. «Success» solo significa que la consulta corrió: lo que importa es la fila del resultado o el error. Si una prueba trae muchas filas, no es la prueba correcta.

## 5. Plantilla para iniciar una conversación nueva

Copia esto al abrir un chat nuevo y adjunta los documentos 00 a 04:

> Voy a seguir desarrollando mi app "Tienda" (HTML/CSS/JS en GitHub Pages + Supabase). Lee los documentos adjuntos antes de proponer nada. Sigue las reglas de trabajo del documento 00. Si necesitas el código o la base reales y no los tienes, pídemelos: te subo el ZIP del repositorio y te pego un volcado de Supabase con las consultas del documento 02. No supongas que algo funciona si no está confirmado. Mi petición de hoy es: …

## 6. Mantenimiento de la documentación

Después de cada cambio:

- Si cambió un archivo del sitio → actualizar el documento 01 (funciones, versiones `?v=`).
- Si cambió algo en Supabase (tabla, política, función) → actualizar los documentos 02 y 03.
- Si se pidió, terminó o se descartó una funcionalidad, o cambió un riesgo → actualizar el 04.
- Cada cierto tiempo, repetir las consultas de solo lectura del documento 02 y comparar con lo documentado.

**Respaldo de los respaldos:** el ZIP de GitHub, los CSV de las tablas y el script del documento 03 son las tres piezas para recuperar la app. Guardarlos en un lugar privado.
