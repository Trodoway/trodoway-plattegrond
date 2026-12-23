// Livegang stap 3 (10-12-2026): servermeldingen van /boek/api (melding/meldingen met code) in NL/FR (tu)/EN/DE (Sie).
// node --test widget/eigen/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const kern = fs.readFileSync(fileURLToPath(new URL('../boeking-kern.js', import.meta.url)), 'utf8');
const blok = kern.slice(kern.indexOf('var MELD='), kern.indexOf('/* ---------- hulpjes ---------- */'));
// codes die worker/src/meldingen.js (trodoway-boeking, concept/livegang) kan teruggeven
const CODES = ['min_verblijf', 'max_verblijf', 'gesloten', 'niet_open', 'geen_prijs', 'geen_aankomst', 'geen_vertrek', 'min_vooraf', 'max_vooraf', 'personen_max', 'personen_min',
  'personen_geen', 'personen_volw', 'personen_kind', 'max_honden', 'optie_max', 'vol', 'geen_plek_vrij', 'plek_net_bezet', 'plek_vanaf', 'plek_tot', 'plek_niet_online',
  'middel_type', 'middel_plek', 'plek_te_kort', 'periode_ongeldig', 'te_lang', 'naam_ontbreekt', 'email_ongeldig', 'akkoord_nodig', 'land_ontbreekt',
  'accommodatie_onbekend', 'accommodatie_niet_online', 'te_vaak', 'voucher_onbekend', 'voucher_ongeldig', 'voucher_verlopen', 'voucher_nog_niet', 'voucher_op', 'ongeldige_aanvraag',
  'tentmaat_ontbreekt', 'tent_plek_te_klein', 'tent_geen_plek', // concept/tentmaat-plekkeuze (14-12-2026)
  'postcode_ontbreekt', 'plaats_ontbreekt', 'adres_bedrijf_ontbreekt']; // concept/adresblok (16-12-2026)

const mwBlok = kern.slice(kern.indexOf('var MAAT='), kern.indexOf('function maatGetal('));
function maak(lang, equip = 'tent') {
  const X = { fVolw: 'VOLW', fKind: 'KIND', vol: 'VOL', weg: 'WEG', vfout: 'VFOUT', fPc: 'PC', fPlaats: 'PL', fBedrijf: 'BA' }, T = { err: 'ERR' };
  const datum = (s) => 'D(' + s + ')', num = (v) => String(v).replace('.', lang === 'en' ? '.' : ',');
  return new Function('lang', 'X', 'T', 'datum', 'num', 'maatTekst', 'tentTekst', 'S', mwBlok + blok + '\nreturn { MELD, meldTekst, meldTeksten };')(lang, X, T, datum, num, (a, b) => num(a) + ' × ' + num(b) + ' m', () => '', { equip });
}

test('elke servercode heeft een tekst in NL, FR, EN en DE', () => {
  for (const lang of ['nl', 'fr', 'en', 'de']) {
    const { meldTekst } = maak(lang);
    for (const code of CODES) {
      const s = meldTekst({ code, nachten: 3, dagen: 2, aantal: 6, datum: '2027-06-01', plek: '52', plek_lengte: 8, lengte: 9.5, optie: 'Bijzettentje', tent_lengte: 7.25, tent_breedte: 5 });
      assert.ok(s && !/\{|\}/.test(s), `${lang}/${code}: ${s}`);
      assert.doesNotMatch(s, / [!?:;]/, `${lang}/${code}: nooit een spatie voor ! ? : ;`);
    }
  }
});
test('parameters worden ingevuld (minimumverblijf, plek vanaf 1-6, te kort)', () => {
  assert.equal(maak('fr').meldTekst({ code: 'min_verblijf', nachten: 3, datum: '2027-03-25' }), 'Pour une arrivée le D(2027-03-25), le séjour minimum est de 3 nuits.');
  assert.equal(maak('de').meldTekst({ code: 'plek_vanaf', plek: '52', datum: '2027-06-01' }), 'Platz 52 ist ab dem D(2027-06-01) buchbar.');
  assert.equal(maak('en').meldTekst({ code: 'plek_te_kort', plek: '8', plek_lengte: 13, lengte: 14.5 }), 'Pitch 8 is 13 m long, your camping gear 14.5 m. Please choose another pitch.');
  assert.equal(maak('nl').meldTekst({ code: 'gesloten', datums: ['2027-10-05', '2027-10-06'] }), 'De camping is gesloten op D(2027-10-05), D(2027-10-06).');
  assert.equal(maak('nl').meldTekst({ code: 'personen_volw' }), 'VOLW', 'bestaande tekst van de widget');
  assert.equal(maak('nl').meldTekst({ code: 'tent_plek_te_klein', plek: '43', tent_lengte: 7.25, tent_breedte: 5 }), 'Plek 43 is te klein voor je tent van 7,25 × 5 m. Kies een andere plek of laat ons kiezen.');
});
test('vouwwagen en daktent: de maatmeldingen noemen het juiste kampeermiddel in elke taal, nergens nog "tent" alleen', () => {
  const m = (lang, equip, code) => maak(lang, equip).meldTekst({ code, plek: '43', tent_lengte: 7, tent_breedte: 5 });
  assert.equal(m('nl', 'folding', 'tentmaat_ontbreekt'), 'Vul de lengte en de breedte van je vouwwagen in (in meter, inclusief luifel).');
  assert.equal(m('nl', 'rooftop', 'tent_plek_te_klein'), 'Plek 43 is te klein voor je daktent van 7 × 5 m. Kies een andere plek of laat ons kiezen.');
  assert.equal(m('fr', 'folding', 'tentmaat_ontbreekt'), 'Indique la longueur et la largeur de ta caravane pliante (en mètres, auvent compris).');
  assert.equal(m('en', 'rooftop', 'tent_geen_plek'), 'No free pitch large enough for your roof tent of 7 × 5 m.');
  assert.equal(m('de', 'folding', 'tent_plek_te_klein'), 'Platz 43 ist zu klein für Ihren Faltcaravan von 7 × 5 m. Wählen Sie einen anderen Platz oder lassen Sie uns wählen.');
  assert.equal(m('de', 'rooftop', 'tentmaat_ontbreekt'), 'Bitte geben Sie Länge und Breite Ihres Dachzeltes ein (in Metern, mit Vordach).');
  for (const lang of ['nl', 'fr', 'en', 'de']) for (const c of ['tentmaat_ontbreekt', 'tent_plek_te_klein', 'tent_geen_plek']) for (const e of ['rooftop', 'folding']) assert.notEqual(m(lang, e, c), m(lang, 'tent', c), `${lang}/${e}/${c}`);
});
test('FR in tu-vorm, DE in Sie-vorm', () => {
  const { MELD } = maak('nl');
  assert.doesNotMatch(Object.values(MELD.fr).join(' '), /\bvous\b|\bvotre\b|\bvos\b/i);
  assert.doesNotMatch(Object.values(MELD.de).join(' '), /\bdu\b|\bdein/i);
});
test('onbekende code: null (de widget valt terug op de oude weergave)', () => {
  const { meldTekst, meldTeksten } = maak('nl');
  assert.equal(meldTekst({ code: 'onbekend' }), null);
  assert.equal(meldTeksten([{ code: 'min_verblijf', nachten: 2, datum: '2027-07-10' }, { code: 'onbekend' }]), null);
  assert.deepEqual(meldTeksten([{ code: 'vol' }, { code: 'personen_max', aantal: 6 }], true), ['Met dit aantal personen kun je niet online op één plek boeken. Pas het aantal aan of mail ons op info@trodoway.be.']);
});
