-- PROPUESTA (NO aplicada). Mejora opcional de seguridad; aplicar solo con autorización de la dueña.
-- Las funciones de 0004 usaban search_path = public. En funciones security definer es más seguro dejarlo vacío:
-- así nadie puede "colar" un objeto con el mismo nombre en otro esquema. Ambas funciones ya escriben
-- public.prestamos_socio y public.reducir_para_socio con nombre completo, y jsonb_* vive en pg_catalog (siempre disponible).

alter function public.reducir_para_socio(jsonb) set search_path = '';
alter function public.sync_socio() set search_path = '';

-- Para deshacer:
--   alter function public.reducir_para_socio(jsonb) set search_path = public;
--   alter function public.sync_socio() set search_path = public;
-- Para comprobar después: guardar un cambio en la app y ver que prestamos_socio sube de versión.
