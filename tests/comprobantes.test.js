// Pruebas de comprobantes en Supabase Storage: subir, ver, borrar, PDF y reglas de la migración 0007.
// Ejecutar: node tests/comprobantes.test.js   (desde la carpeta principal). Usa un Storage falso: no toca Supabase.
process.env.TZ = 'UTC';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { crearMotor } = require('./cargar.js');
const RAIZ = path.join(__dirname, '..');
let ok = 0, mal = 0; const t = (n, f) => Promise.resolve().then(f).then(() => { ok++; console.log('  ok   ' + n) }, e => { mal++; console.log('  FALLA ' + n + '\n       ' + e.message) });
const JPG = 'data:image/jpeg;base64,/9j/AAAA', PDF = 'data:application/pdf;base64,JVBERi0=';
function motor(opts) {
  opts = opts || {};
  const calls = { upload: [], remove: [], signed: [], download: [] };
  const storage = { from: b => { calls.bucket = b; return {
    upload: async (r, blob, o) => { calls.upload.push({ r, tipo: blob.type, o }); return opts.falla ? { error: { message: 'sin red' } } : { error: null } },
    remove: async l => { calls.remove.push(l); return opts.falla ? { error: { message: 'sin red' } } : { error: null } },
    createSignedUrl: async (r, s, o) => { calls.signed.push({ r, s, o }); return opts.falla ? { error: { message: 'x' } } : { data: { signedUrl: 'https://x.supabase.co/firmada?token=1' }, error: null } },
    download: async r => { calls.download.push(r); return (opts.falla || r === opts.fallaRuta) ? { error: { message: 'x' } } : { data: { fake: r }, error: null } } } } };
  const sb = { from: () => ({}), storage };
  const est = { fondo: 100000, banks: [], clientes: [{ id: 'c1', nombre: 'Ana', tel: '' }], ancla: '2026-11-04', log: [], env: {},
    loans: [{ id: 'l1', cid: 'c1', monto: 2000, tasa: 7, fecha: '2026-11-04', pagos: [], tr: [{ f: '2026-11-04', m: 2000, t: 7 }] }] };
  const m = crearMotor(est, { raiz: RAIZ, sb }); m.calls = calls;
  m.run("window.FileReader=class{readAsDataURL(b){setTimeout(()=>{this.result='data:image/jpeg;base64,'+(b.fake||'');this.onload()})}}");
  return m;
}
(async () => {
  await t('index.html carga comprobantes.js después de nube.js y antes de estado.js', () => {
    const h = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'), a = h.indexOf('js/nucleo/nube.js'), b = h.indexOf('js/nucleo/comprobantes.js'), c = h.indexOf('js/nucleo/estado.js');
    assert.ok(a > 0 && a < b && b < c);
  });
  await t('subirComp: sube al bucket privado con la ruta prestamo/abono.ext y el tipo correcto', async () => {
    const m = motor(), r = await m.run(`subirComp('l1','p1','${JPG}')`);
    assert.strictEqual(r.img, 'l1/p1.jpg'); assert.strictEqual(m.calls.bucket, 'comprobantes');
    assert.deepStrictEqual([m.calls.upload[0].r, m.calls.upload[0].tipo, m.calls.upload[0].o.upsert], ['l1/p1.jpg', 'image/jpeg', false]);
    const r2 = await m.run(`subirComp('l1','p2','${PDF}')`); assert.strictEqual(r2.img, 'l1/p2.pdf');
  });
  await t('subirComp: sin archivo no sube nada; si falla devuelve aviso y no ruta', async () => {
    const m = motor(); assert.strictEqual((await m.run("subirComp('l1','p1',null)")).img, null); assert.strictEqual(m.calls.upload.length, 0);
    const f = motor({ falla: true }), r = await f.run(`subirComp('l1','p1','${JPG}')`); assert.ok(r.err && r.err.includes('sin red') && !r.img);
  });
  await t('abono con comprobante: si la subida falla NO se guarda el abono', async () => {
    const m = motor({ falla: true }); m.run("window._m=null;modal=function(h){window._m=h};render=function(){};cloudSave=function(){};prep=async function(){return{img:'" + JPG + "'}};window._okCap=true");
    m.document = { querySelector: s => ({ value: { '#pm': '100', '#pf': '2026-11-20' }[s] || '', files: [{}] }), querySelectorAll: () => [], createElement: () => ({ style: {}, classList: {} }), body: { append() {} } };
    await m.run("abono('l1')"); assert.strictEqual(m.run('S.loans[0].pagos.length'), 0); assert.ok(String(m.run('window._m')).includes('No se guardó el abono'));
  });
  await t('eliminar abono: borra su archivo de Storage; sin comprobante no llama a Storage', async () => {
    const m = motor(); m.run("modal=function(){};render=function(){};cloudSave=function(){};S.loans[0].pagos.push({id:'p1',fecha:'2026-11-20',monto:100,img:'l1/p1.jpg'},{id:'p2',fecha:'2026-11-21',monto:100,img:null})");
    m.run("doDelP('l1','p1')"); await new Promise(r => setTimeout(r)); assert.strictEqual(JSON.stringify(m.calls.remove), '[["l1/p1.jpg"]]');
    m.run("doDelP('l1','p2')"); await new Promise(r => setTimeout(r)); assert.strictEqual(m.calls.remove.length, 1); assert.strictEqual(m.run('S.loans[0].pagos.length'), 0);
  });
  await t('eliminar préstamo: borra todos los comprobantes de sus abonos', async () => {
    const m = motor(); m.run("modal=function(){};render=function(){};cloudSave=function(){};go=function(){};S.loans[0].pagos.push({id:'p1',fecha:'2026-11-20',monto:100,img:'l1/p1.jpg'},{id:'p2',fecha:'2026-11-21',monto:100,img:null},{id:'p3',fecha:'2026-11-22',monto:100,img:'l1/p3.pdf'})");
    m.run("doDelL('l1')"); await new Promise(r => setTimeout(r)); assert.strictEqual(JSON.stringify(m.calls.remove), '[["l1/p1.jpg","l1/p3.pdf"]]'); assert.strictEqual(m.run('S.loans.length'), 0);
  });
  await t('si Storage falla al borrar, el abono igual se elimina (no hay error ni se rompe)', async () => {
    const m = motor({ falla: true }); m.run("modal=function(){};render=function(){};cloudSave=function(){};S.loans[0].pagos.push({id:'p1',fecha:'2026-11-20',monto:100,img:'l1/p1.jpg'})");
    m.run("doDelP('l1','p1')"); await new Promise(r => setTimeout(r)); assert.strictEqual(m.run('S.loans[0].pagos.length'), 0);
  });
  await t('compUrl: ruta → enlace firmado (el PDF pide descarga); comprobante viejo data: se usa tal cual; falla → null', async () => {
    const m = motor(); assert.strictEqual(await m.run("compUrl('l1/p1.jpg')"), 'https://x.supabase.co/firmada?token=1');
    await m.run("compUrl('l1/p2.pdf',true)"); assert.deepStrictEqual([m.calls.signed[0].s, m.calls.signed[0].o], [600, undefined]); assert.strictEqual(m.calls.signed[1].o.download, 'comprobante.pdf');
    assert.strictEqual(await m.run(`compUrl('${JPG}')`), JPG); assert.strictEqual(await m.run('compUrl(null)'), null);
    assert.strictEqual(await motor({ falla: true }).run("compUrl('l1/p1.jpg')"), null);
  });
  await t('PDF: compPrecargar baja solo imágenes (no PDF), sin repetir; compSrc las entrega y lo no bajado es null', async () => {
    const m = motor(); m.run("S.loans[0].pagos.push({id:'p1',fecha:'2026-11-20',monto:1,img:'l1/p1.jpg'},{id:'p2',fecha:'2026-11-21',monto:1,img:'l1/p2.pdf'},{id:'p3',fecha:'2026-11-22',monto:1,img:'l1/p3.jpg'},{id:'p4',fecha:'2026-11-23',monto:1,img:null})");
    await m.run('compPrecargar(S.loans)'); await m.run('compPrecargar(S.loans)');
    assert.deepStrictEqual(m.calls.download.sort(), ['l1/p1.jpg', 'l1/p3.jpg']);
    assert.strictEqual(m.run("compSrc('l1/p1.jpg')"), 'data:image/jpeg;base64,l1/p1.jpg');
    assert.strictEqual(m.run("compSrc('l1/p2.pdf')"), null); assert.strictEqual(m.run("compSrc(null)"), null); assert.strictEqual(m.run(`compSrc('${JPG}')`), JPG);
  });
  await t('PDF: mkPdf pide las imágenes antes de armar el documento', () => {
    const src = fs.readFileSync(path.join(RAIZ, 'js/reportes/pdf.js'), 'utf8'); assert.ok(/async function mkPdf\(loans,titulo,res,sep\)\{await compPrecargar\(loans\)/.test(src));
  });
  await t('Edge Function desplegada: quita solo comprobantes base64 y conserva las rutas', () => {
    const src = fs.readFileSync(path.join(RAIZ, 'supabase/functions/respaldo-semanal/index.ts'), 'utf8'); assert.ok(src.includes("p.img.startsWith('data:')"));
  });
  await t('motor y snap no cambian: una ruta en img se fusiona como texto (m3) sin conflicto', () => {
    const m = motor(); const r = m.run("(()=>{const b={loans:[{id:'l1',pagos:[{id:'p1',monto:1,img:null}]}]},l={loans:[{id:'l1',pagos:[{id:'p1',monto:1,img:'l1/p1.jpg'}]}]},s=b,c={conf:0};return JSON.stringify([m3(b,l,s,c,''),c.conf])})()");
    assert.deepStrictEqual(JSON.parse(r), [{ loans: [{ id: 'l1', pagos: [{ id: 'p1', monto: 1, img: 'l1/p1.jpg' }] }] }, 0]);
  });
  // ---- Fase 2: ZIP de comprobantes ----
  const ZIPFAKE = "window.__z=null;window.__t=null;window.JSZip=class{constructor(){this.f={}}file(n,b){this.f[n]=b}async generateAsync(o,cb){if(cb)cb({percent:100});return{nombres:Object.keys(this.f),tipo:o.type,comp:o.compression}}};save2=async function(n,d){window.__z={n,d}};toast=function(t){window.__t=t};modal=function(){}";
  const PAGOS = "S.clientes[0].nombre='Ana/López: Test';S.loans[0].pagos.push({id:'p1abcd',fecha:'2026-11-20',monto:100,img:'l1/p1abcd.jpg'},{id:'p2abcd',fecha:'2026-11-21',monto:200.5,img:'l1/p2abcd.pdf'},{id:'p3abcd',fecha:'2026-11-22',monto:50,img:'" + JPG + "'},{id:'p4abcd',fecha:'2026-11-23',monto:50,img:null})";
  await t('ZIP: cada comprobante va en Cliente/Préstamo/abono, sin caracteres prohibidos y con su extensión', () => {
    const m = motor(); m.run(PAGOS);
    const n = JSON.parse(m.run('JSON.stringify(zLista().map(zArchivo))'));
    assert.deepStrictEqual(n, ['Ana López Test/Préstamo 2026-11-04 ($2000)/2026-11-20 abono $100 [p1ab].jpg', 'Ana López Test/Préstamo 2026-11-04 ($2000)/2026-11-21 abono $200.50 [p2ab].pdf', 'Ana López Test/Préstamo 2026-11-04 ($2000)/2026-11-22 abono $50 [p3ab].jpg']);
  });
  await t('ZIP: sin comprobantes avisa y no descarga nada', async () => {
    const m = motor(); m.run(ZIPFAKE); await m.run('zipComprobantes()');
    assert.strictEqual(m.run('window.__t'), 'No hay comprobantes guardados.'); assert.strictEqual(m.run('window.__z'), null);
  });
  await t('ZIP: baja de Storage (y acepta comprobantes viejos base64), arma el ZIP sin recomprimir y agrega indice.csv', async () => {
    const m = motor(); m.run(ZIPFAKE); m.run(PAGOS); await m.run('zipComprobantes()');
    assert.deepStrictEqual(m.calls.download.sort(), ['l1/p1abcd.jpg', 'l1/p2abcd.pdf']);
    const z = m.run('window.__z'); assert.ok(/^comprobantes-\d{4}-\d{2}-\d{2}\.zip$/.test(z.n));
    assert.strictEqual(z.d.nombres.length, 4); assert.ok(z.d.nombres.includes('indice.csv')); assert.ok(!z.d.nombres.includes('NO_DESCARGADOS.txt'));
    assert.strictEqual(z.d.tipo, 'blob'); assert.strictEqual(z.d.comp, 'STORE'); assert.ok(m.run('window.__t').includes('(3)'));
  });
  await t('ZIP: si un archivo no baja, el resto sí y queda anotado en NO_DESCARGADOS.txt', async () => {
    const m = motor({ fallaRuta: 'l1/p2abcd.pdf' }); m.run(ZIPFAKE); m.run(PAGOS); await m.run('zipComprobantes()');
    const z = m.run('window.__z'); assert.ok(z.d.nombres.includes('NO_DESCARGADOS.txt')); assert.strictEqual(z.d.nombres.filter(x => /\.(jpg|pdf)$/.test(x)).length, 2);
  });
  await t('ZIP: si no baja ninguno (sin internet) no entrega un ZIP vacío', async () => {
    const m = motor({ falla: true }); m.run(ZIPFAKE); m.run("S.loans[0].pagos.push({id:'p1abcd',fecha:'2026-11-20',monto:100,img:'l1/p1abcd.jpg'})"); await m.run('zipComprobantes()');
    assert.strictEqual(m.run('window.__z'), null);
  });
  await t('ZIP por préstamo: baja solo los de ese préstamo y el archivo lleva el nombre del cliente', async () => {
    const m = motor(); m.run(ZIPFAKE); m.run(PAGOS);
    m.run("S.loans.push({id:'l2',cid:'c1',monto:1000,tasa:7,fecha:'2026-11-18',pagos:[{id:'q1abcd',fecha:'2026-11-25',monto:70,img:'l2/q1abcd.jpg'}],tr:[{f:'2026-11-18',m:1000,t:7}]})");
    await m.run("zipComprobantes('l2')");
    assert.strictEqual(JSON.stringify(m.calls.download), '["l2/q1abcd.jpg"]');
    const z = m.run('window.__z'); assert.strictEqual(z.n, 'comprobantes-Ana López Test (préstamo 2026-11-18).zip'); assert.strictEqual(z.d.nombres.length, 2);
    assert.ok(z.d.nombres.every(x => x === 'indice.csv' || x.includes('Préstamo 2026-11-18')));
  });
  await t('ZIP por préstamo: un préstamo sin comprobantes avisa y no descarga; el botón solo sale si hay comprobantes', async () => {
    const m = motor(); m.run(ZIPFAKE); await m.run("zipComprobantes('l1')");
    assert.strictEqual(m.run('window.__t'), 'Este préstamo no tiene comprobantes.'); assert.strictEqual(m.run('window.__z'), null);
    assert.ok(!String(m.run("abonosV('l1')")).includes('zipComprobantes('));
    m.run(PAGOS); assert.ok(String(m.run("abonosV('l1')")).includes("zipComprobantes('l1')"));
  });
  await t('ZIP: index.html lo carga después de respaldo.js y antes de arranque.js; Configuración tiene el botón; JSZip con versión fija de cdnjs', () => {
    const h = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'), a = h.indexOf('js/reportes/respaldo.js'), b = h.indexOf('js/reportes/zipcomprobantes.js'), c = h.indexOf('js/arranque.js');
    assert.ok(a > 0 && a < b && b < c);
    assert.ok(fs.readFileSync(path.join(RAIZ, 'js/vistas/configuracion.js'), 'utf8').includes('onclick="zipComprobantes()"'));
    assert.ok(fs.readFileSync(path.join(RAIZ, 'js/reportes/zipcomprobantes.js'), 'utf8').includes('cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'));
  });
  console.log(ok + ' ok, ' + mal + ' fallas'); process.exit(mal ? 1 : 0);
})();
