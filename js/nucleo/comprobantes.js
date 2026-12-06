// nucleo/comprobantes.js — Comprobantes de abonos en Supabase Storage (bucket privado «comprobantes»).
// En el JSON solo viaja la ruta (p.img = 'idPrestamo/idAbono.jpg'). Un valor que empieza con 'data:' es un comprobante viejo (base64) y se sigue mostrando.
const COMP_BUCKET='comprobantes',COMP_CACHE=new Map(); // COMP_CACHE: ruta → data URL (solo para armar PDFs)
const esRuta=x=>typeof x==='string'&&x!==''&&!x.startsWith('data:');
const compEsPdf=x=>/\.pdf$/i.test(String(x))||String(x).startsWith('data:application/pdf');
const compMsg=e=>(e&&e.message)||'sin conexión';
function compBlob(u){const m=/^data:([^;,]+);base64,(.*)$/.exec(String(u));if(!m)throw new Error('formato de comprobante no válido');const b=atob(m[2]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:m[1]})}
const compExt=t=>({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','application/pdf':'pdf'}[t]||'jpg');
// Sube el comprobante (data URL que devuelve prep) y regresa {img:ruta}, {img:null} si no hay archivo o {err:texto}.
async function subirComp(lid,pid,dataUrl){
 if(!dataUrl)return{img:null};
 try{const b=compBlob(dataUrl),ruta=lid+'/'+pid+'.'+compExt(b.type),{error}=await window.sb.storage.from(COMP_BUCKET).upload(ruta,b,{contentType:b.type,upsert:false});if(error)throw error;return{img:ruta}}
 catch(e){return{err:'No se pudo subir el comprobante ('+compMsg(e)+'). Revisa tu conexión e inténtalo de nuevo.'}}
}
// Dirección temporal (10 min) para ver o descargar. Devuelve null si falla.
async function compUrl(img,descargar){
 if(!img)return null;if(!esRuta(img))return img;
 try{const {data,error}=await window.sb.storage.from(COMP_BUCKET).createSignedUrl(img,600,descargar?{download:'comprobante.pdf'}:undefined);if(error)throw error;return data.signedUrl}catch(e){return null}
}
const compLeer=b=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ok(null);r.readAsDataURL(b)});
// Baja las imágenes de los préstamos indicados (de 4 en 4) para que el PDF pueda incrustarlas. Los PDF adjuntos no se incrustan.
async function compPrecargar(loans){
 const rutas=[...new Set((loans||[]).flatMap(l=>(l.pagos||[]).map(p=>p.img)).filter(x=>esRuta(x)&&!compEsPdf(x)&&!COMP_CACHE.has(x)))];
 for(let i=0;i<rutas.length;i+=4)await Promise.all(rutas.slice(i,i+4).map(async r=>{try{const {data,error}=await window.sb.storage.from(COMP_BUCKET).download(r);if(error||!data)return;const u=await compLeer(data);if(u)COMP_CACHE.set(r,u)}catch(e){}}))
}
// Lo que se puede incrustar en un PDF o página: data URL o imagen ya bajada (null si no está disponible).
const compSrc=x=>!x?null:String(x).startsWith('data:')?x:(COMP_CACHE.get(x)||null);
// Borra archivos de Storage (sin esperar ni avisar si falla: el abono ya se quitó de los datos).
async function compBorrar(lista){
 const r=(lista||[]).filter(esRuta);if(!r.length)return;
 try{const {error}=await window.sb.storage.from(COMP_BUCKET).remove(r);if(error)throw error;r.forEach(x=>COMP_CACHE.delete(x))}catch(e){console.warn('No se pudo borrar el comprobante de Storage:',compMsg(e))}
}
