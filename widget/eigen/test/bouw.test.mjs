// node --test widget/eigen/test/   (snelle controles zonder browser; de browsertest is e2e.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bouw } from '../bouw.mjs';

const p = (x) => fileURLToPath(new URL(x, import.meta.url));
const widget = fs.readFileSync(p('../../widget.html'), 'utf8').replaceAll('\r\n', '\n');
const kern = fs.readFileSync(p('../boeking-kern.js'), 'utf8').replaceAll('\r\n', '\n');
const eigen = fs.readFileSync(p('../../eigen.html'), 'utf8').replaceAll('\r\n', '\n');
const scripts = (h) => [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

test('eigen.html is up-to-date met widget.html + boeking-kern.js', () => assert.equal(eigen, bouw(widget, kern)));
test('geen camping.care-sleutel, -reservering of -betaalpagina in eigen.html', () => {
  assert.doesNotMatch(eigen, /pub_[A-Za-z0-9]{20,}/);
  assert.doesNotMatch(eigen, /booking\.camping\.care|api\.camping\.care\/v21\/reservations|'\/reservations'/);
});
test('alle scripts in eigen.html zijn geldige JavaScript', () => { for (const s of scripts(eigen)) assert.doesNotThrow(() => new Function(s)); });
test('de kaart vraagt beschikbaarheid aan Het grote boek en geen foto\'s aan camping.care', () => {
  assert.match(eigen, /window\.tdwAvail&&!MOCK\)\?window\.tdwAvail\(S\.arrival,S\.departure\)/);
  assert.match(eigen, /function loadMedia\(p\)\{if\(window\.TDW_EIGEN\|\|/);
  assert.match(eigen, /var BOEK_API=String\(window\.TDW_BOEK_API\|\|''\)/);
});
test('stijlen, plattegrond en datumkiezer van widget.html blijven gelijk', () => {
  for (const stuk of [/<style>[\s\S]*?<\/style>/g]) { const a = widget.match(stuk), b = eigen.match(stuk); assert.deepEqual(b, a); }
  assert.ok(eigen.includes('<div id="tdw-map" data-src="https://trodoway.github.io/trodoway-plattegrond/"></div>'));
  assert.ok(eigen.includes('cc-date-range-picker.js"></script>'));
});
test('widget.html (camping.care) zelf is niet veranderd door de bouw', () => assert.match(widget, /var KEY='pub_/));
test('versie.json: motor is het eigen systeem (live sinds 14-12-2026)', () => {
  const v = JSON.parse(fs.readFileSync(p('../../versie.json'), 'utf8').replaceAll('\r\n', '\n'));
  assert.equal(v.motor, 'eigen');
  assert.notEqual(v.extras, true);
});
test('volwassenen verplicht te kiezen, kinderen standaard 0 (Daniël 14-12-2026), kampeermiddelen zoals Het grote boek', () => {
  assert.match(kern, /adults:null,children:0/);
  assert.match(kern, /MIDDEL=\{tent:'tent',camper:'camper',caravan:'caravan',rooftop:'daktent',folding:'vouwwagen'\}/);
  for (const taal of ['nl', 'fr', 'en', 'de']) assert.match(kern, new RegExp(` ${taal}:\\{pers:`));
});
test('datumkiezer zelf gehost: eigen.html laadt widget/vendor, geen CDN; vendor laadt niets van buiten', () => {
  assert.ok(eigen.includes('<script type="module" src="https://trodoway.github.io/trodoway-plattegrond/widget/vendor/cc-date-range-picker.js"></script>'));
  assert.doesNotMatch(eigen, /cdn\.jsdelivr\.net|unpkg\.com|raw\.githubusercontent\.com/);
  const picker = fs.readFileSync(p('../../vendor/cc-date-range-picker.js'), 'utf8').replaceAll('\r\n', '\n');
  const lit = fs.readFileSync(p('../../vendor/lit-3.2.0.js'), 'utf8').replaceAll('\r\n', '\n');
  assert.match(picker, /\} from '\.\/lit-3\.2\.0\.js';/);
  for (const js of [picker, lit]) {
    const imports = [...js.matchAll(/^\s*(?:import|export)[^;'"]*?(?:from\s*)?['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    for (const i of imports) assert.ok(i.startsWith('./'), 'externe import: ' + i);
    assert.doesNotMatch(js, /import\(\s*['"]https?:|@import|fonts\.googleapis/);
  }
  for (const f of ['LICENSE-Apache-2.0.txt', 'NOTICE-camping-care.txt', 'LICENSE-lit-BSD-3-Clause.txt']) assert.ok(fs.existsSync(p('../../vendor/' + f)), f);
});

// ---------- tentmaat en plekkeuze (Daniël 14-12-2026) ----------
function tentDeel(S, lang = 'nl') {
  const blok = kern.slice(kern.indexOf('/* ---------- tentmaat:'), kern.indexOf('function guestLen(){'));
  return new Function('S', 'X', 'lang', blok + '\nreturn { maatGetal, tentVeld, tent, tentTekst, tentNodig, tentPast, teKlein };')(S, { tentNodig: 'NODIG', tentFout: 'FOUT' }, lang);
}
test('tentmaat: komma of punt, 0,5 tot 20 m, hooguit 2 decimalen; verplicht bij een tent, vouwwagen, daktent en caravan', () => {
  const t = tentDeel({ equip: '' });
  for (const [x, v] of [['5', 5], ['4,5', 4.5], ['4.25', 4.25], [' 20 ', 20], ['0,5', 0.5], ['', 0], ['0', 0], ['0,4', 0], ['21', 0], ['-3', 0], ['4,555', 0], ['5m', 0], ['1e1', 0], ['abc', 0]]) assert.equal(t.maatGetal(x), v, JSON.stringify(x));
  assert.equal(tentDeel({ equip: 'tent', tl: '', tb: '' }).tentNodig(), 'NODIG');
  assert.equal(tentDeel({ equip: 'tent', tl: '5', tb: '' }).tentNodig(), 'NODIG');
  assert.equal(tentDeel({ equip: 'tent', tl: '50', tb: '4' }).tentNodig(), 'FOUT');
  assert.equal(tentDeel({ equip: 'tent', tl: '4,5', tb: '3' }).tentNodig(), '');
  assert.equal(tentDeel({ equip: 'camper', tl: '', tb: '' }).tentNodig(), '');
  for (const equip of ['folding', 'rooftop', 'caravan']) {
    assert.equal(tentDeel({ equip, tl: '', tb: '' }).tentNodig(), 'NODIG'); assert.equal(tentDeel({ equip, tl: '5', tb: 'x' }).tentNodig(), 'FOUT');
    assert.equal(tentDeel({ equip, tl: '5', tb: '4' }).tentNodig(), ''); assert.deepEqual(tentDeel({ equip, tl: '5', tb: '4' }).tent(), { l: 5, b: 4 });
  }
  assert.equal(tentDeel({ equip: 'tent', tl: '4,25', tb: '3' }).tentTekst(), '4,25 × 3 m');
  assert.equal(tentDeel({ equip: 'tent', tl: '4,25', tb: '3' }, 'en').tentTekst(), '4.25 × 3 m');
});
test('tent past: draaien mag, samengestelde plek = in één van de delen, onbekende maat blijft kiesbaar', () => {
  const { tentPast } = tentDeel({});
  assert.equal(tentPast('10.5x6.5', { l: 6.5, b: 10.5 }), true);
  assert.equal(tentPast('10.5x6.5', { l: 7, b: 7 }), false);
  assert.equal(tentPast('6x4+5x4.5', { l: 5, b: 4.5 }), true);
  assert.equal(tentPast('6x4+5x4.5', { l: 6, b: 4.5 }), false);
  for (const leeg of [undefined, null, '']) assert.equal(tentPast(leeg, { l: 20, b: 20 }), true);
});
test('te kleine plekken: lijst van de server is leidend, zonder zoekresultaat uit plekken.json', () => {
  const S = { equip: 'tent', tl: '5', tb: '4', pk: { 1: { maat: '4x3' }, 2: { maat: '6x5' }, 3: {} } };
  assert.deepEqual(tentDeel(S).teKlein(), ['1']);
  assert.deepEqual(tentDeel({ ...S, results: { tent_past_niet: [2] } }).teKlein(), ['2']);
  assert.equal(tentDeel({ ...S, equip: 'camper' }).teKlein(), null);
});
test('tentmaat gaat alleen bij een tent, vouwwagen, daktent of caravan mee; geen bedrag van de toeslag in de teksten', () => {
  assert.match(kern, /function vraag\(\)\{var v=vraagBasis\(\),m=tent\(\);if\(metMaat\(\)\)\{v\.kampeermiddel=MIDDEL\[S\.equip\]/);
  const t = kern.slice(kern.indexOf('tentH:'), kern.indexOf('var MELD='));
  assert.doesNotMatch(t, /€|\bEUR\b|\b(rust|stilte|calme|silence|quiet|Ruhe|Stille)\b/);
  for (const k of ['tentH', 'tentHint', 'uitHint', 'vouwHint', 'carHint', 'tentNodig', 'tentFout', 'keuzeH', 'kies_tentplek', 'kies_kampeerplek', 'zelfH', 'zelfKnop', 'kleinWeg', 'tentGroot']) assert.equal(kern.split(k + ":'").length - 1, 4, k);
});

test('geen maximum aantal personen per plek in de widget, geen uitnodiging om meerdere plekken te boeken (Daniël 1-12 en 7-12-2026)', () => {
  const t = fs.readFileSync(new URL('../../eigen.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  assert.doesNotMatch(t, /(hooguit|maximaal|max\.|maximum|at most|up to|höchstens) \{n\} (personen|personnes|people|persons)/i);
  assert.doesNotMatch(t, /(boek|réserve|book|buchen Sie) \{k\}/i);
  assert.doesNotMatch(t, /G_ALL/);
});

// ---------- reservelijst (concept 15-12-2026, standaard uit) ----------
const blok = fs.readFileSync(p('../reservelijst-blok.js'), 'utf8').replaceAll('\r\n', '\n');
test('reservelijst: blok als eigen script vóór het boekingsdeel, en render() haakt het aan (ook in de done-weergave, dan verborgen)', () => {
  const i = eigen.indexOf('window.TdwReservelijst={'), j = eigen.indexOf('if(window.__tdwBooking)return;');
  assert.ok(i > 0 && j > i, 'blok staat vóór het boekingsdeel');
  assert.ok(eigen.includes(blok.trimEnd()), 'blok ongewijzigd overgenomen');
  assert.match(kern, /root\.innerHTML=h;syncMap\(\);reservelijst\(false\);return\}/);
  assert.match(kern, /syncMap\(\);reservelijst\(S\.view==='search'\)\}/);
  // besluit Daniël 15-12-2026: alleen tonen als de zoekopdracht geen passende plek vond
  assert.match(kern, /TdwReservelijst\.bij\(root,\{taal:lang,api:BOEK_API,tonen:geen,geen:geen,/);
  assert.match(kern, /tent_lengte:m\?m\.l:null,tent_breedte:m\?m\.b:null/);
});
test('reservelijst: onzichtbaar tot Het grote boek zegt dat de lijst aan staat (schakelaar standaard uit)', () => {
  assert.match(blok, /el\.hidden=true;/);
  assert.match(blok, /aan=false/);
  assert.match(blok, /aan=!!\(j&&j\.ok&&j\.aan\)/);
  assert.match(blok, /function toon\(\)\{el\.hidden=!aan\|\|laatst\.tonen===false;if\(el\.hidden\)return;/);
});
test('reservelijst: blok werkt in een nep-DOM: uit = niets, aan + geen plek = formulier open met de tentmaat van het boekvenster', async () => {
  const maakDom = () => {
    const el = (tag) => ({ tag, hidden: false, children: [], attrs: {}, style: {}, innerHTML: '', className: '', parentNode: null,
      setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, removeAttribute(k) { delete this.attrs[k]; },
      querySelector() { return null; }, querySelectorAll() { return []; }, appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
      insertBefore(c) { this.children.push(c); c.parentNode = this; return c; }, addEventListener() {}, focus() {}, get firstChild() { return this.innerHTML ? { onclick: null } : null; } });
    const doc = { head: el('head'), createElement: el, getElementById: () => null };
    const ouder = el('div'), root = el('div'); ouder.appendChild(root);
    return { doc, root };
  };
  for (const aan of [false, true]) {
    const { doc, root } = maakDom(); let gevraagd = 0;
    const w = { };
    const fetch = async () => { gevraagd++; return { json: async () => ({ ok: true, aan, minuten: 120 }) }; };
    new Function('window', 'document', 'fetch', blok)(w, doc, fetch);
    w.TdwReservelijst.bij(root, { taal: 'nl', api: '/boek/api', tonen: true, geen: true, kampeermiddel: 'tent', tent_lengte: 5, tent_breedte: 4 });
    const sectie = root.parentNode.children[1];
    assert.equal(sectie.hidden, true, 'eerst altijd verborgen');
    await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
    assert.equal(gevraagd, 1);
    assert.equal(sectie.hidden, !aan, aan ? 'aan: zichtbaar' : 'uit: blijft verborgen');
    if (aan) assert.match(sectie.innerHTML, /<form class="rl-k"/, 'geen plek: formulier staat open');
    else assert.equal(sectie.innerHTML, '');
  }
});
