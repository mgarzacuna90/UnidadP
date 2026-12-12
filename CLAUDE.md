# CLAUDE.md — Reglas de trabajo para este proyecto

Léelo completo antes de tocar código. Describe cómo trabajar en **UnidadP** (control de préstamos por catorcena).

## Quién usa esto
- La dueña/dueño del proyecto **no es programador**. Explica en español, con pasos cortos y concretos, sin jerga. Si hay que usar un término técnico, defínelo en una frase.
- Su computadora es una laptop con **Windows 7, lenta**: no se puede instalar Node.js ahí. Las pruebas las corre quien la asista (en un entorno con Node), no ella. Prefiere hacer las cosas desde Android; si no se puede, desde esa PC con Chrome o Firefox.
- El código se sube a GitHub **desde la web** (Add file → Upload files). No se asume que sepa usar Git por línea de comandos.

## Cómo arrancar
1. Lee `README.md` y `docs/ARCHITECTURE.md` (estructura y orden de carga).
2. Corre las pruebas **antes** de cambiar nada y apunta cuántas pasan:
   `node tests/catorcenas.test.js`, `node tests/multa.test.js`, `node tests/primer_cargo.test.js`, `node tests/socio.test.js`, `node tests/abonos_capital.test.js`
   Más `node tests/reestructura.test.js`, `node tests/acciones.test.js`, `node tests/comprobantes.test.js` `node tests/liquidar.test.js` y `node tests/personas.test.js`. Resultado base (verificado el 2026-12-12): 7, 23, 10, 9, 17, 22, 57, 20, 16 y 15 pruebas, 0 fallas.
3. Después de **cada** cambio, vuelve a correrlas. Si algo falla, deshaz el último cambio.

## Reglas de código
- **Sin build ni dependencias.** Es HTML + JavaScript plano. No agregues `package.json`, bundlers ni frameworks.
- **Las funciones son globales a propósito**: el HTML usa `onclick="nombre(...)"`. No las metas en módulos ni les cambies el nombre sin cambiar también todos los `onclick`.
- **Orden de carga**: la lista `_parts` en `index.html` es la única fuente de verdad. `utilidades` y `motor` van primero; `arranque.js` al final. Las pruebas leen esa lista. Si agregas un archivo, agrégalo ahí.
- **Mover o renombrar, nunca las dos cosas a la vez.** Si mueves código, no cambies su texto; verifica que las pruebas den lo mismo.
- **El motor (`js/motor/`) no toca la pantalla** (sin `document`, `$`, `render`). Las reglas de dinero viven ahí y se prueban con Node.
- Cualquier cambio en reglas de interés, multa o redondeo **requiere actualizar o agregar una prueba** y `docs/BUSINESS_RULES.md`.
- **Los clientes viven en la tabla compartida `personas`** (se agregan, editan y quitan solo con internet, con `js/nucleo/personas_nube.js`); `S.clientes` es la copia local y cada cliente lleva `pid`. No cambies esto sin revisar `docs/DATABASE.md` y `tests/personas.test.js`.
- Cuando cambies cómo se guarda un dato en `S`, revisa `docs/DATABASE.md` y la fusión de cambios en `js/nucleo/nube.js` (`m3`, `mezclaId`).

## Seguridad y datos
- **Nunca** pongas en el repositorio una clave `service_role`, contraseñas ni datos reales de clientes. `config.js` solo lleva la URL y la clave **anon** (pública por diseño; la protección real es la RLS de Supabase).
- **No apliques scripts SQL a Supabase** sin que la dueña lo autorice explícitamente. Cada `.sql` de `supabase/migrations/` dice en su primera línea si está aplicado o es propuesta.
- Antes de proponer cambios que afecten datos reales (restaurar respaldo, reestructurar, borrar), recuerda que hay una copia de versiones en la tabla de respaldos y que la app permite descargar un JSON.
- El repositorio puede ser público. No escribas en él teléfonos, correos personales ni nombres de clientes.

## Al terminar un cambio
- Cambia `VERSION_APP` en `index.html` (cualquier texto nuevo, por ejemplo la fecha) para que los teléfonos descarguen los archivos nuevos.
- Pruebas en verde.
- Documentación actualizada si cambió una regla, una tabla o la estructura.
- Dile a la dueña, en 3-5 líneas, qué cambió y cómo comprobarlo en la app.
