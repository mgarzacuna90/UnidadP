// nucleo/nube.js — Guardado en Supabase, fusión de cambios de 2 usuarios y tiempo real.
let VER=window.__VER||0,_tm=null,_busy=false,_again=false,_fallos=0,SAVE_MS=700,REINT_MS=2000,BASE=null;
// ---- Guardado en la nube: una fila JSON con bloqueo optimista por versión ----
// BASE = último estado que sabemos que está en el servidor (sirve para fusionar cambios de 2 usuarios).
const snap=o=>{return JSON.parse(JSON.stringify(o))};
const canon=x=>x===undefined?'~':JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,c)=>(a[c]=v[c],a),{}):v);
const hayCambios=()=>canon(snap(S))!==canon(BASE);
function aviso(t){let e=document.getElementById('sgbar');if(!t){if(e)e.remove();return}if(!e){e=document.createElement('div');e.id='sgbar';e.style.cssText='position:fixed;top:0;left:0;right:0;z-index:98;background:#b54708;color:#fff;padding:8px;font-size:13px;text-align:center';document.body.appendChild(e)}e.textContent=t}
function cloudSave(){if(window.__SOCIO)return;clearTimeout(_tm);_tm=setTimeout(enviar,SAVE_MS)}
async function enviar(){
 if(_busy){_again=true;return}
 _busy=true;
 try{
  const j=snap(S),old=VER;
  const {data,error}=await window.sb.from('prestamos_datos').update({json:j,version:old+1,updated_at:new Date().toISOString()}).eq('id',1).eq('version',old).select('version');
  if(error)throw error;
  if(data&&data.length){VER=old+1;BASE=j;_fallos=0;aviso('')}
  else await integrar('Otro usuario hizo cambios; se combinaron con los tuyos.')
 }catch(e){_fallos++;aviso('No se pudo guardar ('+((e&&e.message)||'sin conexión')+'). Se reintenta solo; no cierres la app.'+(_fallos>=3?' Si sigue igual, exporta un respaldo (Configuración) y quita el último comprobante subido.':''));setTimeout(cloudSave,Math.min(30000,REINT_MS*_fallos))}
 finally{_busy=false;if(_again){_again=false;cloudSave()}}
}
// Fusión de 3 vías: b = base sincronizada, l = local, s = servidor. Si ambos cambiaron lo mismo, gana el servidor (ctx.conf cuenta esos casos).
const isO=x=>x&&typeof x==='object'&&!Array.isArray(x),conId=a=>Array.isArray(a)&&a.every(x=>isO(x)&&x.id!==undefined);
function m3(b,l,s,ctx,k){
 if(canon(l)===canon(b))return s;
 if(canon(s)===canon(b)||canon(l)===canon(s))return l;
 if(Array.isArray(l)&&Array.isArray(s)){
  const B=Array.isArray(b)?b:[];
  if(conId(l)&&conId(s)&&conId(B))return mezclaId(B,l,s,ctx);
  if(k==='log'||k==='hist'){const vs=new Set(s.map(canon)),an=new Set(B.map(canon));return s.concat(l.filter(x=>!vs.has(canon(x))&&!an.has(canon(x))))}
 }else if(isO(l)&&isO(s)){
  const B=isO(b)?b:{},o={};
  for(const c of new Set([...Object.keys(l),...Object.keys(s)])){const v=m3(B[c],l[c],s[c],ctx,c);if(v!==undefined)o[c]=v}
  return o;
 }
 ctx.conf++;return s;
}
function mezclaId(B,L,S2,ctx){
 const bb=new Map(B.map(x=>[x.id,x])),lb=new Map(L.map(x=>[x.id,x])),sb=new Set(S2.map(x=>x.id)),o=[];
 for(const x of S2){
  if(lb.has(x.id))o.push(m3(bb.get(x.id),lb.get(x.id),x,ctx,''));
  else if(!bb.has(x.id))o.push(x);
  else if(canon(x)===canon(bb.get(x.id)))continue;
  else{ctx.conf++;o.push(x)}
 }
 for(const x of L){if(sb.has(x.id))continue;if(!bb.has(x.id))o.push(x);else if(canon(x)!==canon(bb.get(x.id)))ctx.conf++}
 return o;
}
async function integrar(msg){
 const {data,error}=await window.sb.from('prestamos_datos').select('json,version').eq('id',1).single();
 if(error||!data)throw error||new Error('sin datos');
 const srv=snap(data.json);srv.ancla=ANCLA;
 const ctx={conf:0},nuevo=canon(snap(S))===canon(BASE)?srv:m3(BASE,snap(S),srv,ctx,'');
 S=nuevo;S.ancla=ANCLA;VER=data.version;BASE=snap(srv);
 render();
 await syncPersonas();
 if(ctx.conf)toast('Se combinaron los cambios, pero '+ctx.conf+' cambio(s) tuyo(s) no se pudieron aplicar (gana el otro usuario). Revísalos.');else if(msg)toast(msg);
 if(hayCambios())cloudSave();
}
function recarga(msg){return integrar(msg)}
if(!window.__SOCIO)window.sb.channel('datos').on('postgres_changes',{event:'UPDATE',schema:'public',table:'prestamos_datos'},p=>{if(!_busy&&p.new.version>VER)integrar('Datos actualizados por otro usuario').catch(e=>aviso('No se pudo actualizar: '+((e&&e.message)||'sin conexión')))}).subscribe();
window.addEventListener('beforeunload',e=>{if(BASE&&hayCambios()){e.preventDefault();e.returnValue=''}});
