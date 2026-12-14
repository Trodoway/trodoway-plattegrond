/* ===== Tro Do Way - boekingsdeel tegen Het grote boek (/boek/api), concept A5 10-12-2026 (NIET LIVE) =====
   bouw.mjs plakt dit achter de teksten/instellingen van het camping.care-boekingsdeel uit widget.html (alles vóór "hulpjes"),
   dus T, CH, PK, G, NAT, OPT_INFO, EQUIP, LEN_TAGS, SITE_SLUG, sitePath, gf, t, eName, fireHtml, noPartyHtml ... bestaan al.
   Geen camping.care, geen sleutels: alles gaat naar dezelfde site (www.trodoway.be/boek/api, Worker tdw-boeking).
   Werkwijze = testpagina boeken-test.html van het boekingssysteem:
     - volwassenen en kinderen verplicht, zonder standaard; kampeermiddel verplicht in stap 1;
     - tent zonder voorkeursplek kiest Kampeerplek of Tentplek (verschiltekst); caravan/camper/vouwwagen/daktent = kampeerplek;
     - voorkeursplek (op de kaart) bepaalt het type; tentplekken 51-56 pas vanaf 1-6-2027 (server + kaart);
     - online boeking = aanvraag (server-instelling boekmodus; "direct" stuurt door naar de betaalpagina);
     - ?mijn=1: gegevens van de ingelogde gast (Mijn verblijven) vooraf invullen;
     - extra's uit de catalogus alleen als window.TDW_EXTRAS (versie.json "extras": true) én /boek/api/extras bestaat. */
var BOEK_API=String(window.TDW_BOEK_API||'').replace(/\/$/,'')+'/boek/api';
var EXTRAS_AAN=window.TDW_EXTRAS===true;
var PROD={hond:193155,bijzettentje:193199,voorkeursplek:213755};   // vaste producten in Het grote boek (regels.js PRODUCT)
// widget-sleutels -> kampeermiddel in Het grote boek
var MIDDEL={tent:'tent',camper:'camper',caravan:'caravan',rooftop:'daktent',folding:'vouwwagen'};
var MIDDEL_TERUG={tent:'tent',camper:'camper',caravan:'caravan',daktent:'rooftop',vouwwagen:'folding'};
var E_ORDER=['tent','camper','caravan','rooftop','folding'];   // hangmat en huurtent (nog) niet online in Het grote boek
var MAX_VOLW=6,MAX_KIND=5,MAX_HOND=2;

