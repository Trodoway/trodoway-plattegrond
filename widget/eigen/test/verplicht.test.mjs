// Verplichte velden (keuze Daniël 19-12-2026): teksten in 4 talen, alle fouten tegelijk, telefoon verplicht, knop altijd klikbaar.
// node --test widget/eigen/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const kern = fs.readFileSync(fileURLToPath(new URL('../boeking-kern.js', import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const stuk = (van, tot) => { const a = kern.indexOf(van), b = kern.indexOf(tot, a); assert.ok(a >= 0 && b > a, van); return kern.slice(a, b); };
const EXV_BLOK = stuk('var EXV=', '/* ---------- servermeldingen');
function teksten(lang) { const X = {}; new Function('lang', 'X', EXV_BLOK)(lang, X); return X; }
const TALEN = ['nl', 'fr', 'en', 'de'];

test('teksten verplichte velden: zelfde sleutels in NL, FR, EN, DE en niets leeg', () => {
  const nl = Object.keys(teksten('nl')).sort();
  for (const l of TALEN) { const X = teksten(l); assert.deepEqual(Object.keys(X).sort(), nl, l); for (const k of nl) assert.ok(String(X[k]).trim(), `${l}.${k}`); }
});
test('geen spatie voor leestekens (ook niet in het Frans)', () => {
  for (const l of TALEN) for (const [k, v] of Object.entries(teksten(l))) assert.doesNotMatch(v, / [!?:;]/, `${l}.${k}: "${v}"`);
});
test('FR in tu-vorm, DE in Sie-vorm', () => {
  const fr = Object.values(teksten('fr')).join(' '), de = Object.values(teksten('de')).join(' ');
  assert.doesNotMatch(fr, /\b(vous|votre|vos)\b/i); assert.match(fr, /\b(ton|ta|tu)\b/);
  assert.doesNotMatch(de, /\b(du|dein|deine)\b/); assert.match(de, /\bSie\b/);
});
test('geen "rust" of "stilte" in de teksten', () => {
  for (const l of TALEN) assert.doesNotMatch(Object.values(teksten(l)).join(' '), /\b(rust|stilte|calme|silence|quiet|Ruhe|Stille)\b/i, l);
});

/** fouten2() met een nagebootste toestand */
function fouten(waarden, extra = {}) {
  const X = teksten('nl'); Object.assign(X, { fPc: 'PC', fPlaats: 'PLAATS' });
  const S = { values: { voornaam: '', achternaam: '', email: '', telefoon: '', land: '', postcode: '', huisnummer: '', adres: '', gemeente: '', bedrijf: '', ...waarden }, opBedrijf: false, agree: false, agreeP: false, toon2: false, raak2: {}, ...extra };
  return new Function('S', 'X', stuk('var EMAIL_RE=', 'function toonFout2') + 'return fouten2();')(S, X);
}
const VOL = { voornaam: 'An', achternaam: 'Voorbeeld', email: 'an@example.com', telefoon: '+32 470 00 00 00', land: 'BE', postcode: '6687', gemeente: 'Bertogne' };

test('leeg formulier: alle verplichte vakken tegelijk, in de volgorde van het formulier', () => {
  assert.deepEqual(Object.keys(fouten({})), ['voornaam', 'achternaam', 'email', 'telefoon', 'land', 'postcode', 'gemeente', 'agree', 'agreeP']);
});
test('alles goed: geen fouten', () => assert.deepEqual(fouten(VOL, { agree: true, agreeP: true }), {}));
test('telefoon verplicht en minstens 6 cijfers; e-mail leeg of fout = andere melding', () => {
  const X = teksten('nl');
  assert.equal(fouten({ ...VOL, telefoon: '' }, { agree: true, agreeP: true }).telefoon, X.fTel);
  assert.equal(fouten({ ...VOL, telefoon: '12 34' }, { agree: true, agreeP: true }).telefoon, X.fTelKort);
  assert.equal(fouten({ ...VOL, email: 'an@voorbeeld' }, { agree: true, agreeP: true }).email, X.fEmailFout);
  assert.equal(fouten({ ...VOL, email: '' }, { agree: true, agreeP: true }).email, X.fEmail);
});
test('op bedrijfsnaam: bedrijf, straat en huisnummer verplicht', () => {
  assert.deepEqual(Object.keys(fouten(VOL, { agree: true, agreeP: true, opBedrijf: true })), ['huisnummer', 'adres', 'bedrijf']);
});
test('knop altijd klikbaar, teller boven de knop, telefoon met *', () => {
  const render = stuk('function render(){', '// reservelijst (concept');
  assert.doesNotMatch(render, /disabled aria-disabled/);
  assert.ok(render.indexOf('tdw-teller-w') < render.indexOf('id="tdw-book"'), 'teller vóór de knop');
  assert.match(kern, /veld\('telefoon',X\.tel,'tel','tel',1\)/);
  const form = stuk('function formHtml(){', 'function hoeHtml(){');
  const volg = ["veld('voornaam'", "veld('achternaam'", "veld('email'", "veld('telefoon'", "veld('land'"].map((x) => form.indexOf(x));
  assert.deepEqual([...volg].sort((a, b) => a - b), volg, 'naam, e-mail, telefoon vóór het adres');
});
test('stap 1: volwassenen, kinderen, data en kampeermiddel met * en melding bij het veld', () => {
  const bar = stuk('function searchBar(){', 'function ster(){');
  for (const k of ['volw', 'kind', 'data', 'equip', 'len', 'tent']) assert.match(bar, new RegExp(`melding1\\('${k}'\\)`), k);
  assert.ok((bar.match(/ster\(\)/g) || []).length >= 6);
});
