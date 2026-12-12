// Pruebas de reestructura, edición/borrado de préstamos, abono sin fecha, tope de comprobante, chk aislado y reportes.
// Ejecutar: node tests/reestructura.test.js   (desde la carpeta principal)
process.env.TZ = 'America/Mexico_City';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { crearMotor } = require('./cargar.js');
const RAIZ = path.join(__dirname, '..');
let ok = 0, mal = 0; const t = (n, f) => Promise.resolve().then(f).then(() => { ok++; console.log('  ok   ' + n) }, e => { mal++; console.log('  FALLA ' + n + '\n       ' + e.message) });
const sb = { from: () => new Proxy({}, { get: () => () => new Proxy({}, { get: (_, k) => k === 'then' ? undefined : () => Promise.resolve({ data: [], error: null }) }) }) };
const dia = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
const base = () => ({ fondo: 100000, banks: [], clientes: [{ id: 'c1', nombre: 'Ana', tel: '' }, { id: 'c2', nombre: 'Luis', tel: '' }], ancla: '2026-11-04', log: [], env: {},
  loans: [{ id: 'l1', cid: 'c1', monto: 2000, tasa: 7, fecha: dia(-40), pagos: [], tr: [{ f: dia(-40), m: 2000, t: 7 }] }] });
const doc = v => ({ querySelector: s => ({ value: v[s] || '', files: [] }), querySelectorAll: () => [], createElement: () => ({ style: {}, classList: {} }), body: { append() {} } });
function motor(estado) {
  const m = crearMotor(estado || base(), { raiz: RAIZ, sb });
  m.run("window._modal=null;modal=function(h){window._modal=h};window._al=null;window.alert=function(x){window._al=x};render=function(){};go=function(){}");
  m.document = doc({});
  return m;
}
(async () => {
  await t('la fecha ancla se escribe en un solo lugar (ANCLA)', () => {
    const hit = []; const rec = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); e.isDirectory() ? rec(p) : p.endsWith('.js') && fs.readFileSync(p, 'utf8').includes('2026-11-04') && hit.push(path.relative(RAIZ, p)) });
    rec(path.join(RAIZ, 'js')); assert.deepStrictEqual(hit, ['js/nucleo/utilidades.js']);
    const m = motor(); assert.strictEqual(m.run('S.ancla'), m.run('ANCLA'));
  });
  await t('no quedan restos: demoDel, claude.use ni delete j.sim en snap', () => {
    const todo = fs.readdirSync(path.join(RAIZ, 'js'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(RAIZ, 'js', f), 'utf8')).join('\n');
    assert.ok(!todo.includes('demoDel') && !todo.includes("claude.use") && !/const snap=[^\n]*delete j\.sim/.test(todo));
  });

  // ---- reestructura y edición
  const m1 = motor();
  m1.run("window._n=reest(S.loans[0],1000,7,iso(today()),'')");
  await t('reestructura: el anterior queda con rs0 y abono automático; el nuevo con prev y rs', () => {
    assert.ok(m1.run('S.loans[0].rs0') && m1.run("S.loans[0].pagos.some(p=>p.auto)") && m1.run('_n.prev') === 'l1' && m1.run('_n.rs') === 1);
  });
  await t('un préstamo reestructurado (rs, rs0 o varios tramos) no se edita', () => {
    assert.strictEqual(m1.run("lockL(S.loans[0])"), true); assert.strictEqual(m1.run("lockL(_n)"), true);
    assert.strictEqual(m1.run("lockL({tr:[{},{}]})"), true); assert.strictEqual(m1.run("lockL({monto:1000,tr:[{}]})"), false);
    m1.run("editL(_n.id)"); assert.ok(m1.run('window._modal').includes('no se edita') && !m1.run('window._modal').includes('id="em"'));
    const antes = m1.run('_n.monto'); m1.run("saveL(_n.id)"); assert.strictEqual(m1.run('_n.monto'), antes);
  });
  await t('un préstamo normal sí se edita (formulario con monto)', () => { const m = motor(); m.run("editL('l1')"); assert.ok(m.run('window._modal').includes('id="em"')) });
  await t('no se puede eliminar el abono automático de una reestructura', () => {
    m1.run("delP('l1',S.loans[0].pagos.find(p=>p.auto).id)"); assert.ok(m1.run('window._modal').includes('no se puede eliminar'));
  });

  // ---- eliminar enlazados
  await t('eliminar el préstamo NUEVO reabre el anterior (quita rs0 y el abono de liquidación) y queda en el historial', () => {
    const m = motor(); m.run("window._n=reest(S.loans[0],1000,7,iso(today()),'')");
    m.run("delL(_n.id)"); assert.ok(m.run('window._modal').includes('se vuelve a abrir'));
    m.run("doDelL(_n.id)");
    assert.strictEqual(m.run('S.loans.length'), 1); assert.strictEqual(m.run('S.loans[0].rs0'), undefined);
    assert.strictEqual(m.run('S.loans[0].pagos.length'), 0); assert.ok(m.run('st(S.loans[0]).debe') > 2000);
    assert.ok(m.run('S.log.some(e=>/Préstamo eliminado/.test(e.txt))'));
  });
  await t('eliminar el préstamo ANTERIOR deja al nuevo sin prev apuntando a la nada', () => {
    const m = motor(); m.run("window._n=reest(S.loans[0],1000,7,iso(today()),'')");
    m.run("doDelL('l1')"); assert.strictEqual(m.run('S.loans.length'), 1); assert.strictEqual(m.run('S.loans[0].prev'), undefined);
    assert.ok(m.run("S.loans[0].hist.some(h=>/anterior/.test(h.txt))"));
  });
  await t('un préstamo en medio de una cadena no se elimina', () => {
    const m = motor(); m.run("window._n=reest(S.loans[0],1000,7,iso(today()),'');window._n2=reest(_n,1000,7,iso(today()),'')");
    m.run("delL(_n.id)"); assert.ok(m.run('window._modal').includes('No se puede eliminar'));
    m.run("doDelL(_n.id)"); assert.strictEqual(m.run('S.loans.length'), 3);
  });

  // ---- historial global
  await t('el historial global anota el borrado de un abono y de un cliente', async () => {
    const m = motor(); m.run("S.loans[0].pagos.push({id:'p9',fecha:iso(today()),monto:300,img:null})");
    m.run("doDelP('l1','p9')"); assert.ok(m.run("S.log.some(e=>/Abono eliminado: .*300/.test(e.txt))"));
    // quitar un cliente ahora también lo desactiva en la lista compartida (exige internet): aquí, una nube simulada que sí lo encuentra
    m.sb = { auth: { getSession: async () => ({ data: { session: {} } }) }, from: () => ({ update: () => ({ eq: () => ({ select: () => Promise.resolve({ data: [{ id: 'u2' }], error: null }) }) }) }) };
    await m.run("doDelCli('c2')"); assert.ok(m.run("S.log.some(e=>/Cliente eliminado: Luis/.test(e.txt))")); assert.strictEqual(m.run('S.clientes.length'), 1);
  });

  // ---- abono sin fecha y tope de comprobante
  await t('abono() con fecha vacía avisa y no guarda', async () => {
    const m = motor(); m.document = doc({ '#pm': '500' });
    await m.run("abono('l1')"); assert.ok(String(m.run('window._al')).includes('fecha')); assert.strictEqual(m.run('S.loans[0].pagos.length'), 0);
  });
  await t('abono() con fecha válida guarda el abono', async () => {
    const m = motor(); const f = dia(0); m.document = doc({ '#pm': '500', '#pf': f });
    m.run('window._okCap=true'); await m.run("abono('l1')"); assert.strictEqual(m.run('S.loans[0].pagos.length'), 1); assert.strictEqual(m.run('S.loans[0].pagos[0].fecha'), f);
  });
  await t('comprobante: un PDF grande se rechaza con aviso claro; una imagen enorme también', async () => {
    const m = motor();
    m.run("window.FileReader=class{readAsDataURL(f){setTimeout(()=>{this.result=f.data;this.onload()})}};window.Image=class{set src(v){setTimeout(()=>this.onerror())}}");
    const r1 = await m.run("prep({type:'application/pdf',size:400000})"); assert.ok(r1.err && r1.err.includes('300 KB'));
    const r2 = await m.run("prep({type:'image/png',size:100,data:'x'.repeat(m.TOPE_IMG||450000)})".replace('m.TOPE_IMG||', ''));
    assert.ok(r2.err && r2.err.includes('pesa demasiado'));
    const r3 = await m.run("prep({type:'image/png',size:100,data:'data:image/png;base64,AAAA'})"); assert.strictEqual(r3.img, 'data:image/png;base64,AAAA');
  });
  await t('save() ya no promete un resultado que no tiene', () => { const m = motor(); assert.strictEqual(m.run('save()'), undefined) });

  // ---- chk aislado
  await t('chk: bloques de $1,000, sin tope por persona y dinero disponible', () => {
    const m = motor({ fondo: 100000, banks: [], clientes: [{ id: 'c1', nombre: 'Ana', tel: '' }], loans: [], ancla: '2026-11-04', log: [], env: {} });
    m.document = doc({});
    assert.ok(m.run("chk('c1',500)").includes('bloques de $1,000'));
    assert.strictEqual(m.run("chk('c1',6000)"), ''); assert.strictEqual(m.run("chk('c1',20000)"), '');
    assert.strictEqual(m.run("chk('c1',2000)"), '');
    const p = motor({ fondo: 1000, banks: [], clientes: [{ id: 'c1', nombre: 'Ana', tel: '' }], loans: [], ancla: '2026-11-04', log: [], env: {} }); p.document = m.document;
    assert.ok(p.run("chk('c1',2000)").includes('dinero disponible'));
  });
  await t('chk con préstamo vigente (reestructura): lo debido + lo nuevo en bloques de $1,000', () => {
    const m = motor(); m.document = doc({});
    const deb = Math.round(m.run("liqRe(S.loans[0],iso(today())).total")), bien = (deb % 1000 === 0 ? 1000 : 1000 - deb % 1000);
    assert.strictEqual(m.run(`chk('c1',${bien})`), ''); assert.ok(m.run(`chk('c1',${bien + 1})`).includes('bloques de $1,000'));
    assert.strictEqual(m.run(`chk('c1',${bien + 5000})`), '');
  });

  // ---- reestructura con paquetes completos de 2 catorcenas y aviso al dejar el capital en $0
  const est3 = () => ({ fondo: 100000, banks: [], clientes: [{ id: 'c1', nombre: 'Ana', tel: '' }], ancla: '2026-11-04', log: [], env: {},
    loans: [{ id: 'l1', cid: 'c1', monto: 3000, tasa: 7, fecha: '2026-11-04', pagos: [], tr: [{ f: '2026-11-04', m: 3000, t: 7 }] }] });
  const motor3 = () => { const m = motor(est3()); m.run("setHoy('2026-11-18')"); return m };
  await t('reestructura: el abono automático completa el paquete de 2 catorcenas (ix) y el anterior queda en $0', () => {
    const m = motor3(); m.run("window._n=reest(S.loans[0],790,7,'2026-11-18','')");
    assert.strictEqual(m.run('S.loans[0].pagos[0].monto'), 3210); assert.strictEqual(m.run('S.loans[0].pagos[0].ix'), 105); assert.strictEqual(m.run('S.loans[0].pagos[0].auto'), 1);
    assert.strictEqual(m.run("st(S.loans[0],P('2026-11-18')).debe"), 0); assert.strictEqual(m.run('_n.monto'), 4000);
    assert.ok(/se pagó \$3,210\.00 .*\$105\.00 para completar el paquete de 2 catorcenas/.test(m.run('S.loans[0].hist[0].txt')));
  });
  await t('reestructura: lo que debe (con el paquete) más lo nuevo debe quedar en bloques de $1,000', () => {
    const m = motor3(); m.document = doc({});
    assert.strictEqual(m.run("chk('c1',790)"), ''); assert.ok(m.run("chk('c1',1000)").includes('bloques de $1,000')); assert.strictEqual(m.run("chk('c1',1790)"), '');
  });
  await t('reestructura: la ventana muestra el total con el interés para completar el paquete', () => {
    const m = motor3(); m.run("reL('l1')"); const h = m.run('window._modal');
    assert.ok(h.includes('A esa fecha debe: capital $3,000.00 + interés $105.00 + $105.00 de interés para completar el paquete de 2 catorcenas = $3,210.00.'));
    assert.ok(h.includes('paquetes completos de 2 catorcenas') && h.includes('Este préstamo se liquida con lo que debe a la fecha indicada y se crea uno nuevo'));
  });
  await t('abono manual que deja el capital en $0: avisa (no bloquea) y sugiere «Liquidar préstamo»', async () => {
    const m = motor3(); m.document = doc({ '#pm': '3105', '#pf': '2026-11-18' });
    m.run('window._av=null;window._avok=null;avisoAbono=function(t,ok){window._av=t;window._avok=ok}');
    await m.run("abono('l1')");
    assert.strictEqual(m.run('S.loans[0].pagos.length'), 0); const a = m.run('window._av');
    assert.ok(a.includes('Liquidar préstamo') && a.includes('$105.00') && a.includes('$3,210.00'));
    m.run('window._avok()'); await new Promise(r => setTimeout(r, 50)); assert.strictEqual(m.run('S.loans[0].pagos.length'), 1); assert.strictEqual(m.run('S.loans[0].pagos[0].monto'), 3105);
  });
  await t('abono manual que NO deja el capital en $0: sin aviso y se guarda', async () => {
    const m = motor3(); m.document = doc({ '#pm': '605', '#pf': '2026-11-18' });
    m.run('window._av=null;avisoAbono=function(t){window._av=t}');
    await m.run("abono('l1')"); assert.strictEqual(m.run('window._av'), null); assert.strictEqual(m.run('S.loans[0].pagos.length'), 1);
  });

  // ---- reportes
  await t('reportes: lrep, abRows, invRows y wrap se generan sin error y traen los datos', () => {
    const m = motor(); m.run("window._n=reest(S.loans[0],1000,7,iso(today()),'');S.loans[0].pagos.push({id:'x',fecha:iso(today()),monto:100,img:null})");
    const h = m.run('lrep(S.loans[1])'); assert.ok(h.includes('Ana') && h.includes('Capital pendiente'));
    assert.ok(Array.isArray(m.run('abRows(S.loans[0])')) && m.run('abRows(S.loans[0])').length >= 1);
    const R = m.run('invRows()'); assert.strictEqual(R.rows.length, 2); assert.ok(R.td > 0);
    assert.ok(m.run("wrap('Prueba','<p>x</p>')").includes('<h1>Prueba</h1>'));
    assert.ok(m.run("h2t(lrep(S.loans[1]))").includes('Ana'));
  });
  console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
})();
