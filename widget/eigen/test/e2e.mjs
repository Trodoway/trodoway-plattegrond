// Browsertest + screenshots van de eigen boekingswidget (A5) via Chrome headless (DevTools-protocol, geen extra pakketten).
//   Vooraf: Worker (demo) op 8790 en proefpagina (serve.mjs) op 8791 draaien.
//   node widget/eigen/test/e2e.mjs [--uit <map voor screenshots>] [--db <pad naar boeking-demo.sqlite>] [--basis http://127.0.0.1:8791] [--cdp 9333] [--verplicht] [--alleen boek,tentmaat,vouwdak,caravan,reservelijst,kaart,mijn,teveel]
//   --verplicht: de demo-database staat op tentmaat_verplicht = 1 (oude widget zonder maat wordt dan geweigerd)
// Maakt aanvragen in de LOKALE demo-database (verzonnen gasten @example.com). Nooit tegen de echte site draaien.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const BASIS = arg('--basis', 'http://127.0.0.1:8791');
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASIS)) { console.error('Alleen lokaal testen.'); process.exit(1); }
const UIT = arg('--uit', '');
const DB = arg('--db', '');
const CHROME = arg('--chrome', ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p)));
const PORT = Number(arg('--cdp', 9333));
let fouten = 0, ok = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ok  ', m); } else { fouten++; console.log('  FOUT', m); } };
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

