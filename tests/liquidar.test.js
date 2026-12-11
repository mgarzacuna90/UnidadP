// Pruebas de la liquidación (interés en paquetes completos de 2 catorcenas). Ejecutar: node tests/liquidar.test.js   (desde la carpeta principal)
process.env.TZ = 'America/Mexico_City';
const assert = require('assert');
const { fuente } = require('./ayuda.js');
const HOY0 = "const today=()=>{const d=new Date();d.setHours(12,0,0,0);return d};";
const lineas = fuente(); if (!lineas.includes(HOY0)) throw new Error('No se encontró today() en utilidades.js');
const S = { ancla: '2026-11-04', loans: [] };
const { st, liqCalc, liqRe, P } = new Function('S', lineas + '\nreturn{st,liqCalc,liqRe,P}')(S);
const L = (pagos = [], fecha = '2026-11-04', m = 3000) => ({ id: 'x', fecha, pagos, tr: [{ f: fecha, m, t: 7 }] });
let ok = 0, mal = 0; const t = (n, f) => { try { f(); ok++; console.log('  ok   ' + n) } catch (e) { mal++; console.log('  FALLA ' + n + ': ' + e.message) } };
const h = d => P(d);
// Préstamo de $3,000 desde 2026-11-04: catorcenas 11-18, 12-02, 12-16, 12-30; cada catorcena 3.5% = $105, paquete 7% = $210
t('al día 14 (1ª catorcena, sin pagar): interés pendiente 105 + 105 para completar = 7% ($210)', () => { const c = liqCalc(L(), h('2026-11-18')); assert.equal(c.k, 1); assert.equal(c.intP, 105); assert.equal(c.ix, 105); assert.equal(c.total, 3210) });
t('si ya pagó el 3.5% de la 1ª catorcena: debe otros 3.5% (105) para llegar al 7%', () => { const c = liqCalc(L([{ id: 'p', fecha: '2026-11-18', monto: 105 }]), h('2026-11-20')); assert.equal(c.intP, 0); assert.equal(c.ix, 105); assert.equal(c.total, 3105) });
t('antes de la 1ª catorcena (día 6): paquete completo 7% ($210), no proporcional', () => { const c = liqCalc(L(), h('2026-11-10')); assert.equal(c.k, 0); assert.equal(c.ix, 210); assert.equal(c.total, 3210) });
const AL = [{ id: 'a', fecha: '2026-11-18', monto: 105 }, { id: 'b', fecha: '2026-12-02', monto: 105 }]; // pagos al corriente de las 2 primeras catorcenas
t('en la 2ª catorcena (paquete completo) y al corriente: no se agrega nada', () => { const c = liqCalc(L(AL), h('2026-12-02')); assert.equal(c.k, 2); assert.equal(c.ix, 0); assert.equal(c.total, 3000) });
t('pasadas 2 catorcenas y en la tercera: se pide el 7% del segundo paquete (210)', () => { const c = liqCalc(L(AL), h('2026-12-05')); assert.equal(c.k, 2); assert.equal(c.ix, 210); assert.equal(c.total, 3000 + 210) });
t('3ª catorcena cumplida: falta 1 para completar el 2º paquete', () => { const c = liqCalc(L(AL.concat([{ id: 'c', fecha: '2026-12-16', monto: 105 }])), h('2026-12-16')); assert.equal(c.k, 3); assert.equal(c.falta, 1); assert.equal(c.ix, 105) });
t('4ª catorcena cumplida (2 paquetes): sin interés extra', () => { const c = liqCalc(L(), h('2026-12-30')); assert.equal(c.k, 4); assert.equal(c.ix, 0) });
t('registrar la liquidación (abono con liq e ix) deja el préstamo en cero y cuenta el interés', () => {
  const hoy = '2026-11-18', c = liqCalc(L(), h(hoy)), l = L([{ id: 'z', fecha: hoy, monto: c.total, liq: 1, ix: c.ix }]), s = st(l, h(hoy));
  assert.equal(s.debe, 0); assert.equal(s.capP, 0); assert.equal(s.ip, 210); assert.equal(s.al.z.c, 3000); assert.equal(s.al.z.i, 210) });
t('después de liquidar no se generan más intereses ni multas', () => { const l = L([{ id: 'z', fecha: '2026-11-18', monto: 3210, liq: 1, ix: 105 }]), s = st(l, h('2027-01-20')); assert.equal(s.debe, 0); assert.equal(s.mp, 0); assert.equal(s.acc, 210) });
t('con multa pendiente: se suma al total', () => { const c = liqCalc(L(), h('2026-11-19')); assert.equal(c.mp, 20); assert.equal(c.total, 3000 + 105 + 20 + 105) });
t('abono parcial a capital previo: el paquete se calcula sobre el capital pendiente', () => { const c = liqCalc(L([{ id: 'p', fecha: '2026-11-18', monto: 605 }]), h('2026-11-20')); assert.equal(c.capP, 2500); assert.equal(c.ix, 87) });
t('primer cargo 6 a 13 días (préstamo del 11-08, d=10): proporcional 75 + 105 = 180', () => { const c = liqCalc(L([], '2026-11-08'), h('2026-11-10')); assert.equal(c.ix, 180); assert.equal(c.total, 3180) });
t('primer cargo 1 a 5 días (préstamo del 11-16, d=2): 120 + 105 = 225', () => { const c = liqCalc(L([], '2026-11-16'), h('2026-11-20')); assert.equal(c.ix, 225); assert.equal(c.total, 3225) });
// liqRe: lo que debe un préstamo al reestructurarlo (igual que liquidar; sin paquete si la fecha es anterior al préstamo)
t('liqRe (reestructura) da lo mismo que liquidar: 3,000 al día 14 = 3,210 con 105 para completar el paquete', () => { const c = liqRe(L(), '2026-11-18'); assert.equal(c.ix, 105); assert.equal(c.total, 3210); assert.equal(c.total, liqCalc(L(), h('2026-11-18')).total) });
t('liqRe en la 2ª catorcena y al corriente: no agrega nada', () => { const c = liqRe(L(AL), '2026-12-02'); assert.equal(c.ix, 0); assert.equal(c.total, 3000) });
t('liqRe con fecha anterior al inicio del préstamo: no agrega paquete', () => { const c = liqRe(L([], '2026-12-01'), '2026-11-20'); assert.equal(c.ix, 0); assert.equal(c.total, 0) });
console.log('\n' + ok + ' ok, ' + mal + ' fallas'); process.exit(mal ? 1 : 0);
