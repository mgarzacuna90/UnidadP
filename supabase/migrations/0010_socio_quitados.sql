-- 0010_socio_quitados.sql — Ejecutar en Supabase > SQL Editor.
-- Motivo: el socio necesita los importes de los préstamos quitados de la lista (`arch`) para ver el mismo disponible.
-- No cambia tablas ni permisos: reemplaza reducir_para_socio (incluye lo de 0009) y regenera la copia.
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
    'arch', (select jsonb_agg(jsonb_build_object('id', a->'id', 'q', a->'q'))
      from jsonb_array_elements(coalesce(j->'arch', '[]'::jsonb)) a),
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

-- Para deshacer: volver a ejecutar 0009.
