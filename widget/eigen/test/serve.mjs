// Lokale proefpagina voor de boekingswidget (A5): bootst www.trodoway.be/boeken na (NL/FR/EN/DE) met DEZELFDE loader als de site
// (src/lib/render.mjs, concept a5) en stuurt /boek/* en /mijn* door naar de lokale Worker (demo-database, geen gastgegevens).
//   1) Worker:  cd website/boeking-concept-livegang/worker && node test/serve.mjs --demo --port 8790
//   2) Proef:   node widget/eigen/test/serve.mjs [--port 8791] [--motor eigen|cc] [--extras]
//   3) Open:    http://127.0.0.1:8791/boeken  (/fr/reserver, /en/book, /de/buchen; ?mijn=1 voor Mijn verblijf)
// Alleen 127.0.0.1. Niets hiervan gaat online.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const PORT = Number(arg('--port', 8791));
const WORKER = arg('--worker', 'http://127.0.0.1:8790');
const MOTOR = arg('--motor', 'eigen');
const EXTRAS = process.argv.includes('--extras');
// dinerstap: --diner vrij,bijna,vol bootst /boek/api/diner na (avond 1, 2, 3 vanaf de aankomstdag) (leeg vak of - = geen diner die dag);
// --sitecss <bestand>: lokale kopie van www.trodoway.be/css/site.css meeladen (die maakt o.a. legend 24px)
const DINER = arg('--diner', '').split(',');
const SITECSS = arg('--sitecss', '');
const REPO = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const PAGES = 'https://trodoway.github.io/trodoway-plattegrond/';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', json: 'application/json' };
const TALEN = { '/boeken': 'nl', '/fr/reserver': 'fr', '/en/book': 'en', '/de/buchen': 'de' };
const TITEL = { nl: 'Boeken', fr: 'Réserver', en: 'Book', de: 'Buchen' };

// == loader zoals in trodoway-website src/lib/render.mjs (concept a5-boekmotor), alleen B wijst naar deze proefserver ==
export const LOADER = (taal, B) => `<div id="tdw-laad" class="tdw-widget-boeking" style="min-height:640px"><p class="tdw-laadtekst">${{ nl: 'Boekingsmodule laden…', fr: 'Chargement du module de réservation…', en: 'Loading booking module…', de: 'Buchungsmodul wird geladen…' }[taal]}</p></div><script>
(function(){if(window.tdwL)return;window.tdwL=1;
var B='${B}',d=document.getElementById('tdw-laad'),k=0,E=0,t=setTimeout(nee,8000),
l=(document.documentElement.lang||'nl').slice(0,2),m={nl:['Online boeken lukt nu even niet.','Boek via camping.care','Mail ons gerust'],fr:['La réservation en ligne est momentanément indisponible.','Réserver via camping.care','Écris-nous'],en:['Online booking is unavailable right now.','Book via camping.care','Feel free to email us'],de:['Online-Buchung ist gerade nicht möglich.','Über camping.care buchen','Schreiben Sie uns gerne']}[l]||['Online booking is unavailable right now.','Book via camping.care','Email us'];
function nee(){if(k)return;k=1;d.innerHTML=E?'<p>'+m[0]+' '+m[2]+': <a href="mailto:info@trodoway.be">info@trodoway.be</a> · <a href="tel:+3261395293">+32 61 39 52 93</a></p>':'<p>'+m[0]+' <a href="https://booking.camping.care/camping-tro-do-way">'+m[1]+'</a></p>'}
fetch(B+'versie.json',{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){E=j.motor==='eigen';if(E){window.TDW_EXTRAS=j.extras===true;if(typeof j.api==='string')window.TDW_BOEK_API=j.api}
return fetch(B+(E?'eigen.html':'widget.html')+'?v='+encodeURIComponent(j.v))}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(h){if(k)return;k=1;clearTimeout(t);d.innerHTML=h;window.tdwMeet&&tdwMeet('booking-start');
var s=[].slice.call(d.querySelectorAll('script'));(function n(){var o=s.shift();if(!o)return;var e=document.createElement('script');[].forEach.call(o.attributes,function(a){e.setAttribute(a.name,a.value)});if(o.src){e.onload=e.onerror=n;o.replaceWith(e)}else{e.text=o.text;o.replaceWith(e);n()}})()}).catch(nee)})();
</script>`;

