-- Aplicada el 2026-12-01 en el proyecto UnidadP (autorizada por el usuario).
-- Objetivo: dejar a cada rol solo con los permisos que la app usa.
-- La app hace: SELECT / INSERT (solo si falta la fila) / UPDATE sobre prestamos_datos y SELECT sobre prestamos_respaldos.
-- La RLS (política de las 2 cuentas) se mantiene igual.

-- 1) anon no necesita nada en prestamos_datos (hoy tiene todos los privilegios, incluido TRUNCATE, que la RLS no frena).
revoke all on public.prestamos_datos from anon;

-- 2) authenticated: quitar lo que la app no usa (borrar filas, vaciar la tabla, referencias, triggers).
revoke delete, truncate, references, trigger on public.prestamos_datos from authenticated;

-- 3) Respaldos: las cuentas solo necesitan leerlos (el trigger escribe como dueño de la tabla).
revoke all on public.prestamos_respaldos from authenticated;
grant select on public.prestamos_respaldos to authenticated;

-- 4) La función del trigger no debe poder llamarse por la API (/rest/v1/rpc/guardar_respaldo).
revoke execute on function public.guardar_respaldo() from public, anon, authenticated;

-- Para deshacer (si algo fallara):
--   grant select, insert, update, delete on public.prestamos_datos to authenticated;
--   grant select, insert, update, delete, truncate, references, trigger on public.prestamos_datos to anon, authenticated;