/* ---------- extra teksten (eigen systeem) ---------- */
var EX={
 nl:{pers:'Volwassenen {a} · kinderen {k}',regel:'Op deze data kun je online niet boeken, bijvoorbeeld door een minimumverblijf. Kies andere data of mail ons op info@trodoway.be.',adults:'Volwassenen (13+)',children:'Kinderen (0-12, ook baby’s)',fVolw:'Kies het aantal volwassenen (minstens 1).',fKind:'Kies het aantal kinderen (0 als er geen kinderen meegaan).',
  typeH:'Kampeerplek of tentplek?',kiesType:'Kies wat bij jullie past.',alleenKampeer:'Met een caravan, camper, vouwwagen of daktent sta je op een kampeerplek. Tentplekken zijn niet bereikbaar met een voertuig of aanhanger en alleen voor tenten.',
  type_kampeerplek:'Kampeerplek',type_tentplek:'Tentplek',
  uitleg_kampeerplek:['Je auto kan op de plek staan (1 auto).','Meestal steentjes, soms (deels) gras of bosgrond.','Voor tent, daktent, vouwwagen, caravan of camper.','Stroomaansluiting (6 A).','Vuurschaal te leen.'],
  uitleg_tentplek:['Op het autovrije deel: je auto blijft op de parkeerplaats, er staan kruiwagens voor je spullen.','Grasplek aan de beek.','Alleen voor tenten.','Stroomaansluiting (6 A).','Vaste vuurplaats op de plek.'],
  fType:'Kies een kampeerplek of een tentplek.',kies:'Kies',gekozen:'Gekozen',vol:'Vol in deze periode',plekH:'Jouw plek',plekVrij:'Wij kiezen een vrije plek voor je die bij je kampeermiddel past.',plekNr:'Plek {n}',
  dogs:'Honden (max. 2)',xtent:'Bijzettentje',voornaam:'Voornaam',achternaam:'Achternaam',email:'E-mail',tel:'Telefoon',land:'Land',lengte:'Lengte incl. dissel (m)',kenteken:'Kenteken',opm:'Opmerking (optioneel)',
  vcode:'Cadeaubon of tegoed (optioneel)',vcheck:'Code controleren',vok:'Geldig: {b} beschikbaar (tot {d}). Wordt verrekend na onze bevestiging.',vfout:'Deze code is niet geldig.',
  pv:'Ik heb de {privacy} gelezen.',privacy:'privacyverklaring',pvHint:'Vink ook de privacyverklaring aan.',
  book:'Plaats je aanvraag',bookDirect:'Boeken en betalen',
  noteA:'Je betaalt nu nog niets. Wij kijken na of je kampeermiddel op de plek past en bevestigen je verblijf zo snel mogelijk per e-mail. In die mail staat de link om te betalen.',
  noteD:'Na je klik ga je naar de beveiligde betaalpagina. Je plek wordt even voor je vastgehouden.',
  aanbet:'Na bevestiging betaal je {p}.',later:'De rest ({p}) betaal je uiterlijk 1 maand voor aankomst.',
  klaarH:'Bedankt, je aanvraag {n} is verstuurd.',klaarT:'Dit is nog geen definitieve boeking. We laten zo snel mogelijk weten of we een plek hebben die bij jullie past; daarna krijg je een betaallink per e-mail.',bekijk:'Bekijk je aanvraag',
  mijn:'Je bent ingelogd via Mijn verblijven: we vulden je gegevens al in.',weg:'Deze plek is intussen niet meer vrij. Kies een andere plek of laat ons kiezen.',nietOnline:'Niet beschikbaar',kiesAantal:'Kies…'},
 fr:{pers:'Adultes {a} · enfants {k}',regel:'Ces dates ne sont pas réservables en ligne, par exemple à cause d’une durée minimale de séjour. Choisis d’autres dates ou écris-nous à info@trodoway.be.',adults:'Adultes (13+)',children:'Enfants (0-12, bébés compris)',fVolw:'Choisis le nombre d’adultes (au moins 1).',fKind:'Choisis le nombre d’enfants (0 s’il n’y en a pas).',
  typeH:'Emplacement camping ou emplacement tente?',kiesType:'Choisis ce qui te convient.',alleenKampeer:'Avec une caravane, un camping-car, une tente-remorque ou une tente de toit, tu es sur un emplacement camping. Les emplacements tente ne sont pas accessibles avec un véhicule ou une remorque et sont réservés aux tentes.',
  type_kampeerplek:'Emplacement camping',type_tentplek:'Emplacement tente',
  uitleg_kampeerplek:['Ta voiture peut stationner sur l’emplacement (1 voiture).','Surtout des petits cailloux, parfois (en partie) herbe ou sol forestier.','Pour tente, tente de toit, tente-remorque, caravane ou camping-car.','Raccordement électrique (6 A).','Brasero à emprunter.'],
  uitleg_tentplek:['Dans la partie sans voitures: ta voiture reste au parking, des brouettes t’attendent pour tes affaires.','Emplacement en herbe au bord du ruisseau.','Uniquement pour les tentes.','Raccordement électrique (6 A).','Emplacement feu fixe.'],
  fType:'Choisis un emplacement camping ou un emplacement tente.',kies:'Choisir',gekozen:'Choisi',vol:'Complet pour ces dates',plekH:'Ton emplacement',plekVrij:'Nous choisissons pour toi un emplacement libre adapté à ton équipement.',plekNr:'Emplacement {n}',
  dogs:'Chiens (max. 2)',xtent:'Petite tente supplémentaire',voornaam:'Prénom',achternaam:'Nom',email:'E-mail',tel:'Téléphone',land:'Pays',lengte:'Longueur flèche comprise (m)',kenteken:'Plaque d’immatriculation',opm:'Remarque (facultatif)',
  vcode:'Bon cadeau ou avoir (facultatif)',vcheck:'Vérifier le code',vok:'Valable: {b} disponible (jusqu’au {d}). Déduit après notre confirmation.',vfout:'Ce code n’est pas valable.',
  pv:'J’ai lu la {privacy}.',privacy:'politique de confidentialité',pvHint:'Coche aussi la politique de confidentialité.',
  book:'Envoyer ta demande',bookDirect:'Réserver et payer',
  noteA:'Tu ne paies rien maintenant. Nous vérifions que ton équipement convient à l’emplacement et confirmons ton séjour au plus vite par e-mail. Ce mail contient le lien de paiement.',
  noteD:'Après ton clic, tu arrives sur la page de paiement sécurisée. Ton emplacement est réservé pour toi un court instant.',
  aanbet:'Après confirmation, tu paies {p}.',later:'Le solde ({p}) se paie au plus tard un mois avant l’arrivée.',
  klaarH:'Merci, ta demande {n} est envoyée.',klaarT:'Ce n’est pas encore une réservation définitive. Nous te dirons dès que possible si nous avons un emplacement qui te convient; tu recevras ensuite un lien de paiement par e-mail.',bekijk:'Voir ta demande',
  mijn:'Tu es connecté via Mes séjours: nous avons déjà rempli tes coordonnées.',weg:'Cet emplacement n’est entre-temps plus libre. Choisis-en un autre ou laisse-nous choisir.',nietOnline:'Indisponible',kiesAantal:'Choisir…'},
 en:{pers:'Adults {a} · children {k}',regel:'These dates can’t be booked online, for example because of a minimum stay. Choose other dates or email us at info@trodoway.be.',adults:'Adults (13+)',children:'Children (0-12, incl. babies)',fVolw:'Choose the number of adults (at least 1).',fKind:'Choose the number of children (0 if no children are coming).',
  typeH:'Camping pitch or tent pitch?',kiesType:'Choose what suits you.',alleenKampeer:'With a caravan, campervan, folding trailer or rooftop tent you stay on a camping pitch. Tent pitches can’t be reached with a vehicle or trailer and are for tents only.',
  type_kampeerplek:'Camping pitch',type_tentplek:'Tent pitch',
  uitleg_kampeerplek:['Your car can stay on the pitch (1 car).','Mostly gravel, sometimes (partly) grass or forest floor.','For a tent, rooftop tent, folding trailer, caravan or campervan.','Electric hook-up (6 A).','Fire bowl to borrow.'],
  uitleg_tentplek:['On the car-free part: your car stays at the car park, there are wheelbarrows for your gear.','Grass pitch by the stream.','Tents only.','Electric hook-up (6 A).','Fixed fire pit on the pitch.'],
  fType:'Choose a camping pitch or a tent pitch.',kies:'Choose',gekozen:'Chosen',vol:'Full on these dates',plekH:'Your pitch',plekVrij:'We pick a free pitch for you that suits your camping gear.',plekNr:'Pitch {n}',
  dogs:'Dogs (max. 2)',xtent:'Extra small tent',voornaam:'First name',achternaam:'Last name',email:'Email',tel:'Phone',land:'Country',lengte:'Length incl. drawbar (m)',kenteken:'Licence plate',opm:'Note (optional)',
  vcode:'Gift voucher or credit (optional)',vcheck:'Check code',vok:'Valid: {b} available (until {d}). Applied after we confirm.',vfout:'This code is not valid.',
  pv:'I have read the {privacy}.',privacy:'privacy statement',pvHint:'Please also tick the privacy statement.',
  book:'Send your request',bookDirect:'Book and pay',
  noteA:'You don’t pay anything yet. We check that your camping gear fits the pitch and confirm your stay by e-mail as soon as possible. That e-mail contains the payment link.',
  noteD:'After your click you go to the secure payment page. Your pitch is held for you for a short while.',
  aanbet:'After confirmation you pay {p}.',later:'The balance ({p}) is due one month before arrival.',
  klaarH:'Thank you, your request {n} has been sent.',klaarT:'This is not a final booking yet. We’ll let you know as soon as possible whether we have a pitch that suits you; then you’ll receive a payment link by e-mail.',bekijk:'View your request',
  mijn:'You’re logged in via My stays: we’ve filled in your details.',weg:'This pitch is no longer free. Choose another pitch or let us choose.',nietOnline:'Not available',kiesAantal:'Choose…'},
 de:{pers:'Erwachsene {a} · Kinder {k}',regel:'Diese Daten sind online nicht buchbar, zum Beispiel wegen einer Mindestaufenthaltsdauer. Wählen Sie andere Daten oder schreiben Sie uns an info@trodoway.be.',adults:'Erwachsene (13+)',children:'Kinder (0-12, inkl. Babys)',fVolw:'Bitte wählen Sie die Anzahl der Erwachsenen (mindestens 1).',fKind:'Bitte wählen Sie die Anzahl der Kinder (0, wenn keine Kinder mitkommen).',
  typeH:'Stellplatz oder Zeltplatz?',kiesType:'Wählen Sie, was zu Ihnen passt.',alleenKampeer:'Mit Wohnwagen, Wohnmobil, Faltcaravan oder Dachzelt stehen Sie auf einem Stellplatz. Zeltplätze sind mit Fahrzeug oder Anhänger nicht erreichbar und nur für Zelte.',
  type_kampeerplek:'Stellplatz',type_tentplek:'Zeltplatz',
  uitleg_kampeerplek:['Ihr Auto kann auf dem Platz stehen (1 Auto).','Meist Kies, manchmal (teilweise) Rasen oder Waldboden.','Für Zelt, Dachzelt, Faltcaravan, Wohnwagen oder Wohnmobil.','Stromanschluss (6 A).','Feuerschale zum Ausleihen.'],
  uitleg_tentplek:['Im autofreien Bereich: Ihr Auto bleibt auf dem Parkplatz, Schubkarren für Ihr Gepäck stehen bereit.','Rasenplatz am Bach.','Nur für Zelte.','Stromanschluss (6 A).','Feste Feuerstelle am Platz.'],
  fType:'Bitte wählen Sie einen Stellplatz oder einen Zeltplatz.',kies:'Wählen',gekozen:'Gewählt',vol:'Ausgebucht',plekH:'Ihr Platz',plekVrij:'Wir wählen für Sie einen freien Platz, der zu Ihrer Campingausrüstung passt.',plekNr:'Platz {n}',
  dogs:'Hunde (max. 2)',xtent:'Beistellzelt',voornaam:'Vorname',achternaam:'Nachname',email:'E-Mail',tel:'Telefon',land:'Land',lengte:'Länge inkl. Deichsel (m)',kenteken:'Kennzeichen',opm:'Bemerkung (optional)',
  vcode:'Gutschein oder Guthaben (optional)',vcheck:'Code prüfen',vok:'Gültig: {b} verfügbar (bis {d}). Wird nach unserer Bestätigung verrechnet.',vfout:'Dieser Code ist nicht gültig.',
  pv:'Ich habe die {privacy} gelesen.',privacy:'Datenschutzerklärung',pvHint:'Bitte setzen Sie auch das Häkchen bei der Datenschutzerklärung.',
  book:'Anfrage senden',bookDirect:'Buchen und bezahlen',
  noteA:'Sie bezahlen jetzt noch nichts. Wir prüfen, ob Ihre Campingausrüstung auf den Platz passt, und bestätigen Ihren Aufenthalt so schnell wie möglich per E-Mail. In dieser E-Mail steht der Zahlungslink.',
  noteD:'Nach Ihrem Klick gelangen Sie zur sicheren Zahlungsseite. Ihr Platz wird kurz für Sie reserviert.',
  aanbet:'Nach Bestätigung zahlen Sie {p}.',later:'Den Rest ({p}) zahlen Sie spätestens einen Monat vor der Anreise.',
  klaarH:'Vielen Dank, Ihre Anfrage {n} wurde gesendet.',klaarT:'Das ist noch keine feste Buchung. Wir melden uns so schnell wie möglich, ob wir einen passenden Platz haben; danach erhalten Sie einen Zahlungslink per E-Mail.',bekijk:'Anfrage ansehen',
  mijn:'Sie sind über Meine Aufenthalte angemeldet: Wir haben Ihre Angaben bereits eingetragen.',weg:'Dieser Platz ist inzwischen nicht mehr frei. Wählen Sie einen anderen Platz oder lassen Sie uns wählen.',nietOnline:'Nicht verfügbar',kiesAantal:'Bitte wählen…'}};
var X=EX[lang]||EX.en;
/* ---------- servermeldingen in de taal van de gast (livegang stap 3, 10-12-2026) ----------
   /boek/api geeft naast de Nederlandse tekst (fout/fouten) een code mee: melding {code,...} en meldingen [{code,...}] (worker/src/meldingen.js).
   {n} aantal, {d} datum, {p} plek, {pl} lengte van de plek, {l} lengte van het kampeermiddel. FR = tu, DE = Sie. Nooit een spatie voor ! ? : ; */
