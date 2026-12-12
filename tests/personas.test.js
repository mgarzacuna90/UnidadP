// Pruebas de la lista compartida de personas (tabla "personas"): sincronizar, alta, edición y baja de clientes.
// Usa una nube simulada en memoria (no toca Supabase). Ejecutar: node tests/personas.test.js   (desde la carpeta principal)
process.env.TZ = 'America/Mexico_City';
const assert = require('assert'), path = require('path');
const { crearMotor } = require('./cargar.js');
const RAIZ = path.join(__dirname, '..');
let ok = 0, mal = 0; const pend = [];
const t = (n, f) => pend.push(Promise.resolve().then(f).then(() => { ok++; console.log('  ok   ' + n) }, e => { mal++; console.log('  FALLA ' + n + '\n       ' + e.message) }));

function nubeFalsa(personas, prestamosJson) {
  const tablas = { personas, prestamos_datos: [{ id: 1, json: prestamosJson, version: 1 }] }, log = []; let lecturas = 0;
  const q = tabla => { let op = 'select', filtros = [], payload = null, uno = false;
    const b = { select() { return b }, insert(o) { op = 'insert'; payload = o; return b }, update(o) { op = 'update'; payload = o; return b },
      eq(c, v) { filtros.push(r => r[c] === v); return b }, single() { uno = true; return b }, maybeSingle() { uno = true; return b }, order() { return b }, range() { return b },
      then(res, rej) { run().then(res, rej) } };
    async function run() { const filas = tablas[tabla] || [], f = r => filtros.every(g => g(r));
      if (op === 'insert') { const n = { id: 'uuid-' + (filas.length + 1), activo: true, ...payload }; filas.push(n); log.push(['insert', tabla, payload]); return { data: uno ? n : [n], error: null } }
      if (op === 'update') { const x = filas.filter(f); x.forEach(r => Object.assign(r, payload)); log.push(['update', tabla, payload]); return { data: x.map(r => ({ ...r })), error: null } }
      if (tabla === 'personas') lecturas++;
      const x = filas.filter(f).map(r => ({ ...r })); return { data: uno ? (x[0] || null) : x, error: uno && !x[0] ? { message: 'no rows' } : null } }
    return b };
  return { from: q, auth: { getSession: async () => ({ data: { session: { user: {} } } }) }, tablas, log, get lecturas() { return lecturas } };
}
const estado = () => ({ fondo: 100000, banks: [], ancla: '2026-11-04', log: [], env: {},
  clientes: [{ id: 'c1', nombre: 'Ana', tel: '(641) 000-0001' }, { id: 'c2', nombre: 'Luis', tel: '6410000002' }, { id: 'c3', nombre: 'Marta', tel: '' }],
  loans: [{ id: 'l1', cid: 'c1', monto: 2000, tasa: 7, fecha: '2026-11-04', pagos: [], tr: [{ f: '2026-11-04', m: 2000, t: 7 }] }] });
const filasP = () => [
  { id: 'u1', nombre: 'Ana María', telefono: '6410000001', activo: true, id_prestamos: 'c1' },
  { id: 'u2', nombre: 'Luis', telefono: '6410000002', activo: true, id_prestamos: 'c2' },
  { id: 'u3', nombre: 'Marta', telefono: '', activo: true, id_prestamos: 'c3' },
  { id: 'u4', nombre: 'Daniel Nuevo', telefono: '6410000004', activo: true, id_prestamos: null }];
const doc = v => ({ querySelector: s => ({ value: v[s] || '', files: [] }), querySelectorAll: () => [], getElementById: () => null, createElement: () => ({ style: {}, classList: {} }), body: { append() {}, appendChild() {} } });
async function motor(personas, opts) {
  const e = estado(), nube = nubeFalsa(personas, JSON.parse(JSON.stringify(e)));
  const m = crearMotor(e, { raiz: RAIZ, sb: nube }); m.nube = nube;
  await new Promise(r => setTimeout(r, 30)); // deja terminar la sincronización inicial que corre al arrancar
  m.run("clearTimeout(_tm);window._al=[];window._saves=0;window.toast=function(x){window._al.push(x)};render=function(){};modal=function(h){window._modal=h};cloudSave=function(){window._saves++}");
  m.document = doc({}); return m;
}
const clientes = m => JSON.parse(m.run('JSON.stringify(S.clientes)'));

