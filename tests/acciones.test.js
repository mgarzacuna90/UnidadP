// Pruebas de acciones que hoy no tocan la base: abonos, mensajes de cobro y "Cargar abono".
// Se simulan los campos de pantalla; render/toast/alert/modal/save se sustituyen por espías.
// Ejecutar:  node tests/acciones.test.js     (RAIZ=/ruta/otro/repo para probar otra copia del código)
process.env.TZ = 'UTC';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { crearMotor } = require('./cargar.js');
const prest = JSON.parse(fs.readFileSync(path.join(__dirname, 'datos_demo.json'), 'utf8'));
const cids = [...new Set(prest.map(l => l.cid))];
let ok = 0, fallos = 0;
async function prueba(nombre, fn) { try { await fn(); ok++; console.log('  ok   ' + nombre); } catch (e) { fallos++; console.log('  FALLA ' + nombre + '\n         ' + String(e.message).split('\n').slice(0,6).join(' | ')); } }

function nuevo(real, modalReal) {
  const est = { fondo: 100000, banks: [{ id: 'b1', banco: 'B', titular: 'T', cuenta: '1' }],
    clientes: cids.map((c, i) => ({ id: c, nombre: 'Cliente ' + (i + 1), tel: '5512345678' })),
    loans: prest.map(l => Object.assign({ hist: [] }, l, { pagos: l.pagos.map(p => Object.assign({ img: null }, p)) })),
    ancla: '2026-11-04', env: {}, log: [], seed1: true, seed2: true, seed3: true, seed4: true, seed5: true };
  const m = crearMotor(est);
  m.run("setHoy('2026-11-29')");
  m.dom = {}; m.back = 0; m.visibles = []; m.modales = [];
  m.ctx = { saves2: [], alerts: [], toasts: [], modals: [], gos: [], qaPush: 0, qaClose: 0, renders: 0, saves: 0, cierres: 0 };
  const c = m.ctx;
  m.els = {}; const el = s => m.els[s] || (m.els[s] = { value: '', files: [], innerHTML: '', ops: [], style: {}, classList: { toggle(c, on) { m.els[s].ops.push('toggle ' + c + ' ' + on); }, add(c) { m.els[s].ops.push('add ' + c); }, remove(c) { m.els[s].ops.push('remove ' + c); } } });
  m.document = { querySelector: s => m.dom[s] || el(s),
    querySelectorAll: () => m.visibles, createElement: () => { const e = { style: {}, classList: {}, className: '', innerHTML: '', onclick: null, removed: false, remove() { e.removed = true; }, cerrar: { textContent: 'Cerrar', removed: false, remove() { this.removed = true; } }, querySelectorAll: s => s === 'button' ? [e.cerrar] : [] }; return e; }, body: { append(x) { m.modales.push(x); } }, getElementById: () => null };
  m.history = { pushState() {}, replaceState() {}, back() { m.back++; } };
  m.window.__c = c;
  m.run("alert=function(t){__c.alerts.push(t)};toast=function(t){__c.toasts.push(t)};go=function(v){__c.gos.push(v)};save2=function(n,d,t){__c.saves2.push([n,d,t])};qaPush=function(){__c.qaPush++};qaClose=function(){__c.qaClose++};" + (modalReal ? "" : "modal=function(h){__c.modals.push(String(h))};") + (real ? "" : "render=function(){__c.renders++};") + "SAVE_MS=60000");
  m.run("window._me='yo@x.com'");
  return m;
}
const S = (m, c) => JSON.parse(m.run('JSON.stringify(' + c + ')'));
const campos = (m, o) => Object.keys(o).forEach(k => { m.dom[k] = o[k]; });

