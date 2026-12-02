// Pruebas del calendario de catorcenas con excepciones. Ejecutar: node catorcenas.test.js
process.env.TZ = 'America/Mexico_City';
const assert = require('assert'), fs = require('fs');
const a1 = fs.readFileSync('app1.js', 'utf8').split('\n');
const src = a1.filter(l => /^(const iso=|const P=|function cats\(|function fst\(|const TASA=|const CAT_EXC=|function isCat\(|function catPrev\()/.test(l)).join('\n');
const S = { ancla: '2026-11-04' };
const F = new Function('S', src + '\nreturn{cats,isCat,catPrev,fst,iso,P}')(S);
const { cats, isCat, catPrev, fst, iso, P } = F;
const lista = (d, n) => cats(P(d), n).map(iso);
let ok = 0, mal = 0; const t = (n, f) => { try { f(); ok++; console.log('  ok   ' + n) } catch (e) { mal++; console.log('  FALLA ' + n + ': ' + e.message) } };
t('catorcenas de 2027 igual al calendario (depósitos azules)', () => assert.deepEqual(lista('2026-12-31', 26), ['2027-01-13','2027-01-27','2027-02-10','2027-02-24','2027-03-10','2027-03-24','2027-04-07','2027-04-21','2027-05-04','2027-05-19','2027-05-28','2027-06-16','2027-06-30','2027-07-14','2027-07-28','2027-08-11','2027-08-25','2027-09-08','2027-09-22','2027-10-06','2027-10-20','2027-11-03','2027-11-17','2027-11-26','2027-12-15','2027-12-29']));
t('2026 sigue igual (cada 14 días desde 2026-11-04)', () => assert.deepEqual(lista('2026-11-03', 4), ['2026-11-04','2026-11-18','2026-12-02','2026-12-16']));
t('cats es estrictamente posterior a la fecha dada', () => { assert.equal(lista('2027-05-04', 1)[0], '2027-05-19'); assert.equal(lista('2027-05-03', 1)[0], '2027-05-04') });
t('isCat reconoce fechas movidas y rechaza las normales movidas', () => { assert.ok(isCat('2027-05-04')); assert.ok(!isCat('2027-05-05')); assert.ok(isCat('2027-05-28')); assert.ok(!isCat('2027-06-02')); assert.ok(isCat('2027-11-26')); assert.ok(!isCat('2027-12-01')); assert.ok(isCat('2026-12-16')) });
t('catPrev: anterior catorcena real', () => { assert.equal(iso(catPrev(P('2027-05-19'))), '2027-05-04'); assert.equal(iso(catPrev(P('2027-06-16'))), '2027-05-28'); assert.equal(iso(catPrev(P('2027-12-15'))), '2027-11-26') });
t('fst usa la fecha real: préstamo el 1-may-2027 falta 3 días a la del 4-may (no cobra la 1ª)', () => { const s = fst(P('2027-05-01')); assert.equal(iso(s.a), '2027-05-04'); assert.equal(s.d, 3); assert.ok(s.skip) });
t('fst: préstamo el 28-abr-2027 falta 6 días a la del 4-may (proporcional 6/14)', () => { const s = fst(P('2027-04-28')); assert.equal(s.d, 6); assert.ok(!s.skip); assert.ok(Math.abs(s.mf - 6 / 14) < 1e-9) });
console.log(ok + ' ok, ' + mal + ' fallas'); process.exit(mal ? 1 : 0);
