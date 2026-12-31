# Reglas de negocio

Todo esto vive en `js/motor/` (sin pantalla) y `js/acciones/`. Si cambias una regla, actualiza este archivo y su prueba en `tests/`.

## Calendario de catorcenas
- Además de `CAT_EXC`, las excepciones se pueden capturar en Configuración > Calendario (`S.calExc`, mandan sobre `CAT_EXC`).
- Hay una fecha ancla (`S.ancla`, hoy `2026-11-04`) y cada catorcena cae **14 días** después de la anterior.
- Excepciones de fecha de depósito (`CAT_EXC` en `js/motor/catorcenas.js`): 2027-05-05 → 05-04, 2027-06-02 → 05-28 y 2027-12-01 → 11-26. Fuente anotada en el código: calendario 2027 del Departamento de Jubilados, Sección 11 del STPRM. **Después de 2027 no hay excepciones cargadas**: `CAT_EXC_HASTA` marca el último año cargado y la vista del calendario muestra el aviso «Calendario no confirmado» para años posteriores.
- Funciones: `cats(desde, n)` da las próximas n catorcenas; `isCat`, `catPrev` y `catNorm` ayudan a ubicar una fecha.

## Interés
- La tasa por defecto es **7 %** (`TASA`) y es por **2 catorcenas** (saldo × tasa %). Se cobra **la mitad en cada catorcena**.
- Los **abonos a capital son en múltiplos de $500** (mínimo $500). Por eso el interés se calcula sobre el saldo **redondeado hacia arriba al siguiente múltiplo de $500**: es un seguro por si el saldo no cuadra (ejemplo: saldo $2,800 → se calcula como $3,000). Si los abonos a capital respetan los $500, el saldo siempre queda en múltiplo de $500 y el redondeo no se nota.
- El interés acumulado se **redondea hacia abajo al peso** (`c10`).
- Un préstamo puede tener varios **tramos** (`tr`: fecha, monto, tasa). Los abonos a capital se aplican primero al tramo más antiguo.

### Primera catorcena (días que faltan, `d`, desde la fecha del préstamo hasta la siguiente catorcena)
| Días faltantes | Qué se cobra |
|---|---|
| 1 a 5 | La 1a catorcena **no cobra**. La 2a cobra la catorcena completa **más** el proporcional `d/14` (solo esa vez). |
| 6 a 13 | La 1a catorcena cobra proporcional `d/14`. |
| 14 | Cobra completa. |

Probado en `tests/primer_cargo.test.js` y `tests/catorcenas.test.js`.

## Multa por atraso
- **$20 por día** (`MULTA`), **por préstamo**, desde el día siguiente a la catorcena cuyo interés quedó sin pagar, y mientras haya interés pendiente de una catorcena anterior.
- **Orden de aplicación de un abono:** primero multa, luego interés, el resto baja capital.
- **Quitar multa** (`js/acciones/multas.js`): se elige una fecha (no futura) y se dejan de cobrar los $20 diarios hasta esa fecha. Si el interés sigue pendiente, la multa vuelve a generarse después. Queda registrado en `mx` del préstamo y en el historial.
- **Volver a cobrar la multa:** cancela todas las multas quitadas de ese préstamo.
- Probado en `tests/multa.test.js`.

## Liquidar préstamo (botón «Liquidar préstamo»)
- Regla (decidida el 2026-12-30): **dentro de los primeros 28 días** desde la fecha del préstamo (o de la reestructura) se cobra como mínimo la tasa completa (7 %). **Después**, capital + interés pendiente + multa + solo la catorcena vigente. Ya no hay bloques de 28 días.
- El abono se guarda con `liq:1` e `ix` (interés que faltaba). Las liquidaciones ya registradas no cambian. Lógica en `liqCalc`.
- Un abono manual que deja el capital en $0 no aplica esta regla: la app solo avisa.

## Eliminar un préstamo (desde el 2026-12-30)
La app pregunta si también se borran los abonos.
- **Conservarlos:** regresa al disponible el capital pendiente; los abonos y los intereses cobrados siguen contando. El préstamo se guarda en `S.arch` con sus importes (`q`).
- **Borrarlos (o deshacer la reestructura):** se borra todo.

## Clientes (lista compartida de personas, desde 2026-12-12)
- Los clientes son personas de la lista compartida con Aportaciones y la tienda: **agregar, editar y quitar un cliente exige internet y sesión iniciada**; sin conexión la app avisa y no cambia nada.
- El teléfono debe tener 10 dígitos con lada (o quedar vacío) y **no puede repetirse** entre personas activas de la lista compartida.
- **Quitar** a un cliente (solo si no tiene un préstamo vigente) lo **desactiva** en la lista compartida; no se borra, y sus préstamos y abonos se conservan (se muestran «(eliminado)»). Si otra app desactiva a una persona que tiene préstamos aquí, el cliente se queda.
- Los cambios de nombre o teléfono hechos en otra app llegan aquí solos (al abrir la app o cuando el otro usuario guarda).