const profiel = fs.mkdtempSync(path.join(os.tmpdir(), 'tdw-a5-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profiel}`, '--no-first-run', '--disable-smooth-scrolling', '--hide-scrollbars',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion', 'about:blank'], { stdio: 'ignore' });
let ws;
async function verbind() {
  for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((x) => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await wacht(200); }
  throw new Error('Chrome start niet');
}
const verzoeken = []; let nr = 0; const wachtend = new Map();
function cdp(method, params = {}) { const id = ++nr; ws.send(JSON.stringify({ id, method, params })); return new Promise((ok, nok) => wachtend.set(id, { ok, nok })); }
async function js(expr) { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; }
// Chrome zonder venster laat timers soms tientallen seconden liggen na vloeiend scrollen (gemeten, ook met de live widget v22): dan een beeldje afdwingen
async function tot(expr, ms = 30000) { const t0 = Date.now(); let k = 0; while (Date.now() - t0 < ms) { if (++k % 15 === 0) await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 10, clip: { x: 0, y: 0, width: 40, height: 40, scale: 1 } }).catch(() => {}); try { if (await js(expr)) return true; } catch {} await wacht(150); } throw new Error('wacht te lang op: ' + expr + ' · in beeld: ' + (await js('(document.querySelector("#tdw-booking")||document.body).innerText')).replace(/\s+/g, ' ').slice(0, 400)); }
async function ga(url) { await cdp('Page.navigate', { url }); await wacht(300); await tot('document.readyState==="complete"'); }
const zet = (sel, v) => js(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error('geen ${sel}');if(e.type==='checkbox'){e.checked=${JSON.stringify(!!v)}}else{e.value=${JSON.stringify(String(v))}};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
const klik = (sel) => js(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error('geen ${sel}');e.click();return 1})()`);
/** tentmaat zoals een gast typt: alleen input-events (geen change), komma mag */
const maat = (l, b) => js(`(function(){[['#tdw-tl',${JSON.stringify(String(l))}],['#tdw-tb',${JSON.stringify(String(b))}]].forEach(function(x){var e=document.querySelector(x[0]);if(!e)throw new Error('geen '+x[0]);e.value=x[1];e.dispatchEvent(new Event('input',{bubbles:true}))});return 1})()`);
const tekst = (sel) => js(`(document.querySelector(${JSON.stringify(sel)})||{}).innerText||''`);
async function scherm(naam, mobiel) {
  if (!UIT) return; fs.mkdirSync(UIT, { recursive: true });
  // het dichte plekvenster van de kaart staat net buiten beeld en komt anders op een foto van de hele pagina
  const paneel = (v) => js(`(function(){var r=document.getElementById('tdw-map'),p=r&&r.querySelector('.tm-panel');if(p&&!r.classList.contains('tm-open'))p.style.visibility='${v}'})()`);
  await paneel('hidden'); await wacht(350);
  const m = await cdp('Page.getLayoutMetrics'); const h = Math.min(Math.ceil(m.cssContentSize.height), 7000), w = mobiel ? 390 : 1280;
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 78, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  const f = path.join(UIT, naam + '.jpg'); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('  foto', f);
  await paneel('');
}
async function venster(mobiel) {
  await cdp('Emulation.setDeviceMetricsOverride', mobiel ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
}

const PADEN = { nl: '/boeken', fr: '/fr/reserver', en: '/en/book', de: '/de/buchen' };
// elke run een andere week (juni-augustus 2027, maandag-donderdag): de testaanvragen houden plekken bezet in de demo-database
const DAG = (n) => new Date(Date.UTC(2027, 5, 7) + n * 864e5).toISOString().slice(0, 10);
const WEEK = Math.floor(Math.random() * 12) * 7;
const DATA = { a: DAG(WEEK), v: DAG(WEEK + 3) };

async function boekFlow(taal, mobiel, nrGast) {
  const sfx = `${taal}-${mobiel ? 'mobiel' : 'desktop'}`;
  console.log(`\n== tent zonder voorkeursplek, ${sfx}`);
  await venster(mobiel);
  await ga(`${BASIS}${PADEN[taal]}?aankomst=${DATA.a}&vertrek=${DATA.v}`);
  await tot('!!document.querySelector("#tdw-volw")');
  await tot('!!document.querySelector("#tdw-map .tm-wrap, #tdw-map #tm-wrap")', 20000);
  check(await js('document.querySelector(\'#tdw-volw\').value===""&&document.querySelector(\'#tdw-kind\').value==="0"'), 'volwassenen zelf kiezen, kinderen standaard 0');
  check(/\S/.test(await tekst('#tdw-booking [role=status]')), 'hint wat nog ontbreekt');
  check(await js('!/camping\\.care/i.test(document.querySelector("#tdw-booking").innerText)'), 'geen camping.care in de tekst');
  await tot('!!customElements.get("cc-date-range-input")', 10000).catch(() => {});
  check(await js('!!customElements.get("cc-date-range-input")&&!!document.querySelector("#tdw-booking cc-date-range-input")'), 'datumkiezer geladen (zelf gehost)');
  check(await js('(function(){var r=performance.getEntriesByType("resource").map(function(e){return e.name});return r.some(function(n){return /\\/widget(-test)?\\/vendor\\/cc-date-range-picker\\.js/.test(n)})&&r.some(function(n){return /\\/widget(-test)?\\/vendor\\/lit-3\\.2\\.0\\.js/.test(n)})&&!r.some(function(n){return /jsdelivr|unpkg|githubusercontent/.test(n)})})()'), 'datumkiezer + Lit uit widget/vendor, niets van jsDelivr');
  await scherm(`1-start-${sfx}`, mobiel);
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 1);
  // agenda (14-12-2026): prijs per nacht en gesloten dagen uit /boek/api/kalender
  const PK='document.querySelector("#tdw-booking cc-date-range-input").shadowRoot', BI=PK+'.querySelector("cc-date-range-picker").shadowRoot';
  await js(PK+'.querySelector(".field").click()');
  await tot('!!'+PK+'.querySelector("cc-date-range-picker")&&'+BI+'.querySelectorAll(".cell .price").length>5', 10000).catch(() => {});
  check(await js(BI+'.querySelectorAll(".cell .price").length') > 5, 'agenda: prijzen per nacht, bv. ' + await js('('+BI+'.querySelector(".cell .price")||{}).textContent'));
  await scherm(`1b-agenda-${sfx}`, mobiel);
  await js('document.body.click()'); await js('document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
  check(!(await js('!!document.querySelector(".tdw-count")')), 'zonder kampeermiddel nog niet zoeken');
  await zet('#tdw-equip', 'tent');
  check(await js('!!document.querySelector("#tdw-tl")&&!!document.querySelector("#tdw-tb")'), 'tent: velden lengte en breedte');
  await wacht(900);
  check(!(await js('!!document.querySelector(".tdw-count")')), 'zonder tentmaat nog niet zoeken');
  check(await js('document.querySelector("#tdw-need").innerText.length>10'), 'hint: ' + (await tekst('#tdw-need')));
  await scherm(`2a-tentmaat-nodig-${sfx}`, mobiel);
  await maat(...MAAT[taal]);
  await tot('!!document.querySelector(".tdw-count")');
  check(/\d/.test(await tekst('.tdw-count')), 'aantal vrije plekken: ' + (await tekst('.tdw-count')));
  await tot('document.querySelectorAll("#tdw-map .tm-dot.st-vrij").length>0', 10000).then(() => check(true, "kaart: vrije plekken groen uit /boek/api")).catch(() => check(false, "kaart: vrije plekken groen uit /boek/api"));
  if (taal === "nl" && !mobiel) check(await js('document.querySelectorAll("#tdw-map .tm-dot.st-bezet").length') > 0, "kaart: bezette plekken (demoboekingen) niet groen");
  await scherm(`2-zoekresultaat-${sfx}`, mobiel);
  check(await js('[].map.call(document.querySelectorAll(".tdw-drie .tdw-btn"),function(b){return b.id}).join()==="tdw-kies-tentplek,tdw-kies-kampeerplek,tdw-kies-zelf"'), 'drie keuzes: tentplek, kampeerplek, zelf kiezen');
  check(await js('document.querySelectorAll(".tdw-drie .tdw-kk-prijs").length===2&&/\\d/.test(document.querySelector("#tdw-kies-zelf").closest(".tdw-ch").innerText)'), 'prijs per type en de toeslag bij zelf kiezen');
  const zoekPrijs = await js('document.querySelector("#tdw-kies-tentplek").closest(".tdw-ch").querySelector("strong").innerText');
  if (taal === 'nl') await js('document.querySelector(".tdw-kk-kop").scrollIntoView()');
  await klik('#tdw-kies-tentplek');
  await tot('!!document.querySelector(".tdw-total")');
  check((await tekst('.tdw-total')).includes(zoekPrijs), 'zelfde prijs in het overzicht als op de keuzekaart: ' + zoekPrijs);
  check(await js('document.querySelectorAll("[data-type]").length===0'), 'geen tweede typekeuze in de laatste stap');
  check(/ × .* m/.test(await tekst('#tdw-booking')), 'tentmaat in het overzicht');
  check(/\d/.test(await tekst('.tdw-total')), 'totaal uit /boek/api/prijs: ' + (await tekst('.tdw-total')).replace(/\s+/g, ' '));
  await zet('#tdw-dogs', 1);
  await tot('/'+({nl:'Hond',fr:'Chien',en:'Dog',de:'Hund'})[taal]+'/i.test(document.querySelector(".tdw-sum").innerText)', 8000).then(() => check(true, 'hond in het overzicht')).catch(() => check(false, 'hond in het overzicht'));
  await zet('#tdw-v-voornaam', 'Test'); await zet('#tdw-v-achternaam', 'A5-' + taal.toUpperCase());
  await zet('#tdw-v-email', `a5-${taal}-${nrGast}@example.com`); await zet('#tdw-v-telefoon', '+32 400 00 00 00'); await zet('#tdw-v-land', 'BE');
  await zet('#tdw-agree', true); await zet('#tdw-agreep', true);
  check(await js('!document.querySelector("#tdw-book").disabled'), 'boekknop open na beide vinkjes');
  // adresblok (16-12-2026): zonder postcode niet versturen, melding in de taal van de gast; BE-postcode vult de plaats aan (zippopotam.us)
  const AF = { nl: ['Vul je postcode in.', 'straat en huisnummer'], fr: ['Indique ton code postal.', 'la rue et le numéro'], en: ['Please enter your postcode.', 'street and house number'], de: ['Bitte geben Sie Ihre Postleitzahl ein.', 'Straße und Hausnummer'] }[taal];
  check(await js('(function(){var l=["land","postcode","huisnummer","adres","gemeente"].map(function(k){return document.querySelector("#tdw-v-"+k)});return l.every(function(e,i){return e&&(i===0||(l[i-1].compareDocumentPosition(e)&4))})})()'), 'adresvelden in de volgorde land, postcode, huisnummer, straat, plaats');
  check(await js('document.querySelector("#tdw-v-postcode").autocomplete==="postal-code"&&document.querySelector("#tdw-v-adres").autocomplete==="address-line1"&&document.querySelector("#tdw-v-gemeente").autocomplete==="address-level2"'), 'autocomplete postal-code / address-line1 / address-level2');
  await klik('#tdw-book');
  // verplichte velden (19-12-2026): melding onder het veld, teller rood boven de knop, cursor naar het eerste foute veld
  await tot('!document.querySelector("#tdw-v-postcode-f").hidden', 5000).catch(() => {});
  check((await tekst('#tdw-v-postcode-f')) === AF[0], 'postcode verplicht (melding bij het veld): ' + (await tekst('#tdw-v-postcode-f')));
  check(await js('document.activeElement&&document.activeElement.id==="tdw-v-postcode"&&document.querySelector("#tdw-v-postcode").getAttribute("aria-invalid")==="true"'), 'cursor op postcode, aria-invalid');
  check(await js('!!document.querySelector(".tdw-teller-fout")&&document.querySelectorAll(".tdw-teller li").length===2'), 'teller boven de knop: 2 vakken (postcode, plaats)');
  await zet('#tdw-v-postcode', '6687');
  await tot('document.querySelector("#tdw-v-gemeente").value!==""', 8000).then(() => check(true, 'BE-postcode 6687 vult de plaats aan: ' + 'ok')).catch(() => check(false, 'BE-postcode 6687 vult de plaats aan (netwerk naar zippopotam.us?)'));
  if (!(await js('document.querySelector("#tdw-v-gemeente").value'))) await zet('#tdw-v-gemeente', 'Bertogne');
  if (taal === 'nl') { // bedrijf: straat + huisnummer verplicht
    await zet('#tdw-opbedrijf', true); await tot('!!document.querySelector("#tdw-v-bedrijf")');
    await zet('#tdw-v-bedrijf', 'Voorbeeld bv'); await klik('#tdw-book'); await wacht(200);
    check(/\S/.test(await tekst('#tdw-v-adres-f')) && /\S/.test(await tekst('#tdw-v-huisnummer-f')), 'op bedrijfsnaam: straat en huisnummer verplicht');
    await zet('#tdw-v-adres', 'Voorbeeldstraat'); await zet('#tdw-v-huisnummer', '1'); await zet('#tdw-v-btw_nummer', 'BE0123456789');
  }
  await scherm(`4b-adres-${sfx}`, mobiel);
  await scherm(`4-gegevens-${sfx}`, mobiel);
  await klik('#tdw-book');
  await tot('/TDW-\\d+/.test(document.querySelector("#tdw-booking").innerText)');
  const t = await tekst('#tdw-booking');
  check(/TDW-\d+/.test(t), 'aanvraag gemaakt: ' + (t.match(/TDW-\d+/) || [''])[0]);
  // betaalflow (besluit Daniël 10-12-2026, gecorrigeerd): aanvraag, na bevestiging een betaallink per e-mail
  check(({ nl: /krijg je een betaallink per e-mail/, fr: /un lien de paiement par e-mail/, en: /a payment link by e-mail/, de: /einen Zahlungslink per E-Mail/ })[taal].test(t), 'bedanktekst: betaallink na bevestiging (' + taal + ')');
  check(await js('(window.tdwMetingen||[]).some(function(m){return m[0]==="booking-request"})'), 'meting booking-request');
  check(await js('document.getElementById("tdw-map").hidden'), 'kaart verborgen na de aanvraag');
  await scherm(`5-aanvraag-verstuurd-${sfx}`, mobiel);
}

const MAAT = { nl: ['4,5', '3'], fr: ['4,5', '3'], en: ['4.5', '3'], de: ['4,5', '3'] };
const zoekS = (extra, datum = DATA) => js(`fetch('/boek/api/zoek',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(${JSON.stringify({ aankomst: datum.a, vertrek: datum.v, volwassenen: 2, kinderen: 0, hond: 0, bijzettentje: false, taal: 'nl', ...extra })})}).then(r=>r.json())`);
async function begin(q = '', taal = 'nl', m = false) { await venster(m); await ga(`${BASIS}${PADEN[taal]}?aankomst=${DATA.a}&vertrek=${DATA.v}${q}`); await tot('!!document.querySelector("#tdw-volw")'); await tot('!!document.querySelector("#tdw-map .tm-dot")', 20000); }
/** Daniël 14-12-2026: lengte en breedte verplicht, drie keuzes, te kleine plekken nergens in beeld. */
async function tentmaat() {
  for (const m of [false, true]) {
    const sfx = m ? 'mobiel' : 'desktop';
    console.log(`\n== tentmaat: invoer en foute waarden, ${sfx}`);
    await begin('', 'nl', m);
    await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'tent');
    await wacht(900); await scherm(`09-zoekstap-zonder-maat-${sfx}`, m);
    for (const [l, b] of [['5', ''], ['', '4'], ['abc', '4'], ['0,2', '4'], ['25', '4'], ['-5', '4'], ['4,555', '3']]) {
      await maat(l, b); await wacht(900);
      if (l === 'abc') await scherm(`09b-foute-maat-${sfx}`, m);
      check(!(await js('!!document.querySelector(".tdw-count")')) && /lengte en de breedte/.test(await tekst('#tdw-need')), `"${l}" x "${b}": niet verder, melding "${await tekst('#tdw-need')}"`);
    }
    // plek gekozen zonder maat: terug naar de velden, plek onthouden
    const alle = await zoekS({ kampeermiddel: 'tent', tent_lengte: 7, tent_breedte: 5 });
    const past = alle.accommodaties.find((x) => x.type === 'kampeerplek').plekken[0], klein = alle.accommodaties.flatMap((x) => x.te_klein || [])[0];
    const alles = alle.accommodaties.filter((x) => ['tentplek', 'kampeerplek'].includes(x.type)), nPast = alles.reduce((s, x) => s + (x.ok ? x.plekken.length : 0), 0);
    check(!!past && !!klein, `demo: plek ${past?.nummer} past bij 7 x 5 m, plek ${klein?.nummer} (${klein?.afmeting}) niet`);

    console.log(`== tent 7 x 5 m: te groot voor een deel van de plekken, ${sfx}`);
    await js('document.querySelector("#tdw-tl").focus()');
    await maat('7', '5'); await tot('!!document.querySelector(".tdw-drie")'); await wacht(1200);
    check(await js('document.activeElement&&document.activeElement.id==="tdw-tl"'), 'cursor blijft in het maatveld na het zoeken');
    check((await tekst('.tdw-count')).startsWith(String(nPast)), `telling = alleen passende plekken (${await tekst('.tdw-count')})`);
    check(/te klein voor je tent van 7 × 5 m/.test(await tekst('.tdw-klein')), await tekst('.tdw-klein'));
    const kaart = await js('(function(){var d=[].filter.call(document.querySelectorAll("#tdw-map .tm-dot"),function(e){return!e.disabled}).map(function(e){return e.getAttribute("aria-label")||""}).filter(Boolean),l=[].map.call(document.querySelectorAll("#tdw-map .tm-list button"),function(e){return e.innerText});return{d:d,l:l}})()');
    const label = (n) => new RegExp('(^|\\D)' + n + '(\\D|$)');
    for (const a of alles) for (const k of a.te_klein.slice(0, 40)) if (kaart.d.some((x) => label(k.nummer).test(x.split(/[:,·]/)[0]))) check(false, 'te kleine plek ' + k.nummer + ' staat nog op de kaart');
    check(kaart.d.length > 0 && kaart.d.length < (await js('document.querySelectorAll("#tdw-map .tm-dot").length')), `kaart: ${kaart.d.length} van ${await js('document.querySelectorAll("#tdw-map .tm-dot").length')} plekken zichtbaar`);
    check(await js('[].every.call(document.querySelectorAll("#tdw-map .tm-dot.tm-weg"),function(e){return e.disabled&&e.getAttribute("aria-hidden")==="true"&&getComputedStyle(e).pointerEvents==="none"})'), 'verborgen plekken: niet aan te klikken, niet met Tab, niet voor de schermlezer');
    await scherm(`10-zoekstap-driekeuze-7x5-${sfx}`, m);
    await klik('#tdw-kies-zelf'); await wacht(1500);
    check(await js('document.querySelector("#tdw-kies-zelf").closest(".tdw-ch").classList.contains("tdw-on")&&!document.querySelector("#tdw-book")'), 'zelf kiezen: naar de kaart, nog geen boekformulier');
    await js('window.scrollTo(0,0)');
    await scherm(`11-kaart-7x5-${sfx}`, m);
    // te kleine plek via een oude link of de kaart: melding, keuzes blijven staan
    await js(`window.tdwBookPlace(${klein.id},'${klein.nummer}')`); await wacht(600);
    check(new RegExp('Plek ' + klein.nummer + ' is te klein voor je tent van 7 × 5 m').test(await tekst('.tdw-err')), await tekst('.tdw-err'));
    check(await js('document.querySelectorAll(".tdw-drie .tdw-btn").length===3'), 'de drie keuzes blijven staan');
    await scherm(`12-plek-te-klein-${sfx}`, m);
    // passende plek: type vast
    await js(`window.tdwBookPlace(${past.id},'${past.nummer}')`); await tot('!!document.querySelector(".tdw-total")');
    check(new RegExp('Kampeerplek · Plek ' + past.nummer).test(await tekst('.tdw-sum')) && /Voorkeursplek/i.test(await tekst('.tdw-sum')), `plek ${past.nummer}: type vast, toeslag uit de API`);
    await klik('#tdw-back'); await tot('!!document.querySelector(".tdw-drie")'); check(true, 'terug: drie keuzes');
    await klik('#tdw-kies-kampeerplek'); await tot('!!document.querySelector(".tdw-total")');
    check(/Kampeerplek/.test(await tekst('.tdw-sum')) && !/Voorkeursplek/i.test(await tekst('.tdw-sum')) && /Wij kiezen/.test(await tekst('#tdw-booking')), 'kampeerplek: wij kiezen, geen toeslag');

    console.log(`== wantPlace: link met plek, tent zonder maat, ${sfx}`);
    await begin('&volwassenen=2&kinderen=0&kampeermiddel=tent', 'nl', m);
    await js(`window.tdwBookPlace(${past.id},'${past.nummer}')`); await wacht(500);
    check(await js('/tdw-t[lb]/.test(document.activeElement.id)') && !(await js('!!document.querySelector(".tdw-total")')), 'eerst de maten invullen, cursor staat in het veld');
    await maat('7', '5'); await tot('!!document.querySelector(".tdw-total")');
    check(new RegExp('Plek ' + past.nummer).test(await tekst('.tdw-sum')), 'daarna meteen naar de gekozen plek, stap 2 vervalt');
    await begin('&volwassenen=2&kinderen=0&kampeermiddel=tent', 'nl', m);
    await js(`window.tdwBookPlace(${klein.id},'${klein.nummer}')`); await wacht(300); await maat('7', '5'); await tot('!!document.querySelector(".tdw-drie")');
    check(/te klein/.test(await tekst('.tdw-err')), 'gekozen plek te klein: ' + (await tekst('.tdw-err')));

    console.log(`== te groot voor één type en voor alles, ${sfx}`);
    const MEI = { a: '2027-05-24', v: '2027-05-27' }, gezien = new Set();
    for (const [dt, l, b] of [[DATA, 19, 19], ...[[8, 7], [9, 8], [10, 7], [10, 8], [10, 9], [11, 8], [12, 6], [12, 8]].map((x) => [MEI, ...x])]) {
      const z = (await zoekS({ kampeermiddel: 'tent', tent_lengte: l, tent_breedte: b }, dt)).accommodaties, p = (t) => z.find((x) => x.type === t);
      if (p('tentplek').ok === p('kampeerplek').ok) continue;
      const een = [l, b, p('tentplek').ok ? 'kampeerplek' : 'tentplek']; if (gezien.has(een[2])) continue; gezien.add(een[2]);
      await venster(m); await ga(`${BASIS}/boeken?aankomst=${dt.a}&vertrek=${dt.v}&volwassenen=2&kinderen=0&kampeermiddel=tent&tentlengte=${l}&tentbreedte=${b}`); await tot('!!document.querySelector(".tdw-drie")', 20000); await wacht(800);
      check(await js(`document.querySelector("#tdw-kies-${een[2]}").disabled`) && /groot genoeg/.test(await tekst(`#tdw-kies-${een[2]}-r`)), `${een[0]} x ${een[1]} m: ${een[2]} uit, reden "${await tekst(`#tdw-kies-${een[2]}-r`)}"`);
      await scherm(`13-${een[2]}-uit-${sfx}`, m);
    }
    check(gezien.has('kampeerplek'), 'één type passend getest: ' + [...gezien].map((x) => x + ' uit').join(', '));
    for (const taal of m ? ['nl'] : ['nl', 'fr', 'en', 'de']) {
      // vóór 1-6-2027 tellen 51-56 (maat onbekend) niet mee: dan kan een tent echt nergens op
      await venster(m); await ga(`${BASIS}${PADEN[taal]}?aankomst=2027-05-24&vertrek=2027-05-27&volwassenen=2&kinderen=0&kampeermiddel=tent&tentlengte=20&tentbreedte=20`); await tot('!!document.querySelector(".tdw-err")', 20000);
      const t = await tekst('.tdw-err'); check(/20 × 20 m/.test(t) && /info@trodoway\.be/.test(t) && !(await js('!!document.querySelector(".tdw-drie")')), `${taal}: ${t}`);
      if (taal === 'nl') await scherm(`14-te-groot-voor-alles-${sfx}`, m);
    }
    console.log(`== wisselen van kampeermiddel, ${sfx}`);
    await begin('&volwassenen=2&kinderen=0&kampeermiddel=tent&tentlengte=4.5&tentbreedte=3', 'nl', m); await tot('!!document.querySelector(".tdw-drie")');
    check(await js('document.querySelector("#tdw-tl").value==="4,5"'), 'maat uit de link (punt) als 4,5');
    await zet('#tdw-equip', 'camper'); await tot('!!document.querySelector("#tdw-len")');
    check(!(await js('!!document.querySelector("#tdw-tl")')), 'camper: geen tentvelden'); await zet('#tdw-len', '6'); await tot('!!document.querySelector("#tdw-nopref")');
    check(await js('[].every.call(document.querySelectorAll("#tdw-map .tm-dot"),function(e){return!e.classList.contains("tm-weg")})'), 'camper: kaart zonder tentfilter');
  }
  console.log('\n== server: oude widget zonder maat en te kleine plek');
  const oud = await zoekS({}); check(oud.ok === true && oud.accommodaties.some((a) => a.ok), 'oude widget: zoeken zonder kampeermiddel blijft werken');
  const uit = await zoekS({ kampeermiddel: 'tent', tent_lengte: null, tent_breedte: null }); check(uit.ok === false || !!uit.fout || (uit.meldingen || []).some((m) => m.code === 'tentmaat_ontbreekt'), 'nieuwe velden leeg: geweigerd (' + (uit.fout || (uit.fouten || []).join()) + ')');
  const res = (extra) => js(`fetch('/boek/api/reserveer',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.${1 + Math.floor(Math.random() * 250)}'},body:JSON.stringify(${JSON.stringify({ accommodatie_id: 200558, aankomst: DATA.a, vertrek: DATA.v, volwassenen: 2, kinderen: 0, kampeermiddel: 'tent', voornaam: 'E2e', achternaam: 'Oud', email: 'e2e-oud@example.com', land: 'BE', telefoon: '+32 400 00 00 00', taal: 'nl', akkoord_voorwaarden: true, akkoord_privacy: true, ...extra })})}).then(async r=>({status:r.status,j:await r.json()}))`);
  const o = await res({}); console.log('  reserveren zoals de oude widget (geen maat):', o.status, o.j.fout || 'gelukt', o.j.melding?.code || '');
  check(VERPLICHT ? o.status === 400 && o.j.melding?.code === 'tentmaat_ontbreekt' : o.status < 300, VERPLICHT ? 'schakelaar aan: oude widget geweigerd met duidelijke melding' : 'schakelaar uit: oude widget kan gewoon boeken');
  const z = await zoekS({ kampeermiddel: 'tent', tent_lengte: 7, tent_breedte: 5 }), a = z.accommodaties.find((x) => (x.te_klein || []).length), k = a.te_klein[0];
  const t = await res({ accommodatie_id: a.id, plek_id: k.id, voorkeursplek: true, tent_lengte: 7, tent_breedte: 5 }); check(t.status === 400 && t.j.melding?.code === 'tent_plek_te_klein', 'te kleine plek rechtstreeks: ' + t.j.fout);
}
const VERPLICHT = process.argv.includes('--verplicht');

