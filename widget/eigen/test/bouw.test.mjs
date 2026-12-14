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

test('geen maximum aantal personen per plek in de widget, geen uitnodiging om meerdere plekken te boeken (Daniël 1-12 en 7-12-2026)', () => {
  const t = fs.readFileSync(new URL('../../eigen.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  assert.doesNotMatch(t, /(hooguit|maximaal|max\.|maximum|at most|up to|höchstens) \{n\} (personen|personnes|people|persons)/i);
  assert.doesNotMatch(t, /(boek|réserve|book|buchen Sie) \{k\}/i);
  assert.doesNotMatch(t, /G_ALL/);
});
