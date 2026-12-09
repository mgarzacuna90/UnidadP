// reportes/zipcomprobantes.js — Descarga a demanda de los comprobantes en un ZIP (desde Storage), con carpetas por cliente y préstamo: todos (Configuración) o los de un préstamo (detalle de abonos).
// JSZip se carga solo al usar el botón (cdnjs, versión fija). Los archivos ya vienen comprimidos (JPG/PDF), por eso el ZIP no recomprime.
function loadZ(){return window.JSZip?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';s.onload=ok;s.onerror=()=>no(new Error('No se pudo cargar la librería de ZIP (¿sin internet?)'));document.head.appendChild(s)})}
const zNom=t=>String(t==null?'':t).replace(/[\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,60)||'sin nombre';
const zCsv=t=>'"'+String(t==null?'':t).replace(/"/g,'""')+'"';
function zLista(lid){const r=[];for(const l of S.loans)if(!lid||l.id==lid)for(const p of(l.pagos||[]))if(p&&p.img){const c=S.clientes.find(x=>x.id==l.cid);r.push({l,p,cli:c?c.nombre:'(cliente borrado)'})}return r}
// Ruta dentro del ZIP: Cliente/Préstamo AAAA-MM-DD ($monto)/AAAA-MM-DD abono $monto [id].ext
function zArchivo(x){const {l,p,cli}=x,v=String(p.img),ext=compEsPdf(v)?'pdf':v.startsWith('data:')?compExt((/^data:([^;,]+)/.exec(v)||[])[1]):(v.split('.').pop().toLowerCase()||'jpg');
 return zNom(cli)+'/'+zNom('Préstamo '+l.fecha+' ($'+Math.round(+l.monto||0)+')')+'/'+zNom(p.fecha+' abono $'+(+p.monto||0).toFixed(2).replace(/\.00$/,'')+' ['+String(p.id).slice(0,4)+']')+'.'+ext}
async function zipComprobantes(lid){ // lid opcional: solo los comprobantes de ese préstamo
 const L=zLista(lid);if(!L.length)return toast(lid?'Este préstamo no tiene comprobantes.':'No hay comprobantes guardados.');
 modal('<h3>Descargando comprobantes</h3><p class="mu" id="zp">Preparando… 0 de '+L.length+'</p><p class="mu">No cierres esta ventana hasta que termine.</p>');
 const prog=t=>{const e=document.getElementById('zp');if(e)e.textContent=t};
 let Z;try{await loadZ();Z=new JSZip()}catch(e){return prog(e.message)}
 const fallan=[],idx=['Cliente,Préstamo,Fecha del abono,Monto,Archivo en el ZIP'];let n=0,ok=0;
 for(let i=0;i<L.length;i+=4)await Promise.all(L.slice(i,i+4).map(async x=>{
  const nom=zArchivo(x);
  try{let b;if(esRuta(x.p.img)){const {data,error}=await window.sb.storage.from(COMP_BUCKET).download(x.p.img);if(error||!data)throw error||new Error('vacío');b=data}else b=compBlob(x.p.img);
   Z.file(nom,b);ok++;idx.push([x.cli,'Préstamo '+x.l.fecha,x.p.fecha,(+x.p.monto||0).toFixed(2),nom].map(zCsv).join(','))}
  catch(e){fallan.push(nom)}
  prog('Descargando… '+(++n)+' de '+L.length)}));
 if(!ok)return prog('No se pudo descargar ningún comprobante. Revisa tu conexión e inténtalo de nuevo.');
 Z.file('indice.csv','\ufeff'+idx.join('\r\n'));
 if(fallan.length)Z.file('NO_DESCARGADOS.txt','Estos comprobantes no se pudieron bajar; vuelve a intentarlo:\r\n'+fallan.join('\r\n'));
 try{const blob=await Z.generateAsync({type:'blob',compression:'STORE'},m=>prog('Armando el ZIP… '+Math.round(m.percent)+' %'));
  await save2(lid?'comprobantes-'+zNom(L[0].cli)+' (préstamo '+L[0].l.fecha+').zip':'comprobantes-'+iso(today())+'.zip',blob,'application/zip')}catch(e){return prog('No se pudo armar el ZIP: '+((e&&e.message)||'error'))}
 if(fallan.length)prog('Listo, pero '+fallan.length+' comprobante(s) no se pudieron bajar (quedaron anotados en NO_DESCARGADOS.txt dentro del ZIP).');
 else{closeM();toast('ZIP de comprobantes descargado ('+ok+')')}
}
