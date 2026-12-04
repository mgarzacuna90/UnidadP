// Pruebas del primer cargo (decisión 2026-12-04). Ejecutar: node primer_cargo.test.js   (desde la carpeta de los .js)
process.env.TZ = 'America/Mexico_City';
const assert = require('assert'), fs = require('fs');
const a1 = fs.readFileSync('app1.js', 'utf8').split('\n'), a4 = fs.readFileSync('app4.js', 'utf8');
const lineas = a1.filter(l => /^(const iso=|const P=|function cats\(|function fst\(|const TASA=|const MULTA=|const CAT_EXC=|const TR=)/.test(l)).join('\n');
const motor = a4.slice(a4.indexOf('function c10('), a4.indexOf('function futD('));
const S = { ancla: '2026-11-04', loans: [], sim: null };
const { st, P } = new Function('S', lineas + '\n' + motor + '\nreturn{st,P}')(S);
const L = (fecha, pagos = [], m = 3000) => ({ id: 'x', fecha, pagos, tr: [{ f: fecha, m, t: 7 }] });
const ints = (fecha, hasta) => st(L(fecha), P(hasta)).L.map(x => x.I);
let ok = 0, mal = 0; const t = (n, f) => { try { f(); ok++; console.log('  ok   ' + n) } catch (e) { mal++; console.log('  FALLA ' + n + ': ' + e.message) } };
// catorcenas: 11-18, 12-02, 12-16, 12-30
t('d=3: 1ª sin cobro, 2ª = 105+22.5 → 127, 3ª y 4ª normales (105)', () => assert.deepEqual(ints('2026-11-15', '2026-12-30'), [0, 127, 105, 105]));
t('d=1: 2ª = 105 × 15/14 = 112.5 → 112', () => assert.deepEqual(ints('2026-11-17', '2026-12-16'), [0, 112, 105]));
t('d=5: 2ª = 105 × 19/14 = 142.5 → 142', () => assert.deepEqual(ints('2026-11-13', '2026-12-16'), [0, 142, 105]));
t('d=6 sin cambio: 1ª proporcional 105 × 6/14 = 45, luego normal', () => assert.deepEqual(ints('2026-11-12', '2026-12-16'), [45, 105, 105]));
t('d=7 sin cambio: 1ª = 52 (ej. del 2026-12-02)', () => assert.deepEqual(ints('2026-11-11', '2026-12-02'), [52, 105]));
t('d=14 sin cambio: 1ª completa', () => assert.deepEqual(ints('2026-11-04', '2026-12-02'), [105, 105]));
t('antes de la 2ª catorcena no hay interés ni multa', () => { const s = st(L('2026-11-15'), P('2026-12-01')); assert.equal(s.acc, 0); assert.equal(s.mp, 0); assert.equal(s.debe, 3000) });
t('multa: empieza el día siguiente a la 2ª catorcena si el interés de 127 queda sin pagar', () => { const s = st(L('2026-11-15'), P('2026-12-03')); assert.equal(s.intP, 127); assert.equal(s.mp, 20) });
t('pagar 127 el día de la 2ª catorcena: sin multa y la 3ª cobra normal', () => { const s = st(L('2026-11-15', [{ id: 'p', fecha: '2026-12-02', monto: 127 }]), P('2026-12-16')); assert.equal(s.mp, 0); assert.equal(s.intP, 105) });
t('capital pendiente base $500: 2ª catorcena con $2,000, d=3 → 70 × 17/14 = 85', () => assert.deepEqual(st(L('2026-11-15', [], 2000), P('2026-12-02')).L.map(x => x.I), [0, 85]));
console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