var MELD={
 nl:{min_verblijf:'Bij aankomst op {d} is het minimumverblijf {n} nachten.',max_verblijf:'Je kunt hier hooguit {n} nachten blijven.',gesloten:'De camping is gesloten op {d}.',
  niet_open:'Op {d} is de camping niet open voor online boekingen.',geen_prijs:'Op {d} kun je nog niet online boeken.',geen_aankomst:'Aankomen op {d} kan niet.',geen_vertrek:'Vertrekken op {d} kan niet.',
  min_vooraf:'Boek minstens {n} dagen vooraf.',max_vooraf:'Je kunt hooguit {n} dagen vooraf boeken.',personen_max:'Met dit aantal personen kun je niet online op één plek boeken. Pas het aantal aan of mail ons op info@trodoway.be.',personen_min:'Minstens {n} personen.',
  personen_geen:'Kies minstens 1 persoon.',max_honden:'Hooguit {n} honden per plek.',optie_max:'Deze extra kan hooguit {n} keer.',geen_plek_vrij:'Er is in deze periode geen plek meer vrij.',
  plek_vanaf:'Plek {p} kun je pas boeken vanaf {d}.',plek_tot:'Plek {p} kun je alleen boeken tot {d}.',plek_niet_online:'Deze plek kun je niet online boeken.',
  middel_type:'Dit type plek past niet bij je kampeermiddel.',middel_plek:'Plek {p} is niet geschikt voor een camper of caravan.',
  plek_te_kort:'Plek {p} is {pl} m lang, je kampeermiddel {l} m. Kies een andere plek.',periode_ongeldig:'Kies een geldige aankomst- en vertrekdatum.',
  te_lang:'Online kun je hooguit {n} nachten boeken. Mail ons voor een langer verblijf.',naam_ontbreekt:'Vul je voor- en achternaam in.',email_ongeldig:'Dit e-mailadres klopt niet.',
  akkoord_nodig:'Ga akkoord met de voorwaarden en de privacyverklaring.',land_ontbreekt:'Kies je land.',accommodatie_niet_online:'Dit type plek kun je niet online boeken.',
  te_vaak:'Even te veel pogingen. Probeer het over een kwartier opnieuw.',voucher_verlopen:'Deze code is verlopen.',voucher_op:'Deze code is al helemaal gebruikt.',voucher_nog_niet:'Deze code is nog niet geldig.'},
 fr:{min_verblijf:'Pour une arrivée le {d}, le séjour minimum est de {n} nuits.',max_verblijf:'Tu peux rester au maximum {n} nuits.',gesloten:'Le camping est fermé le {d}.',
  niet_open:'Le {d}, le camping n’est pas ouvert aux réservations en ligne.',geen_prijs:'Le {d}, la réservation en ligne n’est pas encore possible.',geen_aankomst:'Arrivée impossible le {d}.',geen_vertrek:'Départ impossible le {d}.',
  min_vooraf:'Réserve au moins {n} jours à l’avance.',max_vooraf:'Tu peux réserver au maximum {n} jours à l’avance.',personen_max:'Avec ce nombre de personnes, tu ne peux pas réserver un seul emplacement en ligne. Modifie le nombre ou écris-nous à info@trodoway.be.',personen_min:'Minimum {n} personnes.',
  personen_geen:'Choisis au moins 1 personne.',max_honden:'Maximum {n} chiens par emplacement.',optie_max:'Cette option est limitée à {n}.',geen_plek_vrij:'Il n’y a plus d’emplacement libre pour ces dates.',
  plek_vanaf:'L’emplacement {p} est réservable à partir du {d}.',plek_tot:'L’emplacement {p} est réservable seulement jusqu’au {d}.',plek_niet_online:'Cet emplacement n’est pas réservable en ligne.',
  middel_type:'Ce type d’emplacement ne convient pas à ton équipement.',middel_plek:'L’emplacement {p} ne convient pas à un camping-car ou une caravane.',
  plek_te_kort:'L’emplacement {p} mesure {pl} m, ton équipement {l} m. Choisis un autre emplacement.',periode_ongeldig:'Choisis une date d’arrivée et de départ valables.',
  te_lang:'En ligne, tu peux réserver au maximum {n} nuits. Écris-nous pour un séjour plus long.',naam_ontbreekt:'Indique ton prénom et ton nom.',email_ongeldig:'Cette adresse e-mail n’est pas correcte.',
  akkoord_nodig:'Accepte les conditions et la déclaration de confidentialité.',land_ontbreekt:'Choisis ton pays.',accommodatie_niet_online:'Ce type d’emplacement n’est pas réservable en ligne.',
  te_vaak:'Trop de tentatives. Réessaie dans un quart d’heure.',voucher_verlopen:'Ce code a expiré.',voucher_op:'Ce code a déjà été entièrement utilisé.',voucher_nog_niet:'Ce code n’est pas encore valable.'},
 en:{min_verblijf:'Arriving on {d}, the minimum stay is {n} nights.',max_verblijf:'You can stay at most {n} nights.',gesloten:'The campsite is closed on {d}.',
  niet_open:'On {d} the campsite is not open for online bookings.',geen_prijs:'Online booking is not yet possible on {d}.',geen_aankomst:'Arrival is not possible on {d}.',geen_vertrek:'Departure is not possible on {d}.',
  min_vooraf:'Please book at least {n} days in advance.',max_vooraf:'You can book at most {n} days in advance.',personen_max:'With this number of people, you can’t book a single pitch online. Change the number or email us at info@trodoway.be.',personen_min:'At least {n} people.',
  personen_geen:'Choose at least 1 person.',max_honden:'At most {n} dogs per pitch.',optie_max:'This extra is limited to {n}.',geen_plek_vrij:'There are no pitches left for these dates.',
  plek_vanaf:'Pitch {p} can be booked from {d}.',plek_tot:'Pitch {p} can only be booked until {d}.',plek_niet_online:'This pitch cannot be booked online.',
  middel_type:'This type of pitch does not suit your camping gear.',middel_plek:'Pitch {p} is not suitable for a motorhome or caravan.',
  plek_te_kort:'Pitch {p} is {pl} m long, your camping gear {l} m. Please choose another pitch.',periode_ongeldig:'Please choose a valid arrival and departure date.',
  te_lang:'Online you can book at most {n} nights. Email us for a longer stay.',naam_ontbreekt:'Please enter your first and last name.',email_ongeldig:'This email address is not correct.',
  akkoord_nodig:'Please accept the terms and the privacy statement.',land_ontbreekt:'Please choose your country.',accommodatie_niet_online:'This type of pitch cannot be booked online.',
  te_vaak:'Too many attempts. Please try again in fifteen minutes.',voucher_verlopen:'This code has expired.',voucher_op:'This code has been fully used.',voucher_nog_niet:'This code is not valid yet.'},
 de:{min_verblijf:'Bei Anreise am {d} beträgt der Mindestaufenthalt {n} Nächte.',max_verblijf:'Sie können höchstens {n} Nächte bleiben.',gesloten:'Der Campingplatz ist am {d} geschlossen.',
  niet_open:'Am {d} ist der Campingplatz nicht für Online-Buchungen geöffnet.',geen_prijs:'Am {d} ist eine Online-Buchung noch nicht möglich.',geen_aankomst:'Eine Anreise am {d} ist nicht möglich.',geen_vertrek:'Eine Abreise am {d} ist nicht möglich.',
  min_vooraf:'Bitte buchen Sie mindestens {n} Tage im Voraus.',max_vooraf:'Sie können höchstens {n} Tage im Voraus buchen.',personen_max:'Mit dieser Personenzahl können Sie online nicht einen einzelnen Platz buchen. Ändern Sie die Anzahl oder schreiben Sie uns an info@trodoway.be.',personen_min:'Mindestens {n} Personen.',
  personen_geen:'Bitte wählen Sie mindestens 1 Person.',max_honden:'Höchstens {n} Hunde pro Platz.',optie_max:'Dieses Extra ist auf {n} begrenzt.',geen_plek_vrij:'In diesem Zeitraum ist kein Platz mehr frei.',
  plek_vanaf:'Platz {p} ist ab dem {d} buchbar.',plek_tot:'Platz {p} ist nur bis zum {d} buchbar.',plek_niet_online:'Dieser Platz ist online nicht buchbar.',
  middel_type:'Diese Platzart passt nicht zu Ihrer Campingausrüstung.',middel_plek:'Platz {p} ist nicht für ein Wohnmobil oder einen Wohnwagen geeignet.',
  plek_te_kort:'Platz {p} ist {pl} m lang, Ihre Ausrüstung {l} m. Bitte wählen Sie einen anderen Platz.',periode_ongeldig:'Bitte wählen Sie ein gültiges An- und Abreisedatum.',
  te_lang:'Online können Sie höchstens {n} Nächte buchen. Schreiben Sie uns für einen längeren Aufenthalt.',naam_ontbreekt:'Bitte geben Sie Vor- und Nachnamen ein.',email_ongeldig:'Diese E-Mail-Adresse ist nicht korrekt.',
  akkoord_nodig:'Bitte akzeptieren Sie die Bedingungen und die Datenschutzerklärung.',land_ontbreekt:'Bitte wählen Sie Ihr Land.',accommodatie_niet_online:'Diese Platzart ist online nicht buchbar.',
  te_vaak:'Zu viele Versuche. Bitte versuchen Sie es in einer Viertelstunde erneut.',voucher_verlopen:'Dieser Code ist abgelaufen.',voucher_op:'Dieser Code wurde bereits vollständig eingelöst.',voucher_nog_niet:'Dieser Code ist noch nicht gültig.'}};
