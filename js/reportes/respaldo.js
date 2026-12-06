// reportes/respaldo.js — Respaldo y restauración en JSON.
function respaldoJson(){save2('respaldo-prestamos-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(snap(S)),'application/json')}
function respaldoErr(j){const F=/^\d{4}-\d{2}-\d{2}$/;if(!j||typeof j!=='object'||Array.isArray(j))return'el archivo no tiene el formato de un respaldo.';
if(!Array.isArray(j.clientes)||!Array.isArray(j.loans))return'faltan las listas de clientes o de préstamos.';
if(j.banks!==undefined&&!Array.isArray(j.banks))return'las cuentas bancarias no tienen el formato esperado.';
if(j.fondo===undefined||!isFinite(+j.fondo))return'falta el capital inicial.';
const cs=new Set();for(const c of j.clientes){if(!c||typeof c!=='object'||typeof c.id!=='string'||!c.id||typeof c.nombre!=='string')return'hay un cliente sin id o sin nombre.';if(cs.has(c.id))return'hay clientes repetidos.';cs.add(c.id)}
const ls=new Set();for(const l of j.loans){if(!l||typeof l!=='object'||typeof l.id!=='string'||!l.id)return'hay un préstamo sin id.';if(ls.has(l.id))return'hay préstamos repetidos.';ls.add(l.id);
if(!cs.has(l.cid))return'hay un préstamo de un cliente que no está en el archivo.';if(!isFinite(+l.monto)||+l.monto<0||!F.test(String(l.fecha)))return'hay un préstamo con monto o fecha inválidos.';
if(!Array.isArray(l.pagos))return'hay un préstamo sin lista de abonos.';for(const p of l.pagos){if(!p||!isFinite(+p.monto)||!F.test(String(p.fecha)))return'hay un abono con monto o fecha inválidos.'}}
return null}
async function restaurarJson(inp){const f=inp.files&&inp.files[0];inp.value='';if(!f)return;let j;
try{j=JSON.parse(await f.text())}catch(e){return alert('El archivo no es un respaldo válido (no se pudo leer).')}
const err=respaldoErr(j);if(err)return alert('No se puede restaurar: '+err);window._rj=j;
modal('<h3>¿Restaurar este respaldo?</h3><p class="mu">Contiene '+j.clientes.length+' clientes, '+j.loans.length+' préstamos y un capital inicial de '+M(+j.fondo)+'. Se reemplazarán TODOS los datos actuales. Antes se descargará una copia de lo que tienes ahora, y la versión actual también queda en el historial de respaldos de Supabase.</p><button class="r" style="padding:9px 14px" onclick="doRestaurar()">Sí, restaurar</button>')}
function doRestaurar(){const j=window._rj;window._rj=null;if(!j)return;respaldoJson();
j.banks=j.banks||[];j.log=Array.isArray(j.log)?j.log:[];j.env=j.env&&typeof j.env==='object'?j.env:{};delete j.sim; /* respaldos viejos */ j.ancla=ANCLA;
S=j;lg('Se restauró un respaldo ('+S.clientes.length+' clientes, '+S.loans.length+' préstamos)');closeM();render();toast('Respaldo restaurado')}
