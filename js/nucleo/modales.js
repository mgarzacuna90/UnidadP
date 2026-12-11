// nucleo/modales.js — Ventanas emergentes.
const closeM=()=>document.querySelectorAll('.md').forEach(x=>x.remove());
function modal(h){h=String(h);const qa=h.includes('<h3>Cargar abono</h3>')||h.includes('<h3>Abono de ');
if(h.includes('<h3>Reestructurar préstamo</h3>')){const k=h.indexOf("doRe('");if(k>0){const id=h.slice(k+6,h.indexOf("'",k+6)),l=S.loans.find(x=>x.id==id);if(l)h=h.replace('<label>Monto nuevo a agregar</label>',`<div class="mu" style="margin:8px 0">Debe ${M(liqRe(l,iso(today())).total)}. El nuevo total debe quedar en bloques de $1,000: puedes agregar ${sug(l)}.</div><label>Monto nuevo a agregar</label>`)}}
if(h.includes('<h3>Mensaje para')){h=h.replace('<a href="https://wa.me/','<a onclick="mkEnv()" href="https://wa.me/').replace('<button onclick="cp()">Copiar</button>','<button onclick="cp();mkEnv()">Copiar</button>')}
h=h.split('accept="image/*"').join('accept="image/*,application/pdf"').split('Comprobante de pago (foto o captura)').join('Comprobante de pago (foto, captura o PDF)').split('<p class="mu">Elige a quién le corresponde el abono.</p><div style="max-height:55vh;overflow:auto">').join('<input id="qs" type="search" placeholder="Buscar por nombre" oninput="qFilter()" autocomplete="off"><div id="ql" style="max-height:50vh;overflow:auto;margin-top:8px">');
const m=document.createElement('div');m.className='md';m.innerHTML='<div>'+h+'<button class="s" onclick="closeM()">Cerrar</button></div>';m.onclick=e=>{if(e.target==m)m.remove()};document.body.append(m);
if(qa){const ms=document.querySelectorAll('.md'),mm=ms[ms.length-1];if(mm){const bs=mm.querySelectorAll('button'),b=bs[bs.length-1];if(b&&b.textContent==='Cerrar')b.remove();mm.onclick=e=>{if(e.target==mm)qaClose()}}qaPush()}}
function imClose(){if(window._imP)history.back();else{const m=document.getElementById('vimg');if(m)m.remove()}}
addEventListener('popstate',()=>{window._imP=false;const m=document.getElementById('vimg');if(m)m.remove()});
