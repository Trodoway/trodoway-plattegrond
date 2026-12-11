/* Tro Do Way: ZELF GEHOST (11-12-2026), zodat de boekingswidget niet afhangt van jsDelivr/GitHub van CampingCare.
 * Bron:    https://cdn.jsdelivr.net/gh/CampingCare/public-claude-skills@708757e70164f657faa8b5910cff24e02dce9abc/skills/starfish-date-range-picker/assets/cc-date-range-picker.js
 *          (= github.com/CampingCare/public-claude-skills, commit 708757e70164f657faa8b5910cff24e02dce9abc)
 * Opgehaald: 11-12-2026, sha256 origineel 134ab6c293a8c94a17b18648465ab6288f1cdc9147cbcf8468506f7b9b37ee2b
 * Licentie: Apache-2.0, Copyright 2026 Camping.care B.V. Zie LICENSE-Apache-2.0.txt en NOTICE-camping-care.txt in deze map.
 * GEWIJZIGD door Tro Do Way (Apache-2.0 par. 4b): alleen de import van Lit wijst naar ./lit-3.2.0.js (eigen kopie) i.p.v. cdn.jsdelivr.net.
 * Niet met de hand aanpassen; bijwerken = nieuwe versie ophalen en deze kop + import opnieuw zetten. */
/**
 * <cc-date-range-picker>
 * --------------------------------------------------------------
 * Airbnb-style two-step date range picker as a framework-agnostic
 * Lit Web Component. Drops into Vue, React, Svelte, vanilla JS, or
 * another Lit app — it's just a custom element.
 *
 * USAGE
 * -----
 *   <script type="module" src="cc-date-range-picker.js"></script>
 *
 *   <cc-date-range-picker
 *     locale="nl-NL"
 *     currency="EUR"
 *     months="2"
 *     min-stay="2"
 *     show-prices
 *   ></cc-date-range-picker>
 *
 *   const el = document.querySelector('cc-date-range-picker');
 *   el.availability = {
 *     '2026-05-12': { price: 45 },
 *     '2026-05-13': { price: 45, available: false },
 *     ...
 *   };
 *   el.addEventListener('range-change', (e) => {
 *     console.log(e.detail.checkIn, e.detail.checkOut, e.detail.nights, e.detail.total);
 *   });
 *
 * EVENTS
 *   range-change   { checkIn, checkOut, nights, total }   on every change incl. clear
 *   check-in       { date }                               when arrival picked
 *   check-out      { date }                               when departure picked
 *   tab-change     { tab: 'dates' | 'flexible' }
 *
 * ATTRIBUTES (kebab-case) / PROPERTIES (camelCase)
 *   locale          string   ISO 639-1, default 'nl' — supported: nl, en, de, fr
 *   currency        string   default 'EUR'
 *   months          1 | 2    default 2 (auto-clamps to 1 on narrow screens)
 *   min-stay        number   default 1
 *   show-prices     boolean  default true
 *   force-mobile    boolean  default false (forces bottom-sheet layout)
 *   start-date      ISO date — first month shown
 *   availability    object   { 'YYYY-MM-DD': { price: number, available?: boolean, minStay?: number } }
 *   check-in        ISO date (selected arrival)
 *   check-out       ISO date (selected departure)
 */

import {
  LitElement,
  html,
  css,
  nothing,
} from './lit-3.2.0.js'; // Tro Do Way: was 'https://cdn.jsdelivr.net/npm/lit@3.2.0/+esm'

