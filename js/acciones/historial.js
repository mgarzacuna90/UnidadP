// acciones/historial.js — Historial de movimientos (bitácora).
window._me='';
window.sb.auth.getSession().then(r=>{window._me=(r.data.session&&r.data.session.user&&r.data.session.user.email)||''});
function lg(txt){(S.log=S.log||[]).push({t:new Date().toISOString(),u:window._me||'',txt});if(S.log.length>1000)S.log=S.log.slice(-1000);save()}
function hlogV(){const a=(S.log||[]).slice().reverse();return`<h2>Historial de movimientos</h2><div class="card">${a.map(e=>{const d=new Date(e.t);return`<div class="row" style="align-items:flex-start"><div><div class="mu">${D(d)} ${d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}</div><div>${esc(e.txt)}</div></div><div class="mu" style="text-align:right;word-break:break-all">${esc(e.u||'')}</div></div>`}).join('')||'<div class="mu">Aún no hay movimientos registrados.</div>'}</div>`}
function logReset(){modal('<h3>¿Reiniciar el historial?</h3><p class="mu">Se borrarán todos los movimientos registrados. Los préstamos, abonos y clientes no se tocan. No se puede deshacer.</p><button class="r" style="padding:9px 14px" onclick="doLogReset()">Sí, reiniciar</button>')}
function doLogReset(){S.log=[];save();closeM();render();toast('Historial reiniciado')}
