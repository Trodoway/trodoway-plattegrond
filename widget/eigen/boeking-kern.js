/* ===== Tro Do Way - boekingsdeel tegen Het grote boek (/boek/api), concept A5 10-12-2026 (NIET LIVE) =====
   bouw.mjs plakt dit achter de teksten/instellingen van het camping.care-boekingsdeel uit widget.html (alles vóór "hulpjes"),
   dus T, CH, PK, G, NAT, OPT_INFO, EQUIP, LEN_TAGS, SITE_SLUG, sitePath, gf, t, eName, fireHtml, noPartyHtml ... bestaan al.
   Geen camping.care, geen sleutels: alles gaat naar dezelfde site (www.trodoway.be/boek/api, Worker tdw-boeking).
   Werkwijze = testpagina boeken-test.html van het boekingssysteem:
     - volwassenen en kinderen verplicht, zonder standaard; kampeermiddel verplicht in stap 1;
     - tent (Daniël 14-12-2026): lengte en breedte verplicht bij het zoeken, daarna één stap met drie keuzes (tentplek, kampeerplek, zelf op de
       kaart); plekken waar de tent niet op past komen nergens in beeld (server leidend: plekken/te_klein/tent_past_niet uit /zoek);
     - caravan/camper/vouwwagen/daktent = kampeerplek;
     - voorkeursplek (op de kaart) bepaalt het type; tentplekken 51-56 pas vanaf 1-6-2027 (server + kaart);
     - online boeking = aanvraag (server-instelling boekmodus; "direct" stuurt door naar de betaalpagina);
     - ?mijn=1: gegevens van de ingelogde gast (Mijn verblijf) vooraf invullen;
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
  tentH:'Afmetingen van je tent (m)',tentL:'Lengte',tentB:'Breedte',tentHint:'Meet inclusief luifel, zonder scheerlijnen.',uitHint:'Meet uitgeklapt, inclusief luifel, zonder scheerlijnen.',vouwHint:'Meet uitgeklapt, inclusief dissel en luifel, zonder scheerlijnen.',carHint:'Meet de totale maat: de lengte inclusief dissel, de breedte inclusief luifel of voortent.',tentNodig:'Vul de lengte en de breedte van je tent in.',tentFout:'Vul voor de lengte en de breedte een getal in meter in tussen 0,5 en 20, bijvoorbeeld 4,5.',
  keuzeH:'Waar wil je staan?',wijKiezen:'Wij kiezen de plek voor je. Geen toeslag.',voorVerblijf:'voor {n}',kies_tentplek:'Kies tentplek',kies_kampeerplek:'Kies kampeerplek',zelfH:'Zelf een plek kiezen',zelfTxt:'Je ziet op de kaart tentplekken en kampeerplekken waar je tent op past.',zelfKnop:'Naar de kaart',
  kleinWeg1:'1 vrije plek is te klein voor je tent van {t}. Die laten we niet zien.',kleinWeg:'{n} vrije plekken zijn te klein voor je tent van {t}. Die laten we niet zien.',tentGroot:'Voor een tent van {t} hebben we online geen vrije plek die groot genoeg is op deze data. Probeer andere data of mail ons op info@trodoway.be, dan kijken we samen wat kan.',
  alleenKampeer:'Met een caravan, camper, vouwwagen of daktent sta je op een kampeerplek. Tentplekken zijn niet bereikbaar met een voertuig of aanhanger en alleen voor tenten.',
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
  mijn:'Je bent ingelogd via Mijn verblijf: we vulden je gegevens al in.',weg:'Deze plek is intussen niet meer vrij. Kies een andere plek of laat ons kiezen.',nietOnline:'Niet beschikbaar',kiesAantal:'Kies…'},
 fr:{pers:'Adultes {a} · enfants {k}',regel:'Ces dates ne sont pas réservables en ligne, par exemple à cause d’une durée minimale de séjour. Choisis d’autres dates ou écris-nous à info@trodoway.be.',adults:'Adultes (13+)',children:'Enfants (0-12, bébés compris)',fVolw:'Choisis le nombre d’adultes (au moins 1).',fKind:'Choisis le nombre d’enfants (0 s’il n’y en a pas).',
  tentH:'Dimensions de ta tente (m)',tentL:'Longueur',tentB:'Largeur',tentHint:'Mesure avec l’auvent, sans les haubans.',uitHint:'Mesure une fois dépliée, avec l’auvent, sans les haubans.',vouwHint:'Mesure une fois dépliée, avec le timon et l’auvent, sans les haubans.',carHint:'Mesure la taille totale: la longueur avec le timon, la largeur avec l’auvent.',tentNodig:'Indique la longueur et la largeur de ta tente.',tentFout:'Indique la longueur et la largeur en mètres, entre 0,5 et 20, par exemple 4,5.',
  keuzeH:'Où veux-tu t’installer?',wijKiezen:'Nous choisissons l’emplacement pour toi. Sans supplément.',voorVerblijf:'pour {n}',kies_tentplek:'Choisir un emplacement tente',kies_kampeerplek:'Choisir un emplacement camping',zelfH:'Choisir toi-même un emplacement',zelfTxt:'Sur le plan, tu vois les emplacements tente et camping assez grands pour ta tente.',zelfKnop:'Vers le plan',
  kleinWeg1:'1 emplacement libre est trop petit pour ta tente de {t}. Nous ne l’affichons pas.',kleinWeg:'{n} emplacements libres sont trop petits pour ta tente de {t}. Nous ne les affichons pas.',tentGroot:'Pour une tente de {t}, nous n’avons pas d’emplacement libre assez grand en ligne à ces dates. Essaie d’autres dates ou écris-nous à info@trodoway.be, nous chercherons ensemble.',
  alleenKampeer:'Avec une caravane, un camping-car, une tente-remorque ou une tente de toit, tu es sur un emplacement camping. Les emplacements tente ne sont pas accessibles avec un véhicule ou une remorque et sont réservés aux tentes.',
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
  mijn:'Tu es connecté via Mon séjour: nous avons déjà rempli tes coordonnées.',weg:'Cet emplacement n’est entre-temps plus libre. Choisis-en un autre ou laisse-nous choisir.',nietOnline:'Indisponible',kiesAantal:'Choisir…'},
 en:{pers:'Adults {a} · children {k}',regel:'These dates can’t be booked online, for example because of a minimum stay. Choose other dates or email us at info@trodoway.be.',adults:'Adults (13+)',children:'Children (0-12, incl. babies)',fVolw:'Choose the number of adults (at least 1).',fKind:'Choose the number of children (0 if no children are coming).',
  tentH:'Size of your tent (m)',tentL:'Length',tentB:'Width',tentHint:'Measure including the awning, without guy lines.',uitHint:'Measure when unfolded, including the awning, without guy lines.',vouwHint:'Measure when unfolded, including the drawbar and awning, without guy lines.',carHint:'Measure the total size: the length including the drawbar, the width including the awning.',tentNodig:'Enter the length and width of your tent.',tentFout:'Enter the length and width in metres, between 0.5 and 20, for example 4.5.',
  keuzeH:'Where would you like to stay?',wijKiezen:'We pick the pitch for you. No surcharge.',voorVerblijf:'for {n}',kies_tentplek:'Choose tent pitch',kies_kampeerplek:'Choose camping pitch',zelfH:'Choose a pitch yourself',zelfTxt:'On the map you see the tent pitches and camping pitches your tent fits on.',zelfKnop:'Go to the map',
  kleinWeg1:'1 free pitch is too small for your tent of {t}. We don’t show it.',kleinWeg:'{n} free pitches are too small for your tent of {t}. We don’t show them.',tentGroot:'For a tent of {t} we have no free pitch online that is large enough on these dates. Try other dates or email us at info@trodoway.be and we’ll look at it together.',
  alleenKampeer:'With a caravan, campervan, folding trailer or rooftop tent you stay on a camping pitch. Tent pitches can’t be reached with a vehicle or trailer and are for tents only.',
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
  mijn:'You’re logged in via My stay: we’ve filled in your details.',weg:'This pitch is no longer free. Choose another pitch or let us choose.',nietOnline:'Not available',kiesAantal:'Choose…'},
 de:{pers:'Erwachsene {a} · Kinder {k}',regel:'Diese Daten sind online nicht buchbar, zum Beispiel wegen einer Mindestaufenthaltsdauer. Wählen Sie andere Daten oder schreiben Sie uns an info@trodoway.be.',adults:'Erwachsene (13+)',children:'Kinder (0-12, inkl. Babys)',fVolw:'Bitte wählen Sie die Anzahl der Erwachsenen (mindestens 1).',fKind:'Bitte wählen Sie die Anzahl der Kinder (0, wenn keine Kinder mitkommen).',
  tentH:'Maße Ihres Zeltes (m)',tentL:'Länge',tentB:'Breite',tentHint:'Bitte mit Vordach messen, ohne Abspannleinen.',uitHint:'Bitte aufgeklappt messen, mit Vordach, ohne Abspannleinen.',vouwHint:'Bitte aufgeklappt messen, mit Deichsel und Vordach, ohne Abspannleinen.',carHint:'Bitte die Gesamtmaße messen: die Länge mit Deichsel, die Breite mit Vordach oder Vorzelt.',tentNodig:'Bitte geben Sie Länge und Breite Ihres Zeltes ein.',tentFout:'Bitte geben Sie Länge und Breite in Metern ein, zwischen 0,5 und 20, zum Beispiel 4,5.',
  keuzeH:'Wo möchten Sie stehen?',wijKiezen:'Wir wählen den Platz für Sie. Ohne Aufpreis.',voorVerblijf:'für {n}',kies_tentplek:'Zeltplatz wählen',kies_kampeerplek:'Stellplatz wählen',zelfH:'Platz selbst auswählen',zelfTxt:'Auf der Karte sehen Sie Zeltplätze und Stellplätze, auf die Ihr Zelt passt.',zelfKnop:'Zur Karte',
  kleinWeg1:'1 freier Platz ist zu klein für Ihr Zelt von {t}. Wir zeigen ihn nicht an.',kleinWeg:'{n} freie Plätze sind zu klein für Ihr Zelt von {t}. Wir zeigen sie nicht an.',tentGroot:'Für ein Zelt von {t} haben wir online an diesen Daten keinen freien Platz, der groß genug ist. Probieren Sie andere Daten oder schreiben Sie uns an info@trodoway.be, dann schauen wir gemeinsam.',
  alleenKampeer:'Mit Wohnwagen, Wohnmobil, Faltcaravan oder Dachzelt stehen Sie auf einem Stellplatz. Zeltplätze sind mit Fahrzeug oder Anhänger nicht erreichbar und nur für Zelte.',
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
  mijn:'Sie sind über Mein Aufenthalt angemeldet: Wir haben Ihre Angaben bereits eingetragen.',weg:'Dieser Platz ist inzwischen nicht mehr frei. Wählen Sie einen anderen Platz oder lassen Sie uns wählen.',nietOnline:'Nicht verfügbar',kiesAantal:'Bitte wählen…'}};
var X=EX[lang]||EX.en;
/* ---------- adresblok (besluit Daniël 16-12-2026): land, postcode, huisnummer, straat, plaats zoals in de oude camping.care-widget.
   Postcode + plaats verplicht, straat + huisnummer optioneel; "op bedrijfsnaam" met bedrijf ingevuld = straat + huisnummer ook verplicht. ---------- */
var EXA={
 nl:{postcode:'Postcode',huisnr:'Huisnummer',straat:'Straat',plaats:'Plaats',opBedrijf:'Boeken op bedrijfsnaam (factuur)',bedrijf:'Bedrijf',btw:'Btw-nummer (optioneel)',
  fPc:'Vul je postcode in.',fPlaats:'Vul je woonplaats in.',fBedrijf:'Vul bij een boeking op bedrijfsnaam ook straat en huisnummer in.'},
 fr:{postcode:'Code postal',huisnr:'Numéro',straat:'Rue',plaats:'Localité',opBedrijf:'Réserver au nom d’une entreprise (facture)',bedrijf:'Entreprise',btw:'Numéro de TVA (facultatif)',
  fPc:'Indique ton code postal.',fPlaats:'Indique ta localité.',fBedrijf:'Pour une réservation au nom d’une entreprise, indique aussi la rue et le numéro.'},
 en:{postcode:'Postcode',huisnr:'House number',straat:'Street',plaats:'Town/city',opBedrijf:'Book in a company name (invoice)',bedrijf:'Company',btw:'VAT number (optional)',
  fPc:'Please enter your postcode.',fPlaats:'Please enter your town or city.',fBedrijf:'For a booking in a company name, please also enter the street and house number.'},
 de:{postcode:'Postleitzahl',huisnr:'Hausnummer',straat:'Straße',plaats:'Ort',opBedrijf:'Auf Firmennamen buchen (Rechnung)',bedrijf:'Firma',btw:'USt-IdNr. (optional)',
  fPc:'Bitte geben Sie Ihre Postleitzahl ein.',fPlaats:'Bitte geben Sie Ihren Wohnort ein.',fBedrijf:'Bei einer Buchung auf Firmennamen geben Sie bitte auch Straße und Hausnummer ein.'}};
(function(){var a=EXA[lang]||EXA.en;for(var k in a)X[k]=a[k]})();
/* ---------- verplichte velden (keuze Daniël 19-12-2026, variant B): * + uitlegregel, "(optioneel)", melding onder elk veld, alle fouten tegelijk,
   teller "Nog N vakken in te vullen" vlak boven de knop, knop altijd klikbaar (springt naar het eerste foute veld), telefoon verplicht.
   Stap 1: volwassenen, kinderen, aankomst/vertrek, kampeermiddel (+ lengte/tentmaat) met * en melding bij het veld. FR = tu, DE = Sie. ---------- */