(async () => {
console.log('abono desde el detalle (abono)');
await prueba('abono válido: se agrega, se refresca, avisa y queda en el historial con el nombre', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#pm': { value: '100' }, '#pf': { value: '2026-11-29' }, '#pi': { files: [] } });
  await m.run(`abono('${l.id}')`);
  const n = S(m, 'S.loans[4].pagos'); assert.strictEqual(n.length, 1); assert.strictEqual(n[0].monto, 100);
  assert.strictEqual(m.ctx.renders, 1); assert.deepStrictEqual(m.ctx.toasts, ['Abono guardado']);
  assert.strictEqual(S(m, 'S.log.length'), 1); assert.strictEqual(S(m, 'S.log[0].txt'), 'Abono de $100.00 a Cliente 5'); assert.strictEqual(S(m, 'S.log[0].u'), 'yo@x.com'); });
await prueba('abono con comprobante: el historial lo indica', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#pm': { value: '50' }, '#pf': { value: '2026-11-29' }, '#pi': { files: [{}] } });
  m.run("prep=async function(f){return{img:'data:image/jpeg;base64,AAAA'}}");
  m.run("window.__subidos=[];sb.storage={from:()=>({upload:async(r)=>{__subidos.push(r);return{error:null}}})}");
  await m.run(`abono('${l.id}')`);
  const pago = S(m, 'S.loans[4].pagos[0]');
  assert.strictEqual(S(m, 'S.log[0].txt'), 'Abono de $50.00 a Cliente 5 (con comprobante)');
  assert.strictEqual(pago.img, l.id + '/' + pago.id + '.jpg'); assert.deepStrictEqual(S(m, '__subidos'), [pago.img]); });
await prueba('sin monto: avisa y no registra nada', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#pm': { value: '' } });
  await m.run(`abono('${l.id}')`);
  assert.deepStrictEqual(m.ctx.alerts, ['Escribe el monto']); assert.strictEqual(S(m, 'S.loans[4].pagos.length'), 0); assert.strictEqual(S(m, 'S.log.length'), 0); });
await prueba('error al procesar el comprobante: modal de error y nada se registra', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#pm': { value: '10' }, '#pf': { value: '2026-11-29' }, '#pi': { files: [{}] } });
  m.run("prep=async function(f){return{err:'Archivo muy grande'}}");
  await m.run(`abono('${l.id}')`);
  assert.ok(/No se guardó el abono/.test(m.ctx.modals[0]) && /Archivo muy grande/.test(m.ctx.modals[0])); assert.strictEqual(S(m, 'S.loans[4].pagos.length'), 0); assert.strictEqual(S(m, 'S.log.length'), 0); });

console.log('abono rápido (abonoQ)');
await prueba('abono válido: se agrega, cierra, refresca, avisa y queda en el historial', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#qc': { value: l.id }, '#qm': { value: '70' }, '#qf': { value: '' }, '#qi': { files: [] } });
  await m.run('abonoQ()');
  const p = S(m, 'S.loans[4].pagos'); assert.strictEqual(p.length, 1); assert.strictEqual(p[0].monto, 70); assert.strictEqual(p[0].fecha, '2026-11-29');
  assert.strictEqual(m.ctx.renders, 1); assert.deepStrictEqual(m.ctx.toasts, ['Abono guardado']);
  assert.strictEqual(S(m, 'S.log[0].txt'), 'Abono de $70.00 a Cliente 5'); });
await prueba('sin elegir cliente: avisa y no registra', async () => {
  const m = nuevo(); campos(m, { '#qc': { value: '' }, '#qm': { value: '70' } }); await m.run('abonoQ()');
  assert.deepStrictEqual(m.ctx.alerts, ['Elige para quién es el abono']); assert.strictEqual(S(m, 'S.log.length'), 0); });
await prueba('sin cantidad: avisa y no registra', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#qc': { value: l.id }, '#qm': { value: '' } }); await m.run('abonoQ()');
  assert.deepStrictEqual(m.ctx.alerts, ['Escribe la cantidad']); assert.strictEqual(S(m, 'S.loans[4].pagos.length'), 0); });
await prueba('si la ventana ya se cerró y quedó un estado de historial pendiente, se regresa una vez', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#qc': { value: l.id }, '#qm': { value: '70' }, '#qi': { files: [] } });
  m.run('window._qaP=true'); m.visibles = []; await m.run('abonoQ()');
  assert.strictEqual(m.back, 1); assert.strictEqual(m.run('window._qaP'), false); });
await prueba('si todavía hay una ventana abierta, no se regresa en el historial', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#qc': { value: l.id }, '#qm': { value: '70' }, '#qi': { files: [] } });
  m.run('window._qaP=true'); m.visibles = [{ remove() {} }]; await m.run('abonoQ()');
  assert.strictEqual(m.back, 0); assert.strictEqual(m.run('window._qaP'), true); });
