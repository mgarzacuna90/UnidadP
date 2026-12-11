// Carga los archivos de js/ (en el orden de index.html, sin modificarlos) en un contexto de Node con un DOM falso,
// para probar el motor de intereses (cats, fst, ia, st, atr, proj...).
const vm = require('vm'), fs = require('fs'), path = require('path');

function elemento() {
  const f = function () {};
  const el = new Proxy(f, {
    get: (t, k) => k === 'value' ? '' : k === Symbol.toPrimitive ? () => '' : k === 'style' || k === 'classList' || k === 'dataset' ? elemento() : elemento(),
    set: () => true, apply: () => elemento(), construct: () => elemento(),
  });
  return el;
}

function crearMotor(estado, opciones) {
  opciones = opciones || {};
  const ctx = vm.createContext({});
  const g = ctx;
  g.window = g; g.self = g; g.globalThis = g;
  g.document = elemento(); g.navigator = elemento(); g.location = elemento();
  g.history = { pushState() {}, replaceState() {}, back() {} };
  g.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  g.setTimeout = setTimeout; g.clearTimeout = clearTimeout; g.setInterval = () => 0;
  g.console = console; g.Date = Date; g.Math = Math; g.JSON = JSON;
  g.addEventListener = () => {}; g.scrollTo = () => {};
  g.Blob = Blob; g.atob = atob; // para probar la subida de comprobantes
  g.toast = () => {};
  const canal = { on(ev, cfg, fn) { g.__rt = fn; return canal; }, subscribe() { return canal; } };
  g.sb = opciones.sb || { channel: () => canal, from: () => elemento(), auth: elemento() };
  if (opciones.sb) { g.sb.channel = () => canal; g.sb.auth = g.sb.auth || elemento(); }
  g.__INIT = estado || { fondo: 100000, banks: [], clientes: [], loans: [], ancla: '2026-11-04', log: [], env: {} };
  g.__VER = 1;
  const raiz = opciones.raiz || process.env.RAIZ || path.join(__dirname, '..');
  const lista = JSON.parse(/const _parts=(\[[^\]]*\])/.exec(fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').replace(/'/g, '"'))[1]);
  // Reloj de pruebas: today() puede fijarse con setHoy('YYYY-MM-DD') (solo en pruebas; el código real no cambia).
  const HOY0 = "const today=()=>{const d=new Date();d.setHours(12,0,0,0);return d};", HOY1 = "let __h=null;const setHoy=v=>{__h=v};const today=()=>{if(__h)return P(__h);const d=new Date();d.setHours(12,0,0,0);return d};";
  for (const a of lista) {
    try { vm.runInContext(fs.readFileSync(path.join(raiz, a), 'utf8').replace(HOY0, HOY1), ctx, { filename: a }); }
    catch (e) { console.error('Aviso al cargar ' + a + ': ' + e.message); }
  }
  // Ejecuta código dentro del contexto (para leer let/const como S)
  ctx.run = c => vm.runInContext(c, ctx);
  return ctx;
}
module.exports = { crearMotor };
