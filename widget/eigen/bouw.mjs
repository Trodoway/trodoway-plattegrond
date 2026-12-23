// Bouwt widget/eigen.html (boekingswidget tegen Het grote boek) uit widget.html (camping.care-widget) + eigen/boeking-kern.js.
//   node widget/eigen/bouw.mjs          -> schrijft widget/eigen.html
//   node widget/eigen/bouw.mjs --check  -> alleen controleren dat eigen.html up-to-date is (exit 1 als niet)
// Wat blijft gelijk: plekschets/AI-label/TDWSchets, de datumkiezer, alle stijlen, de plattegrond en de teksten/instellingen van het boekingsdeel.
// Wat verandert: het boekingsdeel na "hulpjes" wordt boeking-kern.js; de kaart vraagt beschikbaarheid aan window.tdwAvail (= /boek/api/zoek)
// en haalt geen foto's meer bij camping.care; geen camping.care-sleutel in het bestand.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const hier = (p) => fileURLToPath(new URL(p, import.meta.url));
const lees = (p) => fs.readFileSync(p, 'utf8').replaceAll('\r\n', '\n'); // Windows-checkout heeft CRLF
const bron = lees(hier('../widget.html'));
const kern = lees(hier('./boeking-kern.js'));
// reservelijst (concept 15-12-2026, standaard uit): los blok, eigen <script> vóór het boekingsdeel; zet alleen window.TdwReservelijst
export const BLOK = lees(hier('./reservelijst-blok.js'));

const TENT_KAART = `var MAAT={tent:1,rooftop:1,folding:1,caravan:1};
(function(){var X={nl:['Deze plek is te klein voor je tent van {t}.','Vul eerst de maten van je tent in','Deze plek is te klein: je hebt {t} nodig.','Vul eerst je afmetingen in'],fr:['Cet emplacement est trop petit pour ta tente de {t}.','Indique d’abord les dimensions de ta tente','Cet emplacement est trop petit: il te faut {t}.','Indique d’abord tes dimensions'],
  en:['This pitch is too small for your tent of {t}.','Enter the size of your tent first','This pitch is too small: you need {t}.','Enter your dimensions first'],de:['Dieser Platz ist zu klein für Ihr Zelt von {t}.','Geben Sie zuerst die Maße Ihres Zeltes ein','Dieser Platz ist zu klein: Sie brauchen {t}.','Geben Sie zuerst Ihre Maße ein']}[lang];
  T.why.tent=X[0];T.tentFirst=X[1];T.why.maat=X[2];T.maatFirst=X[3]})();\n`;

