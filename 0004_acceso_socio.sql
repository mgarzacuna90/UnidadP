-- Aplicada el 2026-12-04 en el proyecto UnidadP (autorizada por el usuario; el correo real del socio está solo en la política de Supabase, aquí va como <CORREO_SOCIO>).
-- Acceso de solo lectura para un socio, con una tabla aparte y reducida.
-- Si se vuelve a aplicar (otro proyecto o restauración): sustituir <CORREO_SOCIO> y crear el usuario en Supabase (Authentication).
-- El socio NO tiene acceso a prestamos_datos (la política de las 2 cuentas no cambia):
-- solo lee prestamos_socio, que no trae teléfonos, datos bancarios, comprobantes, historial ni mensajes de cobro.

-- 1) Tabla reducida (una sola fila, igual que prestamos_datos)
create table if not exists public.prestamos_socio (
  id integer primary key default 1 check (id = 1),
  json jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.prestamos_socio enable row level security;

create policy "solo el socio lee"
  on public.prestamos_socio
  for select
  to authenticated
  using ((auth.jwt() ->> 'email') = '<CORREO_SOCIO>');

revoke all on public.prestamos_socio from anon, authenticated;
grant select on public.prestamos_socio to authenticated;

-- 2) Reducción del JSON: solo lo que la vista del socio necesita
--    fondo, ancla, clientes {id, nombre}, préstamos {id, cid, monto, tasa, fecha, tr, rs, rs0,
--    mx [{h}], pagos [{id, fecha, monto}]}. Sin img (comprobantes), sin tel, sin banks, log, env ni hist.
create or replace function public.reducir_para_socio(j jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'fondo', j->'fondo',
    'ancla', j->'ancla',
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
          select jsonb_agg(jsonb_build_object('id', p->'id', 'fecha', p->'fecha', 'monto', p->'monto'))
          from jsonb_array_elements(coalesce(l->'pagos', '[]'::jsonb)) p
        ), '[]'::jsonb)
      ))
      from jsonb_array_elements(coalesce(j->'loans', '[]'::jsonb)) l
    ), '[]'::jsonb)
  ));
$$;
revoke execute on function public.reducir_para_socio(jsonb) from public, anon, authenticated;

-- 3) Trigger: copia reducida en cada guardado. Si algo fallara, NO bloquea el guardado principal.
create or replace function public.sync_socio()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.prestamos_socio (id, json, version, updated_at)
  values (1, public.reducir_para_socio(new.json), new.version, now())
  on conflict (id) do update
    set json = excluded.json, version = excluded.version, updated_at = excluded.updated_at;
  return new;
exception when others then
  raise warning 'sync_socio falló: %', sqlerrm;
  return new;
end;
$$;
revoke execute on function public.sync_socio() from public, anon, authenticated;

create trigger trg_socio
  after insert or update of json on public.prestamos_datos
  for each row execute function public.sync_socio();

-- 4) Carga inicial desde el estado actual
insert into public.prestamos_socio (id, json, version, updated_at)
select 1, public.reducir_para_socio(json), version, now() from public.prestamos_datos where id = 1
on conflict (id) do update set json = excluded.json, version = excluded.version, updated_at = excluded.updated_at;

-- Para deshacer:
--   drop trigger if exists trg_socio on public.prestamos_datos;
--   drop function if exists public.sync_socio();
--   drop function if exists public.reducir_para_socio(jsonb);
--   drop table if exists public.prestamos_socio;