var MT=MELD[lang]||MELD.en;
// één melding {code,...} -> tekst in de taal van de gast; null = onbekend (dan de oude weergave)
function meldTekst(m){if(!m||!m.code)return null;var c=m.code;
  if(c==='personen_volw')return X.fVolw;if(c==='personen_kind')return X.fKind;if(c==='vol')return X.vol;if(c==='plek_net_bezet')return X.weg;
  if(c==='accommodatie_onbekend')c='accommodatie_niet_online';if(/^voucher_(onbekend|ongeldig)$/.test(c))return X.vfout;if(c==='ongeldige_aanvraag')return T.err;
  var s=MT[c];if(!s)return null;
  var d=m.datum||(m.datums&&m.datums.map(datum).join(', '));
  return s.replace('{n}',m.nachten!=null?m.nachten:m.dagen!=null?m.dagen:m.aantal!=null?m.aantal:'').replace('{d}',m.datum?datum(m.datum):d||'')
    .replace('{pl}',m.plek_lengte!=null?num(m.plek_lengte):'').replace('{l}',m.lengte!=null?num(m.lengte):'').replace('{p}',m.plek||'')}
// lijst meldingen -> unieke teksten (zonder 'vol'); null als er één niet herkend is (dan de oude weergave)
function meldTeksten(lijst,zonderVol){if(!lijst||!lijst.length)return null;var uit=[];
  for(var i=0;i<lijst.length;i++){if(zonderVol&&lijst[i].code==='vol')continue;var s=meldTekst(lijst[i]);if(s==null)return null;if(uit.indexOf(s)<0)uit.push(s)}return uit}

/* ---------- hulpjes ---------- */
var root=document.getElementById('tdw-booking');
if(!root)return;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var money;function eur(v){if(!money)money=new Intl.NumberFormat(lang==='en'?'en-IE':lang+'-BE',{style:'currency',currency:'EUR'});return money.format(Number(v)||0)}
function iso(d){return d.toISOString().slice(0,10)}
function addDays(s,n){var d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)}
function nightsBetween(a,b){return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5)}
function today(off){var d=new Date();d.setDate(d.getDate()+(off||0));return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function datum(s){try{return new Intl.DateTimeFormat(lang==='en'?'en-GB':lang+'-BE',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'))}catch(e){return s}}
function num(v){return Number(v).toLocaleString(lang,{maximumFractionDigits:1})}
function eLow(k){return lang==='de'?eName(k):eName(k).toLowerCase()}
function post(pad,body){return fetch(BOEK_API+pad,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)})
  .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok&&!(j&&j.fouten)){var e=new Error(foutTekst(j,r.status));e.soort=j&&j.soort;e.status=r.status;throw e}return j})})}
// servermelding in de taal van de gast: eerst de code (melding), dan soort; onbekende NL-tekst alleen in nl tonen
function foutTekst(j,st){var s=j&&j.soort;
  var mt=j&&meldTekst(j.melding);if(mt)return mt;
  if(s==='personen_volw')return X.fVolw;if(s==='personen_kind')return X.fKind;if(s==='middel_type'||s==='middel_plek')return T.none;
  if(st===409)return X.weg;if(st===429)return T.err;
  return lang==='nl'&&j&&j.fout?T.err+' ('+j.fout+')':T.err}

/* ---------- toestand ---------- */
var S={view:'search',arrival:'',departure:'',adults:null,children:0,equip:'',len:'',picker:null,nativeDates:false,
  results:null,busy:false,error:'',mode:'nopref',acc:null,placeId:null,placeNr:'',wantPlace:null,wantNum:'',jumping:false,
  dogs:0,xtent:0,opties:{},extras:null,price:null,priceBusy:false,
  values:{voornaam:'',achternaam:'',email:'',telefoon:'',land:'',kenteken:'',opmerking:'',vouchercode:'',website:''},
  agree:false,agreeP:false,voucherMsg:'',mijn:false,done:null,info:null,pk:null,searchKey:''};

// gegevens uit de link (zelfde namen als de kaart): ?aankomst=&vertrek=&volwassenen=&kinderen=&kampeermiddel=&lengte=
(function(){var Q;try{Q=new URLSearchParams(location.search)}catch(e){return}
  var a=Q.get('aankomst')||'',d=Q.get('vertrek')||'',e=Q.get('kampeermiddel')||'',l=Q.get('lengte')||'',v=Q.get('volwassenen'),k=Q.get('kinderen');
  if(/^\d{4}-\d{2}-\d{2}$/.test(a)&&a>=today())S.arrival=a;if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>S.arrival)S.departure=d;
  if(E_ORDER.indexOf(e)>=0)S.equip=e;if(parseFloat(l))S.len=String(parseFloat(l));
  if(v&&/^\d+$/.test(v)&&+v>=1&&+v<=MAX_VOLW)S.adults=+v;if(k!=null&&/^\d+$/.test(k)&&+k<=MAX_KIND)S.children=+k;
  S.mijn=Q.get('mijn')==='1'})();

/* ---------- plekken uit Plekkenbeheer (plekken.json): tags voor "past het?" ---------- */
function loadPk(){fetch(PLEK_DATA+'plekken.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(d){
  if(!d)return;S.pk={};(d.plekken||[]).forEach(function(p){if(p.ccId)S.pk[String(p.ccId)]=p});if(S.results)render()}).catch(function(){})}
function guestLen(){var v=parseFloat(String(S.len).replace(',','.'));return isFinite(v)?v:0}
// past het kampeermiddel op deze vrije plek? (tags uit Plekkenbeheer; zonder plekken.json: ja, de server controleert ook)
function fitsPlek(id){var p=S.pk&&S.pk[String(id)];if(!p||!S.equip)return true;var tags=(p.tags||[]).map(Number);
  if(tags.indexOf(EQUIP[S.equip])<0)return false;if(VEHICLE[S.equip]&&tags.indexOf(NO_CAR)>=0)return false;
  if(NEEDS_LEN[S.equip]){var m=0;tags.forEach(function(x){if(LEN_TAGS[x]>m)m=LEN_TAGS[x]});if(!m)return false;if(guestLen()&&guestLen()>m+1e-9)return false}
  return true}
function accFits(a){return!a.middelen||a.middelen.indexOf(MIDDEL[S.equip])>=0}
function cands(){return(S.results&&S.results.accommodaties||[]).filter(function(a){return a.ok&&accFits(a)&&a.plekken.some(function(p){return fitsPlek(p.id)})})}
function fitCount(){return cands().reduce(function(s,a){return s+a.plekken.filter(function(p){return fitsPlek(p.id)}).length},0)}
function typeNaam(a){return(a&&a.type&&X['type_'+a.type])||(a&&a.naam)||''}
function feeAmt(){var l=(S.results&&S.results.accommodaties)||[];for(var i=0;i<l.length;i++)if(l[i].voorkeursplek_prijs!=null&&Number(l[i].voorkeursplek_prijs)>0)return Number(l[i].voorkeursplek_prijs);return 0}
function feeStr(){var a=feeAmt();return a?eur(a):''}

/* ---------- zoeken ---------- */
function vraag(){return{aankomst:S.arrival,vertrek:S.departure,volwassenen:S.adults,kinderen:S.children,hond:S.dogs,bijzettentje:!!S.xtent,taal:lang,opties:EXTRAS_AAN?S.opties:undefined}}
function need(){if(S.busy||S.results||S.error)return'';
  if(S.adults==null)return X.fVolw;if(S.children==null)return X.fKind;
  if(!S.arrival||!S.departure)return T.dates;if(!S.equip)return T.chooseEquip;
  if(NEEDS_LEN[S.equip]&&!guestLen())return T.enterLen.replace('{e}',eLow(S.equip));return''}