async function caravan() {
  console.log('\n== caravan: alleen kampeerplek, lengte (incl. dissel) en breedte (incl. luifel) verplicht');
  await venster(false);
  await ga(`${BASIS}/boeken?aankomst=${DATA.a}&vertrek=${DATA.v}`);
  await tot('!!document.querySelector("#tdw-volw")');
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'caravan');
  await tot('!!document.querySelector("#tdw-tl")');
  check(!(await js('!!document.querySelector("#tdw-len")')), 'geen dubbel lengteveld');
  check(!(await js('!!document.querySelector(".tdw-count")')), 'zonder maat nog niet zoeken');
  await maat('9', '4');
  await tot('/6,5/.test(document.querySelector(".tdw-err")?.innerText||"")', 5000).then(() => check(true, 'te lang: melding max. 6,5 m')).catch(() => check(false, 'te lang: melding max. 6,5 m'));
  await maat('6', '4');
  await tot('!!document.querySelector(".tdw-count")');
  await klik('#tdw-nopref');
  await tot('!!document.querySelector(".tdw-total")');
  check(await js('document.querySelectorAll("[data-type]").length===0'), 'geen typekeuze bij caravan');
  check(/kampeerplek/i.test(await tekst('.tdw-sum')), 'type = kampeerplek');
  await scherm('6-caravan-kampeerplek-nl-desktop', false);
  // oude link en Mijn verblijf: alleen de lengte bekend = lengte ingevuld, breedte nog vragen; camper houdt zijn eigen lengteveld
  await ga(`${BASIS}/boeken?aankomst=${DATA.a}&vertrek=${DATA.v}&volwassenen=2&kinderen=0&kampeermiddel=caravan&lengte=6`); await tot('!!document.querySelector("#tdw-tl")');
  check(await js('document.querySelector("#tdw-tl").value==="6"&&!document.querySelector(".tdw-count")'), 'link met alleen lengte: breedte nog in te vullen');
  await zet('#tdw-equip', 'camper'); await wacht(500); check(await js('!!document.querySelector("#tdw-len")&&!document.querySelector("#tdw-tl")'), 'camper: alleen het lengteveld');
  await zet('#tdw-len', '6'); await tot('!!document.querySelector(".tdw-count")'); check(true, 'camper zoekt met alleen de lengte');
}

