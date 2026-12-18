-- 0009_socio_calendario.sql — SIN APLICAR (ejecútala en Supabase > SQL Editor cuando quieras; es opcional si el socio no usa la app).
-- Motivo: Configuración > Calendario guarda en `calExc` las fechas reales de depósito que cambian (por ejemplo, un depósito de 2028 adelantado).
-- La copia reducida del socio (prestamos_socio) debe llevar `calExc` para que el socio calcule las mismas catorcenas que la dueña.
-- No cambia tablas, políticas RLS ni permisos. Solo reemplaza reducir_para_socio (misma lógica que 0008 + 'calExc') y regenera la copia.
create or replace function public.reducir_para_socio(j jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'fondo', j->'fondo',
    'ancla', j->'ancla',
    'calExc', j->'calExc',
    'clientes', coalesce((
      select jsonb_agg(jsonb_build_object('id', c->'id', 'nombre', c->'nombre'))
      from jsonb_array_elements(coalesce(j->'clientes', '[]'::jsonb)) c
    ), '[]'::jsonb),
    'loans', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', l->'id', 'cid', l->'cid', 'monto', l->'monto', 'tasa', l->'tasa', 'fecha', l->'fecha',
        'tr', l->'tr', 'rs', l->'rs', 'rs0', l->'rs0',
        'mx', (select jsonb_agg(jsonb_build_object('h', m->'h')) from jsonb_array_elements(coalesce(l->'mx', '[]'::jsonb)) m),
        'pagos', coalesce((
          select jsonb_agg(jsonb_build_object('id', p->'id', 'fecha', p->'fecha', 'monto', p->'monto', 'ix', p->'ix'))
          from jsonb_array_elements(coalesce(l->'pagos', '[]'::jsonb)) p
        ), '[]'::jsonb)
      ))
      from jsonb_array_elements(coalesce(j->'loans', '[]'::jsonb)) l
    ), '[]'::jsonb)
  ));
$$;
revoke execute on function public.reducir_para_socio(jsonb) from public, anon, authenticated;

-- Regenerar la copia del socio con la función nueva
update public.prestamos_socio s
set json = public.reducir_para_socio(d.json), version = d.version, updated_at = now()
from public.prestamos_datos d
where s.id = 1 and d.id = 1;

-- Para deshacer: volver a ejecutar el create or replace de 0008 (sin 'calExc') y la actualización de arriba.
-- Verificar después: select jsonb_array_length(json->'loans') from public.prestamos_socio;  (debe coincidir con prestamos_datos)
