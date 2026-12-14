// Browsertest + screenshots van de eigen boekingswidget (A5) via Chrome headless (DevTools-protocol, geen extra pakketten).
//   Vooraf: Worker (demo) op 8790 en proefpagina (serve.mjs) op 8791 draaien.
//   node widget/eigen/test/e2e.mjs [--uit <map voor screenshots>] [--db <pad naar boeking-demo.sqlite>] [--basis http://127.0.0.1:8791]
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
const PORT = 9333;
let fouten = 0, ok = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ok  ', m); } else { fouten++; console.log('  FOUT', m); } };
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

const profiel = fs.mkdtempSync(path.join(os.tmpdir(), 'tdw-a5-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profiel}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let ws;
async function verbind() {
  for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((x) => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await wacht(200); }
  throw new Error('Chrome start niet');
}
const verzoeken = []; let nr = 0; const wachtend = new Map();
function cdp(method, params = {}) { const id = ++nr; ws.send(JSON.stringify({ id, method, params })); return new Promise((ok, nok) => wachtend.set(id, { ok, nok })); }
async function js(expr) { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; }
async function tot(expr, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await js(expr)) return true; } catch {} await wacht(150); } throw new Error('wacht te lang op: ' + expr); }
async function ga(url) { await cdp('Page.navigate', { url }); await wacht(300); await tot('document.readyState==="complete"'); }
const zet = (sel, v) => js(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error('geen ${sel}');if(e.type==='checkbox'){e.checked=${JSON.stringify(!!v)}}else{e.value=${JSON.stringify(String(v))}};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
const klik = (sel) => js(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error('geen ${sel}');e.click();return 1})()`);
const tekst = (sel) => js(`(document.querySelector(${JSON.stringify(sel)})||{}).innerText||''`);
async function scherm(naam, mobiel) {
  if (!UIT) return; fs.mkdirSync(UIT, { recursive: true });
  const m = await cdp('Page.getLayoutMetrics'); const h = Math.min(Math.ceil(m.cssContentSize.height), 7000), w = mobiel ? 390 : 1280;
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 78, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  const f = path.join(UIT, naam + '.jpg'); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('  foto', f);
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
  await tot('!!document.querySelector(".tdw-count")');
  check(/\d/.test(await tekst('.tdw-count')), 'aantal vrije plekken: ' + (await tekst('.tdw-count')));
  await tot('document.querySelectorAll("#tdw-map .tm-dot.st-vrij").length>0', 10000).then(() => check(true, "kaart: vrije plekken groen uit /boek/api")).catch(() => check(false, "kaart: vrije plekken groen uit /boek/api"));
  if (taal === "nl" && !mobiel) check(await js('document.querySelectorAll("#tdw-map .tm-dot.st-bezet").length') > 0, "kaart: bezette plekken (demoboekingen) niet groen");
  await scherm(`2-zoekresultaat-${sfx}`, mobiel);
  await klik('#tdw-nopref');
  await tot('document.querySelectorAll("[data-type]").length===2');
  check(true, 'tent zonder voorkeursplek: keuze kampeerplek/tentplek');
  check(await js('document.querySelector("#tdw-book").disabled'), 'boekknop dicht zolang type niet gekozen');
  await scherm(`3-type-kiezen-${sfx}`, mobiel);
  await klik('[data-type="200558"]');
  await tot('!!document.querySelector(".tdw-total")');
  check(/\d/.test(await tekst('.tdw-total')), 'totaal uit /boek/api/prijs: ' + (await tekst('.tdw-total')).replace(/\s+/g, ' '));
  await zet('#tdw-dogs', 1);
  await tot('/'+({nl:'Hond',fr:'Chien',en:'Dog',de:'Hund'})[taal]+'/i.test(document.querySelector(".tdw-sum").innerText)', 8000).then(() => check(true, 'hond in het overzicht')).catch(() => check(false, 'hond in het overzicht'));
  await zet('#tdw-v-voornaam', 'Test'); await zet('#tdw-v-achternaam', 'A5-' + taal.toUpperCase());
  await zet('#tdw-v-email', `a5-${taal}-${nrGast}@example.com`); await zet('#tdw-v-telefoon', '+32 400 00 00 00'); await zet('#tdw-v-land', 'BE');
  await zet('#tdw-agree', true); await zet('#tdw-agreep', true);
  check(await js('!document.querySelector("#tdw-book").disabled'), 'boekknop open na beide vinkjes');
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

async function caravan() {
  console.log('\n== caravan: alleen kampeerplek, lengte verplicht');
  await venster(false);
  await ga(`${BASIS}/boeken?aankomst=${DATA.a}&vertrek=${DATA.v}`);
  await tot('!!document.querySelector("#tdw-volw")');
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'caravan');
  await tot('!!document.querySelector("#tdw-len")');
  check(!(await js('!!document.querySelector(".tdw-count")')), 'zonder lengte nog niet zoeken');
  await zet('#tdw-len', '9');
  await tot('/6,5/.test(document.querySelector(".tdw-err")?.innerText||"")', 5000).then(() => check(true, 'te lang: melding max. 6,5 m')).catch(() => check(false, 'te lang: melding max. 6,5 m'));
  await zet('#tdw-len', '6');
  await tot('!!document.querySelector(".tdw-count")');
  await klik('#tdw-nopref');
  await tot('!!document.querySelector(".tdw-total")');
  check(await js('document.querySelectorAll("[data-type]").length===0'), 'geen typekeuze bij caravan');
  check(/kampeerplek/i.test(await tekst('.tdw-sum')), 'type = kampeerplek');
  await scherm('6-caravan-kampeerplek-nl-desktop', false);
}

async function kaartPlek() {
  console.log('\n== voorkeursplek via de kaart bepaalt het type');
  await venster(false);
  await ga(`${BASIS}/boeken?aankomst=${DATA.a}&vertrek=${DATA.v}`);
  await tot('!!document.querySelector("#tdw-volw")');
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'tent');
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
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'tent');
  await tot('!!document.querySelector(".tdw-err")');
  check(/minimumverblijf/.test(await tekst('.tdw-err')), 'Hemelvaart: melding minimumverblijf i.p.v. "geen plek"');
  await ga(`${BASIS}/boeken?aankomst=2027-05-24&vertrek=2027-05-26`);
  await tot('!!document.querySelector("#tdw-volw")');
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'tent');
  await tot('!!document.querySelector(".tdw-count")');
  await js(`window.tdwBookPlace(200529,'51')`);
  await tot('!!document.querySelector(".tdw-err")');
  check(/51/.test(await tekst('.tdw-err')), 'plek 51 in mei 2027 niet te boeken: ' + (await tekst('.tdw-err')));
  // livegang stap 3: servermeldingen in de taal van de gast (code uit /boek/api)
  for (const [pad, re, wat] of [['/fr/reserver', /séjour minimum est de 3 nuits/, 'FR'], ['/en/book', /minimum stay is 3 nights/, 'EN'], ['/de/buchen', /Mindestaufenthalt 3 Nächte/, 'DE']]) {
    await ga(`${BASIS}${pad}?aankomst=2027-05-14&vertrek=2027-05-16`);
    await tot('!!document.querySelector("#tdw-volw")');
    await zet('#tdw-volw', 2); await zet('#tdw-kind', 0); await zet('#tdw-equip', 'tent');
    await tot('!!document.querySelector(".tdw-err")');
    const t = await tekst('.tdw-err');
    check(re.test(t) && !/minimumverblijf/.test(t), `Hemelvaart ${wat}: minimumverblijf in de eigen taal (${t.replace(/\s+/g, ' ').slice(-140)})`);
  }
  // server: voorkeursplek 51 in mei = melding plek_vanaf met plek en datum (de widget toont die in de taal van de gast)
  const m51 = await js(`fetch('/boek/api/reserveer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accommodatie_id:200558,plek_id:200529,voorkeursplek:true,aankomst:'2027-05-24',vertrek:'2027-05-26',volwassenen:2,kinderen:0,kampeermiddel:'tent',voornaam:'E2e',achternaam:'Test',email:'e2e@example.com',land:'BE',taal:'de',akkoord_voorwaarden:true,akkoord_privacy:true})}).then(r=>r.json())`);
  check(m51.melding && m51.melding.code === 'plek_vanaf' && m51.melding.plek === '51' && m51.melding.datum === '2027-06-01' && /vanaf/.test(m51.fout), 'server: melding plek_vanaf (51, 2027-06-01) naast de NL-tekst');
  const vrij = await js(`window.tdwAvail('2027-05-24','2027-05-26').then(o=>Object.keys(o['200558']||{}))`);
  check(!vrij.includes('200529'), 'plek 51 niet vrij volgens /boek/api in mei');
  const juni = await js(`window.tdwAvail('2027-06-14','2027-06-16').then(o=>Object.keys(o['200558']||{}))`);
  check(juni.includes('200529'), 'plek 51 wel vrij in juni 2027');
}