/** reservelijstblok los, met een nagebootste server: juiste velden, hulptekst per kampeermiddel en wat er verstuurd wordt */
async function reservelijstBlok() {
  console.log('\n== reservelijst: velden en hulptekst per kampeermiddel');
  await venster(true); await ga(`${BASIS}/boeken`); await tot('!!window.TdwReservelijst');
  for (const taal of ['nl', 'fr', 'en', 'de']) {
    const u = await js(`(async function(){var echt=window.fetch,body=null;window.fetch=function(u,o){if(o&&o.method==='POST')body=JSON.parse(o.body);return Promise.resolve({ok:true,json:function(){return Promise.resolve(body?(parseFloat(body.lengte)>6.5?{ok:false,melding:{code:'reservelijst_te_groot',max:6.5}}:{ok:true}):{ok:true,aan:true,minuten:120})}})};
      var d=document.createElement('div');document.body.appendChild(d);TdwReservelijst.bij(d,{taal:'${taal}',api:'/nep',tonen:true,geen:true,aankomst:'${DATA.a}',vertrek:'${DATA.v}',volwassenen:2,kinderen:0});await new Promise(function(r){setTimeout(r,200)});
      var el=d.nextSibling,q=function(n){return el.querySelector('[name="'+n+'"]')},uit={};
      ['tent','vouwwagen','caravan','camper'].forEach(function(m){q('kampeermiddel').value=m;q('kampeermiddel').dispatchEvent(new Event('change',{bubbles:true}));uit[m]=[!q('lengte').closest('label').hidden,!q('tent_breedte').closest('label').hidden,el.querySelector('[data-th]').textContent]});
      q('kampeermiddel').value='caravan';q('kampeermiddel').dispatchEvent(new Event('change',{bubbles:true}));q('email').value='rl@example.com';q('akkoord').checked=true;q('kampeermiddel').value='camper';q('kampeermiddel').dispatchEvent(new Event('change',{bubbles:true}));q('lengte').value='8';el.querySelector('.rl-b').click();await new Promise(function(r){setTimeout(r,100)});
      uit.camperLang=[el.querySelector('.rl-f').textContent,q('lengte').getAttribute('aria-invalid'),document.activeElement===q('lengte'),body.lengte];body=null;q('kampeermiddel').value='caravan';q('kampeermiddel').dispatchEvent(new Event('change',{bubbles:true}));q('tent_lengte').value='6';q('email').value='rl@example.com';q('akkoord').checked=true;
      el.querySelector('.rl-b').click();await new Promise(function(r){setTimeout(r,100)});uit.zonder=body;q('tent_breedte').value='4,5';q('tent_lengte').value='9';el.querySelector('.rl-b').click();await new Promise(function(r){setTimeout(r,100)});uit.lang=[el.querySelector('.rl-f').textContent,q('tent_lengte').getAttribute('aria-invalid')];q('tent_lengte').value='6';el.querySelector('.rl-b').click();await new Promise(function(r){setTimeout(r,100)});uit.body=body;window.fetch=echt;el.remove();d.remove();return uit})()`);
    check(!u.tent[0] && u.tent[1] && !u.caravan[0] && u.caravan[1] && u.camper[0] && !u.camper[1], taal + ': caravan lengte x breedte, camper alleen lengte');
    check(new Set([u.tent[2], u.vouwwagen[2], u.caravan[2]]).size === 3, taal + ': ' + u.caravan[2]);
    check(u.lang[0].includes(taal === 'en' ? '6.5 m' : '6,5 m') && u.lang[1] === 'true', taal + ': te lang geweigerd: ' + u.lang[0]);
    check(u.camperLang[0] === u.lang[0] && u.camperLang[1] === 'true' && u.camperLang[2] && u.camperLang[3] === '8', taal + ': camper te lang: zelfde melding, lengteveld rood en in beeld');
    check(u.zonder === null && u.body?.tent_lengte === '6' && u.body?.tent_breedte === '4,5' && u.body?.lengte === '6', taal + ': zonder breedte niet versturen, daarna maat verstuurd');
  }
}

