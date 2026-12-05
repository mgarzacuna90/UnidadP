# Funcionalidades, pendientes y riesgos

## Funcionalidades
- Inicio con totales (prestado, interés generado, interés pagado, disponible) y proyección a una fecha de corte.
- Clientes (nombre y teléfono) y datos bancarios para transferencias.
- Préstamos: alta con simulador, listado, préstamos liquidados, detalle, edición, eliminación y reestructura.
- Abonos: individual o rápido, con comprobante (imagen o PDF).
- Aviso cuando un abono baja capital en una cantidad que no es múltiplo de $500.
- Multa por atraso con opción de quitarla o volver a cobrarla.
- Cobros por catorcena y calendario de catorcenas.
- Mensaje al cliente por WhatsApp o copiado.
- Reportes: PDF/HTML por préstamo y total, Excel y CSV.
- Respaldo y restauración en JSON; historial de movimientos.
- Trabajo de 2 personas a la vez (fusión de cambios y actualización en vivo).
- Modo socio de solo lectura (requiere la tabla `prestamos_socio`).

## Pruebas
| Archivo | Cubre |
|---|---|
| `tests/catorcenas.test.js` | Calendario, excepciones y 1a catorcena (7 pruebas) |
| `tests/multa.test.js` | Multa, quitarla, orden de aplicación de abonos (23) |
| `tests/primer_cargo.test.js` | Cobro de la primera catorcena (10) |
| `tests/socio.test.js` | Modo socio: solo lectura y no guarda (8) |
| `tests/abonos_capital.test.js` | Aviso de abonos a capital que no son múltiplo de $500 (10) |

El README menciona otras pruebas (`motor`, `instantanea`, `guardado`, `pantallas`, `acciones`) y `datos_demo.json` que **no están en este repositorio**. Reconstruirlas es un pendiente.

## Pendientes
1. Reconstruir la prueba de pantallas con datos de ejemplo (comparar el HTML de cada pantalla antes y después de un cambio).
2. Renombrar variables y funciones crípticas (`cs`, `nm`, `ls`, `rw`, `c10`…). Hacerlo **en un paso aparte** de mover código.
3. Cambiar `crear=function(){…}` por `function crear(){…}` en `js/acciones/prestamos.js` (hoy es una asignación global implícita).
4. Quitar restos de parches: `S.seed1…seed5`, `S.mig6` y la fecha fija del ancla.
5. Confirmar y documentar el despliegue (¿GitHub Pages?).

## Riesgos conocidos
- **Abonos a capital:** la regla de múltiplos de $500 solo **avisa** (no bloquea). Si se registra de todos modos, el saldo baja pero el interés se sigue calculando con el redondeo a $500.
- **Ancla fija en 4 lugares:** `S.ancla='2026-11-04'` está escrita en `estado.js`, dos veces en `nube.js` y en `respaldo.js`. Si el calendario cambia, hay que cambiarla en todos.
- **Calendario más allá de 2027:** solo hay excepciones cargadas para 2027; después se asume una catorcena cada 14 días.
- **Tamaño del JSON:** los comprobantes se guardan en base64 dentro de la única fila. Con el tiempo puede volverse pesada y lenta.
- **Conflictos de 2 usuarios:** si ambos cambian lo mismo a la vez, gana el servidor y el otro cambio se pierde (la app avisa).
- **Un solo respaldo en la app:** la restauración reemplaza todo; hay copia en `prestamos_respaldos` y descarga previa, pero conviene hacer respaldos manuales periódicos.
- **Privacidad:** `supabase/migrations/0004_acceso_socio.sql` contiene un **correo personal**. Si el repositorio es público, conviene cambiarlo por `<CORREO_SOCIO>`.
- **Migraciones faltantes:** `0001_baseline.sql` y `0002_respaldo_versiones.sql` se mencionan en el README pero no están en el repo.

## Decisiones tomadas
- Sin build ni dependencias: HTML y JavaScript plano.
- Funciones globales porque el HTML las llama con `onclick`.
- Una sola fila JSON en lugar de tablas por entidad: más simple para 2 usuarios y pocos datos.
- Fusión de 3 vías en el cliente en lugar de bloquear la edición.
- Reglas de dinero separadas de la pantalla (`js/motor/`) para poder probarlas con Node.
