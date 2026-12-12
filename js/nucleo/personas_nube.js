// nucleo/personas_nube.js — Lista compartida de personas (tabla "personas" de Supabase).
// Los clientes siguen en S.clientes (id local, nombre, tel) y ahora cada uno lleva también "pid": el id de su fila en la
// tabla compartida. Agregar, editar y quitar clientes exige internet (así no hay dos versiones de una persona); lo demás
// de la app sigue como siempre. Quitar a un cliente desactiva la fila (activo=false), nunca la borra.
// La cuenta del socio no usa nada de esto (no puede leer la tabla).
function telNorm(t){let d=String(t||'').replace(/\D/g,'');if(d.length>10)d=d.slice(-10);if(d&&d.length!==10){alert('El teléfono debe tener 10 dígitos con lada (o déjalo vacío).');return null}return d}
const telCmp=t=>{const d=String(t||'').replace(/\D/g,'');return d.length>10?d.slice(-10):d};
async function personasOnline(accion){
 if(window.__SOCIO||!window.sb||(typeof navigator!=='undefined'&&navigator.onLine===false)){alert('Para '+accion+' clientes necesitas conexión a internet.');return false}
 try{const {data:{session}}=await window.sb.auth.getSession();if(!session){alert('Tu sesión venció. Recarga la página e inicia sesión de nuevo.');return false}}
 catch(x){alert('No hay conexión con la nube. Intenta de nuevo.');return false}
 return true}
async function telRepetido(tel,exceptoPid){
 if(!tel)return null;
 const {data,error}=await window.sb.from('personas').select('id,nombre').eq('telefono',tel).eq('activo',true);
 if(error)return {error};
 return (data||[]).find(r=>r.id!==exceptoPid)||null}
async function personaAlta(idLocal,n,tel){
 if(!await personasOnline('agregar'))return null;
 const dup=await telRepetido(tel,null);
 if(dup&&dup.error){alert('No se pudo revisar la lista compartida: '+dup.error.message);return null}
 if(dup){alert('Ya existe una persona con ese teléfono en la lista compartida: «'+dup.nombre+'». Si es la misma, aparecerá en tus clientes al sincronizar; si es otra, déjalo vacío o cámbialo.');return null}
 const {data,error}=await window.sb.from('personas').insert({nombre:n,telefono:tel||null,id_prestamos:idLocal}).select('id').single();
 if(error){alert('No se pudo guardar la persona: '+error.message);return null}
 return data.id}
const _fila=c=>c.pid?['id',c.pid]:['id_prestamos',c.id];
async function personaEditar(c,n,tel){
 if(!await personasOnline('editar'))return false;
 const dup=await telRepetido(tel,c.pid);
 if(dup&&dup.error){alert('No se pudo revisar la lista compartida: '+dup.error.message);return false}
 if(dup){alert('Ya existe otra persona con ese teléfono en la lista compartida: «'+dup.nombre+'».');return false}
 const [col,v]=_fila(c);
 const {data,error}=await window.sb.from('personas').update({nombre:n,telefono:tel||null}).eq(col,v).select('id');
 if(error){alert('No se pudo guardar el cambio: '+error.message);return false}
 if(!data||!data.length){alert('No se encontró a esta persona en la lista compartida.');return false}
 if(!c.pid)c.pid=data[0].id;return true}
async function personaQuitar(c){
 if(!await personasOnline('quitar'))return false;
 const [col,v]=_fila(c);
 const {data,error}=await window.sb.from('personas').update({activo:false}).eq(col,v).select('id');
 if(error){alert('No se pudo quitar a la persona: '+error.message);return false}
 if(!data||!data.length){alert('No se encontró a esta persona en la lista compartida.');return false}
 return true}
// Trae la lista compartida y la refleja en S.clientes: actualiza nombre y teléfono (solo si cambió de verdad, sin tocar
// el formato con el que se escribió), agrega a quien venga de otra app y quita a quien esté desactivado, salvo que el
// cliente tenga préstamos (su historial se conserva). Devuelve true si cambió algo y entonces guarda.
async function syncPersonas(){
 if(window.__SOCIO||!window.sb)return false;
 try{
  const {data,error}=await window.sb.from('personas').select('id,nombre,telefono,activo,id_prestamos');
  if(error||!data||!data.length)return false;
  let cambio=false;
  const porPid=new Map(S.clientes.filter(c=>c.pid).map(c=>[c.pid,c])),porId=new Map(S.clientes.map(c=>[c.id,c]));
  const conPrestamos=id=>S.loans.some(l=>l.cid==id);
  data.forEach(r=>{
   const c=porPid.get(r.id)||(r.id_prestamos&&porId.get(r.id_prestamos))||porId.get(r.id);
   if(!r.activo){if(c&&!conPrestamos(c.id)){S.clientes=S.clientes.filter(x=>x!==c);cambio=true}return}
   const tel=r.telefono||'';
   if(c){if(c.pid!==r.id){c.pid=r.id;cambio=true}if(c.nombre!==r.nombre){c.nombre=r.nombre;cambio=true}if(telCmp(c.tel)!==tel){c.tel=tel;cambio=true}}
   else{S.clientes.push({id:r.id,pid:r.id,nombre:r.nombre,tel});cambio=true}});
  if(cambio){ordC();render();save()}
  return cambio
 }catch(x){return false}
}