async function kaartPlek() {
  console.log('\n== voorkeursplek via de kaart bepaalt het type');
  await venster(false);
  await ga(`${BASIS}/boeken?aankomst=${DATA.a}&vertrek=${DATA.v}`);
  await tot('!!document.querySelector("#tdw-volw")');
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'tent'); await maat(4, 3);
  await tot('!!document.querySelector(".tdw-count")');
  // een vrije tentplek uit het zoekresultaat, zoals de kaart hem doorgeeft (plek-id = id in Het grote boek = ccId in plekken.json)
  const p = await js(`fetch('/boek/api/zoek',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({aankomst:'${DATA.a}',vertrek:'${DATA.v}',volwassenen:2,kinderen:0,hond:0,bijzettentje:false,taal:'nl'})}).then(r=>r.json()).then(j=>{var a=j.accommodaties.find(x=>x.type==='tentplek');return a.plekken[0]})`);
  await js(`window.tdwBookPlace(${p.id},'${p.nummer}')`);
  await tot('!!document.querySelector(".tdw-total")');
  check(await js('document.querySelectorAll("[data-type]").length===0'), 'geen typekeuze met voorkeursplek');
  const s = await tekst('.tdw-sum');
  check(new RegExp('Tentplek · Plek ' + p.nummer).test(s), `plek ${p.nummer} bepaalt het type (tentplek)`);
  check(/Voorkeursplek/i.test(s), 'toeslag voorkeursplek uit Het grote boek in het overzicht');
  await scherm('7-voorkeursplek-kaart-nl-desktop', false);
  console.log('\n== tentplekken 51-56 pas vanaf 1-6-2027');
  await ga(`${BASIS}/boeken?aankomst=2027-05-14&vertrek=2027-05-16`);
  await tot('!!document.querySelector("#tdw-volw")');
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'tent'); await maat(4, 3);
  await tot('!!document.querySelector(".tdw-err")');
  check(/minimumverblijf/.test(await tekst('.tdw-err')), 'Hemelvaart: melding minimumverblijf i.p.v. "geen plek"');
  await ga(`${BASIS}/boeken?aankomst=2027-05-24&vertrek=2027-05-26`);
  await tot('!!document.querySelector("#tdw-volw")');
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'tent'); await maat(4, 3);
  await tot('!!document.querySelector(".tdw-count")');
  await js(`window.tdwBookPlace(200529,'51')`);
  await tot('!!document.querySelector(".tdw-err")');
  check(/51/.test(await tekst('.tdw-err')), 'plek 51 in mei 2027 niet te boeken: ' + (await tekst('.tdw-err')));
  // livegang stap 3: servermeldingen in de taal van de gast (code uit /boek/api)
  for (const [pad, re, wat] of [['/fr/reserver', /séjour minimum est de 3 nuits/, 'FR'], ['/en/book', /minimum stay is 3 nights/, 'EN'], ['/de/buchen', /Mindestaufenthalt 3 Nächte/, 'DE']]) {
    await ga(`${BASIS}${pad}?aankomst=2027-05-14&vertrek=2027-05-16`);
    await tot('!!document.querySelector("#tdw-volw")');
    await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'tent'); await maat(4, 3);
    await tot('!!document.querySelector(".tdw-err")');
    const t = await tekst('.tdw-err');
    check(re.test(t) && !/minimumverblijf/.test(t), `Hemelvaart ${wat}: minimumverblijf in de eigen taal (${t.replace(/\s+/g, ' ').slice(-140)})`);
  }
  // server: voorkeursplek 51 in mei = melding plek_vanaf met plek en datum (de widget toont die in de taal van de gast)
  const m51 = await js(`fetch('/boek/api/reserveer',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'198.51.100.${1 + Math.floor(Math.random() * 250)}'},body:JSON.stringify({accommodatie_id:200558,plek_id:200529,voorkeursplek:true,aankomst:'2027-05-24',vertrek:'2027-05-26',volwassenen:2,kinderen:0,kampeermiddel:'tent',tent_lengte:4,tent_breedte:3,voornaam:'E2e',achternaam:'Test',email:'e2e@example.com',land:'BE',taal:'de',akkoord_voorwaarden:true,akkoord_privacy:true})}).then(r=>r.json())`);
  check(m51.melding && m51.melding.code === 'plek_vanaf' && m51.melding.plek === '51' && m51.melding.datum === '2027-06-01' && /vanaf/.test(m51.fout), 'server: melding plek_vanaf (51, 2027-06-01) naast de NL-tekst');
  const vrij = await js(`window.tdwAvail('2027-05-24','2027-05-26').then(o=>Object.keys(o['200558']||{}))`);
  check(!vrij.includes('200529'), 'plek 51 niet vrij volgens /boek/api in mei');
  const juni = await js(`window.tdwAvail('2027-06-14','2027-06-16').then(o=>Object.keys(o['200558']||{}))`);
  check(juni.includes('200529'), 'plek 51 wel vrij in juni 2027');
}

