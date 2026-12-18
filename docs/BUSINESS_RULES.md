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

## Liquidar préstamo (botón «Liquidar préstamo» en el detalle del préstamo)
- Regla (decidida el 2026-12-09): el interés se cobra en **paquetes completos de 2 catorcenas (tasa completa, p. ej. 7%)**. Al liquidar (el abono deja el capital en $0) no se puede pagar solo un 3.5 % ni un proporcional: se completa el paquete en curso. Los abonos normales y parciales a capital no cambian.
- Los paquetes cuentan desde la primera catorcena que cobra interés (la regla del primer cargo se mantiene). `k` = catorcenas ya cobradas a hoy; si hay un periodo en curso (hoy es después de la última catorcena cobrada, o aún no cobra la primera), cuenta como iniciado. Se exige completar hasta un número par de catorcenas, mínimo 2. Ejemplos (catorcena cobrada = 3.5 %): día 14 sin pagar → pendiente 3.5 % + 3.5 % = 7 %; con 3.5 % ya pagado → otros 3.5 %; con 2 catorcenas al corriente, a partir del día siguiente a la 2ª se pide el 7 % del 2º paquete; en la 4ª catorcena cumplida no se agrega nada.
- Total a pagar = capital pendiente + interés pendiente + multa + interés para completar el paquete (`ix`). Lógica en `liqCalc` (`js/motor/intereses.js`); ventana y registro en `liquidar` y `doLiq` (`js/acciones/abonos.js`).
- El abono se guarda con la fecha de hoy y las marcas `liq:1` e `ix`; `st` cuenta `ix` como interés pagado por adelantado (suma a interés generado y cobrado), de modo que el préstamo queda en $0 y el capital abonado es exactamente el pendiente. Se anota en el historial del préstamo y en el global. Eliminar ese abono quita también el `ix`.
- **Reestructura** (decidido el 2026-12-11): también aplica esta regla. El préstamo anterior se liquida con lo mismo que «Liquidar préstamo» (capital + interés pendiente + multa + interés para completar el paquete de 2 catorcenas), calculado a la fecha de la reestructura con `liqRe` (`js/motor/intereses.js`, usa `liqCalc`). Si la fecha es anterior al inicio del préstamo no se agrega el paquete.
- **Abono manual que deja el capital en $0** (decidido el 2026-12-11): no se bloquea ni se le exige la regla, pero la app **avisa** (`avisoLiq`, `js/motor/intereses.js`) que no se registraría como liquidación, cuánto interés faltaría para completar el paquete y que existe el botón «Liquidar préstamo». Se puede «Registrar de todos modos». No avisa si el abono no deja el capital en $0.
- Probado en `tests/liquidar.test.js`, `tests/acciones.test.js`, `tests/reestructura.test.js` y `tests/abonos_capital.test.js`.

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

## Reestructura
Si el cliente ya tiene un préstamo vigente, el préstamo nuevo se registra como reestructura (`reest`):
1. El préstamo anterior se **liquida** con un abono por lo que debe a esa fecha con la misma regla de «Liquidar préstamo»: capital + interés + multa + interés para completar el paquete de 2 catorcenas (`liqRe`). El abono automático lleva `auto` e `ix`.
2. Se crea un préstamo nuevo por **lo que debía + el efectivo nuevo**, con la tasa que se indique.
3. Lo que debía (ya con el interés para completar el paquete) más lo nuevo debe quedar en bloques de $1,000 (ya no hay tope por persona). La ventana de reestructura y la de préstamo nuevo muestran ese total.
4. Ambos préstamos quedan enlazados (`rs0` en el anterior, `prev` y `rs` en el nuevo) y con una nota en su historial.
5. Un préstamo ligado a una reestructura (`rs`, `rs0` o con más de un tramo) **no se puede editar** (`lockL`): se vuelve a reestructurar. Si fue un error, se elimina el préstamo nuevo.
6. El abono con que se liquidó el préstamo anterior lleva la marca `auto`; no se puede eliminar a mano.
7. Eliminar el préstamo **nuevo** reabre el anterior (quita `rs0` y ese abono). Eliminar el **anterior** deja al nuevo sin `prev`. Un préstamo en medio de una cadena (con `rs0` y `prev`) no se elimina hasta quitar el más nuevo. Todo se anota en el historial del préstamo y en el global.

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
