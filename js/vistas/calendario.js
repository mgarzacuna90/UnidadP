// vistas/calendario.js — Calendario de catorcenas (vista).
// ---- Calendario de catorcenas (marca los días de pago; * = fecha distinta a la normal) ----
let CALM=null;
function calMv(n){const d=P(CALM||iso(today()).slice(0,8)+'01');d.setMonth(d.getMonth()+n);d.setDate(1);CALM=iso(d);render()}
function calGo(f){CD=f;go('cob')}
function calV(){const m=P(CALM||iso(today()).slice(0,8)+'01'),y=m.getFullYear(),mo=m.getMonth(),n=new Date(y,mo+1,0).getDate(),off=(new Date(y,mo,1).getDay()+6)%7,t=iso(today());
const cs=cats(new Date(y,mo,0,12),4).filter(d=>d.getFullYear()==y&&d.getMonth()==mo),set={};cs.forEach(d=>set[iso(d)]=1);
let g=['L','M','M','J','V','S','D'].map(x=>`<div class="mu" style="text-align:center">${x}</div>`).join('')+'<div></div>'.repeat(off);
for(let i=1;i<=n;i++){const f=iso(new Date(y,mo,i,12)),c=set[f],ex=c&&catNorm(f);g+=`<div ${c?`onclick="calGo('${f}')"`:''} style="text-align:center;padding:9px 0;border-radius:8px;${c?'background:var(--ac);color:#fff;font-weight:700;':''}${f==t?'outline:2px solid var(--ac);':''}">${i}${ex?'*':''}</div>`}
const nom=m.toLocaleDateString('es-MX',{month:'long',year:'numeric'}),dn=f=>P(f).toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'});
return`<h2>Calendario de catorcenas</h2><div class="card"><div style="display:flex;gap:6px;align-items:center"><button class="s" style="margin:0" onclick="calMv(-1)">‹</button><b style="flex:1;text-align:center;text-transform:capitalize">${nom}</b><button class="s" style="margin:0" onclick="calMv(1)">›</button></div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:10px">${g}</div></div><div class="card"><b>Catorcenas del mes</b>${cs.map(d=>{const f=iso(d),nm=catNorm(f);return`<div class="row" onclick="calGo('${f}')"><span style="text-transform:capitalize">${dn(f)}${nm?'*':''}</span></div>${nm?`<div class="mu">* Se paga antes de lo normal (${D(P(nm))}), según el calendario.</div>`:''}`}).join('')||'<div class="mu">No hay catorcenas este mes.</div>'}</div><button class="s" style="display:block;width:100%" onclick="go('cob')">Volver a cobros</button>`}