function ready(){S.error='';return S.view==='search'&&S.adults!=null&&S.children!=null&&S.arrival&&S.departure&&S.departure>S.arrival&&S.equip&&!(NEEDS_LEN[S.equip]&&!guestLen())}
function autoSearch(){clearTimeout(S.autoTimer);S.autoTimer=setTimeout(function(){if(ready())doSearch();else render()},300)}
function doSearch(){
  if(NEEDS_LEN[S.equip]&&guestLen()>MAX_LEN+1e-9){S.results=null;S.error=t('tooLong',num(MAX_LEN));render();return}
  var key=JSON.stringify(vraag());S.searchKey=key;S.busy=true;S.results=null;S.error='';render();
  post('/zoek',vraag()).then(function(z){if(S.searchKey!==key)return;S.busy=false;S.results=z;
    var w=S.wantPlace;S.wantPlace=null;S.jumping=false;render();if(w)window.tdwBookPlace(w,S.wantNum)})
  .catch(function(e){if(S.searchKey!==key)return;S.busy=false;S.jumping=false;S.error=e.message||T.err;render()})}

/* ---------- naar de volgende stap ---------- */
function goCheckout(acc,plekId,nr){S.view='checkout';S.acc=acc||null;S.placeId=plekId||null;S.placeNr=nr||'';S.price=null;S.error='';
  if(!S.acc){var l=cands();if(l.length===1||S.equip!=='tent')S.acc=l.filter(function(a){return accFits(a)})[0]||null}
  render();try{root.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}
  if(S.acc)loadPrice();loadExtras()}
function loadPrice(){if(!S.acc)return;S.priceBusy=true;render();
  post('/prijs',Object.assign(vraag(),{accommodatie_id:S.acc.id,plek_id:S.placeId})).then(function(p){S.priceBusy=false;S.price=p;render()})
  .catch(function(e){S.priceBusy=false;S.price=null;S.error=e.message||T.err;render()})}
function loadExtras(){if(!EXTRAS_AAN||S.extras)return;
  fetch(BOEK_API+'/extras?taal='+lang+(S.acc?'&accommodatie='+S.acc.id:''),{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(j){
    S.extras=j&&j.ok?(j.extras||[]).filter(function(x){return x.product_id!==PROD.hond&&x.product_id!==PROD.bijzettentje&&x.product_id!==PROD.voorkeursplek}):[];render()}).catch(function(){S.extras=[]})}

/* ---------- datumkiezer (zelfde component als vroeger); open dagen, minimumverblijf en prijs per nacht uit /boek/api/kalender (14-12-2026).
   Zonder antwoord blijft elke dag te kiezen, dan zegt /boek/api/zoek of het kan. ---------- */
function loadCal(){if(!S.picker||typeof fetch!=='function')return;
  var v=S.adults==null?2:S.adults,k=S.children==null?0:S.children,u='volwassenen='+v+'&kinderen='+k+(S.equip?'&kampeermiddel='+encodeURIComponent(MIDDEL[S.equip]||S.equip):'');
  if(u===S.calKey)return;S.calKey=u;
  fetch(BOEK_API+'/kalender?'+u,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
    if(S.calKey!==u||!j||!j.ok||!j.dagen)return;var uit={};
    for(var i=0,d=j.van;i<800;i++,d=addDays(d,1)){var x=j.dagen[d];
      uit[d]=x===undefined?{available:false}:x?(x[0]==null?{minStay:x[1]}:{price:x[0],minStay:x[1]}):{minStay:61}}
    S.picker.availability=uit}).catch(function(){if(S.calKey===u)S.calKey=''})}
function calStraks(){clearTimeout(S.calTimer);S.calTimer=setTimeout(loadCal,250)}
function initPicker(){var tries=0;(function wait(){
  if(window.customElements&&customElements.get('cc-date-range-input')){
    var p=document.createElement('cc-date-range-input');
    p.setAttribute('variant','split');p.setAttribute('locale',lang);p.setAttribute('currency','EUR');p.setAttribute('months','2');
    if(S.arrival&&S.departure){p.setAttribute('start-date',S.arrival);p.setAttribute('check-in',S.arrival);p.setAttribute('check-out',S.departure)}
    p.addEventListener('range-change',function(e){var a=e.detail.checkIn||'',d=e.detail.checkOut||'',ch=a!==S.arrival||d!==S.departure;S.arrival=a;S.departure=d;
      if(ch){S.results=null;S.error='';if(a&&d)autoSearch();else syncMap()}});
    p.accommodationOptions=[{id:'all',icon:'tent',nl:'Camping',en:'Campsite',fr:'Camping',de:'Camping'}];p.accommodations=['all'];
    var patch=function(){setTimeout(function(){var inner=p.shadowRoot&&p.shadowRoot.querySelector('cc-date-range-picker');
      if(inner&&inner.shadowRoot&&!inner.shadowRoot.querySelector('style[data-tdw]')){var st=document.createElement('style');st.setAttribute('data-tdw','');st.textContent='.tabs,.summary-line .dot,.summary-line .dot+span{display:none!important}';inner.shadowRoot.appendChild(st)}},60)};
    p.addEventListener('click',patch);p.addEventListener('focusin',patch);
    S.picker=p;loadCal();if(S.view==='search')render();return}
  if(++tries>40){S.nativeDates=true;if(S.view==='search')render();return}
  setTimeout(wait,200)})()}

/* ---------- weergave ---------- */
function opts(n,min,sel,leeg){var s=leeg?'<option value=""'+(sel==null?' selected':'')+'>'+esc(X.kiesAantal)+'</option>':'';for(var i=min;i<=n;i++)s+='<option value="'+i+'"'+(sel===i?' selected':'')+'>'+i+'</option>';return s}
function searchBar(){
  var h='<div class="tdw-bar">';
  h+='<div class="tdw-f"><label for="tdw-volw">'+esc(X.adults)+'</label><select id="tdw-volw" required aria-required="true">'+opts(MAX_VOLW,1,S.adults,true)+'</select></div>';
  h+='<div class="tdw-f"><label for="tdw-kind">'+esc(X.children)+'</label><select id="tdw-kind" required aria-required="true">'+opts(MAX_KIND,0,S.children,false)+'</select></div>';
  if(S.nativeDates||!S.picker)h+='<div class="tdw-f"><label for="tdw-arr">'+esc(T.arr)+'</label><input id="tdw-arr" type="date" min="'+today()+'" value="'+esc(S.arrival)+'"></div>'+
    '<div class="tdw-f"><label for="tdw-dep">'+esc(T.dep)+'</label><input id="tdw-dep" type="date" min="'+esc(S.arrival?addDays(S.arrival,1):today(1))+'" value="'+esc(S.departure)+'"></div>';
  else h+='<div class="tdw-f tdw-f-dates" id="tdw-dates-slot"></div>';
  h+='<div class="tdw-f tdw-f-wide"><label for="tdw-equip">'+esc(T.equip)+'</label><select id="tdw-equip" required aria-required="true"><option value="">'+esc(T.sel)+'</option>'+
    E_ORDER.map(function(k){return'<option value="'+k+'"'+(S.equip===k?' selected':'')+'>'+esc(eName(k))+'</option>'}).join('')+'</select></div>';
  if(NEEDS_LEN[S.equip])h+='<div class="tdw-f"><label for="tdw-len">'+esc(T.len)+'</label><input id="tdw-len" type="number" inputmode="decimal" min="2" max="15" step="0.1" value="'+esc(S.len)+'">'+
    (S.equip==='caravan'?'<div class="tdw-hint">'+esc(T.lenHint)+'</div>':'')+'</div>';
  h+='</div>';
  if(S.adults!=null&&S.adults>=NAT_MIN)h+=natHtml();
  if(NEEDS_LEN[S.equip])h+='<p class="tdw-hint" style="font-size:.88rem;margin:8px 2px 0">'+esc(t('tooLong',num(MAX_LEN)))+'</p>';
  var n=need();if(n)h+='<p class="tdw-hint" style="font-size:.88rem;margin:8px 2px 0" role="status">'+esc(n)+'</p>';
  return h}
function choiceHtml(){
  var n=fitCount();if(!n){var rg=[],mt=[],mok=true;(S.results.accommodaties||[]).filter(accFits).forEach(function(a){(a.fouten||[]).forEach(function(f){if(f!=='vol'&&rg.indexOf(f)<0)rg.push(f)});
      var x=meldTeksten(a.meldingen,true);if(x==null){if((a.fouten||[]).some(function(f){return f!=='vol'}))mok=false}else x.forEach(function(s){if(mt.indexOf(s)<0)mt.push(s)})});
    if(rg.length&&mok&&mt.length)return'<div class="tdw-err" style="margin-top:14px">'+esc(X.regel)+'<br>'+mt.map(esc).join('<br>')+'</div>';
    return rg.length?'<div class="tdw-err" style="margin-top:14px">'+esc(lang==='nl'?X.regel+' ('+rg.join('; ')+')':X.regel)+'</div>':'<p class="tdw-none">'+esc(T.none)+'</p>'}
  var fee=feeStr(),self=S.mode==='self',L=CHT();
  return'<p class="tdw-count">'+esc(n===1?T.fit1:t('fit',n))+'</p><div class="tdw-choice">'+
    '<div class="tdw-ch'+(self?'':' tdw-on')+'"><button type="button" class="tdw-chh" data-mode="nopref" aria-pressed="'+!self+'"><strong>'+esc(T.nopref)+'</strong><span>'+esc(L.noprefTxt)+'</span></button>'+
      '<button type="button" class="tdw-btn" id="tdw-nopref">'+esc(L.go)+'</button></div>'+
    '<div class="tdw-ch'+(self?' tdw-on':'')+'"><button type="button" class="tdw-chh" data-mode="self" aria-pressed="'+self+'"><strong>'+esc(L.self)+'</strong><span>'+esc(fee?L.selfTxt.replace('{p}',fee):L.selfTxt0)+'</span></button></div></div>'}