await prueba('también se regresa cuando el abono se rechazó (sin cantidad)', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#qc': { value: l.id }, '#qm': { value: '' } });
  m.run('window._qaP=true'); m.visibles = []; await m.run('abonoQ()'); assert.strictEqual(m.back, 1); });
await prueba('error de comprobante: modal de error y también se regresa en el historial', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); campos(m, { '#qc': { value: l.id }, '#qm': { value: '5' }, '#qi': { files: [{}] } });
  m.run("prep=async function(f){return{err:'mal archivo'}}"); m.run('window._qaP=true'); m.visibles = []; await m.run('abonoQ()');
  assert.ok(/mal archivo/.test(m.ctx.modals[0])); assert.strictEqual(m.back, 1); assert.strictEqual(S(m, 'S.log.length'), 0); });

console.log('"Cargar abono" (qAbono)');
await prueba('no lista a quien ya liquidó todo', async () => {
  const m = nuevo(); m.run("S.loans.forEach(l=>{if(l.cid==='16a0583')l.pagos.push({id:'zz',fecha:'2026-11-27',monto:99999,img:null})})");
  m.run('qAbono()'); const h = m.ctx.modals[0];
  assert.ok(/Cargar abono/.test(h)); const nom = S(m, "cli('16a0583').nombre"); assert.ok(!h.includes('>' + nom + '<'), 'aparece un cliente liquidado');
  assert.ok(h.includes('Cliente 1')); });
await prueba('si todo está liquidado, pide crear un préstamo', async () => {
  const m = nuevo(); m.run("S.loans.forEach(l=>{l.pagos.push({id:'z'+l.id,fecha:'2026-11-27',monto:99999,img:null})})");
  m.run('qAbono()'); assert.ok(/Primero crea un préstamo/.test(m.ctx.modals[0])); });
await prueba('qAbono no deja cambiada la lista de préstamos', async () => {
  const m = nuevo(); const n = S(m, 'S.loans.length'); m.run('qAbono()'); assert.strictEqual(S(m, 'S.loans.length'), n); });

console.log('mensajes de cobro (msg, waEnviar, cobros)');
await prueba('msg con fecha: recuerda qué mensaje se está viendo', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); m.run(`msg('${l.id}','2026-12-02')`);
  assert.deepStrictEqual(S(m, 'window._mk'), [l.id, '2026-12-02']); assert.ok(/Mensaje para Cliente 5/.test(m.ctx.modals[0])); });
await prueba('msg sin fecha: usa la siguiente catorcena', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); m.run(`msg('${l.id}')`); assert.deepStrictEqual(S(m, 'window._mk'), [l.id, '2026-12-02']); });
await prueba('waEnviar: abre el chat de WhatsApp del cliente y marca el mensaje como enviado', async () => {
  const m = nuevo(), l = S(m, 'S.loans[4]'); m.run("S.clientes.find(c=>c.id==S.loans[4].cid).tel='5512345678';window.open=(u)=>{window.__wa=u}");
  const antes = m.run('cobros()'); assert.ok(!/Mensaje enviado/.test(antes));
  m.run(`waEnviar('${l.id}','2026-12-02')`);
  assert.ok(/^https:\/\/wa\.me\/525512345678\?text=/.test(S(m, 'window.__wa')));
  const e = S(m, `S.env['${l.id}|2026-12-02']`); assert.strictEqual(e.u, 'yo@x.com'); assert.ok(e.t);
  const h = m.run('cobros()'); assert.ok(/✓ Mensaje enviado/.test(h)); });
await prueba('cobros: cada cliente tiene "Enviar WhatsApp" y ya no hay "Copiar mensaje" ni "Ver / WhatsApp"', async () => {
  const m = nuevo(); const h = m.run('cobros()'); assert.ok(/Enviar WhatsApp/.test(h)); assert.ok(!/Copiar mensaje|Ver \/ WhatsApp/.test(h)); assert.ok(/<h2>Mensajes de cobro<\/h2>/.test(h)); });

