# Funcionalidades, pendientes, riesgos y decisiones (2026-11-28)

Versión: V20 (2026-12-11). Cambios sobre V19: la reestructura aplica la regla de paquetes completos de 2 catorcenas (`liqRe`; el abono automático lleva `ix`; la ventana de reestructura y la de préstamo nuevo muestran el total con ese interés y `chk` y `sug` lo usan); aviso (`avisoLiq`, no bloquea) cuando un abono manual deja el capital en $0; pruebas: `reestructura` 22, `abonos_capital` 17, `liquidar` 16 y `acciones` 57 (ajustadas a los montos nuevos); `VERSION_APP` 2026-12-11. La migración 0008 (copia del socio con `ix`) ya está aplicada en la BD real (verificado el 2026-12-11). Versión V19 (2026-12-09). Cambios sobre V18: botón «Liquidar préstamo» en el detalle del préstamo (interés en paquetes completos de 2 catorcenas; `liqCalc`, `liquidar`, `doLiq`; `ix` en `st`); `tests/liquidar.test.js` (13 pruebas) y 3 pruebas nuevas en `acciones.test.js` (57); migración 0008 preparada (copia del socio con `ix`; aplicada después, ver V20). Versión V18 (2026-12-09). Cambios sobre V17: se quitó el tope de $5,000 por persona (`TOPE` en `js/acciones/prestamos.js`); pruebas de `reestructura` y `acciones` ajustadas. Versión V17 (2026-12-07). Cambios sobre V16: botón «Descargar comprobantes (ZIP)» en Configuración (`js/reportes/zipcomprobantes.js`, JSZip 3.10.1 desde cdnjs); `tests/comprobantes.test.js` ahora con 20 pruebas; el mismo ZIP también se puede bajar por préstamo desde la pantalla de abonos de cada préstamo (botón solo si hay comprobantes). Versión V16 (2026-12-06). Cambios sobre V15: comprobantes en Supabase Storage (código listo y probado con un Storage falso; migración 0007 APLICADA el 2026-12-06), `js/nucleo/comprobantes.js`, `tests/comprobantes.test.js` (12 pruebas). Versión V15 (2026-12-05). Cambios sobre V14: `acciones.test.js` reconstruida (54 pruebas) con datos inventados, aviso de calendario no confirmado desde 2028, lista de riesgos reordenada. Versión V14 (2026-12-04). Cambios sobre V13: (1) primer cargo con 1 a 5 días: la 2ª catorcena cobra la catorcena completa más el proporcional `d/14`, solo esa vez; (2) se quitó "Navegar en el tiempo"; (3) acceso de solo lectura para un socio con la tabla `prestamos_socio` (migración 0004, aplicada el 2026-12-04); (4) botón "Salir" del socio; (5) `index.html` evita la doble carga de scripts y la barra de errores muestra todos los errores.

Leyenda: [C] verificado en código · [BD] verificado en base de datos · [N] solo en notas del usuario · [?] no verificado.

## Implementadas [C]
- Login correo/contraseña, cerrar sesión; sincronización entre las 2 cuentas con bloqueo optimista, realtime y fusión de cambios simultáneos.
- Clientes (alta, edición, baja con validación), cuentas bancarias, capital inicial.
- Préstamos: crear con simulación, editar, eliminar, reestructurar, lista de activos y de liquidados, etiquetas de atraso/reestructurado/liquidado.
- Abonos desde el detalle o desde "Cargar abono" (búsqueda por nombre), con comprobante imagen/PDF; ver y eliminar abonos.
- Cobros por catorcena con mensaje (copiar / WhatsApp) y marca de "mensaje enviado".
- Resumen de inicio (disponible, prestado, intereses generados y cobrados) y proyección al corte.
- Reportes: PDF por préstamo (y envío por Web Share/WhatsApp), reporte total (PDF), inversionistas (PDF), Excel general, CSV.
- Comprobantes: botón «Descargar comprobantes (ZIP)» en Configuración (y uno por préstamo en su pantalla de abonos, con el nombre del cliente en el archivo): baja de Storage (de 4 en 4) todos los comprobantes y arma un ZIP con carpetas Cliente / Préstamo / abono más un `indice.csv`; si algún archivo no baja, el resto sí y queda anotado en `NO_DESCARGADOS.txt`; sin internet no entrega un ZIP vacío. El ZIP se arma en la memoria del dispositivo (con cientos de archivos puede ser pesado en el teléfono; en ese caso usar la computadora). Probado con JSZip y Storage falsos; falta probar con el CDN, Supabase real y un teléfono [C][?].
- Respaldo: botón "Exportar respaldo (JSON)" en Configuración (copia completa del estado, con comprobantes); y "Restaurar respaldo (JSON)" (valida el archivo, pide confirmación, descarga antes una copia de lo actual y reemplaza todos los datos; la versión previa también queda en `prestamos_respaldos`).
- Historial global de movimientos con usuario; reinicio del historial.
- Liquidar préstamo: botón en el detalle; muestra capital + interés + multa + interés para completar el paquete de 2 catorcenas y registra el abono con comprobante opcional (ver `docs/BUSINESS_RULES.md`) [C]. Sin probar con clics reales en navegador ni contra Supabase [?].
- Reglas: bloques de $1,000 y dinero disponible (el tope de $5,000 por persona se quitó el 2026-12-09).
- Multa por atraso de $20 diarios por préstamo (abonos: multa → interés → capital), con "Quitar multa" por fecha y "Volver a cobrarla" [C].
- Cobros: lista a todos los que deben interés o multa hasta que se pague todo; mensaje con multa y "TOTAL POR PAGAR" [C].
- Modo socio de solo lectura: Inicio (disponible, prestado, intereses cobrados) y lista de préstamos vigentes y liquidados, con botón "Salir" y confirmación; datos desde `prestamos_socio` (migración 0004 aplicada y probada por el usuario el 2026-12-04) [C][BD].
- Calendario de catorcenas (vista `cal`) con excepciones del calendario oficial 2027 (`CAT_EXC`) [C].
- Cobros en días sin catorcena: los que quedaron sin pagar siguen en la lista con multa e interés a hoy; sin aviso de "no es día de catorcena" [C].
- Cargar abono: el aviso de deuda separa capital e interés con multa [C].
- Inicio: tarjeta "Por cobrar (vigente)" sin próxima catorcena ni siguientes catorcenas [C].

