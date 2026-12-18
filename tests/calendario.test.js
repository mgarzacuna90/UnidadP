// Pruebas de Configuración > Calendario: fechas de depósito propias (S.calExc) y aviso por año (S.calOk).
// Ejecutar: node tests/calendario.test.js   (desde la carpeta principal)
process.env.TZ = 'UTC';
const assert = require('assert'), path = require('path');
const { crearMotor } = require('./cargar.js');
let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log('  ok   ' + n) } catch (e) { mal++; console.log('  FALLA ' + n + '\n       ' + e.message) } };
function motor() {
  const est = { fondo: 100000, banks: [], clientes: [{ id: 'c1', nombre: 'Ana', tel: '' }], ancla: '2026-11-04', log: [], env: {},
    loans: [{ id: 'l1', cid: 'c1', monto: 2000, tasa: 7, fecha: '2026-11-04', pagos: [], tr: [{ f: '2026-11-04', m: 2000, t: 7 }] }] };
  const m = crearMotor(est); m.run("setHoy('2026-12-17')"); m.run("window.alert=(t)=>{window.__al=t};window.save=()=>{}"); return m;
}
const fechas = (m, desde, n) => Array.from(m.run(`cats(P('${desde}'),${n}).map(iso)`));
console.log('calendario configurable (S.calExc)');
t('sin excepciones propias las catorcenas de 2028 caen cada 14 días', () => {
  const m = motor(), a = fechas(m, '2027-12-20', 3); assert.deepStrictEqual(a, ['2027-12-29', '2028-01-12', '2028-01-26']); });
t('calSet adelanta un depósito de 2028 y cats() lo respeta; catNorm lo reconoce', () => {
  const m = motor(); m.run("calSet('2028-01-12','2028-01-11')");
  assert.strictEqual(JSON.stringify(fechas(m, '2027-12-20', 3)), JSON.stringify(['2027-12-29', '2028-01-11', '2028-01-26']));
  assert.strictEqual(m.run("catNorm('2028-01-11')"), '2028-01-12'); assert.strictEqual(m.run("catNorm('2028-01-26')"), null);
  assert.ok(m.run('S.log').some(x => /Calendario/.test(x.txt))); });
t('calSet a su fecha normal quita la excepción propia', () => {
  const m = motor(); m.run("calSet('2028-01-12','2028-01-11')"); m.run("calSet('2028-01-12','2028-01-12')");
  assert.strictEqual(m.run("Object.keys(S.calExc).length"), 0); assert.strictEqual(JSON.stringify(fechas(m, '2027-12-20', 3)), JSON.stringify(['2027-12-29', '2028-01-12', '2028-01-26'])); });
t('las excepciones del código siguen activas y una propia puede cancelarlas', () => {
  const m = motor(); assert.strictEqual(m.run("catNorm('2027-11-26')"), '2027-12-01');
  m.run("calSet('2027-12-01','2027-12-01')"); assert.strictEqual(m.run("catNorm('2027-11-26')"), null);
  assert.ok(fechas(m, '2027-11-20', 2).includes('2027-12-01')); });
t('calSet rechaza fechas a más de una semana, y catorcenas que ya pasaron', () => {
  const m = motor(); m.run("calSet('2028-01-12','2028-02-20')"); assert.ok(/menos de una semana/.test(m.run('window.__al')));
  assert.ok(!m.run('S.calExc')); m.run('window.__al=null'); m.run("calSet('2026-12-02','2026-12-01')"); assert.ok(/ya pasó/.test(m.run('window.__al'))); assert.ok(!m.run('S.calExc')); });
t('pantalla: lista las catorcenas del año, el aviso depende de calOk y hay botón en Configuración', () => {
  const m = motor(); m.run('CALY=2028'); const h = m.run('calCfgV()');
  assert.strictEqual((h.match(/onchange="calSet\(/g) || []).length, 26); assert.ok(/Ya confirmé el calendario oficial de 2028/.test(h));
  m.run('CALM="2028-03-01"'); assert.ok(/Calendario no confirmado/.test(m.run('calV()')));
  m.run('calOkSet(2028,true)'); assert.ok(!/Calendario no confirmado/.test(m.run('calV()')));
  assert.ok(/onclick="go\('calcfg'\)">Calendario<\/button>/.test(m.run('cfg()'))); });
console.log('\n' + ok + ' ok, ' + mal + ' fallas'); process.exit(mal ? 1 : 0);