console.log('pantalla principal (proyección total de la caja)');
await prueba('proyCaja: el total es disponible + capital + interés por cobrar + interés del disponible, y la tarjeta se muestra centrada', async () => {
  const m = nuevo(); m.run("window.cobCard=()=>''");
  const c = m.run('proyCaja()'), t = m.run('tot()');
  assert.ok(/^\d{4}-12-15$/.test(c.E)); assert.ok(c.ci > 0 && c.id >= 0);
  assert.strictEqual(c.total, t.disp + t.pr + c.ci + c.id);
  const h = m.run('home()'); assert.ok(h.includes('Proyección total de la caja')); assert.ok(h.includes('Fin de la caja'));
  assert.ok(/class="g" style="text-align:center"/.test(h));
  m.run("S.cajaFin='2027-12-15'"); const c2 = m.run('proyCaja()'); assert.ok(c2.total > c.total && c2.id > 0, 'una fecha de fin un año después junta más'); });

console.log('dibujar la pantalla (render)');
await prueba('render ordena préstamos y cobros antes de dibujar, en ese orden', async () => {
  const m = nuevo(true); m.window.__o = []; m.run("ordL=function(){__o.push('ordL')};ordC=function(){__o.push('ordC')}"); m.run("V='home'"); m.run('render()');
  assert.deepStrictEqual(m.window.__o, ['ordL', 'ordC']); });
await prueba('render de Inicio: pinta la barra y la pantalla de inicio y marca "home"', async () => {
  const m = nuevo(true); m.run("V='home'"); m.run('render()'); const esperado = m.run('home()');
  assert.strictEqual(m.els['#app'].innerHTML, esperado); assert.ok(m.els['#n-home'].ops.includes('toggle on true')); assert.ok(m.els['#n-cfg'].ops.includes('toggle on false')); });
await prueba('render de Configuración: pinta cfg() y marca "cfg"', async () => {
  const m = nuevo(true); m.run("V='cfg'"); m.run('render()');
  assert.strictEqual(m.els['#app'].innerHTML, m.run('cfg()')); assert.ok(m.els['#n-cfg'].ops.includes('toggle on true')); });
await prueba('render del historial global: el menú queda en Configuración, no en Préstamos', async () => {
  const m = nuevo(true); m.run("V='loan:hlog'"); m.run('render()');
  assert.strictEqual(m.els['#app'].innerHTML, m.run('hlogV()')); assert.strictEqual(m.els['#n-loans'].ops.pop(), 'remove on'); assert.strictEqual(m.els['#n-cfg'].ops.pop(), 'add on'); });
await prueba('render del detalle de un préstamo: marca "Préstamos"', async () => {
  const m = nuevo(true), id = S(m, 'S.loans[4].id'); m.run("V='loan:" + id + "'"); m.run('render()');
  assert.ok(/Registrar abono/.test(m.els['#app'].innerHTML)); assert.ok(m.els['#n-loans'].ops.includes('toggle on true')); });

console.log('calendario');
await prueba('calendario: avisa que no está confirmado desde 2028, no en 2026 ni 2027', async () => {
  const m = nuevo(true);
  for (const [f, esperado] of [['2026-12-01', false], ['2027-06-01', false], ['2028-01-01', true]]) { m.run(`CALM='${f}'`); assert.strictEqual(/Calendario no confirmado/.test(m.run('calV()')), esperado, f); } });