async function mijn() {
  // eerst een (verzonnen) eerdere boeking per gast, dan inloggen met de link uit de lokale mailmap
  for (const [mail, extra, verwacht] of [['anna@example.com', { accommodatie_id: 193177, kampeermiddel: 'caravan', lengte: 6, tent_lengte: 6, tent_breedte: 4 }, 'caravan'], ['bert@example.com', { accommodatie_id: 200558, kampeermiddel: 'tent', tent_lengte: 5.5, tent_breedte: 4 }, 'tent']]) await mijnGast(mail, extra, verwacht);
}
async function mijnGast(mail, extra, verwacht) {
  console.log('\n== ?mijn=1: gegevens van de ingelogde gast, ' + verwacht);
  if (!DB) { console.log('  (overgeslagen: geef --db)'); return; }
  const { DatabaseSync } = await import('node:sqlite');
  await venster(false);
  await ga(`${BASIS}/boeken`);
  const eerder = await js(`fetch('/boek/api/reserveer',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'203.0.113.${1 + Math.floor(Math.random() * 250)}'},body:JSON.stringify(${JSON.stringify({ aankomst: '2027-09-06', vertrek: '2027-09-09', volwassenen: 2, kinderen: 0, voornaam: verwacht === 'tent' ? 'Bert' : 'Anna', achternaam: 'Voorbeeld', email: mail, land: 'BE', postcode: '6687', gemeente: 'Bertogne', adres: 'Voorbeeldweg', huisnummer: '7', telefoon: '+32 400 00 00 01', taal: 'nl', akkoord_voorwaarden: true, akkoord_privacy: true, ...extra })})}).then(async r=>r.status+' '+((await r.json()).fout||''))`);
  check(/^200/.test(eerder), 'eerdere boeking: ' + eerder);
  await js(`fetch('/mijn/api/inloglink',{method:'POST',headers:{'Content-Type':'application/json','X-TDW':'1'},body:JSON.stringify({email:'${mail}',taal:'nl'})}).then(r=>r.status)`);
  await wacht(300);
  const db = new DatabaseSync(DB, { readOnly: true });
  const rij = db.prepare("SELECT * FROM mails ORDER BY rowid DESC LIMIT 5").all().map((r) => JSON.stringify(r)).find((s) => /\/mijn\/in\//.test(s));
  db.close();
  const token = rij && (rij.match(/\/mijn\/in\/([A-Za-z0-9_-]+)/) || [])[1];
  check(!!token, 'inloglink (lokale mailmap)');
  if (!token) return;
  const st = await js(`fetch('/mijn/api/in',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-TDW':'1'},body:JSON.stringify({token:'${token}'})}).then(r=>r.status)`);
  check(st === 200, 'ingelogd als demogast');
  await ga(`${BASIS}/boeken?mijn=1&aankomst=${DATA.a}&vertrek=${DATA.v}`);
  await tot('!!document.querySelector("#tdw-volw")');
  await tot('/Mijn verblijf/.test(document.querySelector("#tdw-booking").innerText)', 8000).then(() => check(true, 'melding Mijn verblijf')).catch(() => check(false, 'melding Mijn verblijf'));
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0);
  const eq = await js('document.querySelector("#tdw-equip").value');
  check(eq === verwacht, 'kampeermiddel van de vorige boeking vooraf gekozen: ' + eq);
  if (verwacht === 'tent') check(await js('document.querySelector("#tdw-tl").value==="5,5"&&document.querySelector("#tdw-tb").value==="4"'), 'tentmaat van de vorige boeking vooraf ingevuld: 5,5 x 4');
  if (verwacht === 'caravan') { check(await js('document.querySelector("#tdw-tl").value==="6"'), 'lengte van de vorige boeking vooraf ingevuld (breedte ook, als die bekend is)'); if (!(await js('document.querySelector("#tdw-tb").value'))) await maat('6', '4'); }
  await tot('!!document.querySelector(".tdw-count")');
  await klik(verwacht === 'tent' ? '#tdw-kies-tentplek' : '#tdw-nopref');
  await tot('!!document.querySelector("#tdw-v-email")');
  check(await js(`document.querySelector("#tdw-v-email").value==="${mail}"&&document.querySelector("#tdw-v-email").readOnly`), 'e-mail vooraf ingevuld en vast');
  check(await js('/^(Anna|Bert)$/.test(document.querySelector("#tdw-v-voornaam").value)'), 'voornaam vooraf ingevuld');
  check(await js('document.querySelector("#tdw-v-postcode").value==="6687"&&document.querySelector("#tdw-v-gemeente").value==="Bertogne"&&document.querySelector("#tdw-v-adres").value==="Voorbeeldweg"&&document.querySelector("#tdw-v-huisnummer").value==="7"'), 'adres vooraf ingevuld (?mijn=1)');
  await scherm(`8-mijn-verblijven-vooraf-${verwacht}-nl-desktop`, false);
  await js(`fetch('/mijn/api/uit',{method:'POST',credentials:'same-origin',headers:{'X-TDW':'1'}}).then(r=>r.status)`);
}