t('sync: actualiza nombres y teléfonos que cambiaron, enlaza el pid, agrega a quien venga de otra app y respeta el formato de un teléfono que es el mismo', async () => {
  const f = filasP(); f[1].telefono = '6410000099'; const m = await motor(f); const c = clientes(m);
  assert.deepStrictEqual(c.map(x => [x.nombre, x.pid]), [['Ana María', 'u1'], ['Daniel Nuevo', 'u4'], ['Luis', 'u2'], ['Marta', 'u3']]);
  assert.strictEqual(c.find(x => x.id === 'c1').tel, '(641) 000-0001', 'mismo número con otro formato: no se toca');
  assert.strictEqual(c.find(x => x.id === 'c2').tel, '6410000099', 'número distinto: se actualiza') });
t('sync: sin cambios no guarda nada', async () => {
  const m = await motor(filasP()); m.run('window._saves=0'); assert.strictEqual(await m.run('syncPersonas()'), false); assert.strictEqual(m.run('window._saves'), 0) });
t('sync: persona desactivada se quita si no tiene préstamos; si los tiene, el cliente se conserva', async () => {
  const f = filasP(); f[0].activo = false; f[1].activo = false; const m = await motor(f); const ids = clientes(m).map(x => x.id);
  assert.ok(ids.includes('c1'), 'Ana tiene préstamo: se conserva'); assert.ok(!ids.includes('c2'), 'Luis no tiene préstamos: se quita'); assert.strictEqual(m.run('S.loans.length'), 1) });
t('sync: si la lista compartida viene vacía o con error, el cliente se queda con su copia', async () => {
  const m = await motor([]); assert.strictEqual(m.run('S.clientes.length'), 3);
  const nube = nubeFalsa([], {}), f0 = nube.from; nube.from = tb => tb === 'personas' ? { select: () => Promise.resolve({ data: null, error: { message: 'sin permiso' } }) } : f0(tb);
  const m2 = crearMotor(estado(), { raiz: RAIZ, sb: nube }); await new Promise(r => setTimeout(r, 30)); assert.strictEqual(m2.run('S.clientes.length'), 3) });
t('sync: la cuenta del socio no lee ni cambia nada', async () => {
  const nube = nubeFalsa(filasP(), {}); const e = estado(); const m = crearMotor(e, { raiz: RAIZ, sb: nube });
  await new Promise(r => setTimeout(r, 30)); m.run('window.__SOCIO=true'); const antes = nube.lecturas; assert.strictEqual(await m.run('syncPersonas()'), false); assert.strictEqual(nube.lecturas, antes) });
t('sync al integrar cambios de otro usuario: también trae los cambios de la lista compartida', async () => {
  const m = await motor(filasP()); m.nube.tablas.personas[2].nombre = 'Marta Elena'; m.nube.tablas.prestamos_datos[0].version = 5;
  await m.run("integrar()"); assert.strictEqual(clientes(m).find(x => x.id === 'c3').nombre, 'Marta Elena') });

t('addCli: crea la persona compartida con el id local y guarda el cliente con su pid y el teléfono de 10 dígitos', async () => {
  const m = await motor(filasP()); m.document = doc({ '#cn': 'Zeta Nueva', '#ct': '+52 (641) 999-9999' }); await m.run('addCli()');
  const n = clientes(m).find(x => x.nombre === 'Zeta Nueva'); assert.ok(n && n.pid && n.tel === '6419999999');
  const ins = m.nube.log.filter(l => l[0] === 'insert' && l[1] === 'personas').pop()[2]; assert.deepStrictEqual(JSON.parse(JSON.stringify(ins)), { nombre: 'Zeta Nueva', telefono: '6419999999', id_prestamos: n.id });
  assert.ok(m.run('window._saves') >= 1) });
t('addCli: con teléfono repetido en la lista compartida, avisa y no agrega', async () => {
  const m = await motor(filasP()); const antes = m.nube.log.length; m.document = doc({ '#cn': 'Otra', '#ct': '6410000004' }); await m.run('addCli()');
  assert.strictEqual(m.run('S.clientes.length'), 4); assert.strictEqual(m.nube.log.length, antes); assert.ok(m.run('window._al').some(a => a.includes('Ya existe una persona con ese teléfono'))) });