async function mijn() {
  console.log('\n== ?mijn=1: gegevens van de ingelogde gast');
  if (!DB) { console.log('  (overgeslagen: geef --db)'); return; }
  const { DatabaseSync } = await import('node:sqlite');
  await venster(false);
  await ga(`${BASIS}/boeken`);
  await js(`fetch('/mijn/api/inloglink',{method:'POST',headers:{'Content-Type':'application/json','X-TDW':'1'},body:JSON.stringify({email:'anna@example.com',taal:'nl'})}).then(r=>r.status)`);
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
  await tot('/Mijn verblijven/.test(document.querySelector("#tdw-booking").innerText)', 8000).then(() => check(true, 'melding Mijn verblijven')).catch(() => check(false, 'melding Mijn verblijven'));
  await zet('#tdw-volw', 2); await zet('#tdw-kind', 0);
  const eq = await js('document.querySelector("#tdw-equip").value');
  check(eq === 'caravan', 'kampeermiddel van de vorige boeking vooraf gekozen: ' + eq);
  if (!eq) await zet('#tdw-equip', 'tent');
  if (await js('!!document.querySelector("#tdw-len")&&!document.querySelector("#tdw-len").value')) await zet('#tdw-len', '6');
  await tot('!!document.querySelector(".tdw-count")');
  await klik('#tdw-nopref');
  await tot('!!document.querySelector("#tdw-v-email")');
  check(await js('document.querySelector("#tdw-v-email").value==="anna@example.com"&&document.querySelector("#tdw-v-email").readOnly'), 'e-mail vooraf ingevuld en vast');
  check(await js('document.querySelector("#tdw-v-voornaam").value==="Anna"'), 'voornaam vooraf ingevuld');
  await scherm('8-mijn-verblijven-vooraf-nl-desktop', false);
  await js(`fetch('/mijn/api/uit',{method:'POST',credentials:'same-origin',headers:{'X-TDW':'1'}}).then(r=>r.status)`);
}