// tent zonder voorkeursplek: kampeerplek of tentplek (met de verschiltekst); andere kampeermiddelen: alleen kampeerplek
function typeHtml(){
  var l=(S.results.accommodaties||[]).filter(accFits);if(S.placeId)return'';
  if(S.equip!=='tent'||l.length<2)return S.equip!=='tent'?'<p class="tdw-note">'+esc(X.alleenKampeer)+'</p>':'';
  return'<h3>'+esc(X.typeH)+'</h3><p class="tdw-muted" style="margin:0 0 8px">'+esc(X.kiesType)+'</p><div class="tdw-choice">'+l.map(function(a){var on=S.acc&&S.acc.id===a.id,ok=a.ok&&a.plekken.some(function(p){return fitsPlek(p.id)});
    return'<div class="tdw-ch'+(on?' tdw-on':'')+(ok?'':' tdw-off')+'"><button type="button" class="tdw-chh" data-type="'+a.id+'" aria-pressed="'+on+'"'+(ok?'':' disabled')+'><strong>'+esc(typeNaam(a))+'</strong>'+
      '<span><ul style="margin:4px 0 0;padding-left:18px">'+(X['uitleg_'+a.type]||[]).map(function(x){return'<li>'+esc(x)+'</li>'}).join('')+'</ul></span>'+
      '<span>'+(ok?'<strong>'+esc(eur(a.totaal))+'</strong>':esc(a.fouten&&a.fouten.indexOf('vol')>=0?X.vol:((meldTeksten(a.meldingen,true)||[])[0]||X.nietOnline)))+'</span></button></div>'}).join('')+'</div>'}
function plekBlok(){
  var h='<h3>'+esc(X.plekH)+'</h3>';
  if(S.placeId){var p=S.pk&&S.pk[String(S.placeId)];h+='<div class="tdw-place tdw-on" style="cursor:default"><span><strong>'+esc(gf(X.plekNr,{n:S.placeNr||(p&&p.nr)||''}))+'</strong> · '+esc(typeNaam(S.acc))+'</span>'+
    (p?fireHtml(p.tags,'tdw-chip'):'')+'<span class="tdw-muted">'+esc(feeStr()?T.prefPlus.replace('{p}',feeStr()):'')+'</span></div>'}
  else h+='<p class="tdw-muted" style="margin:0">'+esc(X.plekVrij)+(S.acc&&S.equip==='tent'?'':'')+'</p>';
  return h}
function optSel(id,n,val){var s='';for(var i=0;i<=n;i++)s+='<option value="'+i+'"'+(val===i?' selected':'')+'>'+i+'</option>';return'<select id="'+id+'">'+s+'</select>'}
function extrasHtml(){
  var h='<h3>'+esc(T.opts)+'</h3>';
  h+='<div class="tdw-opt"><div><label for="tdw-dogs" style="font-weight:400;margin:0">'+esc(X.dogs)+'</label><div class="tdw-optinfo">'+esc(T.info.dog.short)+' <button type="button" class="tdw-link" data-info="dog">'+esc(T.info.dog.link)+'</button></div></div>'+optSel('tdw-dogs',MAX_HOND,S.dogs)+'</div>';
  h+='<div class="tdw-opt"><div><label for="tdw-xtent" style="font-weight:400;margin:0">'+esc(X.xtent)+'</label><div class="tdw-optinfo">'+esc(T.info.tent.short)+(OPT_INFO.tent.img?' <button type="button" class="tdw-link" data-info="tent">'+esc(T.info.tent.link)+'</button>':'')+'</div></div>'+optSel('tdw-xtent',1,S.xtent)+'</div>';
  (S.extras||[]).forEach(function(x){var mx=Math.max(1,Math.min(Number(x.max)||1,10)),v=Number(S.opties[x.product_id])||0;
    h+='<div class="tdw-opt"><div>'+(x.foto?'<img src="'+esc(x.foto)+'" alt="" loading="lazy" style="width:64px;height:48px;object-fit:cover;border-radius:6px;float:left;margin:0 10px 0 0">':'')+
      '<label for="tdw-x'+esc(x.product_id)+'" style="font-weight:400;margin:0">'+esc(x.naam)+'</label>'+(x.omschrijving?'<div class="tdw-optinfo">'+esc(x.omschrijving)+'</div>':'')+'</div>'+
      optSel('tdw-x'+x.product_id,mx,v).replace('<select ','<select data-x="'+esc(x.product_id)+'" ')+'</div>'});
  return h+noPartyHtml()}
var COUNTRIES=['BE','NL','FR','DE','LU','GB','IE','CH','AT','DK','SE','NO','FI','ES','PT','IT','PL','CZ','SK','HU','SI','HR','RO','BG','GR','EE','LV','LT','IS','US','CA','AU','NZ'];
function countryOptions(sel){var dn;try{dn=new Intl.DisplayNames([lang],{type:'region'})}catch(e){}
  return'<option value="">'+esc(T.sel)+'</option>'+COUNTRIES.map(function(c){return'<option value="'+c+'"'+(sel===c?' selected':'')+'>'+esc(dn?dn.of(c):c)+'</option>'}).join('')+'<option value="XX"'+(sel==='XX'?' selected':'')+'>…</option>'}
function guessCountry(){var ls=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||''];
  for(var i=0;i<ls.length;i++){var m=String(ls[i]).match(/-([A-Za-z]{2})$/);if(m&&COUNTRIES.indexOf(m[1].toUpperCase())>=0)return m[1].toUpperCase()}
  return{nl:'BE',fr:'BE',de:'DE',en:''}[lang]||''}
function veld(k,lab,type,ac,req,extra){var v=S.values[k]==null?'':S.values[k];
  return'<div class="'+(type==='textarea'?'tdw-full':'')+'"><label for="tdw-v-'+k+'">'+esc(lab)+(req?' *':'')+'</label>'+
    (type==='textarea'?'<textarea id="tdw-v-'+k+'" rows="3" data-v="'+k+'">'+esc(v)+'</textarea>':
     type==='country'?'<select id="tdw-v-'+k+'" data-v="'+k+'" autocomplete="country"'+(req?' required':'')+'>'+countryOptions(v)+'</select>':
     '<input id="tdw-v-'+k+'" type="'+type+'" data-v="'+k+'" value="'+esc(v)+'"'+(ac?' autocomplete="'+ac+'"':'')+(req?' required aria-required="true"':'')+(extra||'')+'>')+'</div>'}
function formHtml(){
  var h='<h3>'+esc(T.details)+'</h3>';if(S.mijn&&S.mijnOk)h+='<p class="tdw-note">'+esc(X.mijn)+'</p>';
  h+='<div class="tdw-form">'+veld('voornaam',X.voornaam,'text','given-name',1)+veld('achternaam',X.achternaam,'text','family-name',1)+
    veld('email',X.email,'email','email',1,S.mijnOk?' readonly':'')+veld('telefoon',X.tel,'tel','tel',0)+veld('land',X.land,'country','',1)+veld('kenteken',X.kenteken,'text','off',0)+
    veld('opmerking',X.opm,'textarea','',0)+'</div>';
  h+='<div class="tdw-form" style="margin-top:12px;align-items:end">'+veld('vouchercode',X.vcode,'text','off',0,' placeholder="TDW-XXXX-XXXX"')+
    '<div><button type="button" class="tdw-btn" id="tdw-vcheck" style="background:#fff;color:#22693b;border:1.5px solid #22693b">'+esc(X.vcheck)+'</button></div></div>'+
    (S.voucherMsg?'<p class="tdw-muted" role="status" style="margin:6px 0 0">'+esc(S.voucherMsg)+'</p>':'');
  // honeypot voor bots (onzichtbaar, niet in de tabvolgorde)
  h+='<input class="tdw-sr" id="tdw-website" tabindex="-1" autocomplete="off" aria-hidden="true" value="">';
  return h}