const pagina = (taal) => `<!doctype html><html lang="${taal}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${TITEL[taal]} (proef A5) · Tro Do Way</title><meta name="robots" content="noindex">
${SITECSS ? '<link rel="stylesheet" href="/site.css">' : ''}
<style>body{margin:0;font-family:"Sofia Pro",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1f2a22;background:#fff}
header{background:#1a5935;color:#fff;padding:14px 18px;font-weight:700;letter-spacing:.02em}.proef{background:#fff3c4;color:#6b5200;font-size:13px;padding:6px 18px;border-bottom:1px dashed #c9a227}
footer{padding:30px 18px;color:#66736a;font-size:13px}</style></head><body>
<header>Camping Tro Do Way</header><div class="proef">Proefpagina A5 (lokaal, demo-database, motor: ${MOTOR}). Niet de echte website.</div>
<script>window.tdwMeet=function(n,d){(window.tdwMetingen=window.tdwMetingen||[]).push([n,d||null])}</script>
${LOADER(taal, '/widget/')}<footer>trodoway.be · proef</footer></body></html>`;

function proxy(rq, rs) {
  const u = new URL(rq.url, WORKER);
  const p = http.request(u, { method: rq.method, headers: { ...rq.headers, host: u.host } }, (r) => { rs.writeHead(r.statusCode, r.headers); r.pipe(rs); });
  p.on('error', () => { rs.writeHead(502); rs.end('Worker niet bereikbaar op ' + WORKER); });
  rq.pipe(p);
}

export const server = http.createServer((rq, rs) => {
  const u = new URL(rq.url, 'http://x');
  if (SITECSS && u.pathname === '/site.css') { rs.writeHead(200, { 'Content-Type': TYPES.css }); return rs.end(fs.readFileSync(SITECSS)); }
  if (DINER.some(Boolean) && u.pathname === '/boek/api/diner' && rq.method === 'POST') {
    let b = ''; rq.on('data', (x) => { b += x; });
    return rq.on('end', () => {
      const v = JSON.parse(b), dag = (n) => new Date(Date.parse(v.aankomst + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
      rs.writeHead(200, { 'Content-Type': TYPES.json });
      rs.end(JSON.stringify({ ok: true, aan: true, tijd: '18:30', maxPersonen: 8, avonden: DINER.map((status, i) => ({ datum: dag(i), status, aankomstdag: i === 0, prijzen: { volw: 39, kind: 19, baby: 0 } })).filter((x) => x.status && x.status !== '-' && x.datum < v.vertrek) }));
    });
  }
  if (/^\/(boek\/|mijn)/.test(u.pathname)) return proxy(rq, rs);
  const taal = TALEN[u.pathname.replace(/\/$/, '')];
  if (taal) { rs.writeHead(200, { 'Content-Type': TYPES.html, 'Cache-Control': 'no-store' }); return rs.end(pagina(taal)); }
  if (u.pathname === '/widget/versie.json') {
    const v = JSON.parse(fs.readFileSync(path.join(REPO, 'widget', 'versie.json'), 'utf8'));
    rs.writeHead(200, { 'Content-Type': TYPES.json, 'Cache-Control': 'no-store' });
    return rs.end(JSON.stringify({ ...v, motor: MOTOR, ...(EXTRAS ? { extras: true } : {}) }));
  }
  const f = path.join(REPO, decodeURIComponent(u.pathname));
  if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rs.writeHead(404); return rs.end('niet gevonden'); }
  let body = fs.readFileSync(f);
  const ext = f.split('.').pop().toLowerCase();
  // widgets lezen plekken.json/kaart/foto's van GitHub Pages: hier van deze lokale kopie
  if (ext === 'html') body = Buffer.from(body.toString('utf8').split(PAGES).join('/'));
  rs.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  rs.end(body);
});
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  server.listen(PORT, '127.0.0.1', () => console.log(`Proefpagina A5: http://127.0.0.1:${PORT}/boeken  (motor ${MOTOR}${EXTRAS ? ', extras aan' : ''}; Worker ${WORKER})`));
}