/** Te veel personen voor één plek: geen aantal en geen "boek 2 plekken" in beeld (Daniël 1-12 en 7-12-2026), wel mail ons. */
async function teVeel() {
  console.log('\n== 7 personen (4 + 3): neutrale melding');
  for (const taal of ['nl', 'fr', 'en', 'de']) {
    await venster(taal === 'nl');
    await ga(`${BASIS}${PADEN[taal]}?aankomst=${DATA.a}&vertrek=${DATA.v}`);
    await tot('!!document.querySelector("#tdw-volw")');
    await zet('#tdw-volw', 4); await zet('#tdw-kind', 3); await zet('#tdw-equip', 'tent');
    await tot('/info@trodoway/.test(document.querySelector("#tdw-booking").innerText)', 8000).catch(() => {});
    const x = await tekst('#tdw-booking'), k = await tekst('#tdw-map');
    check(/info@trodoway/.test(x), `${taal}: melding met mailadres`);
    check(!/\b6\b[^.]{0,12}(pers|people)/i.test(x + k), `${taal}: geen maximum van 6 in beeld`);
    check(!(await js('!!document.querySelector("#tdw-book")&&!document.querySelector("#tdw-book").disabled')), `${taal}: niet te versturen`);
    await scherm(`9-zeven-personen-${taal}`, taal === 'nl');
  }
}

try {
  ws = new WebSocket(await verbind());
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.method === 'Network.requestWillBeSent') verzoeken.push(m.params.request.url); if (m.id && wachtend.has(m.id)) { const w = wachtend.get(m.id); wachtend.delete(m.id); m.error ? w.nok(new Error(m.error.message)) : w.ok(m.result); } });
  await cdp('Network.enable'); await cdp('Page.enable'); await cdp('Runtime.enable');
  const stempel = Date.now().toString(36);
  for (const taal of ['nl', 'fr', 'en', 'de']) await boekFlow(taal, false, stempel);
  for (const taal of ['nl', 'de']) await boekFlow(taal, true, stempel + 'm');
  await caravan();
  await kaartPlek();
  await mijn();
  await teVeel();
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
