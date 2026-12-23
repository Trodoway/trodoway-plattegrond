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
const PAD = lees('../../widget.html').match(/^(var|const) SITE_SLUG=.*$/m)[0] + '\n' + lees('../../widget.html').match(/^function sitePath\(.*$/m)[0];
const TALEN = ['nl', 'fr', 'en', 'de'];
/** het dinerkader met nagebootste avonden {datum:status}; geen server, geen browser */
function maak(lang, avonden, { aankomst = '2027-06-11', vertrek = '2027-06-14', adults = 2, children = 0, prijzen } = {}) {
  const lijst = Object.entries(avonden).map(([datum, status]) => ({ datum, status, aankomstdag: datum === aankomst, prijzen: prijzen?.[datum] || { volw: 39, kind: 19, baby: 0 } }));
  return new Function('lang', 'S', 'lijst', `var root={querySelector:function(){return null}},post=function(){return new Promise(function(){})};
    function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')} function eur(n){return '€ '+n} function datum(s){return s} function focusNa(){} ${GF}
    var T={newWin:'(nieuw venster)'}; ${PAD}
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
test('aantallen uit de boeking; kinderen pas na hun leeftijd (12 jaar = volwassene bij het diner), nooit gegokt', () => {
  const x = maak('nl', DRIE, { children: 3 }), aantal = (i) => { const k = x.keuze()[i]; return [k.volw, k.kind, k.baby]; };
  x.kies('2027-06-11'); assert.deepEqual(aantal(0), [2, 0, 0]); assert.equal((x.kaarten().match(/data-dnlft/g) || []).length, 3);
  x.S.dnLft = ['baby', 'kind', '']; assert.deepEqual(aantal(0), [2, 1, 1]); x.S.dnLft[2] = 'volw'; assert.deepEqual(aantal(0), [3, 1, 1]);
  x.kies('2027-06-12'); assert.deepEqual(aantal(1), [3, 1, 1]);
  assert.doesNotMatch(maak('nl', DRIE).kaarten(), /data-dnlft/);
});
test('zelf aangepaste avond blijft staan; andere avonden lopen mee als de boeking wijzigt; dieetwensen gaan mee naar de volgende avond', () => {
  const x = maak('nl', DRIE), n = () => x.keuze().map((k) => [k.volw, k.kind, k.dieet]);
  x.kies('2027-06-11'); Object.assign(x.S.dn.keuze['2027-06-11'], { volw: 1, eigen: true, dieet: 'vegetarisch' });
  x.kies('2027-06-12'); assert.deepEqual(n(), [[1, 0, 'vegetarisch'], [2, 0, 'vegetarisch']]);
  x.S.adults = 4; x.S.children = 1; x.S.dnLft = ['kind']; assert.deepEqual(n(), [[1, 0, 'vegetarisch'], [4, 1, 'vegetarisch']]);
  x.S.children = 0; assert.deepEqual(n(), [[1, 0, 'vegetarisch'], [4, 0, 'vegetarisch']]);
  x.kies('2027-06-11'); assert.deepEqual(n(), [[4, 0, 'vegetarisch']]); x.kies('2027-06-11'); assert.deepEqual(n()[0], [1, 0, 'vegetarisch']);
});
test('meer dan 8 uit de boeking: melding staat er meteen, avond gaat niet mee', () => {
  const x = maak('nl', DRIE, { adults: 6, children: 3 }); x.S.dnLft = ['kind', 'kind', 'volw']; x.kies('2027-06-11');
  assert.ok(x.kaarten().includes(x.DN.fMax)); assert.equal(x.keuze(), undefined);
});
test('weghalen is een knop met naam en datum, zonder fieldset/legend', () => {
  for (const l of TALEN) { const x = maak(l, DRIE); x.kies('2027-06-11'); const h = x.kaarten(); assert.ok(h.includes('aria-label="' + x.DN.weg + ': ')); assert.doesNotMatch(h, /<(fieldset|legend)/); }
});
test('alleen de weken van het verblijf; dagen erbuiten en dagen zonder diner zijn geen knop', () => {
  const cellen = (h) => (h.match(/class="tdw-dn-dag[ "]/g) || []).length, knoppen = (h) => (h.match(/<button/g) || []).length;
  let h = maak('nl', DRIE).kal(); assert.equal(cellen(h), 7); assert.equal(knoppen(h), 3);
  h = maak('nl', { '2027-06-12': 'vrij' }, { aankomst: '2027-06-09', vertrek: '2027-06-13' }).kal(); assert.equal(cellen(h), 7); assert.equal(knoppen(h), 1);
  h = maak('nl', { '2027-06-11': 'vrij', '2027-06-14': 'vrij' }).kal(); assert.equal(knoppen(h), 1, 'vertrekdag telt niet');
  h = maak('nl', { '2027-07-30': 'vrij', '2027-08-06': 'vrij' }, { aankomst: '2027-07-26', vertrek: '2027-08-09' }).kal(); assert.equal(cellen(h), 14); assert.match(h, /juli – augustus 2027/);
});
test('link naar de gastropubpagina in de juiste taal, in een nieuw venster en dat staat erbij', () => {
  const U = { nl: '/etendrinken', fr: '/fr/manger-boire', en: '/en/food-drink', de: '/de/essen-trinken' };
  for (const l of TALEN) { const a = maak(l, DRIE).blok().match(/<p class="tdw-dn-pub">.*?<\/p>/)[0]; assert.ok(a.includes(`href="${U[l]}" target="_blank" rel="noopener"`), a); assert.ok(a.includes('(nieuw venster)')); }
});
test('alles vol: melding, niets te kiezen', () => { const x = maak('nl', { '2027-06-11': 'vol' }); assert.equal(x.stand(), x.DN.allesvol); });
test('verschillende prijzen: per avond tonen in plaats van bovenaan', () => {
  const x = maak('nl', { '2026-12-31': 'vrij', '2027-01-01': 'vrij' }, { aankomst: '2026-12-31', vertrek: '2027-01-02', prijzen: { '2027-01-01': { volw: 35, kind: 19 } } });
  assert.doesNotMatch(x.blok(), /€ 39/); x.kies('2027-01-01'); assert.match(x.kaarten(), /€ 35/);
  assert.ok(x.blok().includes('feestdagenmenu')); assert.doesNotMatch(x.blok(), /Borrelplank/);
});
