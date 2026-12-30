// motor/intereses.js — Motor de intereses, multa y atraso (sin DOM).
// Interés de la catorcena d (mitad de la tasa por tramo); cp = capital pagado antes de d (se aplica al tramo más antiguo primero)
const futN=(l,n)=>futD(l,cats(today(),n));
function due(l,X){const s=st(l,P(X));return s.ci>0?{d:P(X),int:s.ci,cap:0,tot:s.ci}:null}
function c10(x){return Math.floor(x+1e-9)}
// nombre heredado: ahora redondea hacia abajo al peso
function rw(d,tr,cp){let r=cp,x=0;const act=tr.map(t=>{const take=Math.min(r,t.m);r-=take;return{t,b:t.m-take}}).filter(o=>P(o.t.f)<d);let ex=Math.ceil(act.reduce((a,o)=>a+o.b,0)/500)*500-act.reduce((a,o)=>a+o.b,0);act.forEach(o=>{if(o.b>0&&ex){o.b+=ex;ex=0}const f=P(o.t.f),s=fst(f,o.t.i),c=s.skip?cats(f,2)[1]:s.a;if(d<c)return;x+=o.b*(o.t.t||TASA)/200*(iso(d)==iso(c)?s.mf:1);if(o.t.pr&&iso(d)==iso(c))x+=o.t.pr});return x}
function ia(d,tr,cp){return c10(rw(d,tr,cp))}
function proj(monto,tasa,modo,ab,n,fecha,tr){tr=tr||[{f:fecha,m:monto,t:tasa}];const ds=cs(P(fecha),n,tr[0].i);let cp=0,cr=0,rr=0;const r=[];ds.forEach(d=>{const bal=tr.filter(t=>P(t.f)<d).reduce((a,t)=>a+t.m,0)-cp;cr+=rw(d,tr,cp);const tt=c10(cr),int=tt-rr;rr=tt;const cap=modo=='capital'?Math.min(ab,Math.max(0,bal)):0;r.push({d,bal,int,cap,tot:int+cap});cp+=cap});return{r,fin:tr.reduce((a,t)=>a+t.m,0)-cp}}
function st(l,hoy=today()){const tr=TR(l),pg=l.pagos.filter(p=>P(p.fecha)<=hoy).slice().sort((a,b)=>a.fecha<b.fecha?-1:1),n=Math.max(0,Math.floor((hoy-P(l.fecha))/864e5/14)+1),ds=cats(P(l.fecha),n+1).filter(d=>d<=hoy);
let k=0,cp=0,ip=0,acc=0,pend=0,ci=0,cr=0,rr=0,mp=0,mg=0,mc=0,mq=0,last=P(l.fecha);const al={},L=[],dn=d=>Math.round(d/864e5),wv=(l.mx||[]).reduce((a,x)=>Math.max(a,dn(P(x.h))),-1e9);
// multa: MULTA por cada día que, al empezar el día, haya interés pendiente de una catorcena anterior
// los días hasta la fecha de l.mx (multa quitada) no se cobran
const ac=T=>{const a=dn(last)+1,b=dn(T);if(b>=a){const fr=Math.max(0,Math.min(b,wv)-a+1),dd=b-a+1-fr;if(pend>0.5){mp+=MULTA*dd;mg+=MULTA*dd;mq+=MULTA*fr}last=T}};
// los abonos pagan primero la multa, luego el interés y el resto baja capital
const pay=p=>{ac(P(p.fecha));if(p.ix>0){pend+=p.ix;acc+=p.ix}let r=p.monto;const m=Math.min(r,mp);mp-=m;mc+=m;r-=m;const i=Math.min(r,pend);pend-=i;ip+=i;const c=r-i;cp+=c;al[p.id]={i,c,m}};
ds.forEach(d=>{while(k<pg.length&&P(pg[k].fecha)<d)pay(pg[k++]);ac(d);cr+=rw(d,tr,cp);const tt=c10(cr),I=tt-rr;rr=tt;acc+=I;pend+=I;L.push({d,I});if(iso(d)==iso(hoy))ci=I});
while(k<pg.length)pay(pg[k++]);ac(hoy);
const mt=tr.filter(t=>P(t.f)<=hoy).reduce((a,t)=>a+t.m,0),capP=Math.max(0,mt-cp);return{cp,ip,acc,capP,intP:pend,mp,mg,mc,mq,debe:capP+pend+mp,ci,al,cr,rr,L}}
// Liquidación: dentro de los primeros 28 días (desde el préstamo o la reestructura) se cobra mínimo la tasa completa (2 catorcenas);
// después, solo la catorcena vigente. ix = interés aún no generado que se cobra al liquidar (se guarda en el abono con liq:1).
const LEJOS=new Date(2999,0,1,12);
function periodo(l,h){const s=st(l,h),tr=TR(l),f=P(l.fecha),ds=cs(f,Math.max(0,Math.floor((h-f)/864e5/14))+6,tr[0].i),k=ds.filter(d=>d<=h).length;return{s,tr,f,ds,k,dias:Math.round((h-f)/864e5),medio:rw(LEJOS,tr,s.cp)}}
function liqCalc(l,hoy=today()){const{s,tr,f,ds,k,dias,medio}=periodo(l,hoy),min=dias<=28;let ix=0;
if(min){const u=k?k-1+fst(f,tr[0].i).mf:0;ix=c10(s.cr+Math.max(0,2-u)*medio+(k?0:tr[0].pr||0))-s.rr}
else if(k==0||hoy>ds[k-1])ix=c10(s.cr+rw(ds[k],tr,s.cp))-s.rr;
ix=Math.max(0,ix);return{s,k,min,ix,capP:s.capP,intP:s.intP,mp:s.mp,total:s.capP+s.intP+s.mp+ix}}
// Reestructura: no aplica el mínimo. El préstamo anterior se liquida con lo que ya debe; pr = interés proporcional de los días corridos
// desde el último cobro, que se cobra en la catorcena inmediata del préstamo nuevo.
function liqRe(l,fecha){const h=P(fecha),{s,tr,f,ds,k,medio}=periodo(l,h),dc=h<f?0:Math.round((h-(k?ds[k-1]:f))/864e5),pr=h<f?0:medio*dc/14+(k?0:tr[0].pr||0);
return{s,k,ix:0,pr,capP:s.capP,intP:s.intP,mp:s.mp,total:s.capP+s.intP+s.mp}}
const txLiq=c=>c.min?'interés mínimo de los primeros 28 días':'interés de la catorcena vigente';
function atr(l,hoy=today()){const s=st(l,hoy);let rem=s.ip,c=0;s.L.forEach(x=>{const cov=Math.min(rem,x.I);rem-=cov;if(x.I>0&&cov<x.I-0.01&&x.d<hoy)c++});return c}
function futD(l,ds){const s=st(l),tr=TR(l);let cr=s.cr,rr=s.rr;return{s,r:ds.map(d=>{cr+=rw(d,tr,s.cp);const tt=c10(cr),i=tt-rr;rr=tt;return{d,bal:s.capP,int:i,cap:0,tot:i}}),fin:s.capP}}
// Parte de un abono que baja capital (despues de multa e interes) y aviso si no es multiplo de $500 (regla: los abonos a capital son de $500 o multiplos de $500). No avisa si el abono liquida el capital.
function capAbono(l,monto,fecha){const p={id:'__aviso',fecha,monto},h=P(fecha)>today()?P(fecha):today(),s=st(Object.assign({},l,{pagos:l.pagos.concat([p])}),h);return{c:(s.al[p.id]||{c:0}).c,capP:s.capP}}
function avisoCap(l,monto,fecha){const r=capAbono(l,monto,fecha||iso(today()));if(!(r.c>0.005)||r.capP<0.5||Math.round(r.c*100)%50000===0)return'';const x=r.c%500,ab=Math.round((monto-x)*100)/100,ar=Math.round((monto+500-x)*100)/100,o=[];if(ab>0)o.push(M(ab));o.push(M(ar));return'De este abono, '+M(r.c)+' bajarían el capital, y los abonos a capital son de $500 o múltiplos de $500. El interés se seguirá calculando sobre el saldo redondeado hacia arriba a $500. Para abonar a capital en múltiplos de $500 puedes cambiar la cantidad a '+o.join(' o ')+'.'}
// Aviso (no bloquea): el abono deja el capital en $0 sin pasar por «Liquidar préstamo», que cobra el interés en paquetes completos de 2 catorcenas.
function avisoLiq(l,monto,fecha){const f=fecha||iso(today()),r=capAbono(l,monto,f);if(!(r.c>0.005)||r.capP>=0.5)return'';const h=P(f)>today()?P(f):today(),c=liqCalc(l,h);return'Con este abono el capital quedaría en $0, pero no se registraría como liquidación'+(c.ix>0?': a esta fecha faltarían '+M(c.ix)+' de '+txLiq(c)+' (total para liquidar: '+M(c.total)+')':' (a esta fecha no falta interés)')+'. Para liquidar usa el botón «Liquidar préstamo» del detalle del préstamo, o registra el abono de todos modos.'}