## Parciales / inconsistentes
- Definir catorcenas: no hay pantalla para cambiar la ancla (fija en código, `2026-11-04`); las excepciones por año se agregan a `CAT_EXC` en `js/motor/catorcenas.js`. Falta cargar calendarios de otros años (2028 en adelante) [C].
- Regla de primer cargo: decidido el 2026-12-04, 1 a 5 días → sin cobro en la 1ª y la 2ª cobra la catorcena completa más el proporcional `d/14` (solo esa vez); 6 a 13 proporcional en la 1ª; interés redondeado hacia abajo al peso. La multa no cambia. Textos de `projCard` (`js/vistas/inicio.js`), de la ventana de crear préstamo (`js/acciones/prestamos.js`) y de la prueba de textos en `acciones.test.js` actualizados [C].
- "Navegar en el tiempo" quitado el 2026-12-04 (`simbar`, `setSim`, `mv`, `S.sim`): ya no se pueden simular fechas en la app [C].
- Reestructura: decidido, se mantiene "liquidar y crear nuevo" [C]. El texto de la ventana (`reL`) ya explica que se liquida el anterior y se crea uno nuevo [C].
- Datos de ejemplo: los 19 préstamos demo se borraron el 2026-11-30 y el historial se reinició el 2026-12-01 [BD]; los 31 clientes son reales y se conservan (confirmado el 2026-12-01). `demoDel` es código huérfano [C]. Las pruebas conservan esos préstamos como datos de prueba (`tests/datos_demo.json`).
- Reporte total y CSV: decidido el 2026-11-30, vuelven a Configuración (botones agregados) [C].
- Campos heredados sin uso (`modo`, `ab`, `n`) y banderas `seed*`/`mig6` [C][BD].

## Pendientes
No hay lista de pendientes confirmada por el usuario. Por definir en la próxima sesión. No asumir nada de las notas viejas sin confirmarlo.