var EXV={
 nl:{legende:'Velden met * zijn verplicht.',opt:'optioneel',mist1:'Nog 1 vak in te vullen:',mistN:'Nog {n} vakken in te vullen:',datesLab:'Aankomst en vertrek',fData:'Kies je aankomst- en vertrekdatum.',
  fVoornaam:'Vul je voornaam in.',fAchternaam:'Vul je achternaam in.',fEmail:'Vul je e-mailadres in.',fEmailFout:'Dit e-mailadres klopt niet, bijvoorbeeld naam@voorbeeld.be.',
  fTel:'Vul je telefoonnummer in.',fTelKort:'Dit telefoonnummer is te kort. Vul het volledige nummer in, bijvoorbeeld +32 470 12 34 56.',fLand:'Kies je land.',
  fBedrijfNaam:'Vul de naam van het bedrijf in.',fStraat:'Vul de straat in (nodig voor de factuur).',fHuisnr:'Vul het huisnummer in (nodig voor de factuur).',
  fAgree:'Vink aan dat je de voorwaarden en huisregels accepteert.',fAgreeP:'Vink aan dat je de privacyverklaring gelezen hebt.',agreeK:'Voorwaarden',agreePK:'Privacyverklaring'},
 fr:{legende:'Les champs marqués d’un * sont obligatoires.',opt:'facultatif',mist1:'Encore 1 champ à remplir:',mistN:'Encore {n} champs à remplir:',datesLab:'Arrivée et départ',fData:'Choisis ta date d’arrivée et de départ.',
  fVoornaam:'Indique ton prénom.',fAchternaam:'Indique ton nom.',fEmail:'Indique ton adresse e-mail.',fEmailFout:'Cette adresse e-mail n’est pas valable, par exemple nom@exemple.be.',
  fTel:'Indique ton numéro de téléphone.',fTelKort:'Ce numéro de téléphone est trop court. Indique le numéro complet, par exemple +32 470 12 34 56.',fLand:'Choisis ton pays.',
  fBedrijfNaam:'Indique le nom de l’entreprise.',fStraat:'Indique la rue (nécessaire pour la facture).',fHuisnr:'Indique le numéro (nécessaire pour la facture).',
  fAgree:'Coche la case pour accepter les conditions et le règlement.',fAgreeP:'Coche la case pour confirmer que tu as lu la politique de confidentialité.',agreeK:'Conditions',agreePK:'Confidentialité'},
 en:{legende:'Fields marked * are required.',opt:'optional',mist1:'1 field still to fill in:',mistN:'{n} fields still to fill in:',datesLab:'Arrival and departure',fData:'Please choose your arrival and departure date.',
  fVoornaam:'Please enter your first name.',fAchternaam:'Please enter your last name.',fEmail:'Please enter your email address.',fEmailFout:'This email address doesn’t look right, for example name@example.com.',
  fTel:'Please enter your phone number.',fTelKort:'This phone number is too short. Please enter the full number, for example +44 7700 900123.',fLand:'Please choose your country.',
  fBedrijfNaam:'Please enter the company name.',fStraat:'Please enter the street (needed for the invoice).',fHuisnr:'Please enter the house number (needed for the invoice).',
  fAgree:'Please tick the box to accept the terms and house rules.',fAgreeP:'Please tick the box to confirm you have read the privacy statement.',agreeK:'Terms',agreePK:'Privacy statement'},
 de:{legende:'Mit * markierte Felder sind Pflichtfelder.',opt:'optional',mist1:'Noch 1 Feld auszufüllen:',mistN:'Noch {n} Felder auszufüllen:',datesLab:'An- und Abreise',fData:'Bitte wählen Sie Ihr An- und Abreisedatum.',
  fVoornaam:'Bitte geben Sie Ihren Vornamen ein.',fAchternaam:'Bitte geben Sie Ihren Nachnamen ein.',fEmail:'Bitte geben Sie Ihre E-Mail-Adresse ein.',fEmailFout:'Diese E-Mail-Adresse stimmt nicht, zum Beispiel name@beispiel.de.',
  fTel:'Bitte geben Sie Ihre Telefonnummer ein.',fTelKort:'Diese Telefonnummer ist zu kurz. Bitte geben Sie die vollständige Nummer ein, zum Beispiel +49 151 23456789.',fLand:'Bitte wählen Sie Ihr Land.',
  fBedrijfNaam:'Bitte geben Sie den Firmennamen ein.',fStraat:'Bitte geben Sie die Straße ein (für die Rechnung).',fHuisnr:'Bitte geben Sie die Hausnummer ein (für die Rechnung).',
  fAgree:'Bitte bestätigen Sie die Bedingungen und die Hausordnung.',fAgreeP:'Bitte bestätigen Sie, dass Sie die Datenschutzerklärung gelesen haben.',agreeK:'Bedingungen',agreePK:'Datenschutz'}};
(function(){var a=EXV[lang]||EXV.en;for(var k in a)X[k]=a[k]})();
/* ---------- servermeldingen in de taal van de gast (livegang stap 3, 10-12-2026) ----------
   /boek/api geeft naast de Nederlandse tekst (fout/fouten) een code mee: melding {code,...} en meldingen [{code,...}] (worker/src/meldingen.js).
   {n} aantal, {d} datum, {p} plek, {pl} lengte van de plek, {l} lengte van het kampeermiddel, {t} maat van de tent. FR = tu, DE = Sie. Nooit een spatie voor ! ? : ; */
var MELD={
 nl:{min_verblijf:'Bij aankomst op {d} is het minimumverblijf {n} nachten.',max_verblijf:'Je kunt hier hooguit {n} nachten blijven.',gesloten:'De camping is gesloten op {d}.',
  niet_open:'Op {d} is de camping niet open voor online boekingen.',geen_prijs:'Op {d} kun je nog niet online boeken.',geen_aankomst:'Aankomen op {d} kan niet.',geen_vertrek:'Vertrekken op {d} kan niet.',
  min_vooraf:'Boek minstens {n} dagen vooraf.',max_vooraf:'Je kunt hooguit {n} dagen vooraf boeken.',personen_max:'Met dit aantal personen kun je niet online op één plek boeken. Pas het aantal aan of mail ons op info@trodoway.be.',personen_min:'Minstens {n} personen.',
  personen_geen:'Kies minstens 1 persoon.',max_honden:'Hooguit {n} honden per plek.',optie_max:'Deze extra kan hooguit {n} keer.',geen_plek_vrij:'Er is in deze periode geen plek meer vrij.',
  plek_vanaf:'Plek {p} kun je pas boeken vanaf {d}.',plek_tot:'Plek {p} kun je alleen boeken tot {d}.',plek_niet_online:'Deze plek kun je niet online boeken.',
  middel_type:'Dit type plek past niet bij je kampeermiddel.',middel_plek:'Plek {p} is niet geschikt voor een camper of caravan.',
  plek_te_kort:'Plek {p} is {pl} m lang, je kampeermiddel {l} m. Kies een andere plek.',tentmaat_ontbreekt:'Vul de lengte en de breedte van je tent in (in meter, inclusief luifel).',tent_plek_te_klein:'Plek {p} is te klein voor je tent van {t}. Kies een andere plek of laat ons kiezen.',tent_geen_plek:'Geen vrije plek die groot genoeg is voor je tent van {t}.',periode_ongeldig:'Kies een geldige aankomst- en vertrekdatum.',
  te_lang:'Online kun je hooguit {n} nachten boeken. Mail ons voor een langer verblijf.',naam_ontbreekt:'Vul je voor- en achternaam in.',email_ongeldig:'Dit e-mailadres klopt niet.',
  akkoord_nodig:'Ga akkoord met de voorwaarden en de privacyverklaring.',land_ontbreekt:'Kies je land.',accommodatie_niet_online:'Dit type plek kun je niet online boeken.',
  te_vaak:'Even te veel pogingen. Probeer het over een kwartier opnieuw.',voucher_verlopen:'Deze code is verlopen.',voucher_op:'Deze code is al helemaal gebruikt.',voucher_nog_niet:'Deze code is nog niet geldig.'},
 fr:{min_verblijf:'Pour une arrivée le {d}, le séjour minimum est de {n} nuits.',max_verblijf:'Tu peux rester au maximum {n} nuits.',gesloten:'Le camping est fermé le {d}.',
  niet_open:'Le {d}, le camping n’est pas ouvert aux réservations en ligne.',geen_prijs:'Le {d}, la réservation en ligne n’est pas encore possible.',geen_aankomst:'Arrivée impossible le {d}.',geen_vertrek:'Départ impossible le {d}.',
  min_vooraf:'Réserve au moins {n} jours à l’avance.',max_vooraf:'Tu peux réserver au maximum {n} jours à l’avance.',personen_max:'Avec ce nombre de personnes, tu ne peux pas réserver un seul emplacement en ligne. Modifie le nombre ou écris-nous à info@trodoway.be.',personen_min:'Minimum {n} personnes.',
  personen_geen:'Choisis au moins 1 personne.',max_honden:'Maximum {n} chiens par emplacement.',optie_max:'Cette option est limitée à {n}.',geen_plek_vrij:'Il n’y a plus d’emplacement libre pour ces dates.',
  plek_vanaf:'L’emplacement {p} est réservable à partir du {d}.',plek_tot:'L’emplacement {p} est réservable seulement jusqu’au {d}.',plek_niet_online:'Cet emplacement n’est pas réservable en ligne.',
  middel_type:'Ce type d’emplacement ne convient pas à ton équipement.',middel_plek:'L’emplacement {p} ne convient pas à un camping-car ou une caravane.',
  plek_te_kort:'L’emplacement {p} mesure {pl} m, ton équipement {l} m. Choisis un autre emplacement.',tentmaat_ontbreekt:'Indique la longueur et la largeur de ta tente (en mètres, auvent compris).',tent_plek_te_klein:'L’emplacement {p} est trop petit pour ta tente de {t}. Choisis un autre emplacement ou laisse-nous choisir.',tent_geen_plek:'Aucun emplacement libre assez grand pour ta tente de {t}.',periode_ongeldig:'Choisis une date d’arrivée et de départ valables.',
  te_lang:'En ligne, tu peux réserver au maximum {n} nuits. Écris-nous pour un séjour plus long.',naam_ontbreekt:'Indique ton prénom et ton nom.',email_ongeldig:'Cette adresse e-mail n’est pas correcte.',
  akkoord_nodig:'Accepte les conditions et la déclaration de confidentialité.',land_ontbreekt:'Choisis ton pays.',accommodatie_niet_online:'Ce type d’emplacement n’est pas réservable en ligne.',
  te_vaak:'Trop de tentatives. Réessaie dans un quart d’heure.',voucher_verlopen:'Ce code a expiré.',voucher_op:'Ce code a déjà été entièrement utilisé.',voucher_nog_niet:'Ce code n’est pas encore valable.'},
 en:{min_verblijf:'Arriving on {d}, the minimum stay is {n} nights.',max_verblijf:'You can stay at most {n} nights.',gesloten:'The campsite is closed on {d}.',
  niet_open:'On {d} the campsite is not open for online bookings.',geen_prijs:'Online booking is not yet possible on {d}.',geen_aankomst:'Arrival is not possible on {d}.',geen_vertrek:'Departure is not possible on {d}.',
  min_vooraf:'Please book at least {n} days in advance.',max_vooraf:'You can book at most {n} days in advance.',personen_max:'With this number of people, you can’t book a single pitch online. Change the number or email us at info@trodoway.be.',personen_min:'At least {n} people.',
  personen_geen:'Choose at least 1 person.',max_honden:'At most {n} dogs per pitch.',optie_max:'This extra is limited to {n}.',geen_plek_vrij:'There are no pitches left for these dates.',
  plek_vanaf:'Pitch {p} can be booked from {d}.',plek_tot:'Pitch {p} can only be booked until {d}.',plek_niet_online:'This pitch cannot be booked online.',
  middel_type:'This type of pitch does not suit your camping gear.',middel_plek:'Pitch {p} is not suitable for a motorhome or caravan.',
  plek_te_kort:'Pitch {p} is {pl} m long, your camping gear {l} m. Please choose another pitch.',tentmaat_ontbreekt:'Enter the length and width of your tent (in metres, including the awning).',tent_plek_te_klein:'Pitch {p} is too small for your tent of {t}. Choose another pitch or let us choose.',tent_geen_plek:'No free pitch large enough for your tent of {t}.',periode_ongeldig:'Please choose a valid arrival and departure date.',
  te_lang:'Online you can book at most {n} nights. Email us for a longer stay.',naam_ontbreekt:'Please enter your first and last name.',email_ongeldig:'This email address is not correct.',
  akkoord_nodig:'Please accept the terms and the privacy statement.',land_ontbreekt:'Please choose your country.',accommodatie_niet_online:'This type of pitch cannot be booked online.',
  te_vaak:'Too many attempts. Please try again in fifteen minutes.',voucher_verlopen:'This code has expired.',voucher_op:'This code has been fully used.',voucher_nog_niet:'This code is not valid yet.'},
 de:{min_verblijf:'Bei Anreise am {d} beträgt der Mindestaufenthalt {n} Nächte.',max_verblijf:'Sie können höchstens {n} Nächte bleiben.',gesloten:'Der Campingplatz ist am {d} geschlossen.',
  niet_open:'Am {d} ist der Campingplatz nicht für Online-Buchungen geöffnet.',geen_prijs:'Am {d} ist eine Online-Buchung noch nicht möglich.',geen_aankomst:'Eine Anreise am {d} ist nicht möglich.',geen_vertrek:'Eine Abreise am {d} ist nicht möglich.',
  min_vooraf:'Bitte buchen Sie mindestens {n} Tage im Voraus.',max_vooraf:'Sie können höchstens {n} Tage im Voraus buchen.',personen_max:'Mit dieser Personenzahl können Sie online nicht einen einzelnen Platz buchen. Ändern Sie die Anzahl oder schreiben Sie uns an info@trodoway.be.',personen_min:'Mindestens {n} Personen.',
  personen_geen:'Bitte wählen Sie mindestens 1 Person.',max_honden:'Höchstens {n} Hunde pro Platz.',optie_max:'Dieses Extra ist auf {n} begrenzt.',geen_plek_vrij:'In diesem Zeitraum ist kein Platz mehr frei.',
  plek_vanaf:'Platz {p} ist ab dem {d} buchbar.',plek_tot:'Platz {p} ist nur bis zum {d} buchbar.',plek_niet_online:'Dieser Platz ist online nicht buchbar.',
  middel_type:'Diese Platzart passt nicht zu Ihrer Campingausrüstung.',middel_plek:'Platz {p} ist nicht für ein Wohnmobil oder einen Wohnwagen geeignet.',
  plek_te_kort:'Platz {p} ist {pl} m lang, Ihre Ausrüstung {l} m. Bitte wählen Sie einen anderen Platz.',tentmaat_ontbreekt:'Bitte geben Sie Länge und Breite Ihres Zeltes ein (in Metern, mit Vordach).',tent_plek_te_klein:'Platz {p} ist zu klein für Ihr Zelt von {t}. Wählen Sie einen anderen Platz oder lassen Sie uns wählen.',tent_geen_plek:'Kein freier Platz, der groß genug für Ihr Zelt von {t} ist.',periode_ongeldig:'Bitte wählen Sie ein gültiges An- und Abreisedatum.',
  te_lang:'Online können Sie höchstens {n} Nächte buchen. Schreiben Sie uns für einen längeren Aufenthalt.',naam_ontbreekt:'Bitte geben Sie Vor- und Nachnamen ein.',email_ongeldig:'Diese E-Mail-Adresse ist nicht korrekt.',
  akkoord_nodig:'Bitte akzeptieren Sie die Bedingungen und die Datenschutzerklärung.',land_ontbreekt:'Bitte wählen Sie Ihr Land.',accommodatie_niet_online:'Diese Platzart ist online nicht buchbar.',
  te_vaak:'Zu viele Versuche. Bitte versuchen Sie es in einer Viertelstunde erneut.',voucher_verlopen:'Dieser Code ist abgelaufen.',voucher_op:'Dieser Code wurde bereits vollständig eingelöst.',voucher_nog_niet:'Dieser Code ist noch nicht gültig.'}};
var MT=MELD[lang]||MELD.en;
// één melding {code,...} -> tekst in de taal van de gast; null = onbekend (dan de oude weergave)
function meldTekst(m){if(!m||!m.code)return null;var c=m.code;
  if(c==='personen_volw')return X.fVolw;if(c==='personen_kind')return X.fKind;if(c==='vol')return X.vol;if(c==='plek_net_bezet')return X.weg;
  if(c==='postcode_ontbreekt')return X.fPc;if(c==='plaats_ontbreekt')return X.fPlaats;if(c==='adres_bedrijf_ontbreekt')return X.fBedrijf;
  if(c==='accommodatie_onbekend')c='accommodatie_niet_online';if(/^voucher_(onbekend|ongeldig)$/.test(c))return X.vfout;if(c==='ongeldige_aanvraag')return T.err;
  var s=MT[c];if(!s)return null;if(/^tent/.test(c))s=mw(s);
  var d=m.datum||(m.datums&&m.datums.map(datum).join(', '));
  return s.replace('{n}',m.nachten!=null?m.nachten:m.dagen!=null?m.dagen:m.aantal!=null?m.aantal:'').replace('{d}',m.datum?datum(m.datum):d||'')
    .replace('{pl}',m.plek_lengte!=null?num(m.plek_lengte):'').replace('{l}',m.lengte!=null?num(m.lengte):'').replace('{p}',m.plek||'').replace('{t}',m.tent_lengte!=null?maatTekst(m.tent_lengte,m.tent_breedte):tentTekst())}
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