## Qué debe un préstamo (`st(l, hoy)`)
`debe = capital pendiente + interés pendiente + multa pendiente`. `st` también devuelve cuánto interés se ha generado, pagado, cuánto capital se ha abonado y cómo se repartió cada abono (`al`).
- **Liquidado:** debe menos de $0.50 y la fecha del préstamo ya llegó.
- **Atraso** (`atr`): número de catorcenas ya vencidas cuyo interés no está cubierto por completo.
- **Préstamo vigente de un cliente** (`vig`): el más reciente que aún debe algo o empieza en el futuro.

## Límites al prestar (`chk` en `js/acciones/prestamos.js`)
- Préstamos en **bloques de $1,000**.
- **Sin tope por persona** (quitado el 2026-12-09; antes era $5,000). Solo quedan los bloques de $1,000 y el dinero disponible.
- No se puede prestar más que el **disponible**: capital inicial − lo prestado + lo recibido en abonos (capital, interés y multa cobrada).

## Reestructura (regla del 2026-12-30)
- **No aplica el mínimo** al préstamo anterior: se liquida con capital + interés pendiente + multa (`liqRe`).
- El préstamo nuevo **siempre cobra en la catorcena inmediata** (tramo con `i:1`): proporcional d/14 sobre el nuevo total, más el proporcional del saldo anterior por los días corridos desde el último cobro (`pr`).
- Para liquidar el nuevo, los 28 días y el mínimo de 7 % cuentan desde la reestructura, sobre todo el total (más `pr`).
- Los préstamos reestructurados antes de esta regla conservan sus cobros anteriores.
- Deuda anterior + dinero nuevo en bloques de $1,000. Ambos préstamos quedan enlazados (`rs0`, `prev`, `rs`) y no se editan. El abono automático (`auto`) no se elimina a mano; eliminar el préstamo nuevo reabre el anterior.

## Abonos y comprobantes
- Un abono lleva fecha, monto y, opcionalmente, un comprobante (imagen o PDF).
- La parte del abono que baja **capital** debe ser de **$500 o múltiplos de $500**. Al registrar un abono (formulario del préstamo o abono rápido), si la parte que baja capital no es múltiplo de $500, la app **avisa** con el monto que bajaría y sugiere cantidades cercanas. El aviso **no bloquea**: se puede “Corregir” o “Registrar de todos modos”. No avisa si el abono solo paga interés/multa ni si liquida el capital. Aun así, el redondeo del interés a $500 sigue como seguro. Lógica en `capAbono` y `avisoCap` (`js/motor/intereses.js`); ventana en `avisoAbono` (`js/acciones/abonos.js`).
- Los comprobantes se guardan en Supabase Storage (bucket privado `comprobantes`; `js/nucleo/comprobantes.js`) y en el abono solo queda la ruta en `img` (`idPrestamo/idAbono.ext`). Antes de subir, las imágenes se reducen (si aun así pasan de ~300 KB, `TOPE_IMG`, se reducen más y, si siguen grandes, se rechazan); los PDF de más de 300 KB se rechazan. **Si la subida falla, el abono NO se guarda** y se avisa (sin internet no se puede adjuntar). Un `img` que empieza con `data:` es un comprobante viejo en base64 y se sigue mostrando.
- Al eliminar un abono se borra su archivo de Storage; al eliminar un préstamo, los de todos sus abonos. Si Storage falla al borrar, el abono igual se elimina (queda un archivo suelto, sin costo funcional). Restaurar un respaldo anterior puede apuntar a comprobantes ya borrados: en ese caso el comprobante no abre. El guardado de los datos en la nube sigue siendo en segundo plano: si falla, aparece el aviso naranja y se reintenta solo.
- «Descargar comprobantes (ZIP)» (Configuración) baja todos los comprobantes de Storage a la vez; en la pantalla de abonos de cada préstamo hay otro botón que baja solo los de ese préstamo (archivo `comprobantes-Cliente (préstamo AAAA-MM-DD).zip`): carpetas `Cliente/Préstamo AAAA-MM-DD ($monto)/`, nombre `AAAA-MM-DD abono $monto [id].ext` e `indice.csv`. Lo que no se pueda bajar se anota en `NO_DESCARGADOS.txt`. El ZIP contiene datos personales: no reenviarlo.
- El abono exige fecha en el formulario del préstamo y en el abono rápido.
- Eliminar un préstamo, un abono o un cliente se anota en el historial global (antes solo se anotaban las altas).
- Eliminar un abono recalcula todos los saldos.

## Proyección y corte

La pantalla de proyección estima el interés hasta una **fecha de corte**. Por defecto es la primera catorcena después del **30 de noviembre** (`corteDef`).

## Cobros y mensajes
- La pantalla de cobros lista lo que toca cobrar en cada catorcena y permite marcar “enviado” (`S.env`, con fecha y usuario).
- El mensaje al cliente (WhatsApp o copiar) incluye préstamo, capital, interés, multa si hay, y los datos bancarios de `S.banks`.