// ---------- date helpers (timezone-safe, UTC-only) ----------
const ISO = (d) => {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const fromISO = (s) => {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const today = () => {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
};
const addDays = (d, n) => {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
};
const addMonths = (d, n) => {
  const x = new Date(d);
  x.setUTCMonth(x.getUTCMonth() + n);
  return x;
};
const startOfMonth = (d) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
const sameDay = (a, b) => a && b && ISO(a) === ISO(b);
const diffDays = (a, b) =>
  Math.round((b.getTime() - a.getTime()) / 86400000);

// Build a 6-row grid for a month, week starts Monday.
function monthGrid(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  // getUTCDay: 0=Sun..6=Sat → make Mon=0..Sun=6
  const offset = (first.getUTCDay() + 6) % 7;
  const start = addDays(first, -offset);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    cells.push({
      date: d,
      iso: ISO(d),
      inMonth: d.getUTCMonth() === month,
    });
  }
  return cells;
}

// ---------- i18n ----------
const I18N = {
  nl: {
    arrival: 'Aankomst',
    departure: 'Vertrek',
    addDates: 'Voeg datums toe',
    when: 'Wanneer?',
    where: 'Waar',
    accommodation: 'Accommodatie',
    pickAccommodation: 'Kies een type',
    findDestination: 'Bestemmingen zoeken',
    who: 'Wie',
    addGuests: 'Gasten toevoegen',
    guestsSummary: (a, c, i, p) => {
      const parts = [];
      if (a) parts.push(a + ' volw.');
      if (c) parts.push(c + ' kind' + (c === 1 ? '' : 'eren'));
      if (i) parts.push(i + ' baby' + (i === 1 ? '' : "'s"));
      if (p) parts.push(p + ' huisdier' + (p === 1 ? '' : 'en'));
      return parts.join(' · ');
    },
    adultsLabel: 'Volwassenen',
    adultsHint: '13 jaar en ouder',
    childrenLabel: 'Kinderen',
    childrenHint: '4 t/m 12 jaar',
    infantsLabel: "Baby's",
    infantsHint: '0 t/m 3 jaar',
    petsLabel: 'Huisdieren',
    petsHint: 'Geschikt voor honden',
    addAdult: '+ Volwassene',
    addChild: '+ Kind',
    search: 'Zoeken',
    dates: 'Datums',
    flexible: 'Flexibel',
    clear: 'Wis datums',
    close: 'Sluiten',
    save: 'Opslaan',
    apply: 'Toepassen',
    nights: (n) => (n === 1 ? '1 nacht' : `${n} nachten`),
    minStay: (n) => `Min. ${n} ${n === 1 ? 'nacht' : 'nachten'}`,
    maxStay: (n) => `Max. ${n} ${n === 1 ? 'nacht' : 'nachten'}`,
    selectArrival: 'Selecteer je aankomstdatum',
    selectDeparture: 'Selecteer je vertrekdatum',
    pickAccFirst: 'Kies een accommodatie voor prijzen en beschikbaarheid',
    flexibleHint: 'Kies een lengte en seizoen',
    weekend: 'Weekend',
    week: 'Week',
    month: 'Maand',
    weekdaysShort: ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'],
  },
  en: {
    arrival: 'Check-in',
    departure: 'Check-out',
    addDates: 'Add dates',
    when: 'When?',
    where: 'Where',
    accommodation: 'Accommodation',
    pickAccommodation: 'Pick a type',
    findDestination: 'Search destinations',
    who: 'Who',
    addGuests: 'Add guests',
    guestsSummary: (a, c, i, p) => {
      const parts = [];
      if (a) parts.push(a + ' adult' + (a === 1 ? '' : 's'));
      if (c) parts.push(c + ' child' + (c === 1 ? '' : 'ren'));
      if (i) parts.push(i + ' infant' + (i === 1 ? '' : 's'));
      if (p) parts.push(p + ' pet' + (p === 1 ? '' : 's'));
      return parts.join(' · ');
    },
    adultsLabel: 'Adults',
    adultsHint: 'Ages 13 or above',
    childrenLabel: 'Children',
    childrenHint: 'Ages 4–12',
    infantsLabel: 'Infants',
    infantsHint: 'Under 4',
    petsLabel: 'Pets',
    petsHint: 'Pet-friendly stays',
    addAdult: '+ Adult',
    addChild: '+ Child',
    search: 'Search',
    dates: 'Dates',
    flexible: 'Flexible',
    clear: 'Clear dates',
    close: 'Close',
    save: 'Save',
    apply: 'Apply',
    nights: (n) => (n === 1 ? '1 night' : `${n} nights`),
    minStay: (n) => `Min. ${n} ${n === 1 ? 'night' : 'nights'}`,
    maxStay: (n) => `Max. ${n} ${n === 1 ? 'night' : 'nights'}`,
    selectArrival: 'Select your check-in date',
    selectDeparture: 'Select your check-out date',
    pickAccFirst: 'Pick an accommodation to see prices and availability',
    flexibleHint: 'Pick a length and season',
    weekend: 'Weekend',
    week: 'Week',
    month: 'Month',
    weekdaysShort: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
  },
  de: {
    arrival: 'Anreise',
    departure: 'Abreise',
    addDates: 'Datum hinzufügen',
    when: 'Wann?',
    where: 'Wohin',
    accommodation: 'Unterkunft',
    pickAccommodation: 'Typ auswählen',
    findDestination: 'Reiseziele suchen',
    who: 'Wer',
    addGuests: 'Gäste hinzufügen',
    guestsSummary: (a, c, i, p) => {
      const parts = [];
      if (a) parts.push(a + ' Erw.');
      if (c) parts.push(c + ' Kind' + (c === 1 ? '' : 'er'));
      if (i) parts.push(i + ' Baby' + (i === 1 ? '' : 's'));
      if (p) parts.push(p + ' Haustier' + (p === 1 ? '' : 'e'));
      return parts.join(' · ');
    },
    adultsLabel: 'Erwachsene',
    adultsHint: 'Ab 13 Jahren',
    childrenLabel: 'Kinder',
    childrenHint: '4 – 12 Jahre',
    infantsLabel: 'Babys',
    infantsHint: 'Unter 4 Jahre',
    petsLabel: 'Haustiere',
    petsHint: 'Hundefreundlich',
    addAdult: '+ Erwachsener',
    addChild: '+ Kind',
    search: 'Suchen',
    dates: 'Daten',
    flexible: 'Flexibel',
    clear: 'Zurücksetzen',
    close: 'Schließen',
    save: 'Speichern',
    apply: 'Übernehmen',
    nights: (n) => (n === 1 ? '1 Nacht' : `${n} Nächte`),
    minStay: (n) => `Min. ${n} ${n === 1 ? 'Nacht' : 'Nächte'}`,
    maxStay: (n) => `Max. ${n} ${n === 1 ? 'Nacht' : 'Nächte'}`,
    selectArrival: 'Wähle dein Anreisedatum',
    selectDeparture: 'Wähle dein Abreisedatum',
    pickAccFirst: 'Wähle zuerst eine Unterkunft für Preise und Verfügbarkeit',
    flexibleHint: 'Wähle Länge und Saison',
    weekend: 'Wochenende',
    week: 'Woche',
    month: 'Monat',
    weekdaysShort: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
  },
  fr: {
    arrival: 'Arrivée',
    departure: 'Départ',
    addDates: 'Ajouter des dates',
    when: 'Quand ?',
    where: 'Où',
    accommodation: 'Hébergement',
    pickAccommodation: 'Choisir un type',
    findDestination: 'Rechercher des destinations',
    who: 'Qui',
    addGuests: 'Ajouter des voyageurs',
    guestsSummary: (a, c, i, p) => {
      const parts = [];
      if (a) parts.push(a + ' adulte' + (a === 1 ? '' : 's'));
      if (c) parts.push(c + ' enfant' + (c === 1 ? '' : 's'));
      if (i) parts.push(i + ' bébé' + (i === 1 ? '' : 's'));
      if (p) parts.push(p + ' animal' + (p === 1 ? '' : 'aux'));
      return parts.join(' · ');
    },
    adultsLabel: 'Adultes',
    adultsHint: '13 ans ou plus',
    childrenLabel: 'Enfants',
    childrenHint: '4 à 12 ans',
    infantsLabel: 'Bébés',
    infantsHint: 'Moins de 4 ans',
    petsLabel: 'Animaux',
    petsHint: 'Compatible animaux',
    addAdult: '+ Adulte',
    addChild: '+ Enfant',
    search: 'Rechercher',
    dates: 'Dates',
    flexible: 'Flexible',
    clear: 'Effacer',
    close: 'Fermer',
    save: 'Enregistrer',
    apply: 'Appliquer',
    nights: (n) => (n === 1 ? '1 nuit' : `${n} nuits`),
    minStay: (n) => `Min. ${n} ${n === 1 ? 'nuit' : 'nuits'}`,
    maxStay: (n) => `Max. ${n} ${n === 1 ? 'nuit' : 'nuits'}`,
    selectArrival: "Sélectionnez votre date d'arrivée",
    selectDeparture: 'Sélectionnez votre date de départ',
    pickAccFirst: "Sélectionnez d'abord un hébergement pour voir les prix et disponibilités",
    flexibleHint: 'Choisissez une durée et une saison',
    weekend: 'Week-end',
    week: 'Semaine',
    month: 'Mois',
    weekdaysShort: ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'],
  },
};
// Map ISO 639-1 → BCP 47 tag for Intl APIs.
const INTL_TAG = { nl: 'nl-NL', en: 'en-GB', de: 'de-DE', fr: 'fr-FR' };
const intlTag = (locale) => INTL_TAG[locale] || locale || 'nl-NL';
const t = (locale) => I18N[locale] || I18N.nl;

// ============================================================
//  cc-date-range-picker
// ============================================================
class CCDateRangePicker extends LitElement {
  static properties = {
    locale: { type: String, reflect: true },
    currency: { type: String, reflect: true },
    months: { type: Number, reflect: true },
    minStay: { type: Number, attribute: 'min-stay', reflect: true },
    maxStay: { type: Number, attribute: 'max-stay', reflect: true },
    showPrices: { type: Boolean, attribute: 'show-prices', reflect: true },
    forceMobile: { type: Boolean, attribute: 'force-mobile', reflect: true },
    startDate: { type: String, attribute: 'start-date' },
    checkIn: { type: String, attribute: 'check-in', reflect: true },
    checkOut: { type: String, attribute: 'check-out', reflect: true },
    availability: { type: Object },

    // internal
    _viewMonth: { state: true },
    _hover: { state: true },
    _tab: { state: true },
    _isMobile: { state: true },
  };

  constructor() {
    super();
    this.locale = 'nl';
    this.currency = 'EUR';
    this.months = 2;
    this.minStay = 1;
    this.maxStay = 0; // 0 = no limit
    this.showPrices = true;
    this.forceMobile = false;
    this.startDate = null;
    this.checkIn = null;
    this.checkOut = null;
    this.availability = {};

    this._viewMonth = startOfMonth(today());
    this._hover = null;
    this._tab = 'dates';
    this._isMobile = false;
    this._mq = null;
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.startDate) this._viewMonth = startOfMonth(fromISO(this.startDate));
    this._mq = window.matchMedia('(max-width: 720px)');
    this._mqListener = (e) => (this._isMobile = e.matches);
    this._mq.addEventListener('change', this._mqListener);
    this._isMobile = this._mq.matches;
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    if (this._mq) this._mq.removeEventListener('change', this._mqListener);
  }

  // ---------- data helpers ----------
  _info(iso) {
    const a = this.availability?.[iso];
    if (!a) return { price: null, available: true, minStay: this.minStay };
    return {
      price: a.price ?? null,
      available: a.available !== false,
      minStay: a.minStay ?? this.minStay,
    };
  }

  _isPast(d) {
    return diffDays(today(), d) < 0;
  }

  // when arrival is selected, departure is constrained:
  //  - must be at least minStay days after arrival
  //  - all nights between [arrival, departure) must be available
  _isDisabled(d, iso) {
    if (this._isPast(d)) return true;
    const info = this._info(iso);
    // departure is allowed even if that specific day is "unavailable" as a check-in,
    // because it's the morning we leave. So during step 2 we only disable past dates
    // and dates that would cross an unavailable night.
    if (!this.checkIn || this.checkOut) {
      // step 1 — picking arrival: must be available
      return !info.available;
    } else {
      // step 2 — picking departure
      const ci = fromISO(this.checkIn);
      if (diffDays(ci, d) <= 0) return true; // must be after arrival
      const minStay = this._info(this.checkIn).minStay;
      if (diffDays(ci, d) < minStay) return true;
      if (this.maxStay && diffDays(ci, d) > this.maxStay) return true;
      // walk nights between arrival and d-1, all must be available
      for (let n = 0; n < diffDays(ci, d); n++) {
        const night = addDays(ci, n);
        if (!this._info(ISO(night)).available) return true;
      }
      return false;
    }
  }

  _isInRange(d) {
    if (!this.checkIn) return false;
    const ci = fromISO(this.checkIn);
    const co = this.checkOut ? fromISO(this.checkOut) : this._hover;
    if (!co) return false;
    return d > ci && d < co;
  }

  _isStart(d) {
    return this.checkIn && sameDay(d, fromISO(this.checkIn));
  }
  _isEnd(d) {
    return this.checkOut && sameDay(d, fromISO(this.checkOut));
  }
  _isHoverEnd(d) {
    return !this.checkOut && this._hover && sameDay(d, this._hover) && this.checkIn;
  }

  // ---------- interaction ----------
  _onPick(iso, d) {
    if (this._isDisabled(d, iso)) return;

    if (!this.checkIn || (this.checkIn && this.checkOut)) {
      // start over → set arrival
      this.checkIn = iso;
      this.checkOut = null;
      this._hover = null;
      this.dispatchEvent(new CustomEvent('check-in', { detail: { date: iso }, bubbles: true, composed: true }));
      this._emitChange();
    } else {
      // pick departure
      const ci = fromISO(this.checkIn);
      if (d <= ci) {
        // user picked a date earlier than current arrival → reset
        this.checkIn = iso;
        this.checkOut = null;
        this.dispatchEvent(new CustomEvent('check-in', { detail: { date: iso }, bubbles: true, composed: true }));
        this._emitChange();
        return;
      }
      this.checkOut = iso;
      this.dispatchEvent(new CustomEvent('check-out', { detail: { date: iso }, bubbles: true, composed: true }));
      this._emitChange();
    }
  }

  _onHover(d) {
    if (!this.checkIn || this.checkOut) return;
    this._hover = d;
  }

  _emitChange() {
    const detail = {
      checkIn: this.checkIn,
      checkOut: this.checkOut,
      nights: this._nights(),
      total: this._total(),
    };
    this.dispatchEvent(new CustomEvent('range-change', { detail, bubbles: true, composed: true }));
  }

  _nights() {
    if (!this.checkIn || !this.checkOut) return 0;
    return diffDays(fromISO(this.checkIn), fromISO(this.checkOut));
  }
  _total() {
    if (!this.checkIn || !this.checkOut) return 0;
    let sum = 0;
    let cur = fromISO(this.checkIn);
    const out = fromISO(this.checkOut);
    while (cur < out) {
      const p = this._info(ISO(cur)).price;
      if (p != null) sum += p;
      cur = addDays(cur, 1);
    }
    return sum;
  }

  clear() {
    this.checkIn = null;
    this.checkOut = null;
    this._hover = null;
    this._emitChange();
  }

  _prev() {
    this._viewMonth = addMonths(this._viewMonth, -1);
  }
  _next() {
    this._viewMonth = addMonths(this._viewMonth, 1);
  }
  _setTab(tab) {
    this._tab = tab;
    this.dispatchEvent(new CustomEvent('tab-change', { detail: { tab }, bubbles: true, composed: true }));
  }

  // ---------- formatting ----------
  _fmtMonth(d) {
    return new Intl.DateTimeFormat(intlTag(this.locale), {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  }
  _fmtPrice(n) {
    if (n == null) return '';
    try {
      return new Intl.NumberFormat(intlTag(this.locale), {
        style: 'currency',
        currency: this.currency,
        maximumFractionDigits: 0,
      }).format(n);
    } catch {
      return `€${n}`;
    }
  }

  // ---------- render: month ----------
  _renderMonth(viewDate, opts = {}) {
    const tr = t(this.locale);
    const cells = monthGrid(viewDate.getUTCFullYear(), viewDate.getUTCMonth());
    return html`
      <div class="month">
        <div class="month-head">
          ${opts.showPrev
            ? html`<button class="nav" aria-label="Previous month" @click=${this._prev}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
              </button>`
            : html`<span class="nav-spacer"></span>`}
          <h3 class="month-title">${this._fmtMonth(viewDate)}</h3>
          ${opts.showNext
            ? html`<button class="nav" aria-label="Next month" @click=${this._next}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
              </button>`
            : html`<span class="nav-spacer"></span>`}
        </div>
        <div class="weekdays" role="row">
          ${tr.weekdaysShort.map((w) => html`<div class="wd" role="columnheader">${w}</div>`)}
        </div>
        <div class="grid" role="grid">
          ${cells.map((c) => this._renderCell(c, viewDate))}
        </div>
      </div>
    `;
  }

  _renderCell(c, viewDate) {
    if (!c.inMonth) return html`<div class="cell empty" aria-hidden="true"></div>`;
    const info = this._info(c.iso);
    const disabled = this._isDisabled(c.date, c.iso);
    const isStart = this._isStart(c.date);
    const isEnd = this._isEnd(c.date);
    const isHoverEnd = this._isHoverEnd(c.date);
    const inRange = this._isInRange(c.date);
    const isToday = sameDay(c.date, today());
    // "lone" — start cell selected, no end (and no hover preview) → use a full pill
    const lone = isStart && !this.checkOut && !this._hover;

    const classes = [
      'cell',
      disabled ? 'disabled' : '',
      !info.available && !disabled ? 'unavailable' : '',
      isStart ? 'start' : '',
      isEnd || isHoverEnd ? 'end' : '',
      inRange ? 'in-range' : '',
      isToday ? 'today' : '',
      lone ? 'lone' : '',
      this.showPrices && info.price != null ? 'has-price' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return html`
      <button
        class=${classes}
        role="gridcell"
        ?disabled=${disabled}
        aria-label=${c.iso}
        aria-selected=${isStart || isEnd}
        @click=${() => this._onPick(c.iso, c.date)}
        @mouseenter=${() => this._onHover(c.date)}
        @focus=${() => this._onHover(c.date)}
      >
        <span class="num">${c.date.getUTCDate()}</span>
        ${this.showPrices && info.price != null
          ? html`<span class="price">${this._fmtPrice(info.price)}</span>`
          : nothing}
      </button>
    `;
  }

  // ---------- render: footer ----------
  _renderFooter() {
    const tr = t(this.locale);
    const nights = this._nights();
    return html`
      <div class="footer">
        <div class="summary">
          ${nights > 0
            ? html`<div class="summary-line">
                <strong>${tr.nights(nights)}</strong>
                <span class="dot">·</span>
                <span>${this._fmtPrice(this._total())}</span>
              </div>`
            : html`<div class="summary-hint">
                ${this.checkIn ? tr.selectDeparture : tr.selectArrival}
                ${this.minStay > 1 ? html` <span class="min-stay-pill">${tr.minStay(this.minStay)}</span>` : nothing}
                ${this.maxStay ? html` <span class="min-stay-pill max">${tr.maxStay(this.maxStay)}</span>` : nothing}
              </div>`}
        </div>
        <div class="footer-actions">
          ${this.checkIn || this.checkOut
            ? html`<button class="btn-ghost" @click=${this.clear}>${tr.clear}</button>`
            : nothing}
          ${this._isMobile || this.forceMobile
            ? html`<button class="btn-primary" @click=${() => this.dispatchEvent(new CustomEvent('close-request', { bubbles: true, composed: true }))}>
                ${tr.save}
              </button>`
            : nothing}
        </div>
      </div>
    `;
  }

  _renderTabs() {
    const tr = t(this.locale);
    return html`
      <div class="tabs" role="tablist">
        <button
          role="tab"
          aria-selected=${this._tab === 'dates'}
          class=${this._tab === 'dates' ? 'tab active' : 'tab'}
          @click=${() => this._setTab('dates')}
        >${tr.dates}</button>
        <button
          role="tab"
          aria-selected=${this._tab === 'flexible'}
          class=${this._tab === 'flexible' ? 'tab active' : 'tab'}
          @click=${() => this._setTab('flexible')}
        >${tr.flexible}</button>
      </div>
    `;
  }

  _renderFlexible() {
    const tr = t(this.locale);
    const lengths = [
      { id: 'weekend', label: tr.weekend },
      { id: 'week', label: tr.week },
      { id: 'month', label: tr.month },
    ];
    const months = [];
    let m = startOfMonth(today());
    for (let i = 0; i < 6; i++) {
      months.push(addMonths(m, i));
    }
    return html`
      <div class="flexible">
        <p class="flex-title">${tr.flexibleHint}</p>
        <div class="chips">
          ${lengths.map(
            (l, i) =>
              html`<button class="chip ${i === 1 ? 'active' : ''}">${l.label}</button>`
          )}
        </div>
        <p class="flex-title">Wanneer?</p>
        <div class="month-chips">
          ${months.map(
            (mm) =>
              html`<button class="mchip">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></svg>
                <span>${this._fmtMonth(mm)}</span>
              </button>`
          )}
        </div>
      </div>
    `;
  }

  render() {
    const months = this.months;
    const isMobile = this._isMobile || this.forceMobile;
    const showTwo = !isMobile && months >= 2;

    return html`
      <div class="root ${isMobile ? 'mobile' : 'desktop'}" part="root">
        ${this._renderTabs()}
        ${this._tab === 'dates'
          ? html`
              <div
                class=${isMobile ? 'months stack' : showTwo ? 'months pair' : 'months single'}
                @mouseleave=${() => (this._hover = null)}
              >
                ${isMobile
                  ? this._renderMobileMonths()
                  : showTwo
                    ? html`
                        ${this._renderMonth(this._viewMonth, { showPrev: true, showNext: false })}
                        ${this._renderMonth(addMonths(this._viewMonth, 1), { showPrev: false, showNext: true })}
                      `
                    : this._renderMonth(this._viewMonth, { showPrev: true, showNext: true })}
              </div>
            `
          : this._renderFlexible()}
        ${this._renderFooter()}
      </div>
    `;
  }

  _renderMobileMonths() {
    // Bottom-sheet pattern: render 12 months stacked, vertical scroll.
    const months = [];
    let m = startOfMonth(today());
    for (let i = 0; i < 12; i++) months.push(addMonths(m, i));
    return html`${months.map((mm) =>
      this._renderMonth(mm, { showPrev: false, showNext: false })
    )}`;
  }

  // ---------- styles ----------
  static styles = css`
    :host {
      --picker-bg: #ffffff;
      --picker-fg: #00355f;
      --picker-fg-muted: #5e6773;
      --picker-fg-subtle: #a2aab6;
      --picker-border: #dfe3ea;
      --picker-border-strong: #c5ccd6;
      --picker-primary: #8f4181;
      --picker-primary-hover: #733567;
      --picker-primary-soft: #f3e6ef;
      --picker-range-bg: #eef3f8;
      --picker-radius: 16px;
      --picker-radius-cell: 999px;
      --picker-shadow: 0 18px 40px rgba(0, 53, 95, 0.14);
      --picker-cell-size: 44px;
      --picker-font: "Inter Tight", system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif;

      display: block;
      font-family: var(--picker-font);
      color: var(--picker-fg);
      box-sizing: border-box;
      width: 100%;
    }
    *, *::before, *::after { box-sizing: border-box; }
    button { font: inherit; color: inherit; }

    .root {
      background: var(--picker-bg);
      border-radius: var(--picker-radius);
      padding: 20px 24px 16px;
      width: 100%;
      max-width: none;
    }
    .root.desktop { min-width: 360px; }
    .root.mobile {
      padding: 0;
      max-width: none;
    }

    /* Two-month layout needs enough room — set a sensible min-width */
    .months.pair {
      min-width: 640px;
    }

    /* ---------- Tabs ---------- */
    .tabs {
      display: flex;
      gap: 4px;
      padding: 4px;
      background: #f3f4f6;
      border-radius: 999px;
      width: max-content;
      margin: 0 auto 12px;
    }
    .root.mobile .tabs { margin: 16px auto 8px; }
    .tab {
      border: 0;
      background: transparent;
      padding: 8px 18px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 600;
      color: var(--picker-fg-muted);
      cursor: pointer;
      letter-spacing: -0.01em;
      transition: background 160ms cubic-bezier(0.2, 0, 0, 1), color 160ms;
    }
    .tab.active {
      background: #ffffff;
      color: var(--picker-fg);
      box-shadow: 0 1px 3px rgba(0, 53, 95, 0.1);
    }
    .tab:hover:not(.active) { color: var(--picker-fg); }

    /* ---------- Months layout ---------- */
    .months.pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }
    .months.single { display: block; }
    .months.stack {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 60vh;
      overflow-y: auto;
      padding: 0 16px 8px;
      scroll-behavior: smooth;
      overscroll-behavior: contain;
    }

    .month-head {
      display: grid;
      grid-template-columns: 32px 1fr 32px;
      align-items: center;
      margin-bottom: 12px;
    }
    .month-title {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.01em;
      text-align: center;
      margin: 0;
      color: var(--picker-fg);
    }
    .root.mobile .month-title { font-size: 16px; text-align: left; }

    .nav {
      width: 32px; height: 32px;
      border-radius: 999px;
      border: 1px solid var(--picker-border);
      background: #fff;
      display: inline-flex; align-items: center; justify-content: center;
      cursor: pointer;
      color: var(--picker-fg);
      transition: border-color 120ms, background 120ms;
    }
    .nav:hover { border-color: var(--picker-border-strong); background: #fafbfc; }
    .nav-spacer { display: inline-block; width: 32px; height: 32px; }

    .weekdays {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      margin-bottom: 4px;
    }
    .wd {
      font-size: 11px;
      font-weight: 600;
      text-align: center;
      color: var(--picker-fg-muted);
      letter-spacing: 0.02em;
      padding: 6px 0;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      row-gap: 2px;
    }

    /* ---------- Cells ---------- */
    /* The cell is the visual; .cell-inner sits behind for hover/range backgrounds */
    .cell {
      position: relative;
      height: var(--picker-cell-size);
      border: 0;
      background: transparent;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      color: var(--picker-fg);
      font-weight: 500;
      transition: color 120ms;
      padding: 0;
      isolation: isolate;
    }
    .cell::before {
      /* foreground "pill" — covers hover, start, end states */
      content: '';
      position: absolute;
      inset: 0;
      border-radius: var(--picker-radius-cell);
      background: transparent;
      z-index: 0;
      transition: background 120ms cubic-bezier(0.2, 0, 0, 1);
    }
    .cell .num, .cell .price { z-index: 1; }
    .cell.empty { cursor: default; }
    .cell.has-price { gap: 0; }
    .cell .num { font-size: 14px; line-height: 1; font-variant-numeric: tabular-nums; position: relative; }
    .cell.has-price .num { font-size: 13px; }
    .cell .price {
      font-size: 10px;
      line-height: 1.2;
      color: var(--picker-fg-muted);
      font-variant-numeric: tabular-nums;
      font-weight: 500;
      margin-top: 2px;
      position: relative;
    }
    .cell.today .num::after {
      content: '';
      display: block;
      width: 4px; height: 4px;
      border-radius: 50%;
      background: currentColor;
      margin: 1px auto 0;
    }
    .cell:not(.disabled):not(.empty):not(.in-range):not(.start):not(.end):hover::before {
      background: transparent;
      box-shadow: 0 0 0 1px var(--picker-primary) inset;
      border-radius: var(--picker-radius-cell);
    }
    .cell.disabled {
      color: var(--picker-fg-subtle);
      cursor: not-allowed;
      text-decoration: line-through;
      text-decoration-thickness: 1px;
    }
    .cell.disabled .price { color: var(--picker-fg-subtle); }
    .cell.unavailable {
      color: var(--picker-fg-subtle);
      text-decoration: line-through;
    }

    /* range fill — flat rectangle painted behind the row */
    .cell.in-range::before,
    .cell.start::before,
    .cell.end::before {
      background: var(--picker-range-bg);
      border-radius: 0;
    }
    /* keep the rectangle from extending past the row gutters when only one side
       is filled — start cell paints right half only, end cell paints left half only */
    .cell.start::before {
      left: 50%;
    }
    .cell.end::before {
      right: 50%;
    }
    /* When both sides are picked, the range background still flows through —
       so we layer a separate ::after pill on top with the primary fill */
    .cell.start::after,
    .cell.end::after {
      content: '';
      position: absolute;
      inset: 0;
      background: var(--picker-primary);
      z-index: 0;
      transition: background 120ms;
    }
    .cell.start::after { border-radius: var(--picker-radius-cell) 0 0 var(--picker-radius-cell); }
    .cell.end::after   { border-radius: 0 var(--picker-radius-cell) var(--picker-radius-cell) 0; }
    /* If a cell is BOTH start and end (single-day range — shouldn't happen since
       check-out must be after check-in, but handle defensively), full pill. */
    .cell.start.end::after { border-radius: var(--picker-radius-cell); }
    /* When there's no range yet (only check-in selected, no hover), give the
       start cell a full circular pill instead of a half-pill */
    .cell.start.lone::after { border-radius: var(--picker-radius-cell); }
    .cell.start.lone::before { background: transparent; }

    .cell.start, .cell.end {
      color: #fff;
    }
    .cell.start .price, .cell.end .price { color: rgba(255,255,255,0.85); }
    .cell.start:hover::after, .cell.end:hover::after {
      background: var(--picker-primary-hover);
    }

    /* ---------- Footer ---------- */
    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-top: 16px;
      margin-top: 12px;
      border-top: 1px solid var(--picker-border);
    }
    .root.mobile .footer {
      padding: 14px 16px;
      margin-top: 0;
      background: #fff;
      position: sticky;
      bottom: 0;
      border-top: 1px solid var(--picker-border);
    }
    .summary { flex: 1; min-width: 0; }
    .summary-line {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-variant-numeric: tabular-nums;
    }
    .summary-line .dot { color: var(--picker-fg-subtle); }
    .summary-hint {
      font-size: 13px;
      color: var(--picker-fg-muted);
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .min-stay-pill {
      font-size: 11px;
      font-weight: 600;
      color: var(--picker-primary);
      background: var(--picker-primary-soft);
      padding: 2px 8px;
      border-radius: 999px;
      letter-spacing: 0.01em;
    }
    .min-stay-pill.max {
      color: var(--picker-fg);
      background: var(--picker-range-bg);
    }

    .footer-actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .btn-ghost {
      border: 0;
      background: transparent;
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 600;
      color: var(--picker-fg);
      text-decoration: underline;
      text-underline-offset: 3px;
      cursor: pointer;
      border-radius: 8px;
    }
    .btn-ghost:hover { color: var(--picker-primary); }
    .btn-primary {
      border: 0;
      background: var(--picker-fg);
      color: #fff;
      padding: 12px 18px;
      font-size: 14px;
      font-weight: 600;
      border-radius: 10px;
      cursor: pointer;
      transition: background 120ms;
    }
    .btn-primary:hover { background: #00223f; }

    /* ---------- Flexible tab ---------- */
    .flexible {
      padding: 8px 4px 16px;
    }
    .flex-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--picker-fg);
      margin: 8px 0 12px;
      text-align: center;
    }
    .chips {
      display: flex;
      gap: 8px;
      justify-content: center;
      margin-bottom: 24px;
      flex-wrap: wrap;
    }
    .chip {
      border: 1px solid var(--picker-border);
      background: #fff;
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      color: var(--picker-fg);
      transition: border-color 120ms, background 120ms;
    }
    .chip:hover { border-color: var(--picker-fg); }
    .chip.active {
      border-color: var(--picker-fg);
      background: var(--picker-fg);
      color: #fff;
      font-weight: 600;
    }
    .month-chips {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .mchip {
      border: 1px solid var(--picker-border);
      background: #fff;
      padding: 18px 12px;
      border-radius: 12px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 500;
      color: var(--picker-fg-muted);
      transition: border-color 120ms;
    }
    .mchip:hover { border-color: var(--picker-fg); color: var(--picker-fg); }

    /* ---------- Mobile cell sizing ---------- */
    @media (max-width: 720px) {
      :host { --picker-cell-size: 52px; }
    }

    /* focus */
    .cell:focus-visible, .nav:focus-visible, .tab:focus-visible, .chip:focus-visible, .mchip:focus-visible, .btn-ghost:focus-visible, .btn-primary:focus-visible {
      outline: 2px solid var(--picker-primary);
      outline-offset: 2px;
    }
  `;
}

customElements.define('cc-date-range-picker', CCDateRangePicker);

// ============================================================
//  <cc-date-range-input> — convenience trigger that opens the
//  picker in a popover (desktop) or bottom sheet (mobile).
// ============================================================
// Default accommodation types — overridable via .accommodationOptions
const DEFAULT_ACCOMMODATIONS = [
  { id: 'tent',       icon: 'tent',     thumb: 'https://picsum.photos/seed/cc-tent/240/240',     nl: 'Kampeerplaats (tent)',    en: 'Pitch (tent)',          de: 'Stellplatz (Zelt)',         fr: 'Emplacement (tente)' },
  { id: 'caravan',    icon: 'caravan',  thumb: 'https://picsum.photos/seed/cc-caravan/240/240',  nl: 'Caravanplaats',           en: 'Caravan pitch',         de: 'Caravan-Stellplatz',        fr: 'Emplacement caravane' },
  { id: 'camper',     icon: 'camper',   thumb: 'https://picsum.photos/seed/cc-camper/240/240',   nl: 'Camperplaats',            en: 'Camper pitch',          de: 'Wohnmobil-Stellplatz',      fr: 'Emplacement camping-car' },
  { id: 'safaritent', icon: 'safari',   thumb: 'https://picsum.photos/seed/cc-safari/240/240',   nl: 'Safaritent / Glamping',   en: 'Safari tent / Glamping',de: 'Safarizelt / Glamping',     fr: 'Tente safari / Glamping' },
  { id: 'cabin',      icon: 'cabin',    thumb: 'https://picsum.photos/seed/cc-cabin/240/240',    nl: 'Trekkershut',             en: 'Hiker cabin',           de: 'H\u00fctte',                  fr: 'Cabane' },
  { id: 'lodge',      icon: 'lodge',    thumb: 'https://picsum.photos/seed/cc-lodge/240/240',    nl: 'Vakantiehuisje',          en: 'Holiday home',          de: 'Ferienhaus',                fr: 'Maison de vacances' },
];

const ACC_ICONS = {
  tent:    '<path d="M12 4 4 20h16Z"/><path d="M12 4v16"/><path d="m9 20 3-4 3 4"/>',
  caravan: '<rect x="2" y="8" width="16" height="9" rx="2"/><path d="M18 11h3v6h-3"/><circle cx="8" cy="18" r="1.6"/><path d="M2 17h13"/><path d="M9 11v3M14 11v3"/>',
  camper:  '<rect x="2" y="6" width="13" height="11" rx="2"/><path d="M15 9h3l3 4v4h-6"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/><path d="M5 9h6v4H5z"/>',
  safari:  '<path d="M3 19h18"/><path d="m6 19 6-12 6 12"/><path d="M9 19v-4h6v4"/><path d="M12 7V4"/>',
  cabin:   '<path d="m3 12 9-7 9 7v8H3z"/><path d="M10 20v-5h4v5"/><path d="M3 12h18"/>',
  lodge:   '<path d="M4 21V10l8-5 8 5v11"/><path d="M9 21v-6h6v6"/><circle cx="12" cy="12" r="1"/>',
};

const DEFAULT_GUESTS = { adults: 2, children: 0, infants: 0, pets: 0 };

class CCDateRangeInput extends LitElement {
  static properties = {
    locale: { type: String },
    currency: { type: String },
    months: { type: Number },
    minStay: { type: Number, attribute: 'min-stay' },
    maxStay: { type: Number, attribute: 'max-stay' },
    showPrices: { type: Boolean, attribute: 'show-prices' },
    variant: { type: String, reflect: true }, // 'split' | 'single' | 'search-bar'
    checkIn: { type: String, attribute: 'check-in', reflect: true },
    checkOut: { type: String, attribute: 'check-out', reflect: true },
    availability: { type: Object },
    forceMobile: { type: Boolean, attribute: 'force-mobile' },
    accommodationOptions: { type: Array },
    accommodations: { type: Array },
    guests: { type: Object },
    _panel: { state: true }, // null | 'dates' | 'where' | 'who'
  };

  constructor() {
    super();
    this.locale = 'nl';
    this.currency = 'EUR';
    this.months = 2;
    this.minStay = 1;
    this.maxStay = 0;
    this.showPrices = true;
    this.variant = 'split';
    this.checkIn = null;
    this.checkOut = null;
    this.availability = {};
    this.forceMobile = false;
    this.accommodationOptions = DEFAULT_ACCOMMODATIONS;
    this.accommodations = [];
    this.guests = { ...DEFAULT_GUESTS };
    this._panel = null;
    this._docClick = this._docClick.bind(this);
  }

  get _open() { return this._panel === 'dates'; }
  set _open(v) { this._panel = v ? 'dates' : (this._panel === 'dates' ? null : this._panel); }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('mousedown', this._docClick);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('mousedown', this._docClick);
  }
  _docClick(e) {
    if (!this._panel) return;
    if (this.forceMobile || window.matchMedia('(max-width: 720px)').matches) return;
    if (!e.composedPath().includes(this)) this._panel = null;
  }

  _fmtDate(iso) {
    if (!iso) return null;
    return new Intl.DateTimeFormat(intlTag(this.locale), {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(fromISO(iso));
  }

  _onChange(e) {
    this.checkIn = e.detail.checkIn;
    this.checkOut = e.detail.checkOut;
    this.dispatchEvent(new CustomEvent('range-change', { detail: e.detail, bubbles: true, composed: true }));
    if (this.checkIn && this.checkOut) {
      // tiny delay so the user sees the second pick highlight
      setTimeout(() => {
        if (!this.forceMobile && !window.matchMedia('(max-width: 720px)').matches) this._panel = null;
      }, 240);
    }
  }

  // ---------- accommodation helpers ----------
  _accLabel(opt) {
    return opt[this.locale] || opt.en || opt.nl || opt.id;
  }
  _toggleAcc(id) {
    const set = new Set(this.accommodations || []);
    if (set.has(id)) set.delete(id); else set.add(id);
    this.accommodations = [...set];
    this.dispatchEvent(new CustomEvent('accommodation-change', {
      detail: { accommodations: this.accommodations },
      bubbles: true, composed: true,
    }));
  }
  _clearAcc() {
    this.accommodations = [];
    this.dispatchEvent(new CustomEvent('accommodation-change', {
      detail: { accommodations: [] },
      bubbles: true, composed: true,
    }));
  }
  _accSummary(tr) {
    const sel = this.accommodations || [];
    if (!sel.length) return tr.pickAccommodation;
    if (sel.length === 1) {
      const opt = this.accommodationOptions.find((o) => o.id === sel[0]);
      return opt ? this._accLabel(opt) : sel[0];
    }
    return `${sel.length} types`;
  }

  // ---------- guest helpers ----------
  _setGuest(key, delta) {
    const next = { ...this.guests };
    const min = key === 'adults' ? 0 : 0;
    const max = key === 'pets' ? 5 : 16;
    next[key] = Math.max(min, Math.min(max, (next[key] || 0) + delta));
    if (key === 'children' && next[key] > 0 && next.adults === 0) next.adults = 1;
    this.guests = next;
    this.dispatchEvent(new CustomEvent('guests-change', {
      detail: { guests: this.guests },
      bubbles: true, composed: true,
    }));
  }
  _addAdult() { this._setGuest('adults', 1); }
  _addChild() { this._setGuest('children', 1); }
  _clearGuests() {
    this.guests = { adults: 0, children: 0, infants: 0, pets: 0 };
    this.dispatchEvent(new CustomEvent('guests-change', {
      detail: { guests: this.guests },
      bubbles: true, composed: true,
    }));
  }
  _guestSummary(tr) {
    const g = this.guests || {};
    const total = (g.adults || 0) + (g.children || 0);
    if (!total && !g.infants && !g.pets) return tr.addGuests;
    return tr.guestsSummary(g.adults || 0, g.children || 0, g.infants || 0, g.pets || 0);
  }

  _renderSplit(tr) {
    return html`
      <div class="split">
        <button
          class="field ${this._open ? 'open' : ''} ${this.checkIn ? 'filled' : ''}"
          @click=${() => (this._open = !this._open)}
        >
          <span class="lbl">${tr.arrival}</span>
          <span class="val">${this._fmtDate(this.checkIn) || tr.addDates}</span>
        </button>
        <span class="divider"></span>
        <button
          class="field ${this._open ? 'open' : ''} ${this.checkOut ? 'filled' : ''}"
          @click=${() => (this._open = !this._open)}
        >
          <span class="lbl">${tr.departure}</span>
          <span class="val">${this._fmtDate(this.checkOut) || tr.addDates}</span>
        </button>
      </div>
    `;
  }

  _renderSingle(tr) {
    const label =
      this.checkIn && this.checkOut
        ? `${this._fmtDate(this.checkIn)} – ${this._fmtDate(this.checkOut)}`
        : tr.addDates;
    return html`
      <button class="single-field ${this._open ? 'open' : ''} ${this.checkIn ? 'filled' : ''}" @click=${() => (this._open = !this._open)}>
        <span class="lbl">${tr.when}</span>
        <span class="val">${label}</span>
      </button>
    `;
  }

  _renderSearchBar(tr) {
    const accFilled = (this.accommodations || []).length > 0;
    const guestsFilled = ((this.guests?.adults || 0) + (this.guests?.children || 0) + (this.guests?.infants || 0) + (this.guests?.pets || 0)) > 0;
    const togglePanel = (p) => () => { this._panel = this._panel === p ? null : p; };
    return html`
      <div class="search-bar" data-panel=${this._panel || ''}>
        <button class="sb-field ${this._panel === 'where' ? 'open' : ''} ${accFilled ? 'filled' : ''}" @click=${togglePanel('where')}>
          <span class="lbl">${tr.accommodation}</span>
          <span class="val ${accFilled ? '' : 'muted'}">${this._accSummary(tr)}</span>
        </button>
        <span class="sb-divider"></span>
        <button class="sb-field ${this._panel === 'dates' ? 'open' : ''} ${this.checkIn ? 'filled' : ''}" @click=${togglePanel('dates')}>
          <span class="lbl">${tr.when}</span>
          <span class="val ${this.checkIn ? '' : 'muted'}">
            ${this.checkIn && this.checkOut
              ? `${this._fmtDate(this.checkIn)} – ${this._fmtDate(this.checkOut)}`
              : tr.addDates}
          </span>
        </button>
        <span class="sb-divider"></span>
        <button class="sb-field ${this._panel === 'who' ? 'open' : ''} ${guestsFilled ? 'filled' : ''}" @click=${togglePanel('who')}>
          <span class="lbl">${tr.who}</span>
          <span class="val ${guestsFilled ? '' : 'muted'}">${this._guestSummary(tr)}</span>
        </button>
        <button class="sb-cta" aria-label=${tr.search} @click=${() => { this._panel = null; this.dispatchEvent(new CustomEvent('search', { detail: { checkIn: this.checkIn, checkOut: this.checkOut, accommodations: this.accommodations, guests: this.guests }, bubbles: true, composed: true })); }}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
          <span>${tr.search}</span>
        </button>
      </div>
    `;
  }

  _accIcon(name) {
    const inner = ACC_ICONS[name] || ACC_ICONS.tent;
    return html`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" .innerHTML=${inner}></svg>`;
  }

  _renderAccommodationPanel(tr) {
    const sel = new Set(this.accommodations || []);
    return html`
      <div class="panel acc-panel">
        <div class="panel-head">
          <span class="panel-title">${tr.accommodation}</span>
          ${sel.size ? html`<button class="panel-clear" @click=${this._clearAcc}>${tr.clear.replace(/\s+datums?$/i, '').replace(/\s+dates?$/i, '')}</button>` : nothing}
        </div>
        <div class="acc-grid">
          ${this.accommodationOptions.map((opt) => html`
            <button
              class="acc-item ${sel.has(opt.id) ? 'on' : ''}"
              @click=${() => this._toggleAcc(opt.id)}
              aria-pressed=${sel.has(opt.id)}
            >
              <span class="acc-thumb">
                ${opt.thumb
                  ? html`<img src=${opt.thumb} alt="" loading="lazy" />`
                  : html`<span class="acc-icon-fallback">${this._accIcon(opt.icon || 'tent')}</span>`}
              </span>
              <span class="acc-label">${this._accLabel(opt)}</span>
              <span class="acc-check" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-11"/></svg>
              </span>
            </button>
          `)}
        </div>
      </div>
    `;
  }

  _renderGuestRow(key, label, hint, tr) {
    const v = this.guests?.[key] || 0;
    return html`
      <div class="guest-row">
        <div class="guest-info">
          <div class="guest-label">${label}</div>
          <div class="guest-hint">${hint}</div>
        </div>
        <div class="stepper" role="group" aria-label=${label}>
          <button class="step-btn" ?disabled=${v <= 0} @click=${() => this._setGuest(key, -1)} aria-label="-">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>
          </button>
          <span class="step-val" aria-live="polite">${v}</span>
          <button class="step-btn" @click=${() => this._setGuest(key, 1)} aria-label="+">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
          </button>
        </div>
      </div>
    `;
  }

  _renderGuestsPanel(tr) {
    const total = (this.guests?.adults || 0) + (this.guests?.children || 0) + (this.guests?.infants || 0) + (this.guests?.pets || 0);
    return html`
      <div class="panel who-panel">
        <div class="panel-head">
          <span class="panel-title">${tr.who}</span>
          ${total ? html`<button class="panel-clear" @click=${this._clearGuests}>${this.locale === 'nl' ? 'Wissen' : this.locale === 'de' ? 'Zur\u00fccksetzen' : this.locale === 'fr' ? 'Effacer' : 'Clear'}</button>` : nothing}
        </div>
        ${this._renderGuestRow('adults', tr.adultsLabel, tr.adultsHint, tr)}
        ${this._renderGuestRow('children', tr.childrenLabel, tr.childrenHint, tr)}
        ${this._renderGuestRow('infants', tr.infantsLabel, tr.infantsHint, tr)}
        ${this._renderGuestRow('pets', tr.petsLabel, tr.petsHint, tr)}
        <div class="quick-add">
          <button class="qa-btn" @click=${this._addAdult}>${tr.addAdult}</button>
          <button class="qa-btn" @click=${this._addChild}>${tr.addChild}</button>
        </div>
      </div>
    `;
  }

  render() {
    const tr = t(this.locale);
    const isMobile = this.forceMobile;
    const trigger =
      this.variant === 'single'
        ? this._renderSingle(tr)
        : this.variant === 'search-bar'
          ? this._renderSearchBar(tr)
          : this._renderSplit(tr);

    const panel = this._panel;
    const sheetTitle = panel === 'where' ? tr.accommodation
      : panel === 'who' ? tr.who
      : tr.when;

    const panelBody = panel === 'where'
      ? this._renderAccommodationPanel(tr)
      : panel === 'who'
        ? this._renderGuestsPanel(tr)
        : panel === 'dates'
          ? html`
              ${(this.accommodations || []).length === 0
                ? html`<div class="acc-prompt">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>
                    <span>${tr.pickAccFirst}</span>
                    <button class="acc-prompt-go" @click=${() => (this._panel = 'where')}>
                      ${tr.accommodation} →
                    </button>
                  </div>`
                : nothing}
              <cc-date-range-picker
              .locale=${this.locale}
              .currency=${this.currency}
              .months=${this.months}
              .minStay=${this.minStay}
              .maxStay=${this.maxStay}
              .showPrices=${this.showPrices && (this.accommodations || []).length > 0}
              .availability=${(this.accommodations || []).length > 0 ? this.availability : {}}
              .forceMobile=${isMobile}
              .checkIn=${this.checkIn}
              .checkOut=${this.checkOut}
              @range-change=${this._onChange}
              @close-request=${() => (this._panel = null)}
            ></cc-date-range-picker>`
          : nothing;

    return html`
      ${trigger}
      ${panel
        ? html`
            <div class="overlay ${isMobile ? 'mobile' : 'desktop'} ${'panel-' + panel}" @click=${(e) => {
              if (e.target.classList.contains('overlay')) this._panel = null;
            }}>
              <div class="popover ${'pop-' + panel}">
                ${isMobile
                  ? html`
                      <div class="sheet-head">
                        <button class="x" @click=${() => (this._panel = null)} aria-label=${tr.close}>
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
                        </button>
                        <span class="sheet-title">${sheetTitle}</span>
                        <span style="width:32px"></span>
                      </div>
                    `
                  : nothing}
                ${panelBody}
                ${isMobile && panel !== 'dates'
                  ? html`<div class="sheet-foot">
                      <button class="btn-apply" @click=${() => (this._panel = null)}>${tr.apply}</button>
                    </div>`
                  : nothing}
              </div>
            </div>
          `
        : nothing}
    `;
  }

  static styles = css`
    :host {
      --in-bg: #fff;
      --in-fg: #00355f;
      --in-muted: #5e6773;
      --in-subtle: #a2aab6;
      --in-border: #dfe3ea;
      --in-border-strong: #c5ccd6;
      --in-primary: #8f4181;
      --in-radius: 12px;
      --in-shadow: 0 18px 40px rgba(0, 53, 95, 0.14);
      --in-font: "Inter Tight", system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif;

      display: inline-block;
      font-family: var(--in-font);
      color: var(--in-fg);
      position: relative;
      width: 100%;
      max-width: 520px;
      container-type: inline-size;
      container-name: ccinput;
    }
    :host([variant="search-bar"]) {
      max-width: 920px;
    }
    *, *::before, *::after { box-sizing: border-box; }
    button { font: inherit; }

    /* ---------- split (two fields) ---------- */
    .split {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: stretch;
      border: 1px solid var(--in-border);
      border-radius: var(--in-radius);
      background: #fff;
      transition: border-color 120ms;
    }
    .split:hover { border-color: var(--in-border-strong); }
    .field {
      border: 0;
      background: transparent;
      padding: 12px 16px;
      text-align: left;
      cursor: pointer;
      border-radius: var(--in-radius);
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .field.open {
      background: #fff;
      box-shadow: 0 0 0 2px var(--in-fg) inset;
    }
    .divider {
      width: 1px;
      background: var(--in-border);
      margin: 8px 0;
    }
    .lbl {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--in-muted);
    }
    .val {
      font-size: 14px;
      font-weight: 500;
      color: var(--in-subtle);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .field.filled .val { color: var(--in-fg); }

    /* ---------- single field ---------- */
    .single-field {
      display: flex;
      flex-direction: column;
      gap: 2px;
      width: 100%;
      border: 1px solid var(--in-border);
      background: #fff;
      padding: 12px 16px;
      border-radius: var(--in-radius);
      cursor: pointer;
      text-align: left;
    }
    .single-field:hover { border-color: var(--in-border-strong); }
    .single-field.open { box-shadow: 0 0 0 2px var(--in-fg) inset; border-color: transparent; }
    .single-field.filled .val { color: var(--in-fg); }
    .single-field .val { color: var(--in-subtle); font-size: 14px; font-weight: 500; }

    /* ---------- airbnb-style search bar ---------- */
    .search-bar {
      display: grid;
      grid-template-columns: 1.4fr auto 1fr auto 1fr auto;
      align-items: center;
      background: #fff;
      border: 1px solid var(--in-border);
      border-radius: 999px;
      padding: 6px 6px 6px 12px;
      box-shadow: var(--in-shadow);
    }
    .sb-field:first-of-type { padding-left: 28px; }
    .sb-field:nth-of-type(3) ~ .sb-cta { /* keep cta consistent */ }
    .sb-field {
      border: 0;
      background: transparent;
      padding: 14px 20px;
      text-align: left;
      cursor: pointer;
      border-radius: 999px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .sb-field:hover { background: #f3f4f6; }
    .sb-field.open { background: #fff; box-shadow: 0 2px 8px rgba(0, 53, 95, 0.12); }
    .sb-divider {
      width: 1px;
      height: 32px;
      background: var(--in-border);
    }
    .sb-cta {
      margin-left: 12px;
      border: 0;
      background: var(--in-primary);
      color: #fff;
      padding: 0 26px;
      height: 52px;
      border-radius: 999px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      font-weight: 600;
      transition: background 120ms;
    }
    .sb-cta:hover { background: #733567; }
    .val.muted { color: var(--in-subtle); }

    /* ---------- popover / sheet ---------- */
    .overlay.desktop {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      right: 0;
      z-index: 50;
    }
    .overlay.desktop .popover {
      background: #fff;
      border-radius: 24px;
      box-shadow: var(--in-shadow);
      padding: 8px;
      width: max-content;
      max-width: min(900px, 96vw);
      margin: 0 auto;
    }
    /* When variant is search-bar, show the popover under the dates field */
    :host([variant="search-bar"]) .overlay.desktop .popover {
      margin: 0 auto;
    }

    .overlay.mobile {
      position: fixed;
      inset: 0;
      background: rgba(0, 53, 95, 0.45);
      z-index: 100;
      display: flex;
      align-items: flex-end;
      justify-content: stretch;
    }
    .overlay.mobile .popover {
      background: #fff;
      width: 100%;
      max-height: 92vh;
      border-top-left-radius: 20px;
      border-top-right-radius: 20px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: slideUp 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    @keyframes slideUp {
      from { transform: translateY(100%); }
      to   { transform: translateY(0); }
    }
    .sheet-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      border-bottom: 1px solid var(--in-border);
    }
    .sheet-title {
      font-size: 15px;
      font-weight: 700;
      color: var(--in-fg);
    }
    .x {
      width: 32px; height: 32px;
      border-radius: 999px;
      border: 0;
      background: transparent;
      cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center;
      color: var(--in-fg);
    }
    .x:hover { background: #f3f4f6; }

    /* ---------- Container-query vertical layout (narrow space) ---------- */
    @container ccinput (max-width: 720px) {
      .search-bar {
        grid-template-columns: 1fr;
        border-radius: 16px;
        padding: 8px;
      }
      .sb-divider {
        width: auto;
        height: 1px;
        background: var(--in-border);
      }
      .sb-field {
        padding: 12px 14px;
        border-radius: 12px;
      }
      .sb-cta {
        width: 100%;
        justify-content: center;
        height: 48px;
        margin-left: 0;
        margin-top: 4px;
        border-radius: 12px;
      }
    }
    /* Force-mobile flag: same vertical layout regardless of width */
    :host([force-mobile]) .search-bar {
      grid-template-columns: 1fr;
      border-radius: 16px;
      padding: 8px;
    }
    :host([force-mobile]) .sb-divider {
      width: auto;
      height: 1px;
      background: var(--in-border);
    }
    :host([force-mobile]) .sb-field {
      padding: 12px 14px;
      border-radius: 12px;
    }
    :host([force-mobile]) .sb-cta {
      width: 100%;
      justify-content: center;
      height: 48px;
      margin-left: 0;
      margin-top: 4px;
      border-radius: 12px;
    }
    @media (max-width: 720px) {
      .search-bar {
        grid-template-columns: 1fr;
        border-radius: 16px;
        padding: 8px;
        box-shadow: var(--in-shadow);
      }
      .sb-divider {
        width: auto;
        height: 1px;
        background: var(--in-border);
      }
      .sb-field { padding: 12px 14px; border-radius: 12px; }
      .sb-cta { width: 100%; justify-content: center; height: 48px; margin-left: 0; margin-top: 4px; border-radius: 12px; }
    }

    .acc-prompt {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 8px 12px 0;
      padding: 10px 14px;
      background: var(--in-fg);
      color: #fff;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 500;
    }
    .acc-prompt span { flex: 1; min-width: 0; }
    .acc-prompt-go {
      border: 0;
      background: rgba(255,255,255,0.16);
      color: #fff;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .acc-prompt-go:hover { background: rgba(255,255,255,0.26); }
    .overlay.mobile .acc-prompt { margin: 12px 16px 0; }

    /* ---------- Panels (where / who) ---------- */
    .popover.pop-where, .popover.pop-who {
      width: 420px;
      max-width: 96vw;
      padding: 0;
    }
    .overlay.mobile .popover.pop-where,
    .overlay.mobile .popover.pop-who {
      width: 100%;
    }

    .panel {
      padding: 20px 22px 18px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .overlay.mobile .panel { padding: 16px 18px 8px; flex: 1; overflow-y: auto; }

    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .panel-title {
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--in-muted);
    }
    .overlay.mobile .panel-head { display: none; }
    .panel-clear {
      border: 0;
      background: transparent;
      color: var(--in-fg);
      font-size: 12px;
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 3px;
      cursor: pointer;
    }
    .panel-clear:hover { color: var(--in-primary); }

    /* Accommodation grid */
    .acc-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .acc-item {
      position: relative;
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 10px;
      padding: 12px 12px 12px 12px;
      border: 1.5px solid var(--in-border);
      border-radius: 12px;
      background: #fff;
      cursor: pointer;
      text-align: left;
      color: var(--in-fg);
      transition: border-color 120ms, background 120ms, transform 120ms;
    }
    .acc-item:hover { border-color: var(--in-fg); }
    .acc-item.on {
      border-color: var(--in-fg);
      background: #f7f9fc;
    }
    .acc-thumb {
      width: 56px; height: 56px;
      border-radius: 10px;
      overflow: hidden;
      background: var(--cc-navy-100, #eef3f8);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--in-fg);
      flex: none;
      position: relative;
    }
    .acc-thumb img {
      width: 100%; height: 100%;
      object-fit: cover;
      display: block;
    }
    .acc-icon-fallback {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .acc-item.on .acc-thumb {
      box-shadow: 0 0 0 2px var(--in-primary) inset;
    }
    .acc-label {
      font-size: 13px;
      font-weight: 600;
      line-height: 1.25;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .acc-check {
      width: 20px; height: 20px;
      border-radius: 999px;
      border: 1.5px solid var(--in-border-strong);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: transparent;
      flex: none;
      transition: background 120ms, border-color 120ms, color 120ms;
    }
    .acc-item.on .acc-check {
      background: var(--in-primary);
      border-color: var(--in-primary);
      color: #fff;
    }

    /* Guests / Wie */
    .who-panel { gap: 0; }
    .guest-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 4px;
      border-bottom: 1px solid var(--in-border);
    }
    .guest-row:last-of-type { border-bottom: 0; }
    .guest-label {
      font-size: 15px;
      font-weight: 700;
      color: var(--in-fg);
    }
    .guest-hint {
      font-size: 12px;
      color: var(--in-muted);
      margin-top: 2px;
    }
    .stepper {
      display: inline-flex;
      align-items: center;
      gap: 14px;
    }
    .step-btn {
      width: 32px; height: 32px;
      border-radius: 999px;
      border: 1.5px solid var(--in-border-strong);
      background: #fff;
      color: var(--in-fg);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: border-color 120ms, color 120ms, background 120ms;
    }
    .step-btn:hover:not(:disabled) { border-color: var(--in-fg); }
    .step-btn:disabled {
      color: var(--in-subtle);
      border-color: var(--in-border);
      cursor: not-allowed;
    }
    .step-val {
      min-width: 18px;
      text-align: center;
      font-size: 15px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .quick-add {
      display: flex;
      gap: 8px;
      padding: 14px 0 4px;
      border-top: 1px solid var(--in-border);
      margin-top: 4px;
    }
    .qa-btn {
      flex: 1;
      border: 1.5px solid var(--in-border);
      background: #fff;
      padding: 10px 12px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      color: var(--in-fg);
      cursor: pointer;
      transition: border-color 120ms, background 120ms;
    }
    .qa-btn:hover { border-color: var(--in-fg); background: #f7f9fc; }

    .sheet-foot {
      padding: 12px 16px 16px;
      border-top: 1px solid var(--in-border);
      background: #fff;
    }
    .btn-apply {
      width: 100%;
      border: 0;
      background: var(--in-fg);
      color: #fff;
      font-size: 15px;
      font-weight: 700;
      padding: 14px;
      border-radius: 12px;
      cursor: pointer;
    }
    .btn-apply:hover { background: #00223f; }
  `;
}

customElements.define('cc-date-range-input', CCDateRangeInput);

