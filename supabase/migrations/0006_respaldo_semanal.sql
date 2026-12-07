-- APLICADA el 2026-12-06 con autorización de la dueña (tarea verificada en cron.job).
-- Respaldo semanal por correo: un cron (pg_cron) llama cada domingo a la Edge Function «respaldo-semanal» (pg_net),
-- que manda el JSON SIN comprobantes a Gmail con Resend. No cambia tablas ni RLS; solo activa 2 extensiones y crea 1 tarea.
-- ORDEN: (1) desplegar la función y crear sus secretos; (2) guardar la clave en el Vault (paso A); (3) correr este script.
--
-- Paso A (una sola vez, en el SQL Editor, con la MISMA clave que pusiste en el secreto RESPALDO_KEY; NO la escribas en el repo):
--   select vault.create_secret('<la-clave-larga-y-unica>', 'respaldo_key');
--
-- NOTA: Supabase nombró la función «bright-service» al crearla desde el editor del panel; esa es la ruta real de la URL (la etiqueta «respaldo-semanal» es solo el nombre visible).
-- Horario: domingo 14:00 UTC (8:00 am en el centro de México, sin horario de verano).

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

select cron.schedule(
  'respaldo-semanal',
  '0 14 * * 0',
  $job$
  select net.http_post(
    url := 'https://jkbkqsklajbfrfwilvfa.supabase.co/functions/v1/bright-service',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-respaldo-key', (select decrypted_secret from vault.decrypted_secrets where name = 'respaldo_key')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $job$
);

-- Probar sin esperar al domingo: ejecuta a mano el select net.http_post(...) de arriba.
-- Ver si corrió:   select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;
-- Ver la respuesta de la función:   select status_code, content from net._http_response order by created desc limit 5;
-- DESHACER:   select cron.unschedule('respaldo-semanal');