t('addCli: teléfono con otra cantidad de dígitos no se acepta', async () => {
  const m = await motor(filasP()); const antes = m.nube.log.length; m.document = doc({ '#cn': 'Otra', '#ct': '123' }); await m.run('addCli()');
  assert.strictEqual(m.nube.log.length, antes); assert.ok(m.run('window._al').some(a => a.includes('10 dígitos'))) });
t('addCli, saveCli y doDelCli: sin internet no cambian nada y avisan', async () => {
  const m = await motor(filasP()); m.navigator = { onLine: false }; const antes = m.nube.log.length, n = m.run('S.clientes.length');
  m.document = doc({ '#cn': 'X', '#ct': '6411111111' }); await m.run('addCli()');
  m.document = doc({ '#en2': 'Cambiado', '#et2': '6410000002' }); await m.run("saveCli('c2')");
  await m.run("doDelCli('c3')"); assert.strictEqual(m.nube.log.length, antes); assert.strictEqual(m.run('S.clientes.length'), n); assert.strictEqual(clientes(m).find(x => x.id === 'c2').nombre, 'Luis');
  assert.ok(m.run('window._al').filter(a => a.includes('necesitas conexión a internet')).length >= 3) });
t('saveCli: actualiza la persona compartida y el cliente', async () => {
  const m = await motor(filasP()); m.document = doc({ '#en2': 'Luis Alberto', '#et2': '6410000022' }); await m.run("saveCli('c2')");
  assert.deepStrictEqual([m.nube.tablas.personas[1].nombre, m.nube.tablas.personas[1].telefono], ['Luis Alberto', '6410000022']);
  const c = clientes(m).find(x => x.id === 'c2'); assert.deepStrictEqual([c.nombre, c.tel], ['Luis Alberto', '6410000022']) });
t('saveCli: con el teléfono de otra persona, avisa y no cambia nada', async () => {
  const m = await motor(filasP()); const antes = m.nube.log.length; m.document = doc({ '#en2': 'Luis', '#et2': '6410000004' }); await m.run("saveCli('c2')");
  assert.strictEqual(m.nube.log.length, antes); assert.strictEqual(clientes(m).find(x => x.id === 'c2').tel, '6410000002') });
t('doDelCli: desactiva a la persona (no la borra), quita al cliente y anota el historial; los préstamos se conservan', async () => {
  const m = await motor(filasP()); await m.run("doDelCli('c3')");
  assert.strictEqual(m.nube.tablas.personas[2].activo, false); assert.strictEqual(m.nube.tablas.personas.length, 4);
  assert.ok(!clientes(m).some(x => x.id === 'c3')); assert.ok(m.run("S.log.some(e=>/Cliente eliminado: Marta/.test(e.txt))")); assert.strictEqual(m.run('S.loans.length'), 1) });
t('telNorm: quita +52 y símbolos, acepta vacío y rechaza longitudes raras', async () => {
  const m = await motor(filasP()); assert.strictEqual(m.run("telNorm('+52 (641) 123-4567')"), '6411234567'); assert.strictEqual(m.run("telNorm('')"), ''); assert.strictEqual(m.run("telNorm('12345')"), null) });
t('estructura: personas_nube.js se carga antes que los clientes y la pantalla de clientes lo usa', async () => {
  const fs = require('fs'), idx = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'); assert.ok(idx.indexOf('js/nucleo/personas_nube.js') > idx.indexOf('js/nucleo/nube.js') && idx.indexOf('js/nucleo/personas_nube.js') < idx.indexOf('js/vistas/clientes.js'));
  const cl = fs.readFileSync(path.join(RAIZ, 'js/vistas/clientes.js'), 'utf8'); assert.ok(/personaAlta/.test(cl) && /personaEditar/.test(cl) && /personaQuitar/.test(cl)) });
Promise.all(pend).then(() => { console.log(`\n${ok} ok, ${mal} fallas`); setTimeout(() => process.exit(mal ? 1 : 0), 900) });
