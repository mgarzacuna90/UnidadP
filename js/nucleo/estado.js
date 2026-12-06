// nucleo/estado.js — Estado global S (datos) y su inicialización.
let S;
S=window.__INIT||null;
S=S||{fondo:0,banks:[],clientes:[],loans:[],ancla:''};
S.ancla=ANCLA;
S.seed2=S.seed3=S.seed4=S.seed5=true;
S.seed1=true;
BASE=snap(S);
const save=()=>{cloudSave()}; // el guardado real es en segundo plano (nube.js); si falla, nube.js avisa y reintenta
const cli=id=>S.clientes.find(c=>c.id==id)||{nombre:'(eliminado)'};
S.mig6=true;
