// Edge Function «respaldo-semanal» (Supabase, Deno). Desplegada en Supabase con la ruta /functions/v1/bright-service.
// Lee la fila de prestamos_datos, quita solo los comprobantes viejos en base64 (conserva las rutas de Storage) y manda el JSON por correo con Resend.
// Secretos (Supabase → Edge Functions → Secrets; NUNCA en el repositorio):
//   RESEND_API_KEY  clave de Resend (mejor una exclusiva para este proyecto)
//   RESPALDO_TO     correo de destino (Gmail)
//   RESPALDO_FROM   remitente de un dominio verificado en Resend, ej. "Respaldo UnidadP <respaldo@tudominio.com>"
//   RESPALDO_KEY    clave compartida con el cron (la misma que se guarda en el Vault, ver 0006)
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY las pone Supabase solo.
// Desplegar con «Verify JWT» APAGADO: la protección es la cabecera x-respaldo-key.

const MAX_ADJUNTO = 15 * 1024 * 1024; // bytes; Gmail admite ~25 MB y Resend 40 MB

function quitarComprobantes(j) {
  let n = 0;
  const copia = JSON.parse(JSON.stringify(j));
  for (const l of (copia.loans || [])) for (const p of (l.pagos || [])) { if (p && typeof p.img === 'string' && p.img.startsWith('data:')) { p.img = null; n++; } }
  return { copia, n };
}

function aBase64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function iguales(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function atender(req) {
  const env = (k) => Deno.env.get(k) || '';
  if (!env('RESPALDO_KEY')) return new Response('no autorizado: la funcion no ve RESPALDO_KEY', { status: 401 });
  if (!req.headers.get('x-respaldo-key')) return new Response('no autorizado: la peticion no trae la clave', { status: 401 });
  if (!iguales(req.headers.get('x-respaldo-key'), env('RESPALDO_KEY'))) return new Response('no autorizado: las claves son distintas', { status: 401 });
  for (const k of ['RESEND_API_KEY', 'RESPALDO_TO', 'RESPALDO_FROM', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'])
    if (!env(k)) return new Response('falta el secreto ' + k, { status: 500 });

  const r = await fetch(env('SUPABASE_URL') + '/rest/v1/prestamos_datos?id=eq.1&select=json,version,updated_at', {
    headers: { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), Authorization: 'Bearer ' + env('SUPABASE_SERVICE_ROLE_KEY') },
  });
  if (!r.ok) return new Response('no se pudo leer la base: ' + r.status, { status: 502 });
  const filas = await r.json();
  if (!filas.length || !filas[0].json) return new Response('la base no tiene datos', { status: 502 });
  const { json, version, updated_at } = filas[0];

  const { copia, n } = quitarComprobantes(json);
  const texto = JSON.stringify(copia);
  const hoy = new Date().toISOString().slice(0, 10);
  const resumen = (copia.clientes || []).length + ' clientes, ' + (copia.loans || []).length + ' préstamos, versión ' + version +
    ' (guardada ' + String(updated_at).slice(0, 16).replace('T', ' ') + ' UTC). Comprobantes quitados: ' + n + '.';
  const grande = texto.length > MAX_ADJUNTO;
  const cuerpo = {
    from: env('RESPALDO_FROM'),
    to: [env('RESPALDO_TO')],
    subject: 'Respaldo semanal UnidadP ' + hoy + (grande ? ' (SIN ADJUNTO: muy grande)' : ''),
    text: resumen + '\n\n' +
      (grande ? 'El archivo pasó de 15 MB y no se adjuntó. Haz un respaldo manual desde Configuración.\n\n' : '') +
      'Este archivo guarda solo la ruta de cada comprobante: las imágenes/PDF están en Supabase Storage (bucket «comprobantes») y no van en el correo. ' +
      'Sirve para «Restaurar respaldo» sin perder los vínculos, siempre que los archivos sigan en Storage. Contiene datos personales: no lo reenvíes.',
  };
  if (!grande) cuerpo.attachments = [{ filename: 'respaldo-prestamos-sin-comprobantes-' + hoy + '.json', content: aBase64(texto) }];

  const e = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env('RESEND_API_KEY'), 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  if (!e.ok) return new Response('Resend rechazó el envío: ' + e.status + ' ' + (await e.text()), { status: 502 });
  return new Response('enviado: ' + resumen, { status: 200 });
}

if (typeof Deno !== 'undefined' && Deno.serve) Deno.serve(atender);
export { quitarComprobantes, atender };