function rowsHtml(){var p=S.price;if(S.priceBusy&&!p)return'<p class="tdw-muted">'+esc(T.load)+'</p>';if(!p)return'';
  if(!p.ok){var pm=meldTeksten(p.meldingen);return'<div class="tdw-err">'+(pm&&pm.length?pm.map(esc).join('<br>'):esc(lang==='nl'?(p.fouten||[]).join('; '):X.nietOnline))+'</div>'}
  var h=(p.regels||[]).filter(function(r){return Number(r.totaal)}).map(function(r){return'<div class="tdw-row"><span>'+esc((r.namen&&r.namen[lang])||r.omschrijving)+(Number(r.aantal)>1?' × '+esc(r.aantal):'')+'</span><span>'+esc(eur(r.totaal))+'</span></div>'}).join('');
  h+='<div class="tdw-row tdw-total"><span>'+esc(T.total)+'</span><span>'+esc(eur(p.totaal))+'</span></div>';
  var a=p.aanbetaling||{};if(direct())return h;
  if(a.nu!=null&&a.later>0)h+='<p class="tdw-muted" style="margin:8px 0 0">'+esc(gf(X.aanbet,{p:eur(a.nu)}))+' '+esc(gf(X.later,{p:eur(a.later)}))+'</p>';
  return h}
function direct(){return!!(S.results&&S.results.boekmodus==='direct')}
function pvHtml(){var a='<a href="'+esc(sitePath('/privacy'))+'" target="_blank" rel="noopener">'+esc(X.privacy)+'<span class="tdw-sr"> '+esc(T.newWin)+'</span></a>';
  return'<div class="tdw-terms"><input type="checkbox" id="tdw-agreep" required aria-required="true"'+(S.agreeP?' checked':'')+'><label for="tdw-agreep">'+esc(X.pv).replace('{privacy}',a)+'</label></div>'}
function kanBoeken(){return S.agree&&S.agreeP&&!!S.acc&&!!(S.price&&S.price.ok)}
function render(){
  var h='<h2>'+esc(T.title)+'</h2>';
  if(S.view==='done'){var d=S.done;h+='<div class="tdw-nat" role="status" style="font-size:1rem"><p><strong>'+esc(gf(X.klaarH,{n:d.nummer}))+'</strong></p><p style="margin-top:6px">'+esc(X.klaarT)+'</p>'+
    (d.bekijk_url?'<p style="margin-top:10px"><a class="tdw-btn" style="display:inline-block;text-decoration:none" href="'+esc(d.bekijk_url)+'">'+esc(X.bekijk)+'</a></p>':'')+'</div>';root.innerHTML=h;syncMap();return}
  if(S.view==='search'){
    if(S.wantPlace&&S.wantNum)h+='<p class="tdw-note">'+esc(T.wantNote.replace('{n}',S.wantNum))+'</p>';
    if(S.mijn&&S.mijnOk)h+='<p class="tdw-note">'+esc(X.mijn)+'</p>';
    h+=searchBar();
    if(T.info.power)h+='<p class="tdw-power"><span aria-hidden="true">⚡</span> '+esc(T.info.power.line)+' <button type="button" class="tdw-link" data-info="power">'+esc(T.info.power.link)+'</button></p>';
    if(S.error)h+='<div class="tdw-err" style="margin-top:14px">'+esc(S.error)+'</div>';
    if(S.busy)h+='<p class="tdw-muted" style="margin-top:14px">'+esc(T.load)+'</p>';
    if(S.results)h+=choiceHtml();
  }else{
    var nn=nightsBetween(S.arrival,S.departure);
    h+='<p><button class="tdw-link" id="tdw-back">'+esc(CHT().back)+'</button></p>';
    if(S.error)h+='<div class="tdw-err">'+esc(S.error)+'</div>';
    h+='<div class="tdw-grid"><div>'+typeHtml()+(S.acc?plekBlok():'')+extrasHtml()+(S.adults>=NAT_MIN?natHtml():'')+formHtml()+'</div>';
    h+='<aside class="tdw-sum"><strong>'+esc(T.sum)+'</strong><div class="tdw-muted" style="margin:4px 0 10px">'+(S.acc?esc(typeNaam(S.acc))+(S.placeId?' · '+esc(gf(X.plekNr,{n:S.placeNr})):'')+'<br>':'')+
      esc(datum(S.arrival))+' → '+esc(datum(S.departure))+' · '+esc(nn===1?T.night:t('nights',nn))+'<br>'+esc(gf(X.pers,{a:S.adults,k:S.children}))+' · '+esc(eName(S.equip))+(NEEDS_LEN[S.equip]&&guestLen()?' · '+esc(num(guestLen()))+' m':'')+'</div>';
    h+=S.acc?rowsHtml():'<p class="tdw-hint" role="status">'+esc(X.fType)+'</p>';
    h+=termsHtml()+pvHtml()+
      '<button type="button" class="tdw-btn" id="tdw-book" style="width:100%;margin-top:12px"'+(kanBoeken()?' aria-disabled="false"':' disabled aria-disabled="true"')+' aria-describedby="tdw-agree-hint">'+esc(direct()?X.bookDirect:X.book)+'</button>'+
      '<p class="tdw-muted" id="tdw-agree-hint" aria-live="polite" style="margin:6px 0 0">'+esc(hint())+'</p>'+
      '<p class="tdw-muted" style="margin:8px 0 0">'+esc(direct()?X.noteD:X.noteA)+'</p></aside></div>';
  }
  if(S.info)h+=infoHtml();
  root.innerHTML=h;root.classList.toggle('tdw-busy',!!S.busy&&S.view!=='search');
  var slot=root.querySelector('#tdw-dates-slot');if(slot&&S.picker)slot.appendChild(S.picker);
  syncMap()}
function hint(){if(!S.acc)return X.fType;if(!S.agree)return T.agreeHint;if(!S.agreeP)return X.pvHint;return''}
function updateAgree(){var b=root.querySelector('#tdw-book'),h=root.querySelector('#tdw-agree-hint'),ok=kanBoeken();
  if(b){b.disabled=!ok;b.setAttribute('aria-disabled',ok?'false':'true')}if(h)h.textContent=hint()}
function termsHtml(){var nw='<span class="tdw-sr"> '+esc(T.newWin)+'</span>';
  var a1='<a href="'+esc(sitePath(TERMS_PATH))+'" target="_blank" rel="noopener">'+esc(T.terms)+nw+'</a>',a2='<a href="'+esc(sitePath(RULES_PATH))+'" target="_blank" rel="noopener">'+esc(T.rules)+nw+'</a>';
  return'<div class="tdw-terms"><input type="checkbox" id="tdw-agree" required aria-required="true"'+(S.agree?' checked':'')+'><label for="tdw-agree">'+esc(T.agree).replace('{terms}',a1).replace('{rules}',a2)+'</label></div>'}
function infoHtml(){var k=S.info,it=T.info[k],c=OPT_INFO[k]||{};if(!it)return'';
  return'<div class="tdw-lb" id="tdw-modal"><div class="tdw-mcard" role="dialog" aria-modal="true"><button class="tdw-mx" data-info-close="1" aria-label="'+esc(T.close)+'">×</button>'+
    '<h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p>'+(c.list?'<ul>'+c.list.map(function(x){return'<li>'+esc(x.replace('(alle herkomsten)',T.allOrigins))+'</li>'}).join('')+'</ul>':'')+
    (it.after?'<p>'+esc(it.after)+'</p>':'')+
    (it.faq?'<p><a class="tdw-faqlink" href="'+esc(sitePath('/faq#'+(it.faqId||'')))+'" target="_blank" rel="noopener">'+esc(it.faq)+'<span class="tdw-sr"> '+esc(T.newWin||'')+'</span></a></p>':'')+
    (c.img?'<img src="'+esc(c.img)+'" alt="'+esc(it.title)+'">':'')+'</div></div>'}

