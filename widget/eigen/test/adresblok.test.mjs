// Adresblok (besluit Daniël 16-12-2026): teksten in 4 talen, verplichte velden, bedrijfsregel en het opzoeken van straat/plaats na de postcode.
// node --test widget/eigen/test/   (geen netwerk: fetch wordt nagebootst)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const kern = fs.readFileSync(fileURLToPath(new URL('../boeking-kern.js', import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const html = fs.readFileSync(fileURLToPath(new URL('../../eigen.html', import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const stuk = (van, tot) => { const a = kern.indexOf(van), b = kern.indexOf(tot, a); assert.ok(a >= 0 && b > a, van); return kern.slice(a, b); };
const EXA_BLOK = stuk('var EXA=', '/* ---------- servermeldingen');
const ADRES_BLOK = stuk('var ZIPPO=', 'function formHtml(){');

function teksten(lang) { const X = {}; new Function('lang', 'X', EXA_BLOK)(lang, X); return X; }

/** De adresfuncties met een nagebootste toestand, pagina en fetch. */
function adres(waarden, antwoorden = {}) {
  const S = { values: { land: '', postcode: '', huisnummer: '', adres: '', gemeente: '', bedrijf: '', ...waarden }, autoAddr: {}, addrKey: '', opBedrijf: false };
  const velden = {}, gevraagd = [];
  const root = { querySelector: (sel) => velden[sel] || (velden[sel] = { value: '' }) };
  const fetch = (u) => { gevraagd.push(u); const k = Object.keys(antwoorden).find((x) => u.includes(x)); return Promise.resolve(k ? { ok: true, json: () => Promise.resolve(antwoorden[k]) } : { ok: false }); };
  const timers = []; const setTimeout = (f) => { timers.push(f); return timers.length; };
  const X = teksten('nl');
  const f = new Function('S', 'root', 'fetch', 'setTimeout', 'clearTimeout', 'X', 'document', ADRES_BLOK + '\nreturn { setVal, lookupAddr, adresNodig, bedrijfVol };')(S, root, fetch, setTimeout, () => {}, X, {});
  const draai = async () => { while (timers.length) timers.shift()(); await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r)); };
  return { S, f, velden, gevraagd, draai, X };
}

