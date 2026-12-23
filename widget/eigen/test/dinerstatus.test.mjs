// Dinerkader met kalender (concept 23-12-2026): status per dag zoals de restaurantreserveringen, meerdere avonden aantikken, teksten in 4 talen.
// node --test widget/eigen/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const lees = (p) => fs.readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const kern = lees('../boeking-kern.js');
const stuk = (van, tot) => { const a = kern.indexOf(van), b = kern.indexOf(tot, a); assert.ok(a >= 0 && b > a, van); return kern.slice(a, b); };
const CODE = stuk('var DN_SYM=', 'function dinerStop(');
const GF = lees('../../widget.html').match(/^function gf\(.*$/m)[0];
const TALEN = ['nl', 'fr', 'en', 'de'];
/** het dinerkader met nagebootste avonden {datum:status}; geen server, geen browser */
function maak(lang, avonden, { aankomst = '2027-06-11', vertrek = '2027-06-14', adults = 2, children = 0, prijzen } = {}) {
  const lijst = Object.entries(avonden).map(([datum, status]) => ({ datum, status, aankomstdag: datum === aankomst, prijzen: prijzen?.[datum] || { volw: 39, kind: 19, baby: 0 } }));
  return new Function('lang', 'S', 'lijst', `var root={querySelector:function(){return null}},post=function(){return new Promise(function(){})};
    function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')} function eur(n){return '€ '+n} function datum(s){return s} function focusNa(){} ${GF}
    ${CODE}
    S.dn=Object.assign(dinerLeeg(S.arrival+'|'+S.departure),{aan:true,avonden:lijst,tijd:'18:30'});
    return {S:S,DN:DN,blok:dinerBlok,kal:dinerKal,kies:dinerKies,keuze:dinerKeuze,stand:dinerStand,kaarten:dinerKaarten}`)(lang, { arrival: aankomst, departure: vertrek, adults, children }, lijst);
}
const DRIE = { '2027-06-11': 'vrij', '2027-06-12': 'bijna', '2027-06-13': 'vol' };
const WOORDEN = { nl: ['vrij', 'bijna vol', 'vol'], fr: ['libre', 'presque complet', 'complet'], en: ['available', 'almost full', 'full'], de: ['frei', 'fast voll', 'ausgebucht'] };
const knop = (h, d) => h.match(new RegExp(`<button[^>]*data-dndag="${d}"[\\s\\S]*?</button>`))?.[0];

for (const l of TALEN) test(`${l}: woord en teken per dag gelijk aan de restaurantreserveringen, vol niet kiesbaar`, () => {
  const x = maak(l, DRIE), h = x.kal();
  Object.keys(DRIE).forEach((d, i) => { const k = knop(h, d); assert.ok(k.includes(`: ${WOORDEN[l][i]}"`), k); assert.ok(k.includes(['✓', '!', '✕'][i]), k); });
  assert.match(knop(h, '2027-06-13'), /aria-disabled="true"/); assert.match(knop(h, '2027-06-11'), /aria-pressed="false"/);
  x.kies('2027-06-13'); assert.deepEqual(x.S.dn.keuze, {}); assert.equal(x.keuze(), undefined);
});
test('teksten: zelfde sleutels in 4 talen, geen spatie voor leestekens, geen rust/stilte, FR tu, DE Sie', () => {
  const plat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? plat(v, p + k + '.') : [[p + k, v]]));
  const nl = plat(maak('nl', DRIE).DN).map((x) => x[0]);
  for (const l of TALEN) {
    const t = plat(maak(l, DRIE).DN); assert.deepEqual(t.map((x) => x[0]), nl, l);
    for (const [k, v] of t) { assert.ok(v.trim(), k); assert.doesNotMatch(v, / [!?:;]/, `${l}.${k}`); assert.doesNotMatch(v, /\b(rust|rustig|stilte|calme|silence|quiet|Ruhe|Stille)\b/i, `${l}.${k}`); assert.doesNotMatch(v, /€|\d+ ?euro/i, `prijs hoort uit het dinersysteem te komen: ${l}.${k}`); }
  }
  assert.doesNotMatch(JSON.stringify(maak('fr', DRIE).DN), /\b(votre|vos)\b/i); assert.doesNotMatch(JSON.stringify(maak('de', DRIE).DN), /\b(du|dein|deine)\b/);
});
test('niets gekozen: geen diner in de aanvraag en dat staat er ook', () => { const x = maak('nl', DRIE); assert.equal(x.keuze(), undefined); assert.equal(x.stand(), x.DN.geen); assert.doesNotMatch(x.blok(), /<select/); });
test('eerste avond neemt de volwassenen over, tweede avond de aantallen en dieetwensen van de vorige; uitzetten en weer aantikken bewaart de aantallen', () => {
  const x = maak('nl', DRIE, { children: 1 });
  x.kies('2027-06-11'); assert.deepEqual(x.S.dn.keuze['2027-06-11'], { volw: 2, kind: 0, baby: 0, dieet: '' }); assert.ok(x.kaarten().includes(x.DN.kinderen));
  Object.assign(x.S.dn.keuze['2027-06-11'], { kind: 1, dieet: 'vegetarisch' });
  x.kies('2027-06-12'); assert.deepEqual(x.keuze().map((k) => [k.datum, k.volw, k.kind, k.dieet]), [['2027-06-11', 2, 1, 'vegetarisch'], ['2027-06-12', 2, 1, 'vegetarisch']]);
  x.S.dn.keuze['2027-06-12'].kind = 0; assert.equal(x.S.dn.keuze['2027-06-11'].kind, 1);
  x.kies('2027-06-11'); assert.deepEqual(x.keuze().map((k) => k.datum), ['2027-06-12']);
  x.kies('2027-06-11'); assert.equal(x.S.dn.keuze['2027-06-11'].dieet, 'vegetarisch');
});
test('alleen de weken van het verblijf; dagen erbuiten en dagen zonder diner zijn geen knop', () => {
  const cellen = (h) => (h.match(/class="tdw-dn-dag[ "]/g) || []).length, knoppen = (h) => (h.match(/<button/g) || []).length;
  let h = maak('nl', DRIE).kal(); assert.equal(cellen(h), 7); assert.equal(knoppen(h), 3);
  h = maak('nl', { '2027-06-12': 'vrij' }, { aankomst: '2027-06-09', vertrek: '2027-06-13' }).kal(); assert.equal(cellen(h), 7); assert.equal(knoppen(h), 1);
  h = maak('nl', { '2027-06-11': 'vrij', '2027-06-14': 'vrij' }).kal(); assert.equal(knoppen(h), 1, 'vertrekdag telt niet');
  h = maak('nl', { '2027-07-30': 'vrij', '2027-08-06': 'vrij' }, { aankomst: '2027-07-26', vertrek: '2027-08-09' }).kal(); assert.equal(cellen(h), 14); assert.match(h, /juli – augustus 2027/);
});
test('alles vol: melding, niets te kiezen', () => { const x = maak('nl', { '2027-06-11': 'vol' }); assert.equal(x.stand(), x.DN.allesvol); });
test('verschillende prijzen: per avond tonen in plaats van bovenaan', () => {
  const x = maak('nl', { '2026-12-31': 'vrij', '2027-01-01': 'vrij' }, { aankomst: '2026-12-31', vertrek: '2027-01-02', prijzen: { '2027-01-01': { volw: 35, kind: 19 } } });
  assert.doesNotMatch(x.blok(), /€ 39/); x.kies('2027-01-01'); assert.match(x.kaarten(), /€ 35/);
  assert.ok(x.blok().includes('feestdagenmenu')); assert.doesNotMatch(x.blok(), /Borrelplank/);
});