/** Te veel personen voor één plek: geen aantal en geen "boek 2 plekken" in beeld (Daniël 1-12 en 7-12-2026), wel mail ons. */
async function teVeel() {
  console.log('\n== 7 personen (4 + 3): neutrale melding');
  for (const taal of ['nl', 'fr', 'en', 'de']) {
    await venster(taal === 'nl');
    await ga(`${BASIS}${PADEN[taal]}?aankomst=${DATA.a}&vertrek=${DATA.v}`);
    await tot('!!document.querySelector("#tdw-volw")');
    await zet('#tdw-volw', 4); await zet('#tdw-kind', 3); await zet('#tdw-equip', 'tent'); await maat(4, 3);
    await tot('/info@trodoway/.test(document.querySelector("#tdw-booking").innerText)', 8000).catch(() => {});
    const x = await tekst('#tdw-booking'), k = await tekst('#tdw-map');
    check(/info@trodoway/.test(x), `${taal}: melding met mailadres`);
    check(!/\b6\b[^.]{0,12}(pers|people)/i.test(x + k), `${taal}: geen maximum van 6 in beeld`);
    check(!(await js('!!document.querySelector("#tdw-book")&&!document.querySelector("#tdw-book").disabled')), `${taal}: niet te versturen`);
    await scherm(`9-zeven-personen-${taal}`, taal === 'nl');
  }
}