test('teksten adresblok in NL, FR (tu), EN en DE (Sie), zonder spatie voor ! ? : ;', () => {
  const nl = teksten('nl');
  for (const lang of ['nl', 'fr', 'en', 'de']) {
    const X = teksten(lang);
    assert.deepEqual(Object.keys(X).sort(), Object.keys(nl).sort(), lang + ': zelfde sleutels');
    for (const [k, s] of Object.entries(X)) { assert.ok(s && typeof s === 'string', `${lang}/${k}`); assert.doesNotMatch(s, / [!?:;]/, `${lang}/${k}`); }
  }
  assert.doesNotMatch(Object.values(teksten('fr')).join(' '), /\bvous\b|\bvotre\b|\bvos\b/i);
  assert.doesNotMatch(Object.values(teksten('de')).join(' '), /\bdu\b|\bdein/i);
  assert.equal(teksten('nl').opBedrijf, 'Boeken op bedrijfsnaam (factuur)');
});
test('verplicht: postcode en plaats; straat en huisnummer alleen bij op bedrijfsnaam met bedrijf ingevuld', () => {
  const { S, f, X } = adres({});
  assert.equal(f.adresNodig(), X.fPc);
  S.values.postcode = '6687'; assert.equal(f.adresNodig(), X.fPlaats);
  S.values.gemeente = 'Bertogne'; assert.equal(f.adresNodig(), '', 'straat en huisnummer optioneel');
  S.opBedrijf = true; assert.equal(f.adresNodig(), '', 'vinkje zonder bedrijfsnaam');
  S.values.bedrijf = 'Bos bv'; assert.equal(f.adresNodig(), X.fBedrijf);
  S.values.adres = 'Rue'; assert.equal(f.adresNodig(), X.fBedrijf, 'huisnummer ook');
  S.values.huisnummer = '1'; assert.equal(f.adresNodig(), '');
  S.opBedrijf = false; S.values.adres = ''; assert.equal(f.adresNodig(), '', 'vinkje uit: bedrijf telt niet');
});
test('NL: postcode + huisnummer vult straat en plaats aan via PDOK', async () => {
  const a = adres({ land: 'NL', postcode: '1234 ab', huisnummer: '12a' }, { 'api.pdok.nl': { response: { docs: [{ straatnaam: 'Dorpsstraat', woonplaatsnaam: 'Ergens' }] } } });
  a.f.lookupAddr(); await a.draai();
  assert.match(a.gevraagd[0], /fq=type:adres&q=postcode%3A1234AB%20and%20huisnummer%3A12$/);
  assert.equal(a.S.values.adres, 'Dorpsstraat'); assert.equal(a.S.values.gemeente, 'Ergens');
  assert.equal(a.velden['#tdw-v-adres'].value, 'Dorpsstraat'); assert.equal(a.velden['#tdw-v-gemeente'].value, 'Ergens');
});
test('BE en DE: plaats via zippopotam; FR via geo.api.gouv.fr; ongeldig formaat of land zonder dienst = niets vragen', async () => {
  let a = adres({ land: 'BE', postcode: '6687' }, { 'api.zippopotam.us/be/6687': { places: [{ 'place name': 'Bertogne' }] } });
  a.f.lookupAddr(); await a.draai(); assert.equal(a.S.values.gemeente, 'Bertogne');
  a = adres({ land: 'FR', postcode: '75001' }, { 'geo.api.gouv.fr/communes': [{ nom: 'Paris' }] });
  a.f.lookupAddr(); await a.draai(); assert.equal(a.S.values.gemeente, 'Paris');
  for (const w of [{ land: 'NL', postcode: '1234' }, { land: 'FR', postcode: '7500' }, { land: 'XX', postcode: '12345' }, { land: 'BE', postcode: '66' }, { land: '', postcode: '6687' }]) {
    a = adres(w); a.f.lookupAddr(); await a.draai(); assert.equal(a.gevraagd.length, 0, JSON.stringify(w));
  }
});
test('aanvullen alleen als het veld leeg is of nog de vorige automatische waarde heeft; geen antwoord = stil', async () => {
  const a = adres({ land: 'BE', postcode: '6687', gemeente: 'Mijn dorp' }, { 'zippopotam.us/be/6687': { places: [{ 'place name': 'Bertogne' }] }, 'zippopotam.us/be/6600': { places: [{ 'place name': 'Bastogne' }] } });
  a.f.lookupAddr(); await a.draai(); assert.equal(a.S.values.gemeente, 'Mijn dorp', 'zelf getypt blijft staan');
  a.S.values.gemeente = ''; a.S.addrKey = ''; a.f.lookupAddr(); await a.draai(); assert.equal(a.S.values.gemeente, 'Bertogne');
  a.S.values.postcode = '6600'; a.f.lookupAddr(); await a.draai(); assert.equal(a.S.values.gemeente, 'Bastogne', 'vorige automatische waarde mag vervangen worden');
  const n = a.gevraagd.length; a.f.lookupAddr(); await a.draai(); assert.equal(a.gevraagd.length, n, 'zelfde postcode niet opnieuw vragen');
  const b = adres({ land: 'BE', postcode: '9999' }); b.f.lookupAddr(); await b.draai(); assert.equal(b.S.values.gemeente, '', 'geen antwoord: niets ingevuld, geen fout');
  // laat antwoord voor een oudere postcode: niets invullen
  let c; // terwijl het antwoord onderweg is, typt de gast een andere postcode
  c = adres({ land: 'BE', postcode: '6687' }, { get 'zippopotam.us/be/6687'() { c.S.addrKey = 'BE|6600|'; return { places: [{ 'place name': 'Bertogne' }] }; } });
  c.f.lookupAddr(); await c.draai();
  assert.equal(c.S.values.gemeente, '', 'antwoord hoort bij een oudere zoekvraag');
});
test('eigen.html: adresblok gebouwd, autocomplete-attributen, velden in de volgorde land, postcode, huisnummer, straat, plaats', () => {
  assert.ok(html.includes(ADRES_BLOK.slice(0, 200)), 'eigen.html is gebouwd uit de huidige kern');
  const form = stuk('function formHtml(){', 'function rowsHtml(){');
  const volg = ["veld('land'", "veld('postcode'", "veld('huisnummer'", "veld('adres'", "veld('gemeente'"].map((x) => form.indexOf(x));
  assert.ok(volg.every((x, i) => x > 0 && (i === 0 || x > volg[i - 1])), 'volgorde ' + volg);
  assert.match(form, /veld\('postcode',X\.postcode,'text','postal-code',1/);
  assert.match(form, /veld\('adres',X\.straat,'text','address-line1',bv/);
  assert.match(form, /veld\('gemeente',X\.plaats,'text','address-level2',1/);
  assert.match(kern, /postcode:tr\('postcode'\),huisnummer:tr\('huisnummer'\),adres:tr\('adres'\),gemeente:tr\('gemeente'\)/, 'adres gaat mee naar /reserveer');
  assert.match(kern, /\['voornaam','achternaam','email','telefoon','land','postcode','huisnummer','adres','gemeente','bedrijf','btw_nummer','kenteken'\]/, '?mijn=1 vult het adres vooraf in');
});
