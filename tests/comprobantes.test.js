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
    download: async r => { calls.download.push(r); return opts.falla ? { error: { message: 'x' } } : { data: { fake: r }, error: null } } } } };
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
    const src = fs.readFileSync(path.join(RAIZ, 'js/reportes/pdf.js'), 'utf8'); assert.ok(/async function mkPdf\(loans,titulo,res\)\{await compPrecargar\(loans\)/.test(src));
  });
  await t('Edge Function desplegada: quita solo comprobantes base64 y conserva las rutas', () => {
    const src = fs.readFileSync(path.join(RAIZ, 'supabase/functions/respaldo-semanal/index.ts'), 'utf8'); assert.ok(src.includes("p.img.startsWith('data:')"));
  });
  await t('motor y snap no cambian: una ruta en img se fusiona como texto (m3) sin conflicto', () => {
    const m = motor(); const r = m.run("(()=>{const b={loans:[{id:'l1',pagos:[{id:'p1',monto:1,img:null}]}]},l={loans:[{id:'l1',pagos:[{id:'p1',monto:1,img:'l1/p1.jpg'}]}]},s=b,c={conf:0};return JSON.stringify([m3(b,l,s,c,''),c.conf])})()");
    assert.deepStrictEqual(JSON.parse(r), [{ loans: [{ id: 'l1', pagos: [{ id: 'p1', monto: 1, img: 'l1/p1.jpg' }] }] }, 0]);
  });
  console.log(ok + ' ok, ' + mal + ' fallas'); process.exit(mal ? 1 : 0);
})();