/* ---------- versturen ---------- */
function submit(){
  if(!kanBoeken()){updateAgree();return}
  var v=S.values,miss=!String(v.voornaam).trim()||!String(v.achternaam).trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v.email).trim())||!v.land;
  if(miss){S.error=T.req;render();var el=root.querySelector('.tdw-err');if(el)el.scrollIntoView({block:'center'});return}
  var hp=root.querySelector('#tdw-website');
  var body=Object.assign(vraag(),{accommodatie_id:S.acc.id,plek_id:S.placeId,voorkeursplek:!!S.placeId,plek_keuze:S.placeId?'voorkeursplek':'willekeurig',
    voornaam:String(v.voornaam).trim(),achternaam:String(v.achternaam).trim(),email:String(v.email).trim(),telefoon:String(v.telefoon).trim(),land:v.land,
    kampeermiddel:MIDDEL[S.equip],lengte:NEEDS_LEN[S.equip]&&guestLen()?guestLen():null,kenteken:String(v.kenteken).trim(),opmerking:String(v.opmerking).trim(),
    vouchercode:String(v.vouchercode).trim()||undefined,akkoord_voorwaarden:!!S.agree,akkoord_privacy:!!S.agreeP,website:hp?hp.value:''});
  S.error='';S.busy=true;render();
  post('/reserveer',body).then(function(j){S.busy=false;
    if(!j||j.ok===false)throw new Error(foutTekst(j||{},400));
    try{if(window.tdwMeet)window.tdwMeet('booking-request',{type:S.equip,land:v.land,bedrag:S.price&&S.price.totaal})}catch(e){}
    if(j.checkout_url){location.href=j.checkout_url;return}
    S.view='done';S.done={nummer:j.nummer,bekijk_url:j.bekijk_url};render();try{root.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}})
  .catch(function(e){S.busy=false;S.error=e.message||T.err;
    if(e.status===409){S.placeId=null;S.placeNr='';loadPrice()}
    render();var el=root.querySelector('.tdw-err');if(el)el.scrollIntoView({block:'center'})})}
function checkVoucher(){var c=String(S.values.vouchercode||'').trim();if(!c)return;
  post('/voucher',{code:c}).then(function(j){S.voucherMsg=gf(X.vok,{b:eur(j.saldo),d:j.geldig_tot||''});render()}).catch(function(e){S.voucherMsg=e&&e.message&&e.message!==T.err?e.message:X.vfout;render()})}

/* ---------- kaart ---------- */
function mapEl(){return document.getElementById('tdw-map')}
function syncMap(){var m=mapEl();if(m)m.hidden=S.view!=='search'||!!(S.jumping&&!S.error);if(window.tdwMap)window.tdwMap.set(window.tdwState())}
window.TDW_EIGEN=true;
window.tdwState=function(){return{arrival:S.arrival,departure:S.departure,equip:S.equip,len:S.len,adults:S.adults==null?0:S.adults,children:S.children==null?0:S.children,fee:feeStr(),pref:S.results?!!feeAmt():null,maxPers:{}}};
// beschikbaarheid voor de kaart: vrije plekken per accommodatie uit /boek/api/zoek ({acc:{plek_id:1}}).
// Zonder gekozen aantallen vraagt de kaart met 1 volwassene (de vrije plekken hangen niet af van het aantal personen).
window.tdwAvail=function(a,d){
  var z=S.results&&S.results.aankomst===a&&S.results.vertrek===d?Promise.resolve(S.results):post('/zoek',{aankomst:a,vertrek:d,volwassenen:S.adults||1,kinderen:S.children||0,hond:0,bijzettentje:false,taal:lang});
  return z.then(function(r){var o={};(r.accommodaties||[]).forEach(function(x){o[x.id]={};(x.plekken||[]).forEach(function(p){o[x.id][p.id]=1})});return o})};
window.tdwOnPick=function(){if(S.mode!=='self'&&S.view==='search'){S.mode='self';render()}};
window.tdwOpenDates=function(){var sl=root.querySelector('#tdw-dates-slot')||root.querySelector('#tdw-arr');if(!sl)return;sl.scrollIntoView({block:'center'});
  var f=S.picker&&S.picker.shadowRoot&&S.picker.shadowRoot.querySelector('.field');if(f)f.click();else if(sl.focus)sl.focus()};
// plek gekozen op de kaart: meteen naar de volgende stap, met die plek (de plek bepaalt het type)
window.tdwBookPlace=function(id,nr){if(S.view!=='search')return;S.mode='self';id=String(id);
  if(!ready()&&!S.busy){S.wantPlace=id;S.wantNum=String(nr||'');render();root.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(S.busy||!S.results){S.wantPlace=id;S.wantNum=String(nr||'');S.jumping=true;render();if(!S.busy)doSearch();return}
  var hit=(S.results.accommodaties||[]).filter(function(a){return a.ok&&accFits(a)&&a.plekken.some(function(p){return String(p.id)===id})})[0];
  if(hit&&fitsPlek(id)){S.wantPlace=null;S.wantNum='';goCheckout(hit,Number(id),String(nr||''));return}
  S.error=T.placeNA.replace('{n}',nr||'');render();root.scrollIntoView({behavior:'smooth',block:'start'})};

/* ---------- gebeurtenissen ---------- */
function opnieuw(){S.results=null;S.error='';S.acc=null;S.placeId=null;S.price=null}
root.addEventListener('change',function(e){var el=e.target;
  if(el.id==='tdw-volw'){S.adults=el.value===''?null:Number(el.value);calStraks();opnieuw();autoSearch();focusNa('#tdw-volw')}
  else if(el.id==='tdw-kind'){S.children=el.value===''?null:Number(el.value);calStraks();opnieuw();autoSearch();focusNa('#tdw-kind')}
  else if(el.id==='tdw-arr'){S.arrival=el.value;if(S.departure&&S.departure<=S.arrival)S.departure='';opnieuw();render()}
  else if(el.id==='tdw-dep'){S.departure=el.value;opnieuw();autoSearch()}
  else if(el.id==='tdw-equip'){S.equip=el.value;calStraks();if(!NEEDS_LEN[S.equip])S.len='';opnieuw();render();autoSearch();focusNa('#tdw-equip')}
  else if(el.id==='tdw-dogs'){S.dogs=Number(el.value)||0;loadPrice()}
  else if(el.id==='tdw-xtent'){S.xtent=Number(el.value)||0;loadPrice()}
  else if(el.dataset&&el.dataset.x){S.opties[el.dataset.x]=Number(el.value)||0;loadPrice()}
  else if(el.id==='tdw-agree'){S.agree=!!el.checked;updateAgree()}
  else if(el.id==='tdw-agreep'){S.agreeP=!!el.checked;updateAgree()}
  else if(el.dataset&&el.dataset.v){S.values[el.dataset.v]=el.value}});
function focusNa(sel){var x=root.querySelector(sel);if(x)x.focus()}
root.addEventListener('input',function(e){var el=e.target;
  if(el.id==='tdw-len'){S.len=el.value;opnieuw();clearTimeout(S.lenTimer);S.lenTimer=setTimeout(function(){if(guestLen())autoSearch()},600)}
  else if(el.dataset&&el.dataset.v){S.values[el.dataset.v]=el.value;if(el.dataset.v==='vouchercode')S.voucherMsg=''}});
root.addEventListener('click',function(e){var el=e.target;
  var md=el.closest&&el.closest('[data-mode]');if(md){S.mode=md.dataset.mode;render();if(S.mode==='self'){var m=mapEl();if(m)m.scrollIntoView({behavior:'smooth',block:'start'})}return}
  if(el.closest&&el.closest('#tdw-nopref')){S.mode='nopref';goCheckout(null,null);return}
  var ty=el.closest&&el.closest('[data-type]');if(ty&&!ty.disabled){var id=Number(ty.dataset.type);S.acc=(S.results.accommodaties||[]).filter(function(a){return a.id===id})[0]||null;S.price=null;render();loadPrice();return}
  if(el.dataset&&el.dataset.info){e.preventDefault();S.info=el.dataset.info;render();return}
  if((el.dataset&&el.dataset.infoClose)||el.id==='tdw-modal'){e.preventDefault();S.info=null;render();return}
  if(el.id==='tdw-vcheck'){checkVoucher();return}
  if(el.id==='tdw-back'){S.view='search';S.acc=null;S.placeId=null;S.placeNr='';S.price=null;S.agree=false;S.agreeP=false;S.error='';S.info=null;render();return}
  if(el.id==='tdw-book')submit()});
document.addEventListener('keydown',function(e){if(S.info&&e.key==='Escape'){S.info=null;render()}});

/* ---------- start ---------- */
// opnieuw boeken vanuit Mijn verblijven (?mijn=1): gegevens van de ingelogde gast vooraf invullen; de boeking komt server-side aan zijn gastkaart
function prefillMijn(){if(!S.mijn)return;
  fetch('/mijn/api/vooraf',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(v){
    if(!v||v.ok===false)return;S.mijnOk=true;
    ['voornaam','achternaam','email','telefoon','land','kenteken'].forEach(function(k){if(v[k]!=null&&v[k]!=='')S.values[k]=String(v[k])});
    var m=MIDDEL_TERUG[v.kampeermiddel],nieuw=false;if(m&&!S.equip){S.equip=m;nieuw=true}if(v.lengte&&!S.len&&NEEDS_LEN[S.equip]){S.len=String(parseFloat(v.lengte)||'');nieuw=true}
    if(nieuw&&S.view==='search'){opnieuw();autoSearch()}render()}).catch(function(){})}
if(!S.values.land)S.values.land=guessCountry();
loadPk();prefillMijn();render();initPicker();if(ready())doSearch();
})();
