// nucleo/utilidades.js — Funciones de ayuda: $, uid, M (moneda), D (fecha), iso, P, today, esc.
const ANCLA='2026-11-04'; // catorcena de referencia: único lugar donde se escribe
const $=s=>document.querySelector(s);
const uid=()=>Math.random().toString(36).slice(2,9);
const M=n=>(+n||0).toLocaleString('es-MX',{style:'currency',currency:'MXN'});
const D=d=>d.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'});
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const P=s=>new Date(s+'T12:00:00');
const today=()=>{const d=new Date();d.setHours(12,0,0,0);return d};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
