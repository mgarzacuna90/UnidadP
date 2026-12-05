// nucleo/estado.js — Estado global S (datos) y su inicialización.
let S;
S=window.__INIT||null;
S=S||{fondo:0,banks:[],clientes:[],loans:[],ancla:''};
S.ancla='2026-11-04';
S.seed2=S.seed3=S.seed4=S.seed5=true;
S.seed1=true;
BASE=snap(S);
const save=()=>{cloudSave();return true};
const cli=id=>S.clientes.find(c=>c.id==id)||{nombre:'(eliminado)'};
S.mig6=true;
