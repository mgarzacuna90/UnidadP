// Pruebas del modo socio (solo lectura). Ejecutar: node tests/socio.test.js   (desde la carpeta principal)
process.env.TZ = 'America/Mexico_City';
const assert = require('assert'), path = require('path');
const { crearMotor } = require('./cargar.js');
// Mismo recorte que hace reducir_para_socio() en 0004_acceso_socio.sql (el SQL en sí NO se probó: no hay Postgres aquí)
const reducir = j => ({ fondo: j.fondo, ancla: j.ancla, clientes: j.clientes.map(c => ({ id: c.id, nombre: c.nombre })),
  loans: j.loans.map(l => { const o = { id: l.id, cid: l.cid, monto: l.monto, tasa: l.tasa, fecha: l.fecha, pagos: (l.pagos || []).map(p => { const q = { id: p.id, fecha: p.fecha, monto: p.monto }; if (p.ix != null) q.ix = p.ix; return q }) };
    ['tr', 'rs', 'rs0'].forEach(k => { if (l[k] != null) o[k] = l[k] }); if ((l.mx || []).length) o.mx = l.mx.map(m => ({ h: m.h })); return o }) });
const full = { fondo: 20000, banks: [{ id: 'b', banco: 'X', titular: 'Y', cuenta: '123' }], clientes: [{ id: 'c1', nombre: 'Ana', tel: '5512345678' }, { id: 'c2', nombre: 'Luis', tel: '5500000000' }], ancla: '2026-11-04', log: [{ t: 1, u: 'a@b', txt: 'x' }], env: {},
  loans: [
    { id: 'l3', cid: 'c1', monto: 1000, tasa: 7, fecha: '2026-11-04', pagos: [{ id: 'p3', fecha: '2026-11-18', monto: 1070, liq: 1, ix: 35, img: 'data:image/png;base64,BBBB' }], tr: [{ f: '2026-11-04', m: 1000, t: 7 }] },
    { id: 'l1', cid: 'c1', monto: 3000, tasa: 7, fecha: '2026-11-04', pagos: [{ id: 'p1', fecha: '2026-11-18', monto: 105, img: 'data:image/png;base64,AAAA' }], tr: [{ f: '2026-11-04', m: 3000, t: 7 }], hist: [{ f: '2026-11-04', txt: 'secreto' }] },
    { id: 'l2', cid: 'c2', monto: 1000, tasa: 7, fecha: '2026-11-04', pagos: [{ id: 'p2', fecha: '2026-11-10', monto: 1035 }], tr: [{ f: '2026-11-04', m: 1000, t: 7 }], mx: [{ h: '2026-11-19', f: '2026-11-19', nota: 'n', u: 'a@b' }] }] };
const red = reducir(full), txt = JSON.stringify(red);
let ok = 0, mal = 0; const t = (n, f) => Promise.resolve().then(f).then(() => { ok++; console.log('  ok   ' + n) }, e => { mal++; console.log('  FALLA ' + n + ': ' + e.message) });
const llamadas = []; const sb = { from: () => new Proxy({}, { get: (_, k) => (...a) => { llamadas.push(k); return new Proxy({}, { get: (_, k2) => k2 === 'then' ? undefined : (...b) => { llamadas.push(k2); return Promise.resolve({ data: [], error: null }) } }) } }) };
(async () => {
  const mf = crearMotor(JSON.parse(JSON.stringify(full)), { raiz: require('path').join(__dirname, '..') });
  const ms = crearMotor(JSON.parse(txt), { raiz: require('path').join(__dirname, '..'), sb }); ms.__SOCIO = true;
  await t('el JSON reducido no trae teléfonos, bancos, comprobantes, historial ni correos', () => { for (const x of ['5512345678', 'banks', 'data:image', 'secreto', 'a@b', '"log"', '"tel"', '"img"']) assert.ok(!txt.includes(x), x) });
  await t('liquidación: el socio recibe ix (interés de liquidación) y su préstamo sale liquidado igual que el del dueño', () => { assert.ok(txt.includes('"ix":35')); assert.strictEqual(ms.run("st(S.loans.find(l=>l.id=='l3')).debe"), 0); assert.strictEqual(ms.run("st(S.loans.find(l=>l.id=='l3')).ip"), 70) });
  await t('resumen del socio = el del dueño (disponible, prestado, cobrados)', () => { const a = mf.run('tot()'), b = ms.run('tot()'); assert.deepStrictEqual([b.disp, b.pr, b.ip], [a.disp, a.pr, a.ip]) });
  await t('Inicio del socio: solo resumen, sin cobros, abonos, crear préstamo ni proyección', () => { const h = ms.run('home()'); assert.ok(h.includes('Dinero disponible') && h.includes('Intereses cobrados') && h.includes('Salir') && h.includes('socioSalir()')); for (const x of ['Mensajes de cobro', 'Cargar abono', 'Crear préstamo', 'Proyección']) assert.ok(!h.includes(x), x) });
  await t('lista de préstamos del socio: sin botón de crear y sin enlaces a detalle; muestra nombres', () => { const h = ms.run('loans()') + ms.run('liqV()'); assert.ok((h.match(/socioSalir\(\)/g) || []).length === 2 && !h.includes('Crear préstamo') && !h.includes("go('loan:l1')") && !h.includes("go('loan:l2')") && !h.includes('cursor:pointer')); assert.ok(h.includes('Ana') || h.includes('Luis')) });
  await t('lista vigentes + liquidados del socio coincide con la del dueño (misma deuda)', () => { const a = mf.run('S.loans.map(l=>st(l).debe)').join(), b = ms.run('S.loans.map(l=>st(l).debe)').join(); assert.strictEqual(a, b) });
  await t('el socio no puede ir a configuración, nuevo ni detalle', () => { for (const v of ['cfg', 'new', 'cli', 'bank', 'fondo', 'cob', 'loan:l1', 'loan:ab:l1']) { ms.run("go('" + v + "')"); assert.ok(['home', 'loans', 'loan:liq'].includes(ms.run('V')), v + ' → ' + ms.run('V')) } ms.run("go('loan:liq')"); assert.strictEqual(ms.run('V'), 'loan:liq') });
  await t('el dueño sigue entrando a todo', () => { mf.run("go('cfg')"); assert.strictEqual(mf.run('V'), 'cfg'); mf.run("go('new')"); assert.strictEqual(mf.run('V'), 'new'); assert.ok(mf.run('home()').includes('Mensajes de cobro') && !mf.run('home()').includes('socioSalir') && !mf.run('loans()').includes('socioSalir')); assert.ok(mf.run('loans()').includes('Crear préstamo')) });
  await t('el socio no guarda nada en Supabase aunque se llame save()', async () => { llamadas.length = 0; ms.run('S.fondo=1;save()'); await new Promise(r => setTimeout(r, 1000)); assert.ok(!llamadas.includes('update') && !llamadas.includes('insert') && !llamadas.includes('upsert'), llamadas.join()) });
  console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
})();
