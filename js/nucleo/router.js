// nucleo/router.js — Navegación entre pantallas (go, render, historial del navegador).
let V='home',dl=null;
let H=0;
function go(v,np){if(window.__SOCIO&&!['home','loans','loan:liq'].includes(v))return;V=v;if(!np){try{history.pushState({v},'');H++}catch(e){}}render();window.scrollTo(0,0)}
function goBack(f='loans'){if(H>0)history.back();else go(f)}
addEventListener('popstate',e=>{H=Math.max(0,H-1);V=(e.state&&e.state.v)||'home';render()});
try{history.replaceState({v:'home'},'')}catch(e){}
function render(){ordL();ordC();['home','loans','cfg'].forEach(x=>$('#n-'+x).classList.toggle('on',V==x||(x=='home'&&(V=='cob'||V=='cal'))||(x=='cfg'&&['cli','bank','fondo','calcfg'].includes(V))||(x=='loans'&&(V=='new'||V.startsWith('loan:')))));
$('#app').innerHTML=(V=='home'?home():V=='cob'?cobros():V=='cal'?calV():V=='calcfg'?calCfgV():V=='proy'?projCard(proy()):V=='cli'?clis():V=='bank'?banks():V=='cfg'?cfg():V=='fondo'?fondoV():V=='loans'?loans():V=='new'?nuevo():detalle(V.slice(5)));if(V=='new')sim();if(V==='loan:hlog'){$('#n-loans').classList.remove('on');$('#n-cfg').classList.add('on')}}
function toast(t){const m=document.createElement('div');m.textContent=t;m.style.cssText='position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:var(--ac);color:#fff;padding:8px 14px;border-radius:20px;z-index:20';document.body.append(m);setTimeout(()=>m.remove(),3000)}