/* ---------- "Hoe heb je ons gevonden?" (optioneel, opdracht Daniël 16-12-2026). Sleutels = GEVONDEN in Het grote boek (src/herkomst.js). ---------- */
var HOE_KEUZES=['google','google-maps','ai','acsi','gids','social','vrienden','eerder','anders'];
var EXH={
 nl:{hoe:'Hoe heb je ons gevonden? (optioneel)',hoeKies:'Kies (optioneel)',hoeAnders:'Hoe dan? (max. 100 tekens)',
  hoeOpt:{google:'Google','google-maps':'Google Maps',ai:'ChatGPT of een andere AI-assistent',acsi:'ACSI',gids:'ANWB of een andere gids',social:'Facebook of Instagram',vrienden:'Vrienden of familie',eerder:'Ik was hier al eerder',anders:'Anders'}},
 fr:{hoe:'Comment nous as-tu trouvés? (facultatif)',hoeKies:'Choisir (facultatif)',hoeAnders:'Comment? (100 caractères max.)',
  hoeOpt:{google:'Google','google-maps':'Google Maps',ai:'ChatGPT ou un autre assistant IA',acsi:'ACSI',gids:'ANWB ou un autre guide',social:'Facebook ou Instagram',vrienden:'Amis ou famille',eerder:'J’ai déjà séjourné ici',anders:'Autre'}},
 en:{hoe:'How did you find us? (optional)',hoeKies:'Choose (optional)',hoeAnders:'How? (max. 100 characters)',
  hoeOpt:{google:'Google','google-maps':'Google Maps',ai:'ChatGPT or another AI assistant',acsi:'ACSI',gids:'ANWB or another guide',social:'Facebook or Instagram',vrienden:'Friends or family',eerder:'I’ve stayed here before',anders:'Other'}},
 de:{hoe:'Wie haben Sie uns gefunden? (optional)',hoeKies:'Bitte wählen (optional)',hoeAnders:'Wie genau? (max. 100 Zeichen)',
  hoeOpt:{google:'Google','google-maps':'Google Maps',ai:'ChatGPT oder ein anderer KI-Assistent',acsi:'ACSI',gids:'ANWB oder ein anderer Reiseführer',social:'Facebook oder Instagram',vrienden:'Freunde oder Familie',eerder:'Ich war schon einmal hier',anders:'Anderes'}}};
(function(){var a=EXH[lang]||EXH.en;for(var k in a)X[k]=a[k]})();
/* Herkomst (trackingplan laag A): de bron die de site bij het eerste bezoek in deze tab onthield (sessionStorage "tdw-bron", geen cookie).
   Alleen kanaal/campagne/verwijzende site/eerste pagina + taal van de site; een Google-klik-id gaat nooit mee (alleen "ja"). Land bepaalt de server. */
function herkomst(){var b={},h={};try{b=JSON.parse(sessionStorage.getItem('tdw-bron')||'{}')||{}}catch(e){}
  ['source','medium','campaign','content','ref','lp'].forEach(function(k){if(b[k]!=null&&b[k]!=='')h[k]=String(b[k]).slice(0,120)});
  if(b.gclid)h.gclid=1;
  try{h.taal=String(document.documentElement.lang||lang||'').slice(0,2).toLowerCase()}catch(e){h.taal=lang}
  return h}
/* ---------- toestand ---------- */
var S={view:'search',arrival:'',departure:'',adults:null,children:0,equip:'',len:'',tl:'',tb:'',picker:null,nativeDates:false,
  results:null,busy:false,error:'',mode:'nopref',acc:null,placeId:null,placeNr:'',wantPlace:null,wantNum:'',jumping:false,
  dogs:0,xtent:0,opties:{},extras:null,price:null,priceBusy:false,
  values:{voornaam:'',achternaam:'',email:'',telefoon:'',land:'',postcode:'',huisnummer:'',adres:'',gemeente:'',bedrijf:'',btw_nummer:'',kenteken:'',opmerking:'',vouchercode:'',website:'',hoe:'',hoe_tekst:''},
  opBedrijf:false,autoAddr:{},addrKey:'',
  agree:false,agreeP:false,voucherMsg:'',mijn:false,done:null,info:null,pk:null,searchKey:'',
  toon1:false,raak1:{},toon2:false,raak2:{}};   // verplichte velden: toon = na een poging om door te gaan alles tonen, raak = per veld na aanraken

// gegevens uit de link (zelfde namen als de kaart): ?aankomst=&vertrek=&volwassenen=&kinderen=&kampeermiddel=&lengte=&tentlengte=&tentbreedte=
(function(){var Q;try{Q=new URLSearchParams(location.search)}catch(e){return}
  var a=Q.get('aankomst')||'',d=Q.get('vertrek')||'',e=Q.get('kampeermiddel')||'',l=Q.get('lengte')||'',v=Q.get('volwassenen'),k=Q.get('kinderen');
  if(/^\d{4}-\d{2}-\d{2}$/.test(a)&&a>=today())S.arrival=a;if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>S.arrival)S.departure=d;
  if(E_ORDER.indexOf(e)>=0)S.equip=e;if(parseFloat(l))S.len=String(parseFloat(l));
  if(S.equip==='tent'||S.equip==='rooftop'||S.equip==='folding'||S.equip==='caravan'){S.tl=tentVeld(Q.get('tentlengte')||(S.equip==='caravan'?l:''));S.tb=tentVeld(Q.get('tentbreedte'))}
  if(v&&/^\d+$/.test(v)&&+v>=1&&+v<=MAX_VOLW)S.adults=+v;if(k!=null&&/^\d+$/.test(k)&&+k<=MAX_KIND)S.children=+k;
  S.mijn=Q.get('mijn')==='1'})();

/* ---------- plekken uit Plekkenbeheer (plekken.json): tags voor "past het?" ---------- */
function loadPk(){fetch(PLEK_DATA+'plekken.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(d){
  if(!d)return;S.pk={};(d.plekken||[]).forEach(function(p){if(p.ccId)S.pk[String(p.ccId)]=p});if(S.results)render()}).catch(function(){})}
/* ---------- tentmaat: lengte x breedte in meter (0,5 tot 20), inclusief luifel, zonder scheerlijnen.
   Sinds 23-12-2026 (wens Daniël en Sabine) ook verplicht bij een vouwwagen en een daktent: zelfde velden en regels, met de eigen naam in de tekst.
   Ook bij een caravan: lengte incl. dissel x breedte incl. luifel. De lengte telt daar ook voor de maximumlengte van de camping en van de plek. ---------- */
var MAAT={tent:1,rooftop:1,folding:1,caravan:1};
function metMaat(){return!!MAAT[S.equip]}
// apart lengteveld: alleen bij een camper
function lenVeld(){return!!NEEDS_LEN[S.equip]&&!metMaat()}
var MW={nl:[['je tent','je {m}'],['een tent','een {m}'],{rooftop:'daktent',folding:'vouwwagen',caravan:'caravan'}],
  fr:[['ta tente','ta {m}'],['une tente','une {m}'],{rooftop:'tente de toit',folding:'caravane pliante',caravan:'caravane'}],
  en:[['your tent','your {m}'],['a tent','a {m}'],{rooftop:'roof tent',folding:'trailer tent',caravan:'caravan'}],
  de:{rooftop:[['Ihres Zeltes','Ihres Dachzeltes'],['Ihr Zelt','Ihr Dachzelt'],['ein Zelt','ein Dachzelt']],folding:[['Ihres Zeltes','Ihres Faltcaravans'],['Ihr Zelt','Ihren Faltcaravan'],['ein Zelt','einen Faltcaravan']],caravan:[['Ihres Zeltes','Ihres Wohnwagens'],['Ihr Zelt','Ihren Wohnwagen'],['ein Zelt','einen Wohnwagen']]}};
// tenttekst voor een vouwwagen, daktent of caravan: "je tent" wordt "je vouwwagen" (DE met naamval); bij een tent ongewijzigd
function mw(s){if(!metMaat()||S.equip==='tent')return s;var w=MW[lang]||MW.en,r=lang==='de'?w[S.equip]:w.slice(0,2).map(function(x){return[x[0],x[1].replace('{m}',w[2][S.equip])]});
  return r.reduce(function(t,x){return t.split(x[0]).join(x[1])},String(s))}
function maatGetal(x){var s=String(x==null?'':x).trim().replace(',','.'),v=Number(s);return/^\d{1,2}(\.\d{1,2})?$/.test(s)&&v>=0.5&&v<=20?v:0}
function tentVeld(x){var v=maatGetal(x);return v?getal(v):''}
function getal(v){return Number(v).toLocaleString(lang,{maximumFractionDigits:2})}
function maatTekst(a,b){return getal(a)+' × '+getal(b)+' m'}
function tent(){if(!metMaat())return null;var l=maatGetal(S.tl),b=maatGetal(S.tb);return l&&b?{l:l,b:b}:null}
function tentTekst(){var m=tent();return m?maatTekst(m.l,m.b):''}
// '' = in orde; anders wat er nog ontbreekt of niet klopt
function tentNodig(){if(!metMaat()||tent())return'';
  return[S.tl,S.tb].some(function(x){return String(x).trim()&&!maatGetal(x)})?X.tentFout:mw(X.tentNodig)}
// past de tent op een plek met deze maat ("10x8", "6x4+5x4.5" = in één van de delen)? Draaien mag; zonder maat: ja (wij kijken het na)
function tentPast(maat,m){var v=String(maat||'').match(/\d+(?:[.,]\d+)?\s*[x×]\s*\d+(?:[.,]\d+)?/gi);if(!v)return true;
  var a=Math.max(m.l,m.b),b=Math.min(m.l,m.b);return v.some(function(x){var d=x.replace(/,/g,'.').split(/[x×]/i).map(Number);return a<=Math.max(d[0],d[1])&&b<=Math.min(d[0],d[1])})}
// plek-ids waar de tent niet op past: het antwoord van de server is leidend; vóór het zoeken rekenen we met de maten uit plekken.json
function teKlein(){var m=tent();if(!m)return null;if(S.results&&S.results.tent_past_niet)return S.results.tent_past_niet.map(String);
  return Object.keys(S.pk||{}).filter(function(id){return!tentPast(S.pk[id].maat,m)})}
function guestLen(){if(S.equip==='caravan')return maatGetal(S.tl);var v=parseFloat(String(S.len).replace(',','.'));return isFinite(v)?v:0}
// past het kampeermiddel op deze vrije plek? (tags uit Plekkenbeheer; zonder plekken.json: ja, de server controleert ook)
function fitsPlek(id){var p=S.pk&&S.pk[String(id)];if(!p||!S.equip)return true;var tags=(p.tags||[]).map(Number);
  if(tags.indexOf(EQUIP[S.equip])<0)return false;if(VEHICLE[S.equip]&&tags.indexOf(NO_CAR)>=0)return false;
  if(NEEDS_LEN[S.equip]){var m=0;tags.forEach(function(x){if(LEN_TAGS[x]>m)m=LEN_TAGS[x]});if(!m)return false;if(guestLen()&&guestLen()>m+1e-9)return false}
  if(metMaat()&&(teKlein()||[]).indexOf(String(id))>=0)return false;
  return true}
function accFits(a){return!a.middelen||a.middelen.indexOf(MIDDEL[S.equip])>=0}
function cands(){return(S.results&&S.results.accommodaties||[]).filter(function(a){return a.ok&&accFits(a)&&a.plekken.some(function(p){return fitsPlek(p.id)})})}
function fitCount(){return cands().reduce(function(s,a){return s+a.plekken.filter(function(p){return fitsPlek(p.id)}).length},0)}
function typeNaam(a){return(a&&a.type&&X['type_'+a.type])||(a&&a.naam)||''}
function feeAmt(){var l=(S.results&&S.results.accommodaties)||[];for(var i=0;i<l.length;i++)if(l[i].voorkeursplek_prijs!=null&&Number(l[i].voorkeursplek_prijs)>0)return Number(l[i].voorkeursplek_prijs);return 0}
function feeStr(){var a=feeAmt();return a?eur(a):''}

/* ---------- zoeken ---------- */
function vraag(){var v=vraagBasis(),m=tent();if(metMaat()){v.kampeermiddel=MIDDEL[S.equip];v.tent_lengte=m?m.l:null;v.tent_breedte=m?m.b:null}return v}
function vraagBasis(){return{aankomst:S.arrival,vertrek:S.departure,volwassenen:S.adults,kinderen:S.children,hond:S.dogs,bijzettentje:!!S.xtent,taal:lang,opties:EXTRAS_AAN?S.opties:undefined}}
function need(){if(S.busy||S.results||S.error)return'';
  if(S.adults==null)return X.fVolw;if(S.children==null)return X.fKind;
  if(!S.arrival||!S.departure)return T.dates;if(!S.equip)return T.chooseEquip;
  if(lenVeld()&&!guestLen())return T.enterLen.replace('{e}',eLow(S.equip));return tentNodig()}
/* ---------- verplichte velden stap 1: wat ontbreekt er (in de volgorde van de balk)? ---------- */
var ORDE1=['volw','kind','data','equip','len','tent'];
function fouten1(){var f={};
  if(S.adults==null)f.volw=X.fVolw;if(S.children==null)f.kind=X.fKind;
  if(!S.arrival||!S.departure||S.departure<=S.arrival)f.data=X.fData;
  if(!S.equip)f.equip=T.chooseEquip;else if(lenVeld()&&!guestLen())f.len=T.enterLen.replace('{e}',eLow(S.equip));else{var tn=tentNodig();if(tn)f.tent=tn}
  return f}
function toon1(k){return S.toon1||!!S.raak1[k]}
// een veld verder in de balk ingevuld = alles ervoor is "aangeraakt" (dan tonen we wat daar nog ontbreekt)
function raakTot1(k){var i=ORDE1.indexOf(k);for(var j=0;j<=i;j++)S.raak1[ORDE1[j]]=true}
function lab1(k){return{volw:X.adults,kind:X.children,data:X.datesLab,equip:T.equip,len:T.len,tent:mw(X.tentH)}[k]||k}
function id1(k){return k==='data'?(S.nativeDates||!S.picker?'tdw-arr':'tdw-dates-slot'):k==='tent'?(maatGetal(S.tl)?'tdw-tb':'tdw-tl'):'tdw-'+k}
function melding1(k){var f=toon1(k)?fouten1()[k]:'';return'<div class="tdw-melding" id="tdw-f-'+k+'"'+(f?'':' hidden')+'>'+esc(f||'')+'</div>'}
function fout1Attr(k){return toon1(k)&&fouten1()[k]?' data-fout="1"':''}
function aria1(k){return' aria-required="true" aria-describedby="tdw-f-'+k+'"'+(toon1(k)&&fouten1()[k]?' aria-invalid="true"':'')}
// statusregel onder de balk: alleen de tent ontbreekt nog = de tentmelding zoals vroeger; anders "Nog N vakken in te vullen:" met knopjes naar het veld
function status1(){if(S.busy||S.results||S.error)return'';var f=fouten1(),ks=Object.keys(f);if(!ks.length)return'';
  if(ks.length===1&&ks[0]==='tent')return esc(f.tent);
  return'<strong>'+esc(ks.length===1?X.mist1:X.mistN.replace('{n}',ks.length))+'</strong> '+ks.map(function(k){return'<button type="button" class="tdw-link tdw-ga" data-ga1="'+k+'">'+esc(lab1(k))+'</button>'}).join(', ')}
function naarFout1(k){var e=root.querySelector('#'+id1(k));if(!e)return;try{e.scrollIntoView({block:'center'})}catch(x){}
  if(k==='data'&&e.id==='tdw-dates-slot'){var f=S.picker&&S.picker.shadowRoot&&S.picker.shadowRoot.querySelector('.field');if(f)f.click();return}
  if(e.focus)e.focus({preventScroll:true})}
// stap 1 in de bestaande pagina bijwerken zonder de balk opnieuw te tekenen (de cursor blijft staan)
function pasToe1(){var f=fouten1();ORDE1.forEach(function(k){var m=root.querySelector('#tdw-f-'+k);if(!m)return;var s=toon1(k)&&f[k]?f[k]:'';
    m.textContent=s;m.hidden=!s;var w=m.closest('.tdw-f');if(w){if(s)w.setAttribute('data-fout','1');else w.removeAttribute('data-fout')}
    var el=root.querySelector('#'+id1(k));if(el&&el.tagName!=='DIV'){if(s)el.setAttribute('aria-invalid','true');else if(k!=='tent')el.removeAttribute('aria-invalid')}});
  var n=root.querySelector('#tdw-need');if(n){n.innerHTML=status1();n.classList.toggle('tdw-need-fout',Object.keys(f).some(toon1))}}
