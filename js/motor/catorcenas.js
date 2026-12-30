// motor/catorcenas.js — Calendario de catorcenas y reglas de la 1a catorcena (sin DOM).
function cats(from,n){const a0=P(S.ancla||iso(today())),k0=Math.floor((from-a0)/864e5/14)-2,o=[];for(let k=k0;o.length<n;k++){const f=new Date(a0);f.setDate(f.getDate()+k*14);const e=catEx(iso(f)),a=e?P(e):f;if(a>from)o.push(new Date(a))}return o}
// Interés: se genera cada 2 catorcenas (saldo x tasa%); se cobra mitad en cada catorcena.
// Regla: faltan 1-5 dias -> la 1a catorcena no cobra y la 2a cobra la catorcena completa + proporcional d/14 (solo esa vez); 6-13 dias -> 1a catorcena proporcional (d/14); 14 -> completa. Interes acumulado redondeado hacia abajo al peso
const TASA=7;
const CAT_EXC={'2027-05-05':'2027-05-04','2027-06-02':'2027-05-28','2027-12-01':'2027-11-26'};
// excepciones al calendario de pago (catorcena normal -> fecha real de depósito). Fuente: calendario 2027 del Departamento de Jubilados, Sección 11 del STPRM
const CAT_EXC_HASTA=2027;
// Excepciones propias: S.calExc {fecha normal: fecha real de depósito}, se editan en Configuración > Calendario y mandan sobre CAT_EXC.
const catEx=k=>S&&S.calExc&&Object.prototype.hasOwnProperty.call(S.calExc,k)?S.calExc[k]:CAT_EXC[k];
// último año con excepciones de depósito cargadas en CAT_EXC; después de ese año el calendario puede diferir (ver aviso en la vista del calendario). Al cargar un año nuevo, súbelo aquí.
const MULTA=20;
// multa por día de atraso, por préstamo (desde el día siguiente a la catorcena con interés sin pagar)
const TR=l=>l.tr||[{f:l.fecha,m:l.monto,t:l.tasa||TASA}];
// inm (préstamo nacido de reestructura): se cobra siempre en la catorcena inmediata, proporcional d/14
function fst(f,inm){const a=cats(f,1)[0],d=Math.round((a-f)/864e5);return{a,d,skip:!inm&&d<=5,mf:inm?Math.min(1,d/14):d<=5?1+d/14:d<=13?d/14:1}}
function cs(from,n,inm){const a=cats(from,n+1);return fst(from,inm).skip?a.slice(1):a.slice(0,n)}
function isCat(X){return !!S.ancla&&iso(cats(new Date(P(X)-864e5),1)[0])===X}
function catPrev(x){const c=cats(new Date(x-20*864e5),4).filter(d=>d<x);return c[c.length-1]||new Date(x-14*864e5)}
function catNorm(f){const ks=Object.keys(CAT_EXC).concat(Object.keys((S&&S.calExc)||{}));for(const k of ks)if(k!==f&&catEx(k)===f)return k;return null}