## Problemas conocidos / riesgos
1. (Resuelto) Código por parches en `app4.js` (histórico; ya no existe): se eliminaron las 26 definiciones muertas (paso 4a), se fundieron las capas apiladas (paso 4b) y los reemplazos de texto `wr()` pasaron a las plantillas (paso 4c) [C].
2. (Resuelto 2026-12-05) `abono()` ya valida la fecha vacía como `abonoQ()` [C].
3. (Resuelto) Errores de guardado: banner y reintento automático; el estado local se conserva y se reenvía [C].
4. (Resuelto) Conflicto de guardado: se fusiona por elementos; si ambos cambian el mismo dato gana el servidor y se avisa [C]. Limitación: no hay pantalla para revisar qué no se aplicó, solo el aviso.
5. Comprobantes: el código ya los sube a Storage y guarda solo la ruta (V16), y la migración `0007_comprobantes_storage.sql` ya está aplicada (2026-12-06); falta publicar el código nuevo en GitHub. Sin internet no se puede adjuntar. Eliminar un abono o un préstamo borra sus archivos. En el HTML de respaldo del reporte (cuando falla el PDF) los comprobantes de Storage no se incluyen. Sin probar contra Supabase real ni con clics en navegador [C][?].
6. Respaldo: hay historial de 200 versiones en `prestamos_respaldos` (migración 0002). Hay exportación y restauración manual desde Configuración [C][BD].
7. Migraciones 0002 y 0003 aplicadas (el esquema base no tiene migración); permisos mínimos aplicados. Panel de Supabase revisado el 2026-12-05: registro abierto apagado y Site URL corregido (antes localhost); contraseñas filtradas no se pueden activar sin plan Pro (riesgo aceptado); SMTP predeterminado sin cambios [BD].
8. CDN sin verificación de integridad; SheetJS 0.18.5 antiguo (solo se usa para escribir) [C].
9. (Resuelto 2026-12-05) Se quitó `claude.use('downloads')`, `demoDel` y `delete j.sim` de `snap` [C].
10. Pruebas (corridas el 2026-12-05 sobre el ZIP, todas sin fallas): `catorcenas` 7, `multa` 23, `primer_cargo` 10, `socio` 8, `abonos_capital` 10, `reestructura` 17 y `acciones` 54. `acciones.test.js` se reconstruyó: usa datos de ejemplo INVENTADOS en `tests/datos_demo.json` (no son clientes reales) y el reloj de pruebas `setHoy` de `tests/cargar.js` (ya no existe `S.sim`). No vienen en el ZIP `motor.test.js`, `instantanea.js`, `guardado.test.js` y `pantallas.js`; `pantallas.json` está desactualizado. Siguen sin probarse: clics reales en un navegador, contra Supabase real, y el SQL de 0004 en un Postgres local [C][?].
11. `mx` (multa quitada) es una lista sin `id` dentro del préstamo: si las 2 cuentas la editan a la vez, la fusión en 3 vías la trata como un valor completo; no se probó [?].
12. Discrepancia detectada el 2026-12-02: el ZIP `UnidadP-main` usaba `cobE` (en `msgText`) sin definirla y tenía la versión vieja de `cobRows`/`due` (solo la catorcena elegida, sin multa). Se escribieron `cobE` y `cobRows` según estas reglas y `multa.test.js`. Verificar que el repositorio de GitHub coincida con el código entregado [?].
13. Si el repositorio es público, no subir datos de clientes; la clave anon sí es pública por diseño [?].
14. RESUELTO (2026-12-04): el error "Identifier 'nrm' has already been declared" al entrar como socio dejó de salir tras publicar el `index.html` nuevo (`__CARGADO` evita la doble carga de scripts). La causa exacta no se confirmó; se atribuyó a una doble carga. Si reaparece, la barra roja ahora acumula todos los errores y empieza con `[idx 04b]` [C].
15. Modo socio probado por el usuario el 2026-12-04: entra, ve los datos, los cambios hechos desde la cuenta completa aparecen al recargar y confirmó que desde la app no puede cambiar nada. Comprobado el 2026-12-05 (sesión simulada del socio en SQL): no lee `prestamos_datos` ni `prestamos_respaldos` [BD].
16. (2026-12-05) Reestructura/edición/borrado, abono sin fecha, tope de comprobante, ancla única (`ANCLA`), caché por `VERSION_APP` y pruebas nuevas en `tests/reestructura.test.js` (17: chk aislado, reportes y acciones sin pantalla real). Siguen sin probarse los clics reales en un navegador. Migración `0005_search_path_vacio.sql` aplicada el 2026-12-05. Después de 2027 no hay excepciones de catorcenas cargadas [?].
17. (2026-12-05) Calendario después de 2027: no se encontró un calendario oficial 2028 publicado (búsqueda web del 2026-12-05), así que NO se inventaron fechas. Se agregó `CAT_EXC_HASTA` (`js/motor/catorcenas.js`) y un aviso 'Calendario no confirmado' en la vista del calendario para años posteriores. Al llegar el calendario 2028, agregar sus excepciones a `CAT_EXC` y subir `CAT_EXC_HASTA` [C][?].

18. (2026-12-06) Respaldo semanal automático por correo, decidido: sin comprobantes (con 30 préstamos × 50 comprobantes serían cientos de MB y no caben en Gmail). APLICADO el 2026-12-06 (migración 0006 + Edge Function `bright-service`); prueba real: correo recibido. Falta confirmar el primer envío automático (domingo 2026-12-13). Pendiente a futuro: pasar los comprobantes a Supabase Storage (hoy van en base64 dentro del JSON y el volumen de ese ejemplo llenaría los 500 MB del plan gratis y haría lento cada guardado). Un proyecto gratis de Supabase se pausa tras 1 semana sin actividad y entonces el cron no corre [?]. ACTUALIZACIÓN: los comprobantes irán a Supabase Storage (decidido el 2026-12-06): código listo, migración 0007 aplicada el 2026-12-06; la Edge Function `bright-service` se volvió a desplegar el 2026-12-06 (versión 5; conserva las rutas). Fase 2 hecha el 2026-12-07 (botón de ZIP).

## Decisiones técnicas ya tomadas (observadas)
- App estática sin build, Supabase como único backend [C].
- Todo el estado en una fila JSON con versión [C][BD].
- Cálculo de intereses en el cliente, sobre fechas de catorcena [C].
- Acceso completo limitado a 2 correos por RLS; el socio lee solo `prestamos_socio` (copia reducida mantenida por trigger) [BD].
- Socio de solo lectura con tabla aparte y no con la misma tabla: el JSON completo (teléfonos, bancos, comprobantes) no debe quedar al alcance de su sesión (decidido el 2026-12-04) [BD].
- Mensajes de cobro por WhatsApp (enlace/portapapeles), sin integración de API [C].
