// motor/intereses.js — Motor de intereses, multa y atraso (sin DOM).
// Interés de la catorcena d (mitad de la tasa por tramo); cp = capital pagado antes de d (se aplica al tramo más antiguo primero)
const futN=(l,n)=>futD(l,cats(today(),n));
function due(l,X){const s=st(l,P(X));return s.ci>0?{d:P(X),int:s.ci,cap:0,tot:s.ci}:null}
function c10(x){return Math.floor(x+1e-9)}
// nombre heredado: ahora redondea hacia abajo al peso
function rw(d,tr,cp){let r=cp,x=0;const act=tr.map(t=>{const take=Math.min(r,t.m);r-=take;return{t,b:t.m-take}}).filter(o=>P(o.t.f)<d);let ex=Math.ceil(act.reduce((a,o)=>a+o.b,0)/500)*500-act.reduce((a,o)=>a+o.b,0);act.forEach(o=>{if(o.b>0&&ex){o.b+=ex;ex=0}const f=P(o.t.f),s=fst(f),c=s.skip?cats(f,2)[1]:s.a;if(d<c)return;x+=o.b*(o.t.t||TASA)/200*(iso(d)==iso(c)?s.mf:1)});return x}
function ia(d,tr,cp){return c10(rw(d,tr,cp))}
function proj(monto,tasa,modo,ab,n,fecha,tr){tr=tr||[{f:fecha,m:monto,t:tasa}];const ds=cs(P(fecha),n);let cp=0,cr=0,rr=0;const r=[];ds.forEach(d=>{const bal=tr.filter(t=>P(t.f)<d).reduce((a,t)=>a+t.m,0)-cp;cr+=rw(d,tr,cp);const tt=c10(cr),int=tt-rr;rr=tt;const cap=modo=='capital'?Math.min(ab,Math.max(0,bal)):0;r.push({d,bal,int,cap,tot:int+cap});cp+=cap});return{r,fin:tr.reduce((a,t)=>a+t.m,0)-cp}}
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
// Liquidación: el interés se cobra en paquetes completos de 2 catorcenas (tasa completa). Al liquidar se completa el paquete en curso (mínimo 1 paquete).
// ix = interés de las catorcenas que faltan para completar el paquete (se guarda en el abono con liq:1 e ix; st lo cuenta como interés pagado por adelantado).
function liqCalc(l,hoy=today()){const s=st(l,hoy),tr=TR(l),f=P(l.fecha),ds=cs(f,Math.floor((hoy-f)/864e5/14)+6),k=ds.filter(d=>d<=hoy).length,enCurso=k==0||hoy>ds[k-1],nec=Math.max(2,Math.ceil((k+(enCurso?1:0))/2)*2),falta=nec-k;
let cr=s.cr,rr=s.rr,ix=0;ds.slice(k,k+falta).forEach(d=>{cr+=rw(d,tr,s.cp);const tt=c10(cr),i=tt-rr;rr=tt;ix+=i});
return{s,k,falta,ix,capP:s.capP,intP:s.intP,mp:s.mp,total:s.capP+s.intP+s.mp+ix}}
// Lo que debe un préstamo al reestructurarlo en la fecha dada: igual que liquidar (capital + interés + multa + interés para completar el paquete de 2 catorcenas).
// Si la fecha es anterior al inicio del préstamo no se agrega el paquete (aún no ha empezado a cobrar).
function liqRe(l,fecha){const h=P(fecha),c=liqCalc(l,h);if(h<P(l.fecha)){c.total-=c.ix;c.ix=0}return c}
function atr(l,hoy=today()){const s=st(l,hoy);let rem=s.ip,c=0;s.L.forEach(x=>{const cov=Math.min(rem,x.I);rem-=cov;if(x.I>0&&cov<x.I-0.01&&x.d<hoy)c++});return c}
function futD(l,ds){const s=st(l),tr=TR(l);let cr=s.cr,rr=s.rr;return{s,r:ds.map(d=>{cr+=rw(d,tr,s.cp);const tt=c10(cr),i=tt-rr;rr=tt;return{d,bal:s.capP,int:i,cap:0,tot:i}}),fin:s.capP}}
// Parte de un abono que baja capital (despues de multa e interes) y aviso si no es multiplo de $500 (regla: los abonos a capital son de $500 o multiplos de $500). No avisa si el abono liquida el capital.
function capAbono(l,monto,fecha){const p={id:'__aviso',fecha,monto},h=P(fecha)>today()?P(fecha):today(),s=st(Object.assign({},l,{pagos:l.pagos.concat([p])}),h);return{c:(s.al[p.id]||{c:0}).c,capP:s.capP}}
function avisoCap(l,monto,fecha){const r=capAbono(l,monto,fecha||iso(today()));if(!(r.c>0.005)||r.capP<0.5||Math.round(r.c*100)%50000===0)return'';const x=r.c%500,ab=Math.round((monto-x)*100)/100,ar=Math.round((monto+500-x)*100)/100,o=[];if(ab>0)o.push(M(ab));o.push(M(ar));return'De este abono, '+M(r.c)+' bajarían el capital, y los abonos a capital son de $500 o múltiplos de $500. El interés se seguirá calculando sobre el saldo redondeado hacia arriba a $500. Para abonar a capital en múltiplos de $500 puedes cambiar la cantidad a '+o.join(' o ')+'.'}
// Aviso (no bloquea): el abono deja el capital en $0 sin pasar por «Liquidar préstamo», que cobra el interés en paquetes completos de 2 catorcenas.
function avisoLiq(l,monto,fecha){const f=fecha||iso(today()),r=capAbono(l,monto,f);if(!(r.c>0.005)||r.capP>=0.5)return'';const h=P(f)>today()?P(f):today(),c=liqCalc(l,h);return'Con este abono el capital quedaría en $0, pero no se registraría como liquidación. Al liquidar, el interés se cobra en paquetes completos de 2 catorcenas'+(c.ix>0?': a esta fecha faltarían '+M(c.ix)+' de interés para completar el paquete (total para liquidar: '+M(c.total)+')':' (a esta fecha no falta interés para completar el paquete)')+'. Para liquidar usa el botón «Liquidar préstamo» del detalle del préstamo, o registra el abono de todos modos.'}