console.log('reestructura (doRe)');
const rcampos = (m, mo, t, f, n) => campos(m, { '#rm': { value: mo }, '#rt': { value: t }, '#rf': { value: f }, '#rn': { value: n || '' } });
await prueba('reestructura válida: liquida el anterior, crea el nuevo y deja historial', async () => {
  const m = nuevo(), a = S(m, 'S.loans[0]'); rcampos(m, '950', '7', '2026-11-29', 'Prueba'); m.run(`doRe('${a.id}')`);
  assert.strictEqual(S(m, 'S.loans.length'), 20); const v = S(m, 'S.loans[0]'), n = S(m, 'S.loans[19]');
  assert.deepStrictEqual([v.pagos.length, v.pagos[0].monto, v.pagos[0].fecha, v.pagos[0].img, v.pagos[0].ix], [1, 1050, '2026-11-29', null, 50]); assert.strictEqual(v.rs0, n.id);
  assert.ok(/Liquidado por reestructura: se pagó \$1,050\.00/.test(v.hist[0].txt) && /\$50\.00 para completar el paquete de 2 catorcenas/.test(v.hist[0].txt)); assert.strictEqual(m.run("st(S.loans[0],P('2026-11-29')).debe"), 0);
  assert.deepStrictEqual([n.cid, n.monto, n.tasa, n.fecha, n.prev, n.rs, n.pagos.length], [a.cid, 2000, 7, '2026-11-29', a.id, 1, 0]); assert.deepStrictEqual(n.tr, [{ f: '2026-11-29', m: 2000, t: 7 }]);
  assert.ok(/Nuevo préstamo de \$2,000\.00 al 7%\. Prueba/.test(n.hist[0].txt));
  assert.strictEqual(S(m, 'S.log[0].txt'), 'Reestructura a Cliente 1: préstamo anterior liquidado ($1,050.00), nuevo préstamo de $2,000.00 (+$950.00 en efectivo) al 7%');
  assert.deepStrictEqual(m.ctx.toasts, ['Se registró la reestructura']); assert.deepStrictEqual(m.ctx.gos, ['loan:' + n.id]); assert.strictEqual(m.run('window._exl'), null); });
await prueba('reestructura con interés pendiente: el nuevo préstamo suma lo que debe', async () => {
  const m = nuevo(), a = S(m, 'S.loans[6]'); rcampos(m, '925', '7', '2026-11-29'); m.run(`doRe('${a.id}')`);
  const v = S(m, 'S.loans[6]'), n = S(m, 'S.loans[19]'); assert.strictEqual(v.pagos[v.pagos.length - 1].monto, 1075); assert.strictEqual(v.pagos[v.pagos.length - 1].ix, 35); assert.strictEqual(n.monto, 2000); assert.strictEqual(n.tr[0].m, 2000); });
await prueba('faltan datos: avisa y no cambia nada', async () => {
  const m = nuevo(), a = S(m, 'S.loans[0]'); rcampos(m, '', '7', '2026-11-29'); m.run(`doRe('${a.id}')`);
  assert.deepStrictEqual(m.ctx.alerts, ['Completa monto, interés y fecha']); assert.strictEqual(S(m, 'S.loans.length'), 19); assert.strictEqual(S(m, 'S.log.length'), 0); });
await prueba('monto que rompe los bloques de $1,000: se rechaza con el motivo', async () => {
  const m = nuevo(), a = S(m, 'S.loans[0]'); rcampos(m, '1500', '7', '2026-11-29'); m.run(`doRe('${a.id}')`);
  assert.ok(/No se puede reestructurar/.test(m.ctx.modals[0])); assert.strictEqual(S(m, 'S.loans.length'), 19); assert.strictEqual(S(m, 'S.loans[0].pagos.length'), 0); assert.deepStrictEqual(m.ctx.toasts, []); assert.strictEqual(m.run('window._exl'), null); });
await prueba('ya no hay tope de $5,000: un monto grande no se rechaza por ese motivo', async () => {
  const m = nuevo(), a = S(m, 'S.loans[0]'); rcampos(m, '5000', '7', '2026-11-29'); m.run(`doRe('${a.id}')`);
  assert.ok(!/límite de préstamo por persona/.test(m.ctx.modals.join(' '))); });

console.log('ventanas (modal)');
const nuevoM = () => { const m = nuevo(false, true); m.visibles = m.modales; return m; };
const ultimo = m => m.modales[m.modales.length - 1];
await prueba('ventana simple: caja con botón Cerrar y se quita al tocar el fondo', async () => {
  const m = nuevoM(); m.run("modal('<h3>Hola</h3>')"); const e = ultimo(m);
  assert.strictEqual(e.className, 'md'); assert.strictEqual(e.innerHTML, '<div><h3>Hola</h3><button class="s" onclick="closeM()">Cerrar</button></div>');
  assert.strictEqual(m.ctx.qaPush, 0); e.onclick({ target: {} }); assert.strictEqual(e.removed, false); e.onclick({ target: e }); assert.strictEqual(e.removed, true); });
