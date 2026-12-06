# Funcionalidades, pendientes, riesgos y decisiones (2026-11-28)

Versión: V14 (2026-12-04). Cambios sobre V13: (1) primer cargo con 1 a 5 días: la 2ª catorcena cobra la catorcena completa más el proporcional `d/14`, solo esa vez; (2) se quitó "Navegar en el tiempo"; (3) acceso de solo lectura para un socio con la tabla `prestamos_socio` (migración 0004, aplicada el 2026-12-04); (4) botón "Salir" del socio; (5) `index.html` evita la doble carga de scripts y la barra de errores muestra todos los errores.

Leyenda: [C] verificado en código · [BD] verificado en base de datos · [N] solo en notas del usuario · [?] no verificado.

## Implementadas [C]
- Login correo/contraseña, cerrar sesión; sincronización entre las 2 cuentas con bloqueo optimista, realtime y fusión de cambios simultáneos.
- Clientes (alta, edición, baja con validación), cuentas bancarias, capital inicial.
- Préstamos: crear con simulación, editar, eliminar, reestructurar, lista de activos y de liquidados, etiquetas de atraso/reestructurado/liquidado.
- Abonos desde el detalle o desde "Cargar abono" (búsqueda por nombre), con comprobante imagen/PDF; ver y eliminar abonos.
- Cobros por catorcena con mensaje (copiar / WhatsApp) y marca de "mensaje enviado".
- Resumen de inicio (disponible, prestado, intereses generados y cobrados) y proyección al corte.
- Reportes: PDF por préstamo (y envío por Web Share/WhatsApp), reporte total (PDF), inversionistas (PDF), Excel general, CSV.
- Respaldo: botón "Exportar respaldo (JSON)" en Configuración (copia completa del estado, con comprobantes); y "Restaurar respaldo (JSON)" (valida el archivo, pide confirmación, descarga antes una copia de lo actual y reemplaza todos los datos; la versión previa también queda en `prestamos_respaldos`).
- Historial global de movimientos con usuario; reinicio del historial.
- Reglas: tope $5,000, bloques de $1,000, dinero disponible.
- Multa por atraso de $20 diarios por préstamo (abonos: multa → interés → capital), con "Quitar multa" por fecha y "Volver a cobrarla" [C].
- Cobros: lista a todos los que deben interés o multa hasta que se pague todo; mensaje con multa y "TOTAL POR PAGAR" [C].
- Modo socio de solo lectura: Inicio (disponible, prestado, intereses cobrados) y lista de préstamos vigentes y liquidados, con botón "Salir" y confirmación; datos desde `prestamos_socio` (migración 0004 aplicada y probada por el usuario el 2026-12-04) [C][BD].
- Calendario de catorcenas (vista `cal`) con excepciones del calendario oficial 2027 (`CAT_EXC`) [C].
- Cobros en días sin catorcena: los que quedaron sin pagar siguen en la lista con multa e interés a hoy; sin aviso de "no es día de catorcena" [C].
- Cargar abono: el aviso de deuda separa capital e interés con multa [C].
- Inicio: tarjeta "Por cobrar (vigente)" sin próxima catorcena ni siguientes catorcenas [C].

## Parciales / inconsistentes
- Definir catorcenas: no hay pantalla para cambiar la ancla (fija en código, `2026-11-04`); las excepciones por año se agregan a `CAT_EXC` en `app1.js`. Falta cargar calendarios de otros años (2028 en adelante) [C].
- Regla de primer cargo: decidido el 2026-12-04, 1 a 5 días → sin cobro en la 1ª y la 2ª cobra la catorcena completa más el proporcional `d/14` (solo esa vez); 6 a 13 proporcional en la 1ª; interés redondeado hacia abajo al peso. La multa no cambia. Textos de `projCard` (app1.js), de la ventana de crear préstamo (app3.js) y de la prueba de textos en `acciones.test.js` actualizados [C].
- "Navegar en el tiempo" quitado el 2026-12-04 (`simbar`, `setSim`, `mv`, `S.sim`): ya no se pueden simular fechas en la app [C].
- Reestructura: decidido, se mantiene "liquidar y crear nuevo" [C]. El texto de la ventana (`reL`) ya explica que se liquida el anterior y se crea uno nuevo [C].
- Datos de ejemplo: los 19 préstamos demo se borraron el 2026-11-30 y el historial se reinició el 2026-12-01 [BD]; los 31 clientes son reales y se conservan (confirmado el 2026-12-01). `demoDel` es código huérfano [C]. Las pruebas conservan esos préstamos como datos de prueba (`tests/datos_demo.json`).
- Reporte total y CSV: decidido el 2026-11-30, vuelven a Configuración (botones agregados) [C].
- Campos heredados sin uso (`modo`, `ab`, `n`) y banderas `seed*`/`mig6` [C][BD].

## Pendientes
No hay lista de pendientes confirmada por el usuario. Por definir en la próxima sesión. No asumir nada de las notas viejas sin confirmarlo.

