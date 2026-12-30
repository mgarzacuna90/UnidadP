// Pruebas de «Quitar de la lista»: el dinero se conserva. Ejecutar: node tests/quitar.test.js
process.env.TZ = 'America/Mexico_City';
const assert = require('assert'), path = require('path');
const { crearMotor } = require('./cargar.js');
const RAIZ = path.join(__dirname, '..');
const motor = pagos => {
  const m = crearMotor({ fondo: 10000, banks: [], clientes: [{ id: 'c1', nombre: 'Ana', tel: '' }], ancla: '2026-11-04', log: [], env: {},
    loans: [{ id: 'l1', cid: 'c1', monto: 3000, tasa: 7, fecha: '2026-11-04', pagos, tr: [{ f: '2026-11-04', m: 3000, t: 7 }] }] }, { raiz: RAIZ });
  m.run("modal=function(h){window._modal=h};render=function(){};go=function(){}");
  return m;
};
let ok = 0; const t = (n, f) => { f(); ok++; console.log('  ok   ' + n) };
t('conservar abonos: regresa solo el capital pendiente y se mantiene el interés cobrado', () => {
  const m = motor([{ id: 'a', fecha: '2026-11-18', monto: 605 }]), a = m.run('tot()');
  m.run("quitL('l1')"); const b = m.run('tot()');
  assert.strictEqual(a.pr, 2500); assert.strictEqual(b.disp, a.disp + 2500); assert.strictEqual(b.disp, 10105); assert.strictEqual(b.ip, a.ip); assert.strictEqual(b.pr, 0);
  assert.strictEqual(m.run('S.loans.length'), 0); assert.strictEqual(m.run('S.arch[0].pagos.length'), 1);
});
t('«fue un error» sigue borrando todo', () => {
  const m = motor([]); m.run("doDelL('l1')"); assert.strictEqual(m.run('tot().disp'), 10000); assert.strictEqual(m.run('(S.arch||[]).length'), 0);
});
t('deshacer una reestructura cuyo préstamo anterior se quitó: el anterior regresa y el disponible cuadra', () => {
  const m = motor([]), a = m.run('tot().disp');
  m.run("window._n=reest(S.loans[0],1000,7,iso(today()),'');quitL('l1');doDelL(_n.id)");
  assert.strictEqual(m.run('S.loans.length'), 1); assert.strictEqual(m.run('S.arch.length'), 0); assert.strictEqual(m.run('tot().disp'), a);
});
console.log('\n' + ok + ' ok, 0 fallas');