await prueba('comprobante: acepta PDF y el texto lo dice', async () => {
  const m = nuevoM(); m.run(`modal('<input accept="image/*">Comprobante de pago (foto o captura)')`);
  const h = ultimo(m).innerHTML; assert.ok(h.includes('accept="image/*,application/pdf"')); assert.ok(h.includes('Comprobante de pago (foto, captura o PDF)')); });
await prueba('Cargar abono: buscador, sin botón Cerrar propio y cierra con su propia función', async () => {
  const m = nuevoM(); m.run(`modal('<h3>Cargar abono</h3><p class="mu">Elige a quién le corresponde el abono.</p><div style="max-height:55vh;overflow:auto">x</div>')`);
  const e = ultimo(m); assert.ok(e.innerHTML.includes('id="qs"') && e.innerHTML.includes('id="ql"') && e.innerHTML.includes('oninput="qFilter()"'));
  assert.strictEqual(e.cerrar.removed, true); assert.strictEqual(m.ctx.qaPush, 1); e.onclick({ target: e }); assert.strictEqual(m.ctx.qaClose, 1); assert.strictEqual(e.removed, false); });
await prueba('Abono de ...: también usa el cierre de abonos', async () => {
  const m = nuevoM(); m.run(`modal('<h3>Abono de X</h3>y')`); assert.strictEqual(m.ctx.qaPush, 1); assert.strictEqual(ultimo(m).cerrar.removed, true); });
await prueba('Mensaje de cobro: Copiar y WhatsApp marcan el envío', async () => {
  const m = nuevoM(); m.run(`modal('<h3>Mensaje para A</h3><a href="https://wa.me/52">w</a><button onclick="cp()">Copiar</button>')`);
  const h = ultimo(m).innerHTML; assert.ok(h.includes('<a onclick="mkEnv()" href="https://wa.me/')); assert.ok(h.includes('<button onclick="cp();mkEnv()">Copiar</button>')); });
await prueba('Reestructurar: muestra cuánto debe y cuánto puede agregar', async () => {
  const m = nuevoM(), id = S(m, 'S.loans[6].id'); m.run(`reL('${id}')`); const h = ultimo(m).innerHTML;
  assert.ok(h.includes('Debe $1,075.00. El nuevo total debe quedar en bloques de $1,000: puedes agregar $925.00')); assert.ok(h.includes('$35.00 de interés para completar el paquete de 2 catorcenas')); assert.ok(h.includes('<label>Monto nuevo a agregar</label>')); assert.strictEqual(m.ctx.qaPush, 0); });

console.log('textos que explican las reglas');
await prueba('proyección: explica el primer cargo como 5 o menos / 6 a 13 (regla decidida)', async () => {
  const m = nuevo(true); const h = m.run('projCard(proy())');
  assert.ok(h.includes('faltando 1 a 5 días no se cobra la 1ª catorcena y la 2ª cobra la catorcena completa más el proporcional')); assert.ok(h.includes('faltando 6 a 13 días la 1ª es proporcional')); assert.ok(!h.includes('1 a 6 días')); });
await prueba('Reestructurar: explica que se liquida el anterior y se crea uno nuevo', async () => {
  const m = nuevo(false, true); m.visibles = m.modales; m.run(`reL('${S(m, 'S.loans[6].id')}')`); const h = m.modales[m.modales.length - 1].innerHTML;
  assert.ok(h.includes('Este préstamo se liquida con lo que debe a la fecha indicada y se crea uno nuevo')); assert.ok(!h.includes('se suma al capital')); });

console.log('reportes y respaldo (Configuración)');
await prueba('Configuración ofrece reporte total, CSV y exportar respaldo, además de los otros reportes', async () => {
  const m = nuevo(true), h = m.run('cfg()');
  for (const f of ['repInv()', 'repTotal()', 'repXls()', 'csvTotal()', 'respaldoJson()']) assert.ok(h.includes('onclick="' + f + '"'), 'falta el botón de ' + f);
  assert.ok(/<h2>Reportes<\/h2>/.test(h) && /<h2>Respaldo<\/h2>/.test(h)); });