function ready(){S.error='';return S.view==='search'&&S.adults!=null&&S.children!=null&&S.arrival&&S.departure&&S.departure>S.arrival&&S.equip&&!(NEEDS_LEN[S.equip]&&!guestLen())&&!tentNodig()}
function autoSearch(){clearTimeout(S.autoTimer);S.autoTimer=setTimeout(function(){if(ready())doSearch();else render()},300)}
function doSearch(){
  if(NEEDS_LEN[S.equip]&&guestLen()>MAX_LEN+1e-9){S.results=null;S.error=t('tooLong',num(MAX_LEN));render();return}
  var key=JSON.stringify(vraag());S.searchKey=key;S.busy=true;S.results=null;S.error='';render();
  post('/zoek',vraag()).then(function(z){if(S.searchKey!==key)return;S.busy=false;S.results=z;
    var w=S.wantPlace;S.wantPlace=null;S.jumping=false;render();if(w)window.tdwBookPlace(w,S.wantNum)})
  .catch(function(e){if(S.searchKey!==key)return;S.busy=false;S.jumping=false;S.error=e.message||T.err;render()})}

/* ---------- naar de volgende stap ---------- */
function goCheckout(acc,plekId,nr){S.view='checkout';S.acc=acc||null;S.placeId=plekId||null;S.placeNr=nr||'';S.price=null;S.error='';
  if(!S.acc&&S.equip!=='tent')S.acc=cands()[0]||null; // een tent kiest het type in de vorige stap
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
  var v=S.adults==null?2:S.adults,k=S.children==null?0:S.children,u='volwassenen='+v+'&kinderen='+k+(S.equip?'&kampeermiddel='+encodeURIComponent(MIDDEL[S.equip]||S.equip):''),m=tent();
  if(m)u+='&tent_lengte='+m.l+'&tent_breedte='+m.b;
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
      if(ch){S.results=null;S.error='';if(a&&d){raakTot1('data');autoSearch()}else syncMap()}});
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
  h+='<div class="tdw-f"'+fout1Attr('volw')+'><label for="tdw-volw">'+esc(X.adults)+ster()+'</label><select id="tdw-volw" required'+aria1('volw')+'>'+opts(MAX_VOLW,1,S.adults,true)+'</select>'+melding1('volw')+'</div>';
  h+='<div class="tdw-f"'+fout1Attr('kind')+'><label for="tdw-kind">'+esc(X.children)+ster()+'</label><select id="tdw-kind" required'+aria1('kind')+'>'+opts(MAX_KIND,0,S.children,false)+'</select>'+melding1('kind')+'</div>';
  if(S.nativeDates||!S.picker)h+='<div class="tdw-f"'+fout1Attr('data')+'><label for="tdw-arr">'+esc(T.arr)+ster()+'</label><input id="tdw-arr" type="date" required'+aria1('data')+' min="'+today()+'" value="'+esc(S.arrival)+'"></div>'+
    '<div class="tdw-f"'+fout1Attr('data')+'><label for="tdw-dep">'+esc(T.dep)+ster()+'</label><input id="tdw-dep" type="date" required aria-required="true" min="'+esc(S.arrival?addDays(S.arrival,1):today(1))+'" value="'+esc(S.departure)+'">'+melding1('data')+'</div>';
  else h+='<div class="tdw-f tdw-f-dates" role="group" aria-labelledby="tdw-dates-lab"'+fout1Attr('data')+'><span class="tdw-flab" id="tdw-dates-lab">'+esc(X.datesLab)+ster()+'</span><div id="tdw-dates-slot" tabindex="-1"></div>'+melding1('data')+'</div>';
  h+='<div class="tdw-f tdw-f-wide"'+fout1Attr('equip')+'><label for="tdw-equip">'+esc(T.equip)+ster()+'</label><select id="tdw-equip" required'+aria1('equip')+'><option value="">'+esc(T.sel)+'</option>'+
    E_ORDER.map(function(k){return'<option value="'+k+'"'+(S.equip===k?' selected':'')+'>'+esc(eName(k))+'</option>'}).join('')+'</select>'+melding1('equip')+'</div>';
  if(lenVeld())h+='<div class="tdw-f"'+fout1Attr('len')+'><label for="tdw-len">'+esc(T.len)+ster()+'</label><input id="tdw-len" type="number" inputmode="decimal" min="2" max="15" step="0.1" required'+aria1('len')+' value="'+esc(S.len)+'">'+
    melding1('len')+'</div>';
  if(metMaat())h+='<div class="tdw-f tdw-f-tent" role="group" aria-labelledby="tdw-tent-h"'+fout1Attr('tent')+'><span class="tdw-tent-h" id="tdw-tent-h">'+esc(mw(X.tentH))+ster()+'</span><div class="tdw-tent">'+
    tentIn('tdw-tl',X.tentL,S.tl)+'<span class="tdw-tent-x" aria-hidden="true">×</span>'+tentIn('tdw-tb',X.tentB,S.tb)+'</div><div class="tdw-hint" id="tdw-tent-hint">'+esc({tent:X.tentHint,folding:X.vouwHint,caravan:X.carHint}[S.equip]||X.uitHint)+'</div>'+melding1('tent')+'</div>';
  h+='</div>';
  if(S.adults!=null&&S.adults>=NAT_MIN)h+=natHtml();
  if(NEEDS_LEN[S.equip])h+='<p class="tdw-hint" style="font-size:.88rem;margin:8px 2px 0">'+esc(t('tooLong',num(MAX_LEN)))+'</p>';
  var f1=fouten1();h+='<p class="tdw-hint tdw-need'+(Object.keys(f1).some(toon1)?' tdw-need-fout':'')+'" id="tdw-need" role="status">'+status1()+'</p>';
  return h}
function ster(){return' <span class="tdw-ster" aria-hidden="true">*</span>'}
function tentIn(id,lab,v){return'<div><label for="'+id+'">'+esc(lab)+'</label><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" maxlength="5" required aria-required="true" aria-describedby="tdw-tent-hint tdw-f-tent tdw-need"'+
  ((String(v).trim()||toon1('tent'))&&!maatGetal(v)?' aria-invalid="true"':'')+' value="'+esc(v)+'"></div>'}
function choiceHtml(){
  if(S.equip==='tent'&&fitCount())return tentKeuze();
  var n=fitCount();if(!n){if(tentTeGroot())return'<div class="tdw-err" role="status" style="margin-top:14px">'+esc(gf(mw(X.tentGroot),{t:tentTekst()}))+'</div>';var rg=[],mt=[],mok=true;(S.results.accommodaties||[]).filter(accFits).forEach(function(a){(a.fouten||[]).forEach(function(f){if(f!=='vol'&&rg.indexOf(f)<0)rg.push(f)});
      var x=meldTeksten(a.meldingen,true);if(x==null){if((a.fouten||[]).some(function(f){return f!=='vol'}))mok=false}else x.forEach(function(s){if(mt.indexOf(s)<0)mt.push(s)})});
    if(rg.length&&mok&&mt.length)return'<div class="tdw-err" style="margin-top:14px">'+esc(X.regel)+'<br>'+mt.map(esc).join('<br>')+'</div>';
    return rg.length?'<div class="tdw-err" style="margin-top:14px">'+esc(lang==='nl'?X.regel+' ('+rg.join('; ')+')':X.regel)+'</div>':'<p class="tdw-none">'+esc(T.none)+'</p>'}
  var fee=feeStr(),self=S.mode==='self',L=CHT();
  return'<p class="tdw-count">'+esc(n===1?T.fit1:t('fit',n))+'</p>'+kleinHtml()+'<div class="tdw-choice">'+
    '<div class="tdw-ch'+(self?'':' tdw-on')+'"><button type="button" class="tdw-chh" data-mode="nopref" aria-pressed="'+!self+'"><strong>'+esc(T.nopref)+'</strong><span>'+esc(L.noprefTxt)+'</span></button>'+
      '<button type="button" class="tdw-btn" id="tdw-nopref">'+esc(L.go)+'</button></div>'+
    '<div class="tdw-ch'+(self?' tdw-on':'')+'"><button type="button" class="tdw-chh" data-mode="self" aria-pressed="'+self+'"><strong>'+esc(L.self)+'</strong><span>'+esc(fee?L.selfTxt.replace('{p}',fee):L.selfTxt0)+'</span></button></div></div>'}
// hoeveel vrije plekken we weglaten omdat ze te klein zijn
function kleinHtml(){var k=tent()?(S.results.accommodaties||[]).filter(accFits).reduce(function(s,a){return s+(a.te_klein||[]).length},0):0;
  return k?'<p class="tdw-muted tdw-klein">'+esc(gf(mw(k===1?X.kleinWeg1:X.kleinWeg),{n:k,t:tentTekst()}))+'</p>':''}
// geen plek, en bij minstens één type komt dat door de tentmaat (niet alleen doordat alles vol is of door een andere regel)
function tentTeGroot(){if(!tent())return false;var l=(S.results.accommodaties||[]).filter(accFits),k=false;
  var ander=l.some(function(a){return(a.meldingen||[]).some(function(m){if(m.code==='tent_geen_plek'){k=true;return false}return m.code!=='vol'})});return k&&!ander}
/* Tent (Daniël 14-12-2026): één stap, drie keuzes. Tentplek en kampeerplek: wij kiezen de plek; zelf kiezen gaat via de kaart, met de toeslag
   voorkeursplek uit /zoek. Een type zonder passende plek is uitgeschakeld, met de reden erbij. Eén knop per kaart; de hele kaart is aanklikbaar. */
var TYPE_ORDE=['tentplek','kampeerplek'];
function redenDicht(a){var ml=(a.meldingen||[]).filter(function(m){return m.code!=='vol'}),s=(meldTeksten(ml)||[])[0];return s||((a.fouten||[]).indexOf('vol')>=0?X.vol:X.nietOnline)}
function keuzeKaart(o){return'<div class="tdw-ch tdw-kk'+(o.aan?' tdw-on':'')+(o.uit?' tdw-dicht':'')+'"><h4 id="'+o.id+'-h">'+esc(o.kop)+'</h4><p>'+esc(o.tekst)+'</p>'+(o.extra||'')+
  '<div class="tdw-kk-voet">'+(o.prijs||'')+(o.uit?'<p class="tdw-kk-reden" id="'+o.id+'-r">'+esc(o.uit)+'</p>':'')+
  '<button type="button" class="tdw-btn" id="'+o.id+'" '+o.data+(o.uit?' disabled aria-describedby="'+o.id+'-r"':' aria-describedby="'+o.id+'-h"')+'>'+esc(o.knop)+'</button></div></div>'}
function tentKeuze(){
  var l=(S.results.accommodaties||[]).filter(accFits).sort(function(a,b){return TYPE_ORDE.indexOf(a.type)-TYPE_ORDE.indexOf(b.type)}),fee=feeStr(),L=CHT(),nn=nightsBetween(S.arrival,S.departure),n=fitCount();
  return'<p class="tdw-count" role="status">'+esc(n===1?T.fit1:t('fit',n))+'</p>'+kleinHtml()+
    '<h3 class="tdw-kk-kop">'+esc(X.keuzeH)+'</h3><div class="tdw-choice tdw-drie">'+l.map(function(a){var ok=a.ok&&a.plekken.some(function(p){return fitsPlek(p.id)});
      return keuzeKaart({id:'tdw-kies-'+a.type,kop:typeNaam(a),tekst:X.wijKiezen,extra:'<ul>'+(X['uitleg_'+a.type]||[]).map(function(x){return'<li>'+esc(x)+'</li>'}).join('')+'</ul>',
        prijs:ok?'<p class="tdw-kk-prijs"><strong>'+esc(eur(a.totaal))+'</strong> <span>'+esc(gf(X.voorVerblijf,{n:nn===1?T.night:t('nights',nn)}))+'</span></p>':'',uit:ok?'':redenDicht(a),data:'data-type="'+a.id+'"',knop:X['kies_'+a.type]||X.kies})}).join('')+
    keuzeKaart({id:'tdw-kies-zelf',aan:S.mode==='self',kop:X.zelfH,tekst:X.zelfTxt,extra:'<p>'+esc(fee?L.selfTxt.replace('{p}',fee):L.selfTxt0)+'</p>',data:'data-mode="self"',knop:X.zelfKnop})+'</div>'}
// andere kampeermiddelen dan een tent: alleen kampeerplek
function typeHtml(){
  return S.placeId||S.equip==='tent'?'':'<p class="tdw-note">'+esc(X.alleenKampeer)+'</p>'}
