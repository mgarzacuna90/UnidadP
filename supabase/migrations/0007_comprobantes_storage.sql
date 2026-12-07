-- APLICADA el 2026-12-06 en el proyecto UnidadP con autorización de la dueña. Al aplicarla, las políticas tomaron la condición de los 2 correos directamente de la política «solo las 2 cuentas de prestamos» (los correos no pasaron por el repo). Verificado: bucket privado y 3 políticas, solo para esas 2 cuentas.
-- Comprobantes de abonos en Supabase Storage: bucket PRIVADO «comprobantes». En el JSON de prestamos_datos solo queda la ruta (pagos[].img = 'idPrestamo/idAbono.jpg').
-- Si se vuelve a aplicar (otro proyecto): sustituir <CORREO_1> y <CORREO_2> por los 2 correos de las cuentas completas (NO los escribas en el repo).
-- El socio NO tiene política aquí: no puede ver comprobantes (igual que hoy).
-- Después: subir el index.html y los js nuevos (VERSION_APP 2026-12-06). La Edge Function «respaldo-semanal» ya se desplegó el 2026-12-06 (conserva las rutas y quita solo los base64).

-- 1) Bucket privado: máx. 1 MB por archivo (la app ya reduce a ~300 KB) y solo imágenes o PDF.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprobantes', 'comprobantes', false, 1048576,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'])
on conflict (id) do nothing;

-- 2) Políticas sobre storage.objects (RLS ya viene activa): solo las 2 cuentas completas, solo este bucket.
--    Ver y descargar (enlace firmado), subir, y borrar. No hay UPDATE: un comprobante no se sobrescribe.
create policy "comprobantes: las 2 cuentas ven"
  on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and (auth.jwt() ->> 'email') = any (array['<CORREO_1>', '<CORREO_2>']));

create policy "comprobantes: las 2 cuentas suben"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'comprobantes' and (auth.jwt() ->> 'email') = any (array['<CORREO_1>', '<CORREO_2>']));

create policy "comprobantes: las 2 cuentas borran"
  on storage.objects for delete to authenticated
  using (bucket_id = 'comprobantes' and (auth.jwt() ->> 'email') = any (array['<CORREO_1>', '<CORREO_2>']));

-- Para deshacer (primero vaciar el bucket desde el panel de Storage):
--   drop policy "comprobantes: las 2 cuentas ven" on storage.objects;
--   drop policy "comprobantes: las 2 cuentas suben" on storage.objects;
--   drop policy "comprobantes: las 2 cuentas borran" on storage.objects;
--   delete from storage.buckets where id = 'comprobantes';
