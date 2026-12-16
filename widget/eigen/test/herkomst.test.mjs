// "Hoe heb je ons gevonden?" + herkomst in de aanvraag (opdracht Daniël 16-12-2026). node --test widget/eigen/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const kern = fs.readFileSync(fileURLToPath(new URL('../boeking-kern.js', import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const html = fs.readFileSync(fileURLToPath(new URL('../../eigen.html', import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const stuk = (van, tot) => { const a = kern.indexOf(van), b = kern.indexOf(tot, a); assert.ok(a >= 0 && b > a, van); return kern.slice(a, b + tot.length); };
const BLOK = stuk('var HOE_KEUZES=', '  return h}');

function laad(lang, opslag = {}, htmlLang = lang) {
  const X = {};
  const sessionStorage = { getItem: (k) => (k in opslag ? opslag[k] : null) };
  const document = { documentElement: { lang: htmlLang } };
  return new Function('lang', 'X', 'sessionStorage', 'document', BLOK + '\nreturn { X, HOE_KEUZES, herkomst };')(lang, X, sessionStorage, document);
}
// zelfde sleutels als GEVONDEN in Het grote boek (worker/src/herkomst.js)
const GEVONDEN = ['google', 'google-maps', 'ai', 'acsi', 'gids', 'social', 'vrienden', 'eerder', 'anders'];

test('keuzelijst in 4 talen: zelfde sleutels als de server, FR tu, DE Sie, geen spatie voor leestekens', () => {
  for (const lang of ['nl', 'fr', 'en', 'de']) {
    const { X, HOE_KEUZES } = laad(lang);
    assert.deepEqual(HOE_KEUZES, GEVONDEN);
    assert.deepEqual(Object.keys(X.hoeOpt), GEVONDEN, lang);
    for (const s of [X.hoe, X.hoeKies, X.hoeAnders, ...Object.values(X.hoeOpt)]) { assert.ok(s, lang); assert.doesNotMatch(s, / [!?:;]/, lang + ': ' + s); }
    assert.match(X.hoe, /optioneel|facultatif|optional/);
  }
  const fr = laad('fr').X, de = laad('de').X;
  assert.doesNotMatch([fr.hoe, fr.hoeAnders, ...Object.values(fr.hoeOpt)].join(' '), /\bvous\b|\bvotre\b|\bvos\b/i);
  assert.match(de.hoe, /\bSie\b/);
  assert.doesNotMatch([de.hoe, de.hoeAnders, ...Object.values(de.hoeOpt)].join(' '), /\bdu\b|\bdein/i);
  assert.equal(laad('nl').X.hoe, 'Hoe heb je ons gevonden? (optioneel)');
});
test('herkomst: alleen de bron uit sessionStorage + taal van de site; klik-id nooit, alleen een vlag', () => {
  let h = laad('nl', { 'tdw-bron': JSON.stringify({ source: 'google', medium: 'cpc', campaign: '2027-pasen', gclid: 1, ref: 'google.be', lp: '/nl/' }) }, 'nl-BE').herkomst();
  assert.deepEqual(h, { source: 'google', medium: 'cpc', campaign: '2027-pasen', ref: 'google.be', lp: '/nl/', gclid: 1, taal: 'nl' });
  h = laad('de', { 'tdw-bron': JSON.stringify({ gclid: 'EAIaIQ-echte-klik-id' }) }).herkomst();
  assert.deepEqual(h, { gclid: 1, taal: 'de' });
  assert.deepEqual(laad('fr', {}).herkomst(), { taal: 'fr' }, 'geen bron = direct (server)');
  assert.deepEqual(laad('en', { 'tdw-bron': '{kapot' }).herkomst(), { taal: 'en' }, 'kapotte opslag breekt niets');
});
test('eigen.html: veld in het formulier, niet verplicht, vrij veld max. 100 alleen bij anders; aanvraag stuurt hoe_gevonden, hoe_tekst en herkomst', () => {
  assert.ok(html.includes("+hoeHtml()+'</div>'"), 'veld na de opmerking');
  assert.match(html, /<select id="tdw-hoe">/);
  assert.doesNotMatch(stuk('function hoeHtml(){', 'function rowsHtml'), /required/);
  assert.match(html, /veld\('hoe_tekst',X\.hoeAnders,'text','off',0,' maxlength="100"'\)/);
  assert.match(html, /hoe_gevonden:v\.hoe\|\|undefined,hoe_tekst:v\.hoe==='anders'\?String\(v\.hoe_tekst\|\|''\)\.trim\(\)\.slice\(0,100\)\|\|undefined:undefined,herkomst:herkomst\(\)/);
  assert.match(html, /S\.values\.hoe=el\.value/);
});