function plekBlok(){
  var h='<h3>'+esc(X.plekH)+'</h3>';
  if(S.placeId){var p=S.pk&&S.pk[String(S.placeId)];h+='<div class="tdw-place tdw-on" style="cursor:default"><span><strong>'+esc(gf(X.plekNr,{n:S.placeNr||(p&&p.nr)||''}))+'</strong> · '+esc(typeNaam(S.acc))+'</span>'+
    (p?fireHtml(p.tags,'tdw-chip'):'')+'<span class="tdw-muted">'+esc(feeStr()?T.prefPlus.replace('{p}',feeStr()):'')+'</span></div>'}
  else h+='<p class="tdw-muted" style="margin:0">'+(S.equip==='tent'?'<strong>'+esc(typeNaam(S.acc))+'</strong> · ':'')+esc(X.plekVrij)+'</p>';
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
// verplicht: * achter het label (aria-required voor schermlezers); optioneel: "(optioneel)", behalve als het label al iets tussen haakjes heeft
function veld(k,lab,type,ac,req,extra){var v=S.values[k]==null?'':S.values[k],f=req?toonFout2(k):'',
  a=(req?' required aria-required="true" aria-describedby="tdw-v-'+k+'-f"':'')+(f?' aria-invalid="true"':'');
  return'<div class="tdw-veld'+(type==='textarea'?' tdw-full':'')+'"'+(f?' data-fout="1"':'')+'><label for="tdw-v-'+k+'">'+esc(lab)+(req?ster():/\(/.test(lab)?'':' <span class="tdw-optl">('+esc(X.opt)+')</span>')+'</label>'+
    (type==='textarea'?'<textarea id="tdw-v-'+k+'" rows="3" data-v="'+k+'">'+esc(v)+'</textarea>':
     type==='country'?'<select id="tdw-v-'+k+'" data-v="'+k+'" autocomplete="country"'+a+'>'+countryOptions(v)+'</select>':
     '<input id="tdw-v-'+k+'" type="'+type+'" data-v="'+k+'" value="'+esc(v)+'"'+(ac?' autocomplete="'+ac+'"':'')+a+(extra||'')+'>')+
    (req?'<div class="tdw-melding" id="tdw-v-'+k+'-f"'+(f?'':' hidden')+'>'+esc(f)+'</div>':'')+'</div>'}
/* ---------- verplichte velden stap 2: alle fouten tegelijk, in de volgorde van het formulier (de server controleert naam, e-mail, land en adres ook) ---------- */
var EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function fouten2(){var v=S.values,t=function(k){return String(v[k]||'').trim()},f={};
  if(!t('voornaam'))f.voornaam=X.fVoornaam;if(!t('achternaam'))f.achternaam=X.fAchternaam;
  if(!t('email'))f.email=X.fEmail;else if(!EMAIL_RE.test(t('email')))f.email=X.fEmailFout;
  if(!t('telefoon'))f.telefoon=X.fTel;else if(t('telefoon').replace(/\D/g,'').length<6)f.telefoon=X.fTelKort;
  if(!v.land)f.land=X.fLand;if(!t('postcode'))f.postcode=X.fPc;
  if(S.opBedrijf&&!t('huisnummer'))f.huisnummer=X.fHuisnr;if(S.opBedrijf&&!t('adres'))f.adres=X.fStraat;
  if(!t('gemeente'))f.gemeente=X.fPlaats;if(S.opBedrijf&&!t('bedrijf'))f.bedrijf=X.fBedrijfNaam;
  if(!S.agree)f.agree=X.fAgree;if(!S.agreeP)f.agreeP=X.fAgreeP;return f}
function toonFout2(k){return(S.toon2||S.raak2[k])?fouten2()[k]||'':''}
function id2(k){return k==='agree'?'tdw-agree':k==='agreeP'?'tdw-agreep':'tdw-v-'+k}
function lab2(k){return{voornaam:X.voornaam,achternaam:X.achternaam,email:X.email,telefoon:X.tel,land:X.land,postcode:X.postcode,huisnummer:X.huisnr,adres:X.straat,gemeente:X.plaats,bedrijf:X.bedrijf,agree:X.agreeK,agreeP:X.agreePK}[k]||k}
// teller vlak boven de knop: wat nog ontbreekt, met links naar het veld; rood zodra de gast op de knop klikte
function tellerHtml(){var ks=Object.keys(fouten2());if(!ks.length)return'';
  return'<div class="tdw-teller'+(S.toon2?' tdw-teller-fout':'')+'"><strong>'+esc(ks.length===1?X.mist1:X.mistN.replace('{n}',ks.length))+'</strong><ul>'+
    ks.map(function(k){return'<li><a href="#'+id2(k)+'" data-ga2="'+k+'">'+esc(lab2(k))+'</a></li>'}).join('')+'</ul></div>'}
// één veld (of alle) bijwerken zonder opnieuw te tekenen (de cursor blijft staan)
function pasToe2(k){var f=fouten2(),ks=k?[k]:Object.keys(S.values).concat(['agree','agreeP']);
  ks.forEach(function(x){var m=root.querySelector('#'+id2(x)+'-f');if(!m)return;var s=(S.toon2||S.raak2[x])&&f[x]?f[x]:'';
    m.textContent=s;m.hidden=!s;var w=m.previousElementSibling&&m.previousElementSibling.classList.contains('tdw-terms')?m.previousElementSibling:m.closest('.tdw-veld');
    if(w){if(s)w.setAttribute('data-fout','1');else w.removeAttribute('data-fout')}
    var el=root.querySelector('#'+id2(x));if(el){if(s)el.setAttribute('aria-invalid','true');else el.removeAttribute('aria-invalid')}});
  var tw=root.querySelector('#tdw-teller-w');if(tw)tw.innerHTML=tellerHtml()}
function naarFout2(k){var e=root.querySelector('#'+id2(k));if(!e)return;try{e.scrollIntoView({block:'center'})}catch(x){}e.focus({preventScroll:true})}
/* ---------- adres: na postcode (+ huisnummer) de straat/plaats opzoeken (zelfde diensten en regels als de oude camping.care-widget):
   NL straat + plaats via PDOK (postcode + huisnummer), FR de gemeente via geo.api.gouv.fr, andere landen de plaats via zippopotam.us.
   Alleen aanvullen als het veld leeg is of nog de vorige automatische waarde bevat; geen antwoord = stil niets doen. ---------- */
var ZIPPO={BE:1,DE:1,LU:1,AT:1,CH:1,DK:1,ES:1,PT:1,IT:1,PL:1,CZ:1,SK:1,HU:1,SI:1,HR:1,FI:1,SE:1,NO:1,GB:1,US:1,CA:1,AU:1,NZ:1};
function setVal(k,v){if(!v)return;var cur=String(S.values[k]==null?'':S.values[k]).trim();if(cur&&S.autoAddr[k]!==cur)return;
  S.values[k]=v;S.autoAddr[k]=v;var el=root.querySelector('#tdw-v-'+k);if(el)el.value=v}
function lookupAddr(){clearTimeout(S.addrTimer);S.addrTimer=setTimeout(function(){
  var c=S.values.land,z=String(S.values.postcode||'').replace(/\s+/g,'').toUpperCase(),nr=String(S.values.huisnummer||'').trim().match(/^\d+/),key=c+'|'+z+'|'+(nr?nr[0]:'');
  if(!c||z.length<4||key===S.addrKey||typeof fetch!=='function')return;S.addrKey=key;
  // een laat antwoord voor een oudere postcode/land vult niets meer in
  var j=function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){if(S.addrKey!==key)throw 0;return d})};
  if(c==='NL'){if(!/^\d{4}[A-Z]{2}$/.test(z))return;
    var q='postcode:'+z+(nr?' and huisnummer:'+nr[0]:'');
    j('https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?rows=1&fl=straatnaam,woonplaatsnaam&fq=type:'+(nr?'adres':'postcode')+'&q='+encodeURIComponent(q)).then(function(d){var x=d&&d.response&&d.response.docs&&d.response.docs[0];if(x){setVal('adres',x.straatnaam);setVal('gemeente',x.woonplaatsnaam)}}).catch(function(){})}
  else if(c==='FR'){if(!/^\d{5}$/.test(z))return;
    j('https://geo.api.gouv.fr/communes?fields=nom&codePostal='+z).then(function(d){if(d&&d[0])setVal('gemeente',d[0].nom)}).catch(function(){})}
  else if(ZIPPO[c]){j('https://api.zippopotam.us/'+c.toLowerCase()+'/'+encodeURIComponent(c==='GB'?z.slice(0,-3)||z:z)).then(function(d){var p=d&&d.places&&d.places[0];if(p)setVal('gemeente',p['place name'])}).catch(function(){})}
},450)}
// bedrijf aangevinkt en ingevuld: straat en huisnummer ook verplicht (factuur)
function bedrijfVol(){return S.opBedrijf&&!!String(S.values.bedrijf||'').trim()}
// wat ontbreekt er aan het adres? '' = in orde (de server controleert hetzelfde)
function adresNodig(){var v=S.values,t=function(k){return String(v[k]||'').trim()};
  if(!t('postcode'))return X.fPc;if(!t('gemeente'))return X.fPlaats;if(bedrijfVol()&&(!t('adres')||!t('huisnummer')))return X.fBedrijf;return''}
function formHtml(){
  var h='<h3>'+esc(T.details)+'</h3>';if(S.mijn&&S.mijnOk)h+='<p class="tdw-note">'+esc(X.mijn)+'</p>';
  h+='<p class="tdw-legende">'+esc(X.legende).replace('*','<span class="tdw-ster">*</span>')+'</p>';
  var bv=S.opBedrijf;
  // volgorde (19-12-2026): naam, e-mail, telefoon, dan het adres (land, postcode, huisnummer, straat, plaats zoals in de oude widget)
  h+='<div class="tdw-form">'+veld('voornaam',X.voornaam,'text','given-name',1)+veld('achternaam',X.achternaam,'text','family-name',1)+
    veld('email',X.email,'email','email',1,S.mijnOk?' readonly':'')+veld('telefoon',X.tel,'tel','tel',1)+
    veld('land',X.land,'country','',1)+veld('postcode',X.postcode,'text','postal-code',1,' maxlength="12"')+
    veld('huisnummer',X.huisnr,'text','',bv,' maxlength="12"')+veld('adres',X.straat,'text','address-line1',bv,' maxlength="200"')+veld('gemeente',X.plaats,'text','address-level2',1,' maxlength="80"')+
    veld('kenteken',X.kenteken,'text','off',0)+
    '<div class="tdw-full tdw-terms" style="margin-top:2px"><input type="checkbox" id="tdw-opbedrijf"'+(bv?' checked':'')+' aria-controls="tdw-bedrijfvelden"><label for="tdw-opbedrijf">'+esc(X.opBedrijf)+'</label></div>'+
    (bv?'<div class="tdw-full tdw-form" id="tdw-bedrijfvelden">'+veld('bedrijf',X.bedrijf,'text','organization',1,' maxlength="120"')+veld('btw_nummer',X.btw,'text','off',0,' maxlength="30"')+'</div>':'')+
    veld('opmerking',X.opm,'textarea','',0)+hoeHtml()+'</div>';
  h+='<div class="tdw-form" style="margin-top:12px;align-items:end">'+veld('vouchercode',X.vcode,'text','off',0,' placeholder="TDW-XXXX-XXXX"')+
    '<div><button type="button" class="tdw-btn" id="tdw-vcheck" style="background:#fff;color:#22693b;border:1.5px solid #22693b">'+esc(X.vcheck)+'</button></div></div>'+
    (S.voucherMsg?'<p class="tdw-muted" role="status" style="margin:6px 0 0">'+esc(S.voucherMsg)+'</p>':'');
  // honeypot voor bots (onzichtbaar, niet in de tabvolgorde)
  h+='<input class="tdw-sr" id="tdw-website" tabindex="-1" autocomplete="off" aria-hidden="true" value="">';
  return h}
// "Hoe heb je ons gevonden?": keuzelijst, bij "anders" een vrij veld van max. 100 tekens
function hoeHtml(){var v=S.values.hoe||'';
  return'<div class="tdw-full"><label for="tdw-hoe">'+esc(X.hoe)+'</label><select id="tdw-hoe"><option value="">'+esc(X.hoeKies)+'</option>'+
    HOE_KEUZES.map(function(k){return'<option value="'+k+'"'+(v===k?' selected':'')+'>'+esc(X.hoeOpt[k])+'</option>'}).join('')+'</select></div>'+
    (v==='anders'?veld('hoe_tekst',X.hoeAnders,'text','off',0,' maxlength="100"').replace(/^<div class="tdw-veld"/,'<div class="tdw-veld tdw-full"'):'')}
function rowsHtml(){var p=S.price;if(S.priceBusy&&!p)return'<p class="tdw-muted">'+esc(T.load)+'</p>';if(!p)return'';
  if(!p.ok){var pm=meldTeksten(p.meldingen);return'<div class="tdw-err">'+(pm&&pm.length?pm.map(esc).join('<br>'):esc(lang==='nl'?(p.fouten||[]).join('; '):X.nietOnline))+'</div>'}
  var h=(p.regels||[]).filter(function(r){return Number(r.totaal)}).map(function(r){return'<div class="tdw-row"><span>'+esc((r.namen&&r.namen[lang])||r.omschrijving)+(Number(r.aantal)>1?' × '+esc(r.aantal):'')+'</span><span>'+esc(eur(r.totaal))+'</span></div>'}).join('');
  h+='<div class="tdw-row tdw-total"><span>'+esc(T.total)+'</span><span>'+esc(eur(p.totaal))+'</span></div>';
  var a=p.aanbetaling||{};if(direct())return h;
  if(a.nu!=null&&a.later>0)h+='<p class="tdw-muted" style="margin:8px 0 0">'+esc(gf(X.aanbet,{p:eur(a.nu)}))+' '+esc(gf(X.later,{p:eur(a.later)}))+'</p>';
  return h}
function direct(){return!!(S.results&&S.results.boekmodus==='direct')}
function pvHtml(){var a='<a href="'+esc(sitePath('/privacy'))+'" target="_blank" rel="noopener">'+esc(X.privacy)+'<span class="tdw-sr"> '+esc(T.newWin)+'</span></a>';
  return vinkje('agreeP','tdw-agreep',S.agreeP,esc(X.pv).replace('{privacy}',a))}
// vinkje met * en een melding eronder (verplicht)
function vinkje(k,id,aan,labelHtml){var f=toonFout2(k);
  return'<div class="tdw-terms"'+(f?' data-fout="1"':'')+'><input type="checkbox" id="'+id+'" required aria-required="true" aria-describedby="'+id+'-f"'+(f?' aria-invalid="true"':'')+(aan?' checked':'')+'><label for="'+id+'">'+labelHtml+ster()+'</label></div>'+
    '<div class="tdw-melding tdw-melding-vink" id="'+id+'-f"'+(f?'':' hidden')+'>'+esc(f)+'</div>'}
function kanBoeken(){return S.agree&&S.agreeP&&!!S.acc&&!!(S.price&&S.price.ok)}
// mag de knop iets doen? (plek en prijs bekend; de velden controleert submit() en toont dan de meldingen)
function kanVersturen(){return!!S.acc&&!!(S.price&&S.price.ok)}
function render(){
  var h='<h2>'+esc(T.title)+'</h2>';
  if(S.view==='done'){var d=S.done;h+='<div class="tdw-nat" role="status" style="font-size:1rem"><p><strong>'+esc(gf(X.klaarH,{n:d.nummer}))+'</strong></p><p style="margin-top:6px">'+esc(X.klaarT)+'</p>'+dinerKlaar(d.diner)+
    (d.bekijk_url?'<p style="margin-top:10px"><a class="tdw-btn" style="display:inline-block;text-decoration:none" href="'+esc(d.bekijk_url)+'">'+esc(X.bekijk)+'</a></p>':'')+'</div>';root.innerHTML=h;syncMap();reservelijst(false);return}
  if(S.view==='search'){
    if(S.wantPlace&&S.wantNum)h+='<p class="tdw-note">'+esc(T.wantNote.replace('{n}',S.wantNum))+'</p>';
    if(S.mijn&&S.mijnOk)h+='<p class="tdw-note">'+esc(X.mijn)+'</p>';
    h+='<p class="tdw-legende">'+esc(X.legende).replace('*','<span class="tdw-ster">*</span>')+'</p>'+searchBar();
    if(T.info.power)h+='<p class="tdw-power"><span aria-hidden="true">⚡</span> '+esc(T.info.power.line)+' <button type="button" class="tdw-link" data-info="power">'+esc(T.info.power.link)+'</button></p>';
    h+='<div id="tdw-uit">';
    if(S.error)h+='<div class="tdw-err"'+(metMaat()?' role="alert"':'')+' style="margin-top:14px">'+esc(S.error)+'</div>';
    if(S.busy)h+='<p class="tdw-muted" style="margin-top:14px">'+esc(T.load)+'</p>';
    if(S.results)h+=choiceHtml();
    h+='</div>';
  }else{
    var nn=nightsBetween(S.arrival,S.departure);
    h+='<p><button class="tdw-link" id="tdw-back">'+esc(CHT().back)+'</button></p>';
    if(S.error)h+='<div class="tdw-err">'+esc(S.error)+'</div>';
    h+='<div class="tdw-grid"><div>'+typeHtml()+(S.acc?plekBlok():'')+extrasHtml()+(S.adults>=NAT_MIN?natHtml():'')+dinerBlok()+formHtml()+'</div>';
    h+='<aside class="tdw-sum"><strong>'+esc(T.sum)+'</strong><div class="tdw-muted" style="margin:4px 0 10px">'+(S.acc?esc(typeNaam(S.acc))+(S.placeId?' · '+esc(gf(X.plekNr,{n:S.placeNr})):'')+'<br>':'')+
      esc(datum(S.arrival))+' → '+esc(datum(S.departure))+' · '+esc(nn===1?T.night:t('nights',nn))+'<br>'+esc(gf(X.pers,{a:S.adults,k:S.children}))+' · '+esc(eName(S.equip))+(lenVeld()&&guestLen()?' · '+esc(num(guestLen()))+' m':tent()?' · '+esc(tentTekst()):'')+'</div>';
    h+=S.acc?rowsHtml():'<p class="tdw-hint" role="status">'+esc(X.fType)+'</p>';
    h+=termsHtml()+pvHtml()+
      '<div id="tdw-teller-w">'+tellerHtml()+'</div>'+
      // knop altijd klikbaar (keuze Daniël 19-12-2026): ontbreekt er iets, dan springt hij naar het eerste veld met een melding
      '<button type="button" class="tdw-btn" id="tdw-book" style="width:100%;margin-top:12px" aria-describedby="tdw-agree-hint">'+esc(direct()?X.bookDirect:X.book)+'</button>'+
      '<p class="tdw-muted" id="tdw-agree-hint" aria-live="polite" style="margin:6px 0 0">'+esc(hint())+'</p>'+
      '<p class="tdw-muted" style="margin:8px 0 0">'+esc(direct()?X.noteD:X.noteA)+'</p></aside></div>';
  }
  if(S.info)h+=infoHtml();
  var fo=tentFocus();
  root.innerHTML=h;root.classList.toggle('tdw-busy',!!S.busy&&S.view!=='search');
  var slot=root.querySelector('#tdw-dates-slot');if(slot&&S.picker)slot.appendChild(S.picker);
  if(fo)fo();
  syncMap();reservelijst(S.view==='search')}