/** vouwwagen en daktent (23-12-2026): lengte en breedte verplicht, zelfde gedrag als bij een tent; alleen kampeerplekken */
async function vouwDak(stempel) {
  const N = { caravan: { nl: 'caravan', fr: 'caravane', en: 'caravan', de: 'Wohnwagen' }, folding: { nl: 'vouwwagen', fr: 'caravane pliante', en: 'trailer tent', de: 'Faltcaravan' }, rooftop: { nl: 'daktent', fr: 'tente de toit', en: 'roof tent', de: 'Dachzelt' } };
  const ALLE = [['caravan', 'nl', true], ['caravan', 'fr', false], ['caravan', 'en', false], ['caravan', 'de', true], ['folding', 'nl', true], ['rooftop', 'nl', false], ['folding', 'fr', false], ['rooftop', 'fr', true], ['folding', 'en', true], ['rooftop', 'en', false], ['folding', 'de', false], ['rooftop', 'de', true]], KIES = arg('--middel', '');
  for (const [equip, taal, mobiel] of ALLE.filter((x) => !KIES || KIES.split(',').includes(x[0]))) {
    const naam = N[equip][taal], sfx = `${equip}-${taal}-${mobiel ? 'mobiel' : 'desktop'}`; console.log(`\n== ${sfx}`);
    await venster(mobiel); await ga(`${BASIS}${PADEN[taal]}?aankomst=${DATA.a}&vertrek=${DATA.v}&volwassenen=2&kinderen=0`); await tot('!!document.querySelector("#tdw-equip")');
    await zet('#tdw-equip', equip); await wacht(900);
    check(await js('!!document.querySelector("#tdw-tl[required][aria-required=true]")&&!!document.querySelector("#tdw-tb[required]")&&!!document.querySelector(".tdw-tent-h .tdw-ster")'), 'velden lengte en breedte, verplicht met sterretje');
    check((await tekst('.tdw-tent-h')).includes(naam), 'kop: ' + (await tekst('.tdw-tent-h'))); check(/\S/.test(await tekst('#tdw-tent-hint')), 'hulp: ' + (await tekst('#tdw-tent-hint')));
    check((await tekst('#tdw-need')).includes(naam) && !(await js('!!document.querySelector(".tdw-count")')), 'zonder maat niet zoeken: ' + (await tekst('#tdw-need')));
    await maat('5', ''); await js('document.querySelector("#tdw-tb").dispatchEvent(new FocusEvent("focusout",{bubbles:true}))'); await wacht(900);
    check(!(await js('!!document.querySelector(".tdw-count")')) && (await tekst('#tdw-f-tent')).includes(naam), 'alleen de lengte: melding bij het veld: ' + (await tekst('#tdw-f-tent')));
    check(await js('document.documentElement.scrollWidth<=innerWidth'), 'geen zijwaarts schuiven');
    await scherm(`v1-nodig-${sfx}`, mobiel);
    const [ml, mb] = equip === 'caravan' ? ['6', '5'] : ['7', '6'];
    await maat(ml, mb); await tot('!!document.querySelector(".tdw-count")');
    check(await js('!document.querySelector(".tdw-drie")&&!!document.querySelector("#tdw-nopref")'), 'geen tentplekkeuze, gewone keuze kampeerplek');
    check((await tekst('.tdw-klein')).includes(naam), 'te kleine plekken weg: ' + (await tekst('.tdw-klein')));
    await tot('document.querySelectorAll("#tdw-map .tm-dot.tm-weg").length>0', 8000).then(() => check(true, 'kaart: te kleine plekken weg')).catch(() => check(false, 'kaart: te kleine plekken weg'));
    await scherm(`v2-gevonden-${sfx}`, mobiel);
    await klik('#tdw-nopref'); await tot('!!document.querySelector(".tdw-total")'); check((await tekst('.tdw-sum')).includes(`${ml} × ${mb} m`), 'maat in het overzicht');
    if (taal === 'nl') {
      for (const [k, v] of Object.entries({ voornaam: 'Test', achternaam: 'Maat', email: `maat-${equip}-${stempel}@example.com`, telefoon: '+32 400 00 00 00', land: 'BE', postcode: '6687', gemeente: 'Bertogne' })) await zet('#tdw-v-' + k, v);
      await zet('#tdw-agree', true); await zet('#tdw-agreep', true); await wacht(1500); if (!(await js('document.querySelector("#tdw-v-gemeente").value'))) await zet('#tdw-v-gemeente', 'Bertogne');
      await klik('#tdw-book'); await tot('/TDW-/.test(document.querySelector("#tdw-booking").innerText)', 15000); check(true, 'aanvraag gelukt (lokale demo)');
    }
    await ga(`${BASIS}${PADEN[taal]}?aankomst=${DATA.a}&vertrek=${DATA.v}&volwassenen=2&kinderen=0&kampeermiddel=${equip}&tentlengte=${equip === 'caravan' ? 6 : 20}&tentbreedte=20`); await tot('!!document.querySelector(".tdw-err")', 20000);
    check((await tekst('.tdw-err')).includes(naam), 'te groot: ' + (await tekst('.tdw-err')));
  }
  for (const m of ['vouwwagen', 'daktent', 'caravan']) { const r = await js(`fetch('/boek/api/prijs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accommodatie_id:193177,aankomst:'${DATA.a}',vertrek:'${DATA.v}',volwassenen:2,kinderen:0,kampeermiddel:'${m}',tent_lengte:null,tent_breedte:null})}).then(function(r){return r.json()})`); check(r.melding?.code === 'tentmaat_ontbreekt', 'server weigert ' + m + ' zonder maat: ' + r.fout); }
  await venster(false); await ga(`${BASIS}/boeken?aankomst=${DATA.a}&vertrek=${DATA.v}&volwassenen=2&kinderen=0&kampeermiddel=folding&tentlengte=5&tentbreedte=4`); await tot('!!document.querySelector(".tdw-count")'); check(true, 'link met maten vult de velden in');
  await zet('#tdw-equip', 'tent'); await wacht(500); check(await js('document.querySelector("#tdw-tl").value===""'), 'ander kampeermiddel: maat opnieuw invullen');
}

try {
  ws = new WebSocket(await verbind());
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.method === 'Network.requestWillBeSent') verzoeken.push(m.params.request.url); if (m.method === 'Runtime.exceptionThrown') { const x = m.params.exceptionDetails; check(false, 'JavaScript-fout op de pagina: ' + (x.exception?.description || x.text).slice(0, 400)); } if (m.id && wachtend.has(m.id)) { const w = wachtend.get(m.id); wachtend.delete(m.id); m.error ? w.nok(new Error(m.error.message)) : w.ok(m.result); } });
  await cdp('Network.enable'); await cdp('Page.enable'); await cdp('Runtime.enable');
  const stempel = Date.now().toString(36);
  const ALLEEN = arg('--alleen', ''), doe = (x) => !ALLEEN || ALLEEN.split(',').includes(x);
  if (doe('boek')) {
    for (const taal of ['nl', 'fr', 'en', 'de']) await boekFlow(taal, false, stempel);
    for (const taal of ['nl', 'de']) await boekFlow(taal, true, stempel + 'm');
  }
  if (doe('tentmaat')) await tentmaat();
  if (doe('vouwdak')) await vouwDak(stempel);
  if (doe('caravan')) await caravan();
  if (doe('reservelijst')) await reservelijstBlok();
  if (doe('kaart')) await kaartPlek();
  if (doe('mijn')) await mijn();
  if (doe('teveel')) await teVeel();
  console.log('\n== netwerk');
  const extern = [...new Set(verzoeken.map((u) => { try { return new URL(u).origin; } catch { return ''; } }).filter((x) => /^https?:/.test(x) && x !== new URL(BASIS).origin))];
  check(!verzoeken.some((u) => /camping\.care|anthropic|claude\.ai|jsdelivr|unpkg/i.test(u)), 'geen verzoek naar camping.care, Claude of een CDN');
  console.log('  andere adressen:', extern.join(', ') || 'geen');
} catch (e) { fouten++; console.log('  FOUT', e.message); }
finally {
  console.log(`\n${ok} ok, ${fouten} fout`);
  try { ws?.close(); } catch {}
  chrome.kill();
  setTimeout(() => { try { fs.rmSync(profiel, { recursive: true, force: true }); } catch {} process.exit(fouten ? 1 : 0); }, 500);
}