await prueba('CSV: una fila por préstamo con capital, interés y adeudo', async () => {
  const m = nuevo(); m.run('csvTotal()'); const [n, d, t] = m.ctx.saves2[0];
  assert.strictEqual(n, 'prestamos.csv'); assert.strictEqual(t, 'text/csv'); const filas = d.split('\n');
  assert.strictEqual(filas[0], 'Cliente,Monto,Tasa,Inicio,Capital pendiente,Interes pendiente,Debe'); assert.strictEqual(filas.length, 20);
  assert.strictEqual(filas[1], '"Cliente 1","1000","7","2026-11-26","1000","0","1000"'); });
await prueba('respaldo: descarga un JSON completo con la fecha de hoy, sin la fecha simulada', async () => {
  const m = nuevo(); m.run("setHoy('2027-01-01')"); m.run('respaldoJson()'); const [n, d, t] = m.ctx.saves2[0];
  assert.ok(/^respaldo-prestamos-\d{4}-\d{2}-\d{2}\.json$/.test(n)); assert.strictEqual(t, 'application/json');
  const j = JSON.parse(d); assert.strictEqual(j.loans.length, 19); assert.strictEqual(j.clientes.length, S(m, 'S.clientes.length')); assert.strictEqual(j.fondo, 100000); assert.strictEqual(j.sim, undefined);
  assert.deepStrictEqual(j.loans[4].pagos.length, S(m, 'S.loans[4].pagos.length')); });

console.log('restaurar respaldo (JSON)');
const archivo = txt => ({ files: [{ text: async () => txt }], value: 'x' });
const exportado = m => { m.run('respaldoJson()'); const d = m.ctx.saves2.pop()[1]; return JSON.parse(d); };
await prueba('respaldo válido: pide confirmar, descarga copia de lo actual y reemplaza todo', async () => {
  const m = nuevo(), b = exportado(m), antes = S(m, 'S.loans.length'); b.loans = b.loans.slice(0, 3); b.fondo = 5000; m.run("setHoy('2027-01-01')");
  const inp = archivo(JSON.stringify(b)); await m.window.restaurarJson(inp);
  assert.strictEqual(inp.value, ''); assert.ok(/¿Restaurar este respaldo\?/.test(m.ctx.modals[0]) && m.ctx.modals[0].includes('3 préstamos')); assert.strictEqual(S(m, 'S.loans.length'), antes);
  m.run('doRestaurar()');
  assert.strictEqual(m.ctx.saves2.length, 1); assert.strictEqual(JSON.parse(m.ctx.saves2[0][1]).loans.length, antes);
  assert.strictEqual(S(m, 'S.loans.length'), 3); assert.strictEqual(S(m, 'S.fondo'), 5000); assert.strictEqual(m.run('S.sim===undefined'), true); assert.strictEqual(S(m, 'S.ancla'), '2026-11-04');
  assert.ok(/^Se restauró un respaldo \(\d+ clientes, 3 préstamos\)$/.test(S(m, 'S.log[0].txt'))); assert.deepStrictEqual(m.ctx.toasts, ['Respaldo restaurado']); assert.ok(m.ctx.renders >= 1); });
await prueba('si no se confirma, no cambia nada ni se descarga nada', async () => {
  const m = nuevo(), b = exportado(m); b.loans = []; await m.window.restaurarJson(archivo(JSON.stringify(b)));
  assert.strictEqual(S(m, 'S.loans.length'), 19); assert.strictEqual(m.ctx.saves2.length, 0); assert.strictEqual(S(m, 'S.log.length'), 0); });
await prueba('doRestaurar sin un archivo cargado no hace nada', async () => {
  const m = nuevo(); m.run('doRestaurar()'); assert.strictEqual(S(m, 'S.loans.length'), 19); assert.strictEqual(m.ctx.saves2.length, 0); });
await prueba('ida y vuelta: exportar y restaurar deja los mismos datos', async () => {
  const m = nuevo(), b = exportado(m); const antes = S(m, 'S'); await m.window.restaurarJson(archivo(JSON.stringify(b))); m.run('doRestaurar()');
  const d = S(m, 'S'); delete antes.log; delete d.log; delete antes.sim; delete d.sim; assert.deepStrictEqual(d, antes); });