// reservelijst (concept 15-12-2026): los blok onder het boekvenster (eigen/reservelijst-blok.js). Het blok vraagt zelf aan Het grote boek of de lijst aan staat:
// staat ze uit (standaard), dan is er niets te zien. geen=true: de zoekopdracht gaf geen passende plek, dan klapt het formulier open met wat de gast al koos.
// besluit Daniël 15-12-2026: het blok verschijnt alleen als de zoekopdracht geen passende plek vond (vol), nooit op voorhand.
function reservelijst(tonen){if(!window.TdwReservelijst)return;var m=tent(),geen=!!(tonen&&S.results&&!S.busy&&!fitCount()&&!root.querySelector('.tdw-err'));
  TdwReservelijst.bij(root,{taal:lang,api:BOEK_API,tonen:geen,geen:geen,
    aankomst:S.arrival,vertrek:S.departure,volwassenen:S.adults,kinderen:S.children,kampeermiddel:MIDDEL[S.equip]||S.equip,
    lengte:NEEDS_LEN[S.equip]?guestLen()||null:null,tent_lengte:m?m.l:null,tent_breedte:m?m.b:null,privacy:sitePath('/privacy')})}
// het zoeken start vanzelf na het typen: daarna staat de cursor weer in hetzelfde maatveld
function tentFocus(){var a=document.activeElement,id=a&&a.id;if(!/^tdw-t[lb]$/.test(id||'')||!root.contains(a))return null;var p=a.selectionStart;
  return function(){var e=root.querySelector('#'+id);if(e){e.focus({preventScroll:true});try{e.setSelectionRange(p,p)}catch(x){}}}}
// tentmaat gewijzigd: oude keuzes weg en de hint bijwerken zonder de pagina opnieuw te tekenen (anders valt de cursor weg)
function tentBij(){S.searchKey='';S.busy=false; // een antwoord dat nog onderweg is, hoort bij de vorige maat
  var u=root.querySelector('#tdw-uit');if(u)u.innerHTML='';pasToe1();
  [['#tdw-tl',S.tl],['#tdw-tb',S.tb]].forEach(function(x){var e=root.querySelector(x[0]);if(e){if(String(x[1]).trim()&&!maatGetal(x[1]))e.setAttribute('aria-invalid','true');else e.removeAttribute('aria-invalid')}});syncMap()}
// onder de knop alleen nog wat geen vak is (plektype); de vakken staan in de teller erboven
function hint(){if(!S.acc)return X.fType;return''}
function updateAgree(){var h=root.querySelector('#tdw-agree-hint');if(h)h.textContent=hint();pasToe2('agree');pasToe2('agreeP')}
function termsHtml(){var nw='<span class="tdw-sr"> '+esc(T.newWin)+'</span>';
  var a1='<a href="'+esc(sitePath(TERMS_PATH))+'" target="_blank" rel="noopener">'+esc(T.terms)+nw+'</a>',a2='<a href="'+esc(sitePath(RULES_PATH))+'" target="_blank" rel="noopener">'+esc(T.rules)+nw+'</a>';
  return vinkje('agree','tdw-agree',S.agree,esc(T.agree).replace('{terms}',a1).replace('{rules}',a2))}
function infoHtml(){var k=S.info,it=T.info[k],c=OPT_INFO[k]||{};if(!it)return'';
  return'<div class="tdw-lb" id="tdw-modal"><div class="tdw-mcard" role="dialog" aria-modal="true"><button class="tdw-mx" data-info-close="1" aria-label="'+esc(T.close)+'">×</button>'+
    '<h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p>'+(c.list?'<ul>'+c.list.map(function(x){return'<li>'+esc(x.replace('(alle herkomsten)',T.allOrigins))+'</li>'}).join('')+'</ul>':'')+
    (it.after?'<p>'+esc(it.after)+'</p>':'')+
    (it.faq?'<p><a class="tdw-faqlink" href="'+esc(sitePath('/faq#'+(it.faqId||'')))+'" target="_blank" rel="noopener">'+esc(it.faq)+'<span class="tdw-sr"> '+esc(T.newWin||'')+'</span></a></p>':'')+
    (c.img?'<img src="'+esc(c.img)+'" alt="'+esc(it.title)+'">':'')+'</div></div>'}

/* ---------- versturen ---------- */
function submit(){
  if(S.busy)return;
  if(!kanVersturen()){updateAgree();var hh=root.querySelector('#tdw-agree-hint');if(hh&&hh.textContent)hh.scrollIntoView({block:'center'});return}
  // alle ontbrekende of foute vakken tegelijk tonen, de teller wordt rood en de cursor gaat naar het eerste
  var fk=Object.keys(fouten2());if(fk.length){S.toon2=true;S.error='';render();naarFout2(fk[0]);return}
  if(dinerStop())return;
  var v=S.values;
  var hp=root.querySelector('#tdw-website'),tr=function(k){return String(v[k]||'').trim()};
  var body=Object.assign(vraag(),{accommodatie_id:S.acc.id,plek_id:S.placeId,voorkeursplek:!!S.placeId,plek_keuze:S.placeId?'voorkeursplek':'willekeurig',
    voornaam:String(v.voornaam).trim(),achternaam:String(v.achternaam).trim(),email:String(v.email).trim(),telefoon:String(v.telefoon).trim(),land:v.land,
    postcode:tr('postcode'),huisnummer:tr('huisnummer'),adres:tr('adres'),gemeente:tr('gemeente'),
    op_bedrijf:!!S.opBedrijf,bedrijf:S.opBedrijf?tr('bedrijf'):'',btw_nummer:S.opBedrijf?tr('btw_nummer'):'',
    kampeermiddel:MIDDEL[S.equip],lengte:NEEDS_LEN[S.equip]&&guestLen()?guestLen():null,kenteken:String(v.kenteken).trim(),opmerking:String(v.opmerking).trim(),
    vouchercode:String(v.vouchercode).trim()||undefined,
    hoe_gevonden:v.hoe||undefined,hoe_tekst:v.hoe==='anders'?String(v.hoe_tekst||'').trim().slice(0,100)||undefined:undefined,herkomst:herkomst(),akkoord_voorwaarden:!!S.agree,akkoord_privacy:!!S.agreeP,website:hp?hp.value:'',diner:dinerKeuze()});
  S.error='';S.busy=true;render();
  post('/reserveer',body).then(function(j){S.busy=false;
    if(!j||j.ok===false)throw new Error(foutTekst(j||{},400));
    try{if(window.tdwMeet)window.tdwMeet('booking-request',{type:S.equip,land:v.land,bedrag:S.price&&S.price.totaal})}catch(e){}
    if(j.checkout_url){location.href=j.checkout_url;return}
    S.view='done';S.done={nummer:j.nummer,bekijk_url:j.bekijk_url,diner:j.diner||null};render();try{root.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}})
  .catch(function(e){S.busy=false;S.error=e.message||T.err;
    if(e.status===409){S.placeId=null;S.placeNr='';loadPrice()}
    render();var el=root.querySelector('.tdw-err');if(el)el.scrollIntoView({block:'center'})})}
function checkVoucher(){var c=String(S.values.vouchercode||'').trim();if(!c)return;
  post('/voucher',{code:c}).then(function(j){S.voucherMsg=gf(X.vok,{b:eur(j.saldo),d:j.geldig_tot||''});render()}).catch(function(e){S.voucherMsg=e&&e.message&&e.message!==T.err?e.message:X.vfout;render()})}

/* ---------- kaart ---------- */
function mapEl(){return document.getElementById('tdw-map')}
function syncMap(){var m=mapEl();if(m)m.hidden=S.view!=='search'||!!(S.jumping&&!S.error);if(window.tdwMap)window.tdwMap.set(window.tdwState())}
window.TDW_EIGEN=true;
window.tdwState=function(){return{arrival:S.arrival,departure:S.departure,equip:S.equip,len:S.equip==='caravan'?String(guestLen()||''):S.len,adults:S.adults==null?0:S.adults,children:S.children==null?0:S.children,tent:tent(),tentTxt:tentTekst(),weg:teKlein(),fee:feeStr(),pref:S.results?!!feeAmt():null,maxPers:{}}};
// beschikbaarheid voor de kaart: vrije plekken per accommodatie uit /boek/api/zoek ({acc:{plek_id:1}}).
// Zonder gekozen aantallen vraagt de kaart met 1 volwassene (de vrije plekken hangen niet af van het aantal personen).
window.tdwAvail=function(a,d){
  var z=S.results&&S.results.aankomst===a&&S.results.vertrek===d?Promise.resolve(S.results):post('/zoek',{aankomst:a,vertrek:d,volwassenen:S.adults||1,kinderen:S.children||0,hond:0,bijzettentje:false,taal:lang});
  return z.then(function(r){var o={};(r.accommodaties||[]).forEach(function(x){o[x.id]={};(x.plekken||[]).concat(x.te_klein||[]).forEach(function(p){o[x.id][p.id]=1})});return o})};
window.tdwOnPick=function(){if(S.mode!=='self'&&S.view==='search'){S.mode='self';render()}};
window.tdwOpenDates=function(){var sl=root.querySelector('#tdw-dates-slot')||root.querySelector('#tdw-arr');if(!sl)return;sl.scrollIntoView({block:'center'});
  var f=S.picker&&S.picker.shadowRoot&&S.picker.shadowRoot.querySelector('.field');if(f)f.click();else if(sl.focus)sl.focus()};
