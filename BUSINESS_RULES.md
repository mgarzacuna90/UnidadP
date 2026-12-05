# Reglas de negocio

Todo esto vive en `js/motor/` (sin pantalla) y `js/acciones/`. Si cambias una regla, actualiza este archivo y su prueba en `tests/`.

## Calendario de catorcenas
- Hay una fecha ancla (`S.ancla`, hoy `2026-11-04`) y cada catorcena cae **14 días** después de la anterior.
- Excepciones de fecha de depósito (`CAT_EXC` en `js/motor/catorcenas.js`): 2027-05-05 → 05-04, 2027-06-02 → 05-28 y 2027-12-01 → 11-26. Fuente anotada en el código: calendario 2027 del Departamento de Jubilados, Sección 11 del STPRM. **Después de 2027 no hay excepciones cargadas.**
- Funciones: `cats(desde, n)` da las próximas n catorcenas; `isCat`, `catPrev` y `catNorm` ayudan a ubicar una fecha.

## Interés
- La tasa por defecto es **7 %** (`TASA`) y es por **2 catorcenas** (saldo × tasa %). Se cobra **la mitad en cada catorcena**.
- El saldo sobre el que se calcula se **redondea hacia arriba al siguiente múltiplo de $500**.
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

## Qué debe un préstamo (`st(l, hoy)`)
`debe = capital pendiente + interés pendiente + multa pendiente`. `st` también devuelve cuánto interés se ha generado, pagado, cuánto capital se ha abonado y cómo se repartió cada abono (`al`).
- **Liquidado:** debe menos de $0.50 y la fecha del préstamo ya llegó.
- **Atraso** (`atr`): número de catorcenas ya vencidas cuyo interés no está cubierto por completo.
- **Préstamo vigente de un cliente** (`vig`): el más reciente que aún debe algo o empieza en el futuro.

## Límites al prestar (`chk` en `js/acciones/prestamos.js`)
- Préstamos en **bloques de $1,000**.
- Máximo **$5,000 por persona** (`TOPE`), contando su capital pendiente.
- No se puede prestar más que el **disponible**: capital inicial − lo prestado + lo recibido en abonos (capital, interés y multa cobrada).

## Reestructura
Si el cliente ya tiene un préstamo vigente, el préstamo nuevo se registra como reestructura (`reest`):
1. El préstamo anterior se **liquida** con un abono por lo que debe a esa fecha (capital + interés + multa).
2. Se crea un préstamo nuevo por **lo que debía + el efectivo nuevo**, con la tasa que se indique.
3. Lo que debía más lo nuevo debe quedar en bloques de $1,000 y no pasar de $5,000.
4. Ambos préstamos quedan enlazados (`rs0` en el anterior, `prev` y `rs` en el nuevo) y con una nota en su historial.
5. Un préstamo reestructurado ya no se edita por monto, interés o fecha: se vuelve a reestructurar.

## Abonos y comprobantes
- Un abono lleva fecha, monto y, opcionalmente, un comprobante (imagen o PDF).
- Las imágenes se reducen antes de guardarse; los PDF de más de 1.5 MB se rechazan. Si el guardado falla, se reintenta con una imagen más pequeña.
- Eliminar un abono recalcula todos los saldos.

## Proyección y corte
La pantalla de proyección estima el interés hasta una **fecha de corte**. Por defecto es la primera catorcena después del **30 de noviembre** (`corteDef`).

## Cobros y mensajes
- La pantalla de cobros lista lo que toca cobrar en cada catorcena y permite marcar “enviado” (`S.env`, con fecha y usuario).
- El mensaje al cliente (WhatsApp o copiar) incluye préstamo, capital, interés, multa si hay, y los datos bancarios de `S.banks`.