const invalidos = [
  ['no es JSON', 'esto no es json', /no se pudo leer/],
  ['no es un objeto', '[1,2]', /formato de un respaldo/],
  ['faltan préstamos', b => { delete b.loans; }, /faltan las listas/],
  ['sin capital inicial', b => { delete b.fondo; }, /capital inicial/],
  ['préstamo de un cliente inexistente', b => { b.loans[0].cid = 'nadie'; }, /no está en el archivo/],
  ['fecha de préstamo inválida', b => { b.loans[0].fecha = '29/11/2026'; }, /monto o fecha inválidos/],
  ['préstamos repetidos', b => { b.loans[1].id = b.loans[0].id; }, /préstamos repetidos/],
  ['clientes repetidos', b => { b.clientes[1].id = b.clientes[0].id; }, /clientes repetidos/],
  ['abono sin monto', b => { b.loans[4].pagos = [{ fecha: '2026-11-10' }]; }, /abono con monto o fecha/],
];
for (const [nombre, cambio, re] of invalidos) await prueba('se rechaza: ' + nombre, async () => {
  const m = nuevo(), b = exportado(m); const txt = typeof cambio === 'string' ? cambio : (cambio(b), JSON.stringify(b));
  await m.window.restaurarJson(archivo(txt)); assert.ok(re.test(m.ctx.alerts[0]), 'alerta: ' + m.ctx.alerts[0]); assert.strictEqual(m.ctx.modals.length, 0); assert.strictEqual(S(m, 'S.loans.length'), 19); });
await prueba('Configuración muestra el botón de restaurar y el selector de archivo', async () => {
  const m = nuevo(true), h = m.run('cfg()'); assert.ok(h.includes('Restaurar respaldo (JSON)') && h.includes('id="rj"') && h.includes('onchange="restaurarJson(this)"')); });

console.log('liquidar préstamo (liquidar / doLiq)');
await prueba('el detalle del préstamo muestra el botón «Liquidar préstamo»; el modo socio no', async () => {
  const m = nuevo(), l = S(m, 'S.loans.find(x=>st(x).capP>=0.5)'); const h = m.run(`detalle('${l.id}')`); assert.ok(h.includes("onclick=\"liquidar('" + l.id + "')\"") && h.includes('Liquidar préstamo'));
  m.run('window.__SOCIO=true'); assert.ok(!m.run(`detalle('${l.id}')`).includes('Liquidar préstamo')); });
await prueba('liquidar: el modal muestra capital, interés y el total; doLiq registra el abono y deja el préstamo liquidado', async () => {
  const m = nuevo(), l = S(m, 'S.loans.find(x=>st(x).capP>=0.5)'), c = S(m, `(()=>{const c=liqCalc(S.loans.find(x=>x.id=='${l.id}'));return{total:c.total,ix:c.ix,capP:c.capP}})()`);
  m.run(`liquidar('${l.id}')`); const mod = m.ctx.modals.join(' '); assert.ok(mod.includes('TOTAL PARA LIQUIDAR') && mod.includes('Registrar liquidación'));
  campos(m, { '#lqi': { files: [] } }); await m.run(`doLiq('${l.id}',${c.total})`);
  const p = S(m, `S.loans.find(x=>x.id=='${l.id}').pagos.slice(-1)[0]`); assert.strictEqual(p.liq, 1); assert.strictEqual(p.monto, c.total); assert.strictEqual(p.ix || 0, c.ix);
  assert.strictEqual(m.run(`st(S.loans.find(x=>x.id=='${l.id}')).debe`), 0); assert.ok(m.ctx.toasts.includes('Préstamo liquidado')); assert.ok(S(m, 'S.log').some(x => /^Liquidación de/.test(x.txt))); });
await prueba('doLiq: si el total cambió, no registra y vuelve a mostrar el modal', async () => {
  const m = nuevo(), l = S(m, 'S.loans.find(x=>st(x).capP>=0.5)'); campos(m, { '#lqi': { files: [] } }); const n0 = S(m, `S.loans.find(x=>x.id=='${l.id}').pagos.length`);
  await m.run(`doLiq('${l.id}',1)`); assert.strictEqual(S(m, `S.loans.find(x=>x.id=='${l.id}').pagos.length`), n0); assert.ok(m.ctx.toasts.includes('El total cambió, revísalo de nuevo')); });

console.log(`\n${ok} pasaron, ${fallos} fallaron`); process.exit(fallos ? 1 : 0);
})();