## Problemas conocidos / riesgos
1. (Resuelto) Código por parches en `app4.js`: se eliminaron las 26 definiciones muertas (paso 4a), se fundieron las capas apiladas (paso 4b) y los reemplazos de texto `wr()` pasaron a las plantillas (paso 4c) [C].
2. (Resuelto 2026-12-05) `abono()` ya valida la fecha vacía como `abonoQ()` [C].
3. (Resuelto) Errores de guardado: banner y reintento automático; el estado local se conserva y se reenvía [C].
4. (Resuelto) Conflicto de guardado: se fusiona por elementos; si ambos cambian el mismo dato gana el servidor y se avisa [C]. Limitación: no hay pantalla para revisar qué no se aplicó, solo el aviso.
5. Comprobantes en base64 dentro del JSON: crecimiento y costo de cada guardado [C][BD].
6. Respaldo: hay historial de 200 versiones en `prestamos_respaldos` (migración 0002). Hay exportación y restauración manual desde Configuración [C][BD].
7. Migraciones 0002 y 0003 aplicadas (el esquema base no tiene migración); permisos mínimos aplicados. Pendiente en el panel de Supabase (no verificable por SQL): contraseñas filtradas sin protección, registro abierto, SMTP y URLs de redirección [BD][?].
8. CDN sin verificación de integridad; SheetJS 0.18.5 antiguo (solo se usa para escribir) [C].
9. (Resuelto 2026-12-05) Se quitó `claude.use('downloads')`, `demoDel` y `delete j.sim` de `snap` [C].
10b. Pruebas nuevas de V12: `multa.test.js` (23: multa, quitar multa, lista de cobros) y `catorcenas.test.js` (7: calendario con excepciones). Después de los cambios de V12 NO se corrieron las pruebas `motor.test.js`, `instantanea.js`, `guardado.test.js`, `pantallas.js` ni `acciones.test.js`: sus resultados esperados cambian (primer cargo, redondeo, textos, cobros). Hay que regenerar las fotos y revisar `motor.test.js` [?].
10d. Discrepancia detectada el 2026-12-02: el ZIP `UnidadP-main` usaba `cobE` (en `msgText`) sin definirla y tenía la versión vieja de `cobRows`/`due` (solo la catorcena elegida, sin multa). Se escribieron `cobE` y `cobRows` según estas reglas y `multa.test.js`. Verificar que el repositorio de GitHub coincida con el código entregado [?].
10e. Tras los cambios del 2026-12-02 solo se corrieron `multa.test.js` (23) y `catorcenas.test.js` (7), ambos sin fallas. `pantallas.json` (foto de la pantalla principal) ya no coincide y hay que regenerarla. `acciones.test.js` no corre con el ZIP (falta `datos_demo.json`). Sin pruebas de clics reales de Cargar abono ni de la tarjeta de Inicio [?].
10f. Pruebas de V14 (2026-12-04), todas sin fallas: `primer_cargo.test.js` (10), `multa.test.js` (23; ahora simula la fecha con `setHoy`, no con `S.sim`), `catorcenas.test.js` (7) y `socio.test.js` (8: JSON reducido sin datos sensibles, resumen igual al del dueño, pantallas y navegación del socio, sin guardado). El SQL de 0004 no se probó contra Postgres local. `acciones.test.js` todavía usa `S.sim` y `simbar()`: hay que adaptarla y no corre con el ZIP (falta `datos_demo.json`). `motor.test.js`, `instantanea.js`, `guardado.test.js` y `pantallas.js` no venían en el ZIP del 2026-12-03 [?].
10c. `mx` (multa quitada) es una lista sin `id` dentro del préstamo: si las 2 cuentas la editan a la vez, la fusión en 3 vías la trata como un valor completo; no se probó [?].
10. Pruebas: motor de intereses (32, `tests/motor.test.js`), foto de 19 préstamos en 3 fechas (`tests/instantanea.js`), foto del HTML de 56 pantallas en 3 fechas (`tests/pantallas.js`), guardado/fusión con servidor falso (20, `tests/guardado.test.js`) y acciones de abonos, mensajes de cobro, dibujado de pantallas, reestructura, ventanas y textos de las reglas (53, `tests/acciones.test.js`). Sin pruebas de `chk` aislado (solo indirectas vía reestructura), clics reales, reportes ni contra Supabase real [C].
11. Si el repositorio es público, no subir datos de clientes; la clave anon sí es pública por diseño [?].
12. RESUELTO (2026-12-04): el error "Identifier 'nrm' has already been declared" al entrar como socio dejó de salir tras publicar el `index.html` nuevo (`__CARGADO` evita la doble carga de scripts). La causa exacta no se confirmó; se atribuyó a una doble carga. Si reaparece, la barra roja ahora acumula todos los errores y empieza con `[idx 04b]` [C].
13. Modo socio probado por el usuario el 2026-12-04: entra, ve los datos, los cambios hechos desde la cuenta completa aparecen al recargar y confirmó que desde la app no puede cambiar nada. Falta comprobar que su cuenta no pueda leer `prestamos_datos` ni `prestamos_respaldos` por la API directa (opcional) [?].

## Decisiones técnicas ya tomadas (observadas)
- App estática sin build, Supabase como único backend [C].
- Todo el estado en una fila JSON con versión [C][BD].
- Cálculo de intereses en el cliente, sobre fechas de catorcena [C].
- Acceso completo limitado a 2 correos por RLS; el socio lee solo `prestamos_socio` (copia reducida mantenida por trigger) [BD].
- Socio de solo lectura con tabla aparte y no con la misma tabla: el JSON completo (teléfonos, bancos, comprobantes) no debe quedar al alcance de su sesión (decidido el 2026-12-04) [BD].
- Mensajes de cobro por WhatsApp (enlace/portapapeles), sin integración de API [C].

11. (2026-12-05) Reestructura/edición/borrado, abono sin fecha, tope de comprobante, ancla única (`ANCLA`), caché por `VERSION_APP` y pruebas nuevas en `tests/reestructura.test.js` (17: chk aislado, reportes y acciones sin pantalla real). Siguen sin probarse los clics reales en un navegador. Propuesta `0005_search_path_vacio.sql` NO aplicada. Después de 2027 no hay excepciones de catorcenas cargadas [?].