// plek gekozen op de kaart: meteen naar de volgende stap, met die plek (de plek bepaalt het type)
window.tdwBookPlace=function(id,nr){if(S.view!=='search')return;S.mode='self';id=String(id);
  // stap 1 nog niet volledig: alle ontbrekende vakken tonen en naar het eerste springen
  if(!ready()&&!S.busy){S.wantPlace=id;S.wantNum=String(nr||'');S.toon1=true;render();var f1=Object.keys(fouten1());if(f1.length)naarFout1(f1[0]);else root.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(S.busy||!S.results){S.wantPlace=id;S.wantNum=String(nr||'');S.jumping=true;render();if(!S.busy)doSearch();return}
  var hit=(S.results.accommodaties||[]).filter(function(a){return a.ok&&accFits(a)&&a.plekken.some(function(p){return String(p.id)===id})})[0];
  if(hit&&fitsPlek(id)){S.wantPlace=null;S.wantNum='';goCheckout(hit,Number(id),String(nr||''));return}
  var kl=tent()&&(teKlein()||[]).indexOf(id)>=0;
  S.error=kl?meldTekst({code:'tent_plek_te_klein',plek:nr||''}):T.placeNA.replace('{n}',nr||'');render();root.scrollIntoView({behavior:'smooth',block:'start'})};

/* ---------- gebeurtenissen ---------- */
function opnieuw(){S.results=null;S.error='';S.acc=null;S.placeId=null;S.price=null}
root.addEventListener('change',function(e){var el=e.target;
  if(/^tdw-(volw|kind|arr|dep|equip)$/.test(el.id))raakTot1({'tdw-volw':'volw','tdw-kind':'kind','tdw-arr':'kind','tdw-dep':'data','tdw-equip':'equip'}[el.id]);
  if(el.id==='tdw-volw'){S.adults=el.value===''?null:Number(el.value);calStraks();opnieuw();autoSearch();focusNa('#tdw-volw')}
  else if(el.id==='tdw-kind'){S.children=el.value===''?null:Number(el.value);calStraks();opnieuw();autoSearch();focusNa('#tdw-kind')}
  else if(el.id==='tdw-arr'){S.arrival=el.value;if(S.departure&&S.departure<=S.arrival)S.departure='';opnieuw();render()}
  else if(el.id==='tdw-dep'){S.departure=el.value;opnieuw();autoSearch()}
  else if(el.id==='tdw-equip'){S.equip=el.value;calStraks();if(!NEEDS_LEN[S.equip])S.len='';S.tl=S.tb='';opnieuw();render();autoSearch();focusNa('#tdw-equip')}
  else if(el.id==='tdw-dogs'){S.dogs=Number(el.value)||0;loadPrice()}
  else if(el.id==='tdw-xtent'){S.xtent=Number(el.value)||0;loadPrice()}
  else if(el.dataset&&el.dataset.x){S.opties[el.dataset.x]=Number(el.value)||0;loadPrice()}
  else if(el.id==='tdw-agree'){S.agree=!!el.checked;updateAgree()}
  else if(el.id==='tdw-agreep'){S.agreeP=!!el.checked;updateAgree()}
  else if(el.id==='tdw-hoe'){var was=S.values.hoe;S.values.hoe=el.value;if((was==='anders')!==(el.value==='anders')){render();focusNa(el.value==='anders'?'#tdw-v-hoe_tekst':'#tdw-hoe')}}
  else if(el.id==='tdw-opbedrijf'){S.opBedrijf=!!el.checked;if(S.error&&S.error===X.fBedrijf)S.error='';render();var f=root.querySelector(S.opBedrijf?'#tdw-v-bedrijf':'#tdw-opbedrijf');if(f)f.focus({preventScroll:true})}
  else if(el.dataset&&el.dataset.v){S.values[el.dataset.v]=el.value;if(el.dataset.v==='land'){S.addrKey='';wisAuto();lookupAddr()}pasToe2(el.dataset.v)}});
// veld verlaten: wat al ingevuld is meteen nakijken (e-mail, telefoon); stap 1: maatvelden
root.addEventListener('focusout',function(e){var el=e.target;
  if(el.dataset&&el.dataset.v){var k=el.dataset.v;if(String(el.value||'').trim()){S.raak2[k]=true;pasToe2(k)}return}
  if(el.id==='tdw-len'){S.raak1.len=true;pasToe1()}else if(el.id==='tdw-tb'||(el.id==='tdw-tl'&&String(S.tb).trim())){S.raak1.tent=true;pasToe1()}});
// ander land: automatisch aangevulde straat/plaats van het vorige land weghalen (zelf getypte waarden blijven)
function wisAuto(){['adres','gemeente'].forEach(function(k){var a=S.autoAddr[k];if(a&&String(S.values[k]||'').trim()===a){S.values[k]='';var e=root.querySelector('#tdw-v-'+k);if(e)e.value=''}delete S.autoAddr[k]})}
function focusNa(sel){var x=root.querySelector(sel);if(x)x.focus()}
root.addEventListener('input',function(e){var el=e.target;
  if(el.id==='tdw-tl'||el.id==='tdw-tb'){S[el.id==='tdw-tl'?'tl':'tb']=el.value;opnieuw();tentBij();clearTimeout(S.autoTimer);clearTimeout(S.lenTimer);S.lenTimer=setTimeout(function(){if(tent()){calStraks();autoSearch()}},700)}
  else if(el.id==='tdw-len'){S.len=el.value;opnieuw();clearTimeout(S.lenTimer);S.lenTimer=setTimeout(function(){if(guestLen())autoSearch()},600)}
  else if(el.dataset&&el.dataset.v){var k=el.dataset.v;S.values[k]=el.value;if(k==='vouchercode')S.voucherMsg='';
    if(k==='adres'||k==='gemeente'){if(S.autoAddr[k]!==String(el.value).trim())delete S.autoAddr[k]}
    if(k==='postcode'||k==='huisnummer')lookupAddr();pasToe2(k)}});
root.addEventListener('click',function(e){var el=e.target;
  var g1=el.closest&&el.closest('[data-ga1]');if(g1){naarFout1(g1.dataset.ga1);return}
  var g2=el.closest&&el.closest('[data-ga2]');if(g2){e.preventDefault();naarFout2(g2.dataset.ga2);return}
  var md=el.closest&&el.closest('[data-mode]');if(md){S.mode=md.dataset.mode;render();if(S.mode==='self'){var m=mapEl();if(m){m.scrollIntoView({behavior:'smooth',block:'start'});if(S.equip==='tent'){m.tabIndex=-1;m.focus({preventScroll:true})}}}return}
  if(el.closest&&el.closest('#tdw-nopref')){S.mode='nopref';goCheckout(null,null);return}
  var ty=el.closest&&el.closest('[data-type]');if(ty&&!ty.disabled){var id=Number(ty.dataset.type),ac=(S.results&&S.results.accommodaties||[]).filter(function(a){return a.id===id})[0];if(ac){S.mode='nopref';goCheckout(ac)}return}
  if(el.dataset&&el.dataset.info){e.preventDefault();S.info=el.dataset.info;render();return}
  if((el.dataset&&el.dataset.infoClose)||el.id==='tdw-modal'){e.preventDefault();S.info=null;render();return}
  if(el.id==='tdw-vcheck'){checkVoucher();return}
  if(el.id==='tdw-back'){S.view='search';S.acc=null;S.placeId=null;S.placeNr='';S.price=null;S.agree=false;S.agreeP=false;S.error='';S.info=null;render();return}
  if(el.id==='tdw-book')submit()});
document.addEventListener('keydown',function(e){if(S.info&&e.key==='Escape'){S.info=null;render()}});

/* ---------- diner meereserveren (live sinds 16-12-2026; kader met kalender: concept 23-12-2026, vraag Daniël) ----------
   Alleen als de server het aanzet (/boek/api/diner geeft aan:true; DINER_BIJ_BOEKEN + koppeling met tdw-diner). Overslaan = niets aantikken.
   Avonden, uur, status en prijzen komen uit het dinersysteem. Het diner telt niet mee in het campingbedrag: afrekenen op de camping. Max. 8 personen per avond.
   Status: woorden (st), tekens en kleuren gelijk aan de restaurantreserveringen (tdw-diner public/widget.js: T.st, SYM, kalenderStijl 2). Wijzigt daar iets,
   pas het hier ook aan. Nooit aantallen tonen: de server geeft ze ook niet mee. Beschrijving (wat): zinnen van /etendrinken, zelfde 4 talen. */
var DN_SYM={vrij:'✓',bijna:'!',vol:'✕'};
var DN={
 nl:{h:'Mee-eten in onze gastropub?',opt:'optioneel',intro:'Driegangendiner family style om {u}, aan één lange tafel. Tik hieronder de avonden aan waarop je wilt mee-eten. Liever niet? Sla dit gerust over.',betaal:'Je betaalt het diner op de camping, niet nu.',
  kal:'Kies je avonden',st:{vrij:'vrij',bijna:'bijna vol',vol:'vol'},dicht:'geen diner',gekozen:'gekozen',
  geen:'Nog geen avond gekozen: je boekt zonder diner.',een:'1 avond gekozen: {d}.',meer:'{n} avonden gekozen: {d}.',allesvol:'Alle dineravonden tijdens je verblijf zijn vol.',
  vooraf:'De aantallen komen uit je boeking. Pas ze per avond aan waar nodig.',lft:{een:'Je boekt met 1 kind. Hoe oud is het?',meer:'Je boekt met {n} kinderen. Hoe oud zijn ze?',kind:'Kind {n}',kies:'Kies…',baby:'onder 3 jaar',k:'3 t/m 11 jaar',volw:'12 jaar',uit:'Bij het diner telt 12 jaar als volwassene. Kies je geen leeftijd, dan tellen we het kind niet mee.'},weg:'Weghalen',
  volw:'Volwassenen',kind:'Kinderen 3-11',baby:'Onder 3',dieet:'Dieetwensen of allergieën (in overleg, niet gegarandeerd)',prijs:'{v} per volwassene, {k} per kind van 3 t/m 11 jaar, onder 3 jaar gratis.',
  fNul:'Vul minstens 1 volwassene in, of haal deze avond weg.',fMax:'Online kan het tot 8 personen per avond. Mail ons op info@trodoway.be als jullie met meer zijn.',
  aankomst:'Dit is je aankomstdag: op vrijdag en zaterdag kun je niet inchecken tussen 18:00 en 20:00.',groot:'Met meer dan 8 personen? Mail ons op info@trodoway.be.',
  pub:'Meer over onze gastropub',wat:{h:'Wat eten we?',p:'Drie gangen, family style. Iedereen schuift aan dezelfde tafel aan: kampeerders uit alle hoeken, kinderen erbij. We koken met de mooiste lokale producten die we kunnen vinden.',
   g:[['Borrelplank','Vleeswaren en kazen uit de streek om mee te beginnen.'],['De BBQ','Biologisch vlees van Biofarm, een boerderij op nog geen 10 km hiervandaan, met salades, groenten en huisgemaakte dips.'],['Dessert','Een zoete afsluiter, en daarna nog even blijven hangen aan tafel.']],
   feest:'Op 31 december is er een feestelijk diner, op 1 en 2 januari een feestdagenmenu.',
   n:['Vegetarisch, glutenvrij of een allergie? Dat kan alleen in overleg en hangt af van het menu en de drukte. Laat het ons vooraf weten.','Kosteloos afmelden tot 12:00 op de dag zelf. Bij no-show rekenen we het diner aan.','Honden zijn welkom op de camping, maar niet binnen in de gastropub.']},
  ok:'Diner aangevraagd: {d}. Het is bevestigd zodra we je verblijf bevestigen.',mis:'Het diner op {d} lukte niet (vol). Je verblijf staat daar los van; mail ons gerust als je toch wilt mee-eten.'},
 fr:{h:'Dîner dans notre gastropub?',opt:'facultatif',intro:'Dîner en trois services à partager à {u}, autour d’une grande table. Touche ci-dessous les soirs où tu veux dîner avec nous. Pas envie? Passe simplement cette étape.',betaal:'Tu paies le dîner au camping, pas maintenant.',
  kal:'Choisis tes soirées',st:{vrij:'libre',bijna:'presque complet',vol:'complet'},dicht:'pas de dîner',gekozen:'choisi',
  geen:'Aucune soirée choisie: tu réserves sans dîner.',een:'1 soirée choisie: {d}.',meer:'{n} soirées choisies: {d}.',allesvol:'Toutes les soirées dîner pendant ton séjour sont complètes.',
  vooraf:'Les nombres viennent de ta réservation. Adapte-les par soirée si besoin.',lft:{een:'Tu réserves avec 1 enfant. Quel âge a-t-il?',meer:'Tu réserves avec {n} enfants. Quel âge ont-ils?',kind:'Enfant {n}',kies:'Choisir…',baby:'moins de 3 ans',k:'3 à 11 ans',volw:'12 ans',uit:'Pour le dîner, on compte comme adulte à 12 ans. Sans âge indiqué, nous ne comptons pas l’enfant.'},weg:'Retirer',
  volw:'Adultes',kind:'Enfants 3-11',baby:'Moins de 3',dieet:'Régime ou allergies (à convenir, sans garantie)',prijs:'{v} par adulte, {k} par enfant de 3 à 11 ans, gratuit en dessous de 3 ans.',
  fNul:'Indique au moins 1 adulte, ou retire cette soirée.',fMax:'En ligne, c’est possible jusqu’à 8 personnes par soirée. Écris-nous à info@trodoway.be si vous êtes plus nombreux.',
  aankomst:'C’est ton jour d’arrivée: le vendredi et le samedi, l’arrivée n’est pas possible entre 18h00 et 20h00.',groot:'Plus de 8 personnes? Écris-nous à info@trodoway.be.',
  pub:'Découvre notre gastropub',wat:{h:'Qu’est-ce qu’on mange?',p:'Trois services, à partager. Tout le monde s’installe à la même table: campeurs venus de partout, enfants compris. Nous cuisinons avec les meilleurs produits locaux que nous trouvons.',
   g:[['Planche apéro','Charcuteries et fromages de la région pour commencer.'],['Le barbecue','De la viande bio de Biofarm, une ferme à moins de 10 km d’ici, avec salades, légumes et sauces maison.'],['Dessert','Une touche sucrée pour finir, et on reste encore un peu à table.']],
   feest:'Le 31 décembre, c’est un dîner de fête; les 1er et 2 janvier, un menu de fête.',
   n:['Végétarien, sans gluten ou une allergie? C’est possible uniquement après accord, selon le menu et l’affluence. Préviens-nous à l’avance.','Annulation gratuite jusqu’à 12h le jour même. En cas d’absence, le dîner est facturé.','Les chiens sont les bienvenus au camping, mais pas à l’intérieur du gastropub.']},
  ok:'Dîner demandé: {d}. Il est confirmé dès que nous confirmons ton séjour.',mis:'Le dîner du {d} n’a pas pu être réservé (complet). Ton séjour n’en dépend pas; écris-nous si tu veux quand même dîner.'},
 en:{h:'Join us for dinner in our gastropub?',opt:'optional',intro:'Family-style three-course dinner at {u}, at one long table. Tap the evenings below when you’d like to join. Rather not? Just skip this.',betaal:'You pay for dinner at the campsite, not now.',
  kal:'Choose your evenings',st:{vrij:'available',bijna:'almost full',vol:'full'},dicht:'no dinner',gekozen:'chosen',
  geen:'No evening chosen yet: you’re booking without dinner.',een:'1 evening chosen: {d}.',meer:'{n} evenings chosen: {d}.',allesvol:'All dinner evenings during your stay are full.',
  vooraf:'The numbers come from your booking. Change them per evening if needed.',lft:{een:'You’re booking with 1 child. How old are they?',meer:'You’re booking with {n} children. How old are they?',kind:'Child {n}',kies:'Choose…',baby:'under 3',k:'3 to 11',volw:'12',uit:'For dinner, a 12-year-old counts as an adult. If you don’t choose an age, we don’t count that child.'},weg:'Remove',
  volw:'Adults',kind:'Children 3-11',baby:'Under 3',dieet:'Dietary needs or allergies (by arrangement, not guaranteed)',prijs:'{v} per adult, {k} per child aged 3 to 11, under 3 free.',
  fNul:'Enter at least 1 adult, or remove this evening.',fMax:'Online you can book up to 8 people per evening. Email us at info@trodoway.be if there are more of you.',
  aankomst:'This is your arrival day: on Fridays and Saturdays check-in is not possible between 18:00 and 20:00.',groot:'More than 8 people? Email us at info@trodoway.be.',
  pub:'More about our gastropub',wat:{h:'What’s for dinner?',p:'Three courses, family style. Everyone sits down at the same table: campers from all over, children included. We cook with the finest local produce we can find.',
   g:[['Sharing board','Local cured meats and cheeses to start.'],['The barbecue','Organic meat from Biofarm, a farm less than 10 km from here, with salads, vegetables and homemade dips.'],['Dessert','A sweet finish, and then lingering at the table a little longer.']],
   feest:'On 31 December there is a festive dinner, on 1 and 2 January a holiday menu.',
   n:['Vegetarian, gluten-free or an allergy? Only by arrangement, depending on the menu and how busy it is. Let us know in advance.','Cancel free of charge until 12 noon on the day itself. No-shows are charged for the dinner.','Dogs are welcome on the campsite, but not inside the gastropub.']},
  ok:'Dinner requested: {d}. It is confirmed as soon as we confirm your stay.',mis:'The dinner on {d} couldn’t be booked (full). Your stay is not affected; email us if you’d still like to join.'},
 de:{h:'Abendessen in unserer Gastropub?',opt:'optional',intro:'Drei-Gänge-Menü im Family Style um {u}, an einem langen Tisch. Tippen Sie unten die Abende an, an denen Sie mitessen möchten. Lieber nicht? Überspringen Sie das einfach.',betaal:'Sie bezahlen das Abendessen auf dem Campingplatz, nicht jetzt.',
  kal:'Wählen Sie Ihre Abende',st:{vrij:'frei',bijna:'fast voll',vol:'ausgebucht'},dicht:'kein Abendessen',gekozen:'gewählt',
  geen:'Noch kein Abend gewählt: Sie buchen ohne Abendessen.',een:'1 Abend gewählt: {d}.',meer:'{n} Abende gewählt: {d}.',allesvol:'Alle Abendessen während Ihres Aufenthalts sind ausgebucht.',
  vooraf:'Die Zahlen stammen aus Ihrer Buchung. Passen Sie sie pro Abend an, wenn nötig.',lft:{een:'Sie buchen mit 1 Kind. Wie alt ist es?',meer:'Sie buchen mit {n} Kindern. Wie alt sind sie?',kind:'Kind {n}',kies:'Auswählen…',baby:'unter 3 Jahren',k:'3 bis 11 Jahre',volw:'12 Jahre',uit:'Beim Abendessen zählt man mit 12 Jahren als Erwachsener. Ohne Altersangabe zählen wir das Kind nicht mit.'},weg:'Entfernen',
  volw:'Erwachsene',kind:'Kinder 3-11',baby:'Unter 3',dieet:'Ernährungswünsche oder Allergien (nach Absprache, ohne Garantie)',prijs:'{v} pro Erwachsenem, {k} pro Kind von 3 bis 11 Jahren, unter 3 Jahren kostenlos.',
  fNul:'Tragen Sie mindestens 1 Erwachsenen ein oder entfernen Sie diesen Abend.',fMax:'Online sind bis zu 8 Personen pro Abend möglich. Schreiben Sie uns an info@trodoway.be, wenn Sie mehr sind.',
  aankomst:'Das ist Ihr Anreisetag: freitags und samstags ist kein Check-in zwischen 18:00 und 20:00 Uhr möglich.',groot:'Mehr als 8 Personen? Schreiben Sie uns an info@trodoway.be.',
  pub:'Mehr über unsere Gastropub',wat:{h:'Was gibt es zu essen?',p:'Drei Gänge, family style. Alle sitzen am selben Tisch: Camper aus allen Ecken, Kinder inklusive. Wir kochen mit den besten regionalen Produkten, die wir finden können.',
   g:[['Vorspeisenbrett','Wurst und Käse aus der Region zum Auftakt.'],['Der Grill','Bio-Fleisch von Biofarm, einem Hof keine 10 km von hier, mit Salaten, Gemüse und hausgemachten Dips.'],['Dessert','Ein süßer Abschluss, und danach noch ein bisschen am Tisch sitzen bleiben.']],
   feest:'Am 31. Dezember gibt es ein festliches Abendessen, am 1. und 2. Januar ein Feiertagsmenü.',
   n:['Vegetarisch, glutenfrei oder eine Allergie? Nur nach Absprache, je nach Menü und Andrang. Geben Sie uns bitte vorher Bescheid.','Kostenlose Abmeldung bis 12:00 Uhr am selben Tag. Bei Nichterscheinen berechnen wir das Abendessen.','Hunde sind auf dem Campingplatz willkommen, aber nicht in der Gastropub.']},
  ok:'Abendessen angefragt: {d}. Es ist bestätigt, sobald wir Ihren Aufenthalt bestätigen.',mis:'Das Abendessen am {d} konnte nicht reserviert werden (ausgebucht). Ihr Aufenthalt ist davon nicht betroffen; schreiben Sie uns, wenn Sie trotzdem mitessen möchten.'}
}[lang]||null;
// keuze = aangetikte avonden {datum:{volw,kind,baby,dieet,eigen}}; oud = weer uitgezette avonden (aantallen terug bij opnieuw aantikken); laatst = avond waarvan een nieuwe de dieetwensen overneemt
// aantallen: uit de boeking zolang de gast ze voor die avond niet zelf wijzigde (eigen). De boeking kent alleen volwassenen (13+) en kinderen (0-12, zonder leeftijd);
// het diner rekent onder 3 / 3-11 / vanaf 12 volwassen. Daarom vragen we de leeftijd één keer (S.dnLft), nooit gokken.
S.dnLft=[];
function dinerLft(){var n=S.children||0,l=S.dnLft.slice(0,n);while(l.length<n)l.push('');return S.dnLft=l}
function dinerBasis(){var b={volw:S.adults||0,kind:0,baby:0};dinerLft().forEach(function(x){if(x)b[x]++});return b}
function dinerBij(){var b=dinerBasis(),q=S.dn.keuze;Object.keys(q).forEach(function(d){if(!q[d].eigen){q[d].volw=b.volw;q[d].kind=b.kind;q[d].baby=b.baby}})}
function dinerLftHtml(){var l=dinerLft(),L=DN.lft;if(!l.length)return'';
  return'<div class="tdw-dn-lft" role="group" aria-labelledby="tdw-dn-lfth"><p id="tdw-dn-lfth"><strong>'+esc(l.length===1?L.een:gf(L.meer,{n:l.length}))+'</strong></p><div class="tdw-dn-lftr">'+l.map(function(v,i){
    return'<div><label for="tdw-dn-lft-'+i+'">'+esc(gf(L.kind,{n:i+1}))+'</label><select id="tdw-dn-lft-'+i+'" data-dnlft="'+i+'">'+[['',L.kies],['baby',L.baby],['kind',L.k],['volw',L.volw]].map(function(o){return'<option value="'+o[0]+'"'+(o[0]===v?' selected':'')+'>'+esc(o[1])+'</option>'}).join('')+'</select></div>'}).join('')+
    '</div><p class="tdw-muted">'+esc(L.uit)+'</p></div>'}
function dinerLeeg(k){return{key:k,aan:false,avonden:[],keuze:{},oud:{},laatst:'',wat:false,toon:false}}
S.dn=dinerLeeg('');
function dinerLaad(){var k=S.arrival+'|'+S.departure;if(S.dn.key===k)return;S.dn=dinerLeeg(k);
  post('/diner',{aankomst:S.arrival,vertrek:S.departure}).then(function(j){if(S.dn.key!==k||!j)return;S.dn.aan=!!j.aan&&(j.avonden||[]).length>0;S.dn.avonden=j.avonden||[];S.dn.tijd=j.tijd||'18:30';if(S.dn.aan&&S.view!=='search'&&S.view!=='done')render()}).catch(function(){})}
function dnFmt(s,o){try{o.timeZone='UTC';return new Intl.DateTimeFormat(lang==='en'?'en-GB':lang+'-BE',o).format(new Date(s+'T12:00:00Z'))}catch(e){return s}}
function dnDag(s,n){return new Date(Date.parse(s+'T12:00:00Z')+n*864e5).toISOString().slice(0,10)}
function dnKort(s){return dnFmt(s,{weekday:'short',day:'numeric',month:'short'})}
function dinerAvond(d){return S.dn.avonden.filter(function(a){return a.datum===d})[0]}
function dinerKan(a){return!!a&&(a.status==='vrij'||a.status==='bijna')}
function dinerGekozen(){return S.dn.avonden.filter(function(a){return dinerKan(a)&&S.dn.keuze[a.datum]})}
function dinerLabel(s){return DN.st[s]?'<span class="tdw-dst tdw-dst-'+s+'"><span aria-hidden="true">'+DN_SYM[s]+'</span>'+esc(DN.st[s])+'</span>':''}
function dinerFout(k){return!(k.volw>0)?DN.fNul:k.volw+(k.kind||0)+(k.baby||0)>8?DN.fMax:''}
// alleen de weken van het verblijf, maandag t/m zondag: een kort verblijf geeft 1 of 2 regels. Knoppen alleen op dineravonden; vol blijft bereikbaar (aria-disabled) zodat een schermlezer het ook zegt.
function dinerKal(){var a=S.arrival,v=S.departure,b=dnDag(a,-((new Date(a+'T12:00:00Z').getUTCDay()+6)%7)),h='',i,d,laatste=dnDag(v,-1);
  var m1=dnFmt(a,{month:'long',year:'numeric'}),m2=dnFmt(laatste,{month:'long',year:'numeric'});
  h+='<p class="tdw-dn-mnd" aria-hidden="true">'+esc(m1===m2?m1:(a.slice(0,4)===laatste.slice(0,4)?dnFmt(a,{month:'long'}):m1)+' – '+m2)+'</p><div class="tdw-dn-wd" aria-hidden="true">';
  for(i=0;i<7;i++)h+='<span>'+esc(dnFmt(dnDag(b,i),{weekday:'short'}).replace('.',''))+'</span>';
  h+='</div><div class="tdw-dn-dagen" role="group" aria-labelledby="tdw-dn-kalh">';
  for(d=b,i=0;d<v||i%7;d=dnDag(d,1),i++){var x=dinerAvond(d),n=Number(d.slice(8)),in_=d>=a&&d<v,kan=dinerKan(x),vol=x&&(x.status==='vol'||x.status==='gesloten'),aan=kan&&!!S.dn.keuze[d];
    h+=in_&&(kan||vol)?'<button type="button" class="tdw-dn-dag tdw-dn-'+(vol?'vol':x.status)+(aan?' tdw-dn-aan':'')+'" data-dndag="'+d+'"'+(vol?' aria-disabled="true"':' aria-pressed="'+aan+'"')+
        ' aria-label="'+esc(dnFmt(d,{weekday:'long',day:'numeric',month:'long'})+': '+DN.st[vol?'vol':x.status])+'"><span class="tdw-dn-n">'+n+'</span><span aria-hidden="true" class="tdw-dn-sy">'+DN_SYM[vol?'vol':x.status]+'</span></button>'
      :'<span class="tdw-dn-dag'+(in_?' tdw-dn-dicht':' tdw-dn-buiten')+'" aria-hidden="true">'+n+'</span>'}
  return h+'</div>'}
function dinerStand(){var g=dinerGekozen();if(!g.length)return S.dn.avonden.some(dinerKan)?DN.geen:DN.allesvol;
  return gf(g.length===1?DN.een:DN.meer,{n:g.length,d:g.map(function(a){return dnKort(a.datum)}).join(' · ')})}
function dinerPrijs(p){return p&&p.volw!=null?gf(DN.prijs,{v:eur(p.volw),k:eur(p.kind)}):''}
function dinerEenPrijs(){var l=S.dn.avonden.map(function(a){return dinerPrijs(a.prijzen)});return l.every(function(x){return x===l[0]})?l[0]:''}
function dinerKaarten(){var g=dinerGekozen(),een=dinerEenPrijs();if(!g.length)return'';dinerBij();
  var opt=function(v){var h='';for(var i=0;i<=Math.max(8,v);i++)h+='<option'+(i===v?' selected':'')+'>'+i+'</option>';return h};
  return dinerLftHtml()+'<p class="tdw-dn-tip">'+esc(DN.vooraf)+'</p>'+g.map(function(a){var d=a.datum,k=S.dn.keuze[d],id='tdw-dn-'+d,f=S.dn.toon||dinerFout(k)===DN.fMax?dinerFout(k):'';
    return'<div class="tdw-dn-kaart" role="group" aria-labelledby="'+id+'-h"><div class="tdw-dn-kk"><div id="'+id+'-h"><span><strong>'+esc(datum(d))+'</strong> · '+esc(S.dn.tijd)+'</span> '+dinerLabel(a.status)+'</div>'+
      '<button type="button" class="tdw-dn-weg" data-dnweg="'+d+'" title="'+esc(DN.weg)+'" aria-label="'+esc(DN.weg+': '+dnKort(d))+'"><span aria-hidden="true">×</span></button></div>'+
      (!een&&dinerPrijs(a.prijzen)?'<p class="tdw-muted">'+esc(dinerPrijs(a.prijzen))+'</p>':'')+(a.aankomstdag?'<p class="tdw-muted">'+esc(DN.aankomst)+'</p>':'')+
      ['volw','kind','baby'].map(function(v){return'<div><label for="'+id+'-'+v+'">'+esc(DN[v])+'</label><select id="'+id+'-'+v+'" data-dn="'+d+'|'+v+'" aria-describedby="'+id+'-f">'+opt(k[v]||0)+'</select></div>'}).join('')+
      '<div class="tdw-melding" id="'+id+'-f" role="alert"'+(f?'':' hidden')+'>'+esc(f)+'</div>'+
      '<div class="tdw-dn-breed"><label for="'+id+'-dieet">'+esc(DN.dieet)+'</label><input id="'+id+'-dieet" data-dn="'+d+'|dieet" maxlength="300" value="'+esc(k.dieet||'')+'"></div></div>'}).join('')+
    '<p class="tdw-muted">'+esc(DN.groot)+'</p>'}
function dinerWat(){var w=DN.wat,fe=function(a){return/-(12-31|01-0[12])$/.test(a.datum)},l=S.dn.avonden,feest=l.some(fe),gewoon=!l.every(fe);
  return'<details class="tdw-dn-wat"'+(S.dn.wat?' open':'')+'><summary>'+esc(w.h)+'</summary><div>'+
    (gewoon?'<p>'+esc(w.p)+'</p><dl>'+w.g.map(function(x){return'<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'}).join('')+'</dl>':'')+(feest?'<p>'+esc(w.feest)+'</p>':'')+
    '<ul>'+w.n.map(function(x){return'<li>'+esc(x)+'</li>'}).join('')+'</ul></div></details>'}
function dinerBlok(){if(!DN)return'';dinerLaad();if(!S.dn.aan)return'';var p=dinerEenPrijs();
  return'<section class="tdw-diner" aria-labelledby="tdw-dn-h"><div class="tdw-dn-kop"><h3 id="tdw-dn-h">'+esc(DN.h)+'</h3><span class="tdw-dn-opt">'+esc(DN.opt)+'</span></div><div class="tdw-dn-in">'+
    '<p>'+esc(gf(DN.intro,{u:S.dn.tijd}))+'</p><p class="tdw-dn-prijs">'+(p?esc(p)+' ':'')+esc(DN.betaal)+'</p>'+dinerWat()+
    '<p class="tdw-dn-pub"><a href="'+esc(sitePath('/etendrinken'))+'" target="_blank" rel="noopener">'+esc(DN.pub)+' <span aria-hidden="true">↗</span><span class="tdw-sr"> '+esc(T.newWin)+'</span></a></p>'+
    '<h4 id="tdw-dn-kalh">'+esc(DN.kal)+'</h4><div class="tdw-dn-kal"><div id="tdw-dn-kal">'+dinerKal()+'</div>'+
    '<div class="tdw-dn-leg" aria-hidden="true">'+['vrij','bijna','vol'].map(dinerLabel).join('')+'<span class="tdw-dst tdw-dst-dicht">'+esc(DN.dicht)+'</span><span class="tdw-dst tdw-dst-aan">'+esc(DN.gekozen)+'</span></div></div>'+
    '<p class="tdw-dn-stand" id="tdw-dn-stand" role="status">'+esc(dinerStand())+'</p><div id="tdw-dn-kaarten">'+dinerKaarten()+'</div></div></section>'}
// alleen het dinerkader bijwerken: de rest van het formulier (en de cursor daarin) blijft staan
function dinerTeken(focus){var zet=function(id,h){var e=root.querySelector(id);if(e)e.innerHTML=h};
  zet('#tdw-dn-kal',dinerKal());zet('#tdw-dn-kaarten',dinerKaarten());var s=root.querySelector('#tdw-dn-stand');if(s)s.textContent=dinerStand();if(focus)focusNa('[data-dndag="'+focus+'"]')}
// nieuwe avond: aantallen uit de boeking (dinerBij), dieetwensen van de laatst gekozen of gewijzigde avond
function dinerKies(d){if(!dinerKan(dinerAvond(d)))return;var q=S.dn.keuze;
  if(q[d]){S.dn.oud[d]=q[d];delete q[d];if(S.dn.laatst===d)S.dn.laatst=Object.keys(q).sort().pop()||''}
  else{q[d]=S.dn.oud[d]||{volw:0,kind:0,baby:0,dieet:(q[S.dn.laatst]||{}).dieet||'',eigen:false};S.dn.laatst=d}
  dinerBij();
  dinerTeken(d)}
function dinerKeuze(){if(!S.dn||!S.dn.aan)return undefined;dinerBij();
  var l=dinerGekozen().filter(function(a){return!dinerFout(S.dn.keuze[a.datum])}).map(function(a){var k=S.dn.keuze[a.datum];return{datum:a.datum,volw:k.volw,kind:k.kind||0,baby:k.baby||0,dieet:String(k.dieet||'').trim()}});
  return l.length?l:undefined}
// een gekozen avond die niet klopt (geen volwassene of meer dan 8) mag niet stil wegvallen: melding tonen en erheen springen
function dinerStop(){if(!DN||!S.dn.aan)return false;dinerBij();var a=dinerGekozen().filter(function(x){return dinerFout(S.dn.keuze[x.datum])})[0];if(!a)return false;
  S.dn.toon=true;S.error='';render();var e=root.querySelector('#tdw-dn-'+a.datum+'-volw');if(e){e.focus({preventScroll:true});e.scrollIntoView({block:'center'})}return true}
function dinerKlaar(x){if(!DN||!x)return'';var d=function(l){return l.map(datum).join(', ')};
  return(x.aangevraagd&&x.aangevraagd.length?'<p style="margin-top:6px">'+esc(gf(DN.ok,{d:d(x.aangevraagd)}))+'</p>':'')+(x.mislukt&&x.mislukt.length?'<p style="margin-top:6px">'+esc(gf(DN.mis,{d:d(x.mislukt)}))+'</p>':'')}
function dinerEvt(e){var el=e.target;if(!el.dataset)return;
  if(el.dataset.dnlft!=null){var li=Number(el.dataset.dnlft);if(S.dnLft[li]!==el.value){S.dnLft[li]=el.value;dinerTeken();focusNa('#'+el.id)}return}
  if(!el.dataset.dn)return;var p=el.dataset.dn.split('|'),k=S.dn.keuze[p[0]];if(!k)return;
  k[p[1]]=p[1]==='dieet'?el.value:Number(el.value)||0;S.dn.laatst=p[0];
  if(p[1]!=='dieet'){k.eigen=true;var f=dinerFout(k),m=root.querySelector('#tdw-dn-'+p[0]+'-f');if(m){m.hidden=!f;m.textContent=f}}}
root.addEventListener('change',dinerEvt);root.addEventListener('input',dinerEvt);
root.addEventListener('click',function(e){var c=e.target.closest;if(!c)return;var b=e.target.closest('[data-dndag]');if(b){dinerKies(b.dataset.dndag);return}
  var w=e.target.closest('[data-dnweg]');if(w)dinerKies(w.dataset.dnweg)});
// pijltjes springen tussen de dineravonden, Home/End naar de eerste/laatste; Tab, Enter en spatie werken vanzelf
root.addEventListener('keydown',function(e){var b=e.target.closest&&e.target.closest('[data-dndag]');if(!b)return;
  var l=[].slice.call(root.querySelectorAll('[data-dndag]')),i=l.indexOf(b),n={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:l.length-1}[e.key];
  if(n==null)return;e.preventDefault();if(l[n])l[n].focus()});
root.addEventListener('toggle',function(e){if(e.target&&e.target.classList&&e.target.classList.contains('tdw-dn-wat'))S.dn.wat=e.target.open},true);

/* ---------- start ---------- */
// opnieuw boeken vanuit Mijn verblijf (?mijn=1): gegevens van de ingelogde gast vooraf invullen; de boeking komt server-side aan zijn gastkaart
function prefillMijn(){if(!S.mijn)return;
  fetch('/mijn/api/vooraf',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(v){
    if(!v||v.ok===false)return;S.mijnOk=true;
    ['voornaam','achternaam','email','telefoon','land','postcode','huisnummer','adres','gemeente','bedrijf','btw_nummer','kenteken'].forEach(function(k){if(v[k]!=null&&v[k]!=='')S.values[k]=String(v[k])});
    if(v.bedrijf)S.opBedrijf=true;S.addrKey=S.values.land+'|'+String(S.values.postcode).replace(/\s+/g,'').toUpperCase()+'|'+((String(S.values.huisnummer).match(/^\d+/)||[''])[0]); // bekend adres: niet opnieuw opzoeken
    var m=MIDDEL_TERUG[v.kampeermiddel],nieuw=false;if(m&&!S.equip){S.equip=m;nieuw=true}if(v.lengte&&!S.len&&NEEDS_LEN[S.equip]){S.len=String(parseFloat(v.lengte)||'');nieuw=true}
    if(!v.tent&&v.lengte&&m==='caravan'&&S.equip===m&&!S.tl){S.tl=tentVeld(v.lengte);nieuw=true}
    if(v.tent&&metMaat()&&m===S.equip&&!S.tl&&!S.tb){S.tl=tentVeld(v.tent.lengte);S.tb=tentVeld(v.tent.breedte);nieuw=true}
    if(nieuw&&S.view==='search'){opnieuw();autoSearch()}render()}).catch(function(){})}
if(!S.values.land)S.values.land=guessCountry();
loadPk();prefillMijn();render();initPicker();if(ready())doSearch();
})();