export function bouw(html, kernJs, blokJs = BLOK) {
  const fout = (m) => { throw new Error('bouw eigen.html: ' + m); };
  const B0 = html.indexOf("if(window.__tdwBooking)return;");
  if (B0 < 0) fout('boekingsdeel niet gevonden');
  const scriptStart = html.lastIndexOf('<script>', B0);
  const hulp = html.indexOf('/* ---------- hulpjes ---------- */', B0);
  const scriptEind = html.indexOf('</script>', B0);
  if (scriptStart < 0 || hulp < 0 || scriptEind < hulp) fout('grenzen boekingsdeel niet gevonden');
  // teksten en instellingen van het boekingsdeel overnemen, zonder camping.care-sleutel en -adressen
  let prefix = html.slice(scriptStart, hulp);
  const weg = [/^var KEY='pub_[^\n]*\n/m, /^var ADMIN='[^\n]*\n/m, /^var API='https:\/\/api\.camping\.care';[^\n]*\n/m, /^var HOSTED='[^\n]*\n/m];
  for (const r of weg) { if (!r.test(prefix)) fout('regel niet gevonden in boekingsdeel: ' + r); prefix = prefix.replace(r, ''); }
  let uit = html.slice(0, scriptStart) + (blokJs ? '<script>\n' + blokJs.trimEnd() + '\n</script>\n' : '') + prefix + kernJs.trimEnd() + '\n' + html.slice(scriptEind);

  // kaart: beschikbaarheid uit Het grote boek, geen camping.care-sleutel, geen foto's van camping.care
  const vervang = (oud, nieuw) => { const n = uit.split(oud).length - 1; if (n !== 1) fout(`verwacht 1x "${oud.slice(0, 60)}", gevonden ${n}x`); uit = uit.replace(oud, nieuw); };
  const kaartKey = uit.match(/var KEY='pub_[^']*'; \/\/ openbare sleutel[^\n]*\n/g) || [];
  if (kaartKey.length !== 1) fout('kaartsleutel niet (precies 1x) gevonden');
  uit = uit.replace(kaartKey[0], "var KEY=''; // eigen systeem: geen camping.care-sleutel\n");
  vervang('if(!MOCK&&!isSite()){S.onlySite=true;update();return}', 'if(!MOCK&&!window.tdwAvail&&!isSite()){S.onlySite=true;update();return}');
  vervang('var job=MOCK?fetch(MOCK', "var job=(window.tdwAvail&&!MOCK)?window.tdwAvail(S.arrival,S.departure).then(function(m){accs.forEach(function(a){res[a]=m[a]||{}})}):MOCK?fetch(MOCK");
  vervang('function loadMedia(p){if(S.media[p.ccId]||', 'function loadMedia(p){if(window.TDW_EIGEN||S.media[p.ccId]||');
  // tentmaat (Daniël 14-12-2026): plekken waar de tent niet op past uit beeld; de kern geeft de lijst mee (tdwState().weg, server leidend)
  vervang("return fmt(T.why.len,{n:num(m)})}\n  return''}", "return fmt(T.why.len,{n:num(m)})}\n  if(teKlein(p))return fmt(S.equip==='tent'?T.why.tent:T.why.maat,{t:S.tentTxt});\n  return''}\nfunction teKlein(p){return!!MAAT[S.equip]&&!!S.weg&&bookable(p)&&p.soort!=='hut'&&S.weg.indexOf(String(p.ccId))>=0}");
  vervang("+(passesFilters(p)?'':' tm-uit')+", "+(passesFilters(p)?'':' tm-uit')+(teKlein(p)&&S.sel!==p?' tm-weg':'')+");
  vervang("b.setAttribute('aria-label',ariaLabel(p));b.title=ariaLabel(p)});", "b.setAttribute('aria-label',ariaLabel(p));b.title=ariaLabel(p);\n    var weg=b.classList.contains('tm-weg');b.disabled=weg;if(weg)b.setAttribute('aria-hidden','true');else b.removeAttribute('aria-hidden')});");
  vervang("S.plekken.filter(function(p){return !bookable(p)||passesFilters(p)}).map(", "S.plekken.filter(function(p){return !bookable(p)||passesFilters(p)&&!teKlein(p)}).map(");
  vervang("    :(NEEDS_LEN[S.equip]&&!guestLen())?'<button", "    :(MAAT[S.equip]&&!S.tent)?'<button type=\"button\" class=\"tm-book\" data-act=\"book\">'+esc(S.equip==='tent'?T.tentFirst:T.maatFirst)+'</button>'\n    :(NEEDS_LEN[S.equip]&&!guestLen())?'<button");
  vervang("S.equip=o.equip||'';S.len=o.len||'';", "S.equip=o.equip||'';S.len=o.len||'';S.tent=o.tent||null;S.tentTxt=o.tentTxt||'';S.weg=o.weg||null;");
  vervang("['lengte',NEEDS_LEN[S.equip]?S.len:''],", "['lengte',NEEDS_LEN[S.equip]?S.len:''],['tentlengte',MAAT[S.equip]&&S.tent?String(S.tent.l):''],['tentbreedte',MAAT[S.equip]&&S.tent?String(S.tent.b):''],");
  // datumkiezer zelf gehost (11-12-2026, regel Daniël: zo weinig mogelijk externe diensten): widget/vendor/ i.p.v. jsDelivr/GitHub van CampingCare
  vervang('https://cdn.jsdelivr.net/gh/CampingCare/public-claude-skills@708757e70164f657faa8b5910cff24e02dce9abc/skills/starfish-date-range-picker/assets/cc-date-range-picker.js',
    'https://trodoway.github.io/trodoway-plattegrond/widget/vendor/cc-date-range-picker.js');
  // geen maximum aantal personen per plek op de site en geen "boek 2 plekken" (Daniël 1-12 en 7-12-2026, kennisbank-lily.md): ongebruikte
  // teksten van de camping.care-widget (G_ALL en het v15-blok van de kaart) niet meenemen; de kaart krijgt van de kern ook geen maxPers
  const knip = (van, tot, nieuwTekst) => { const a = uit.indexOf(van), b = uit.indexOf(tot, a); if (a < 0 || b < 0 || uit.indexOf(van, a + 1) >= 0) fout('personentekst niet (precies 1x) gevonden: ' + van.slice(0, 40)); uit = uit.slice(0, a) + nieuwTekst + uit.slice(b + tot.length); };
  if (/[^_A-Za-z0-9.]G\.[a-z]/.test(kernJs)) fout('de kern gebruikt G (personenteksten van camping.care)');
  knip('// maximum aantal personen per plek: het getal komt uit camping.care', 'var G=G_ALL[lang]||G_ALL.en;\n', "var MAIL='info@trodoway.be';\n");
  knip('/* v15: teksten voor max. personen per plek (getal uit camping.care) */', "T.why.pers=X.w||'';T.persHint=X.h||''})();\n", "T.why.pers='';T.persHint='';\n" + TENT_KAART);
  if (/cdn\.jsdelivr\.net|raw\.githubusercontent\.com|unpkg\.com/.test(uit)) fout('er staat nog een CDN-adres in (jsDelivr/unpkg/GitHub raw)');
  if (/pub_[A-Za-z0-9]{20,}/.test(uit)) fout('er staat nog een camping.care-sleutel in');
  if (/api\.camping\.care\/v21\/reservations|'\/reservations'/.test(uit)) fout('er staat nog een camping.care-reservering in');
  const kop = '<!-- ===== Tro Do Way - boekingswidget EIGEN SYSTEEM (Het grote boek, /boek/api), concept A5 10-12-2026, NIET LIVE.\n' +
    '     GEBOUWD door widget/eigen/bouw.mjs uit widget.html + widget/eigen/boeking-kern.js: niet met de hand aanpassen.\n' +
    '     De site kiest tussen widget.html (camping.care) en eigen.html met versie.json "motor": "cc" | "eigen". ===== -->\n';
  return kop + uit;
}

const doel = hier('../eigen.html');
const nieuw = bouw(bron, kern);
if (process.argv.includes('--check')) {
  const oud = fs.existsSync(doel) ? lees(doel) : '';
  if (oud !== nieuw) { console.error('eigen.html is niet up-to-date: draai node widget/eigen/bouw.mjs'); process.exit(1); }
  console.log('eigen.html up-to-date');
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  fs.writeFileSync(doel, nieuw);
  console.log('geschreven:', doel, Math.round(nieuw.length / 1024) + ' kB');
}
