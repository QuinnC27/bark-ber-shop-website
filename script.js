// =============================================================================
// SALON SETTINGS: edit these to update the whole site. Values marked TODO are
// placeholders until the salon confirms the real details.
// =============================================================================
const SALON = {
  name: "Bark-Ber Shop",
  textPhone: '+18338056084',          // number that receives texts
  textDisplay: '(833) 805-6084',
  email: 'hello@thebarkbershopclt.com',
  addressLines: ['Laurel Oaks Farm Dog Kennel', '16219 Youngblood Rd.', 'Charlotte, NC 28278'],
  instagram: 'https://www.instagram.com/thebarkbershopclt/',
  facebook: 'https://www.facebook.com/TheBarkBerShopCLT',
  appStore: 'https://apps.apple.com/us/app/bark-ber-shop/id6847315029',
  timeZone: 'America/New_York',       // TODO salon's time zone

  // Online booking page (DaySmart, MoeGo, Gingr, Square...). Leave empty to use the
  // on-page request form for every "Book" button.
  // NOTE: DC-2220627 is Barki's DaySmart account; swap in the salon's own link if it gets one.
  bookingUrl: 'https://book.daysmart.com/api/booking/service?DSID=DC-2220627',

  // Free key from https://web3forms.com, which emails form + chat requests to the salon.
  // Leave empty and requests open the visitor's email app instead.
  web3formsKey: '',
  // The Bark-Ber Shop's own OneSignal app (same as the iPhone app). This ID is public; never put the API key here.
  oneSignalAppId: 'c3ba060e-fa7a-4ea9-8f32-494990a1653c',

  // Google tags load only on these hosts, so local previews never send analytics or conversions.
  productionHosts: ['thebarkbershopclt.com', 'www.thebarkbershopclt.com'],

  // Google Analytics 4 measurement ID (G-XXXXXXX). Leave empty to skip analytics.
  gaId: '',

  // Google Ads. Leave empty until the Ads account and its conversion actions exist; missing or
  // malformed values load nothing.
  googleAds: {
    id: '',        // AW-123456789
    leadLabel: '', // label of the "Submit lead form" conversion: an appointment request that reached the salon
    callLabel: '', // optional: label of a "Phone call lead" conversion for taps on the phone number
    // optional: label of a "Book appointment" conversion for clicks through to the online booking page.
    // The booking itself happens on DaySmart and can't be confirmed here, so make this a secondary goal.
    bookingClickLabel: ''
  },

  // Opening hours by day (0 = Sunday). [open, close] in 24h hours, or null when closed.
  hours: { 0: null, 1: null, 2: [8, 17], 3: [8, 17], 4: [8, 17], 5: [8, 17], 6: [8, 17] },

  // Before this moment (midnight in Charlotte on opening day) the shop shows as closed, with this message.
  grandOpening: { from: Date.UTC(2027, 0, 2, 5), label: 'Opens Saturday, January 2nd' },

  // Rotating messages in the top bar; the live open/closed status always shows first.
  // `until` (optional) drops a message after that moment.
  announcements: [
    { text: 'Grand Opening · Saturday, January 2nd', href: '#book', until: Date.UTC(2027, 0, 3, 5) },
    { text: 'New clients welcome · Request your first visit', href: '#book' },
    { text: 'Coming soon: custom dog bandanas', href: 'text' },
    { text: 'Join Barki Social and get $5 off your first groom', href: '#community' },
    { text: 'Get the Bark-Ber Shop app on the App Store', href: 'app' },
    { text: 'Proud Animal Behavior College mentor facility', href: '#abc-partner' },
    { text: 'Nail trims are walk-in friendly when a groomer is free', href: '#services' },
    { text: 'See fresh cuts on Instagram', href: 'instagram' }
  ]
};
// =============================================================================

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function formatHour(h) {
  const suffix = h >= 12 ? 'PM' : 'AM';
  const whole = Math.floor(h);
  const minutes = Math.round((h - whole) * 60);
  return ((whole % 12) || 12) + (minutes ? ':' + String(minutes).padStart(2, '0') : '') + ' ' + suffix;
}

function bookingHref() {
  return SALON.bookingUrl ? withUtm(SALON.bookingUrl) : '#book';
}

// Carry campaign UTMs (or a "website" default) onto the external booking page so its reports show the source.
// A visitor who came from an ad keeps that credit on later visits (saved attribution).
function withUtm(href) {
  try {
    const url = new URL(href);
    const params = new URLSearchParams(window.location.search);
    const saved = readAttribution() || {};
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
    let carried = false;
    keys.forEach(function (k) {
      const value = params.get(k) || saved[k];
      if (value) { url.searchParams.set(k, value); carried = true; }
    });
    if (saved.source === 'google_ads' && !url.searchParams.get('utm_source')) {
      url.searchParams.set('utm_source', 'google');
      url.searchParams.set('utm_medium', 'cpc');
      carried = true;
    }
    if (!carried) {
      url.searchParams.set('utm_source', window.location.hostname || 'website');
      url.searchParams.set('utm_medium', 'website');
    }
    return url.toString();
  } catch (_) {
    return href;
  }
}

const GA_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/;
const ADS_ID_PATTERN = /^AW-\d{6,15}$/;
const ADS_LABEL_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;

function tagConfig() {
  const ads = SALON.googleAds || {};
  const adsId = ADS_ID_PATTERN.test(String(ads.id || '').trim()) ? String(ads.id).trim() : null;
  const label = function (value) { return adsId && ADS_LABEL_PATTERN.test(String(value || '').trim()) ? String(value).trim() : null; };
  return {
    gaId: GA_ID_PATTERN.test(String(SALON.gaId || '').trim()) ? String(SALON.gaId).trim() : null,
    adsId: adsId,
    leadLabel: label(ads.leadLabel),
    callLabel: label(ads.callLabel),
    bookingClickLabel: label(ads.bookingClickLabel)
  };
}

function onProductionHost() {
  // window.__RUDYS_FORCE_TAGS__ lets a local test page exercise the tags; nothing in the site sets it
  return SALON.productionHosts.indexOf(window.location.hostname.toLowerCase()) !== -1 || window.__RUDYS_FORCE_TAGS__ === true;
}

// Analytics events go to GA4 only. Without send_to, every configured tag (including Google Ads)
// would receive them.
function track(name, params) {
  const config = tagConfig();
  if (!window.__RUDYS_TAGS_CONFIGURED__ || !config.gaId || typeof window.gtag !== 'function') return;
  window.gtag('event', name, Object.assign({}, params || {}, { send_to: config.gaId }));
}

// Same phone (or email) on the same day -> same id, so Google Ads counts one lead per person per day
// even if they send both the form and a chat request. It is a salted SHA-256: Google never sees the contact.
function leadTransactionId(contact) {
  const value = String(contact || '').trim().toLowerCase();
  const digits = value.replace(/\D/g, '');
  const key = value.indexOf('@') !== -1 ? value : (digits.length >= 10 ? digits.slice(-10) : '');
  const subtle = window.crypto && window.crypto.subtle;
  if (!key || !subtle) return Promise.resolve(null);
  const day = new Date().toISOString().slice(0, 10);
  return subtle.digest('SHA-256', new TextEncoder().encode('rudys-lead:' + key + ':' + day))
    .then(function (buf) {
      return Array.from(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('').slice(0, 32);
    })
    .catch(function () { return null; });
}

// The conversion Google Ads optimizes for: an appointment request that actually reached the salon.
function trackLeadConversion(contact, kind) {
  const config = tagConfig();
  if (!window.__RUDYS_TAGS_CONFIGURED__ || !config.leadLabel || typeof window.gtag !== 'function') return Promise.resolve(false);
  return leadTransactionId(contact).then(function (transactionId) {
    window.gtag('event', 'conversion', Object.assign(
      { send_to: config.adsId + '/' + config.leadLabel, event_label: kind },
      transactionId ? { transaction_id: transactionId } : {}
    ));
    return true;
  });
}

// Where this visitor came from, kept 90 days (Google's click window) so a lead sent on a later
// visit is still credited. A new paid or tagged visit replaces an older one.
const ATTRIBUTION_KEY = 'rudys-attribution';
const ATTRIBUTION_DAYS = 90;

function readAttribution() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(ATTRIBUTION_KEY) || 'null');
    if (saved && Date.now() - saved.at < ATTRIBUTION_DAYS * 86400000) return saved;
  } catch (_) {}
  return null;
}

(function captureAttribution() {
  const params = new URLSearchParams(window.location.search);
  const clickIds = ['gclid', 'gbraid', 'wbraid'];
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  const found = {};
  clickIds.concat(utmKeys).forEach(function (k) {
    const v = (params.get(k) || '').trim().slice(0, 200);
    if (v) found[k] = v;
  });
  const fromGoogleAds = clickIds.some(function (k) { return found[k]; }) ||
    (/^google$/i.test(found.utm_source || '') && /^(cpc|ppc|paid|paidsearch)$/i.test(found.utm_medium || ''));
  // Ad landing pages (body data-landing-source) label the visit even when the ad URL had no tags
  const landingSource = document.body && document.body.dataset.landingSource;
  if (!Object.keys(found).length && !landingSource) return;
  const source = fromGoogleAds ? 'google_ads' : (found.utm_source ? found.utm_source.toLowerCase() : landingSource);
  try {
    window.localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(Object.assign(
      { source: source, landing: window.location.pathname, at: Date.now() }, found)));
  } catch (_) {}
}());

// Lines added to every request the salon receives, so the salon can see which customers came from ads
function attributionFields() {
  const a = readAttribution();
  const sourceNames = { google_ads: 'Google Ads' };
  const fields = { 'Lead source': a ? (sourceNames[a.source] || a.source) : 'Website (direct or search)' };
  if (a && a.utm_campaign) fields.Campaign = a.utm_campaign;
  if (a && a.utm_term) fields.Keyword = a.utm_term;
  if (a && a.landing && a.landing !== '/') fields['Landing page'] = a.landing;
  // Keep the click id: it lets booked appointments be uploaded to Google Ads as offline conversions later
  if (a && (a.gclid || a.gbraid || a.wbraid)) fields['Google click ID'] = a.gclid || a.gbraid || a.wbraid;
  return fields;
}

// Salon open/closed right now, in the salon's own time zone; shared by the status UI and the chat
function getSalonStatus() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: SALON.timeZone, weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false })
      .formatToParts(new Date())
      .map(function (p) { return [p.type, p.value]; })
  );
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  const minutes = (Number(parts.hour) % 24) * 60 + Number(parts.minute);
  const today = SALON.hours[day];
  if (Date.now() < SALON.grandOpening.from) return { day: day, today: today, isOpen: false, label: SALON.grandOpening.label };
  const isOpen = Boolean(today && minutes >= today[0] * 60 && minutes < today[1] * 60);

  let label;
  if (isOpen) label = 'Open now · until ' + formatHour(today[1]);
  else if (today && minutes < today[0] * 60) label = 'Opens today at ' + formatHour(today[0]);
  else {
    let next = null;
    for (let i = 1; i <= 7 && !next; i++) {
      const d = (day + i) % 7;
      if (SALON.hours[d]) next = { day: d, hours: SALON.hours[d], offset: i };
    }
    label = next
      ? 'Closed now · Opens ' + (next.offset === 1 ? 'tomorrow' : DAY_NAMES[next.day]) + ' at ' + formatHour(next.hours[0])
      : 'Closed now';
  }
  return { day: day, today: today, isOpen: isOpen, label: label };
}

// Google tag: one gtag.js for GA4 and Google Ads, on the production hosts only
(function initGoogleTags() {
  const config = tagConfig();
  const ids = [config.gaId, config.adsId].filter(Boolean);
  if (!ids.length || !onProductionHost() || window.__RUDYS_TAGS_CONFIGURED__) return;
  if (typeof window.gtag !== 'function') {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ids[0]);
    document.head.append(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
  }
  ids.forEach(function (id) { window.gtag('config', id); });
  window.__RUDYS_TAGS_CONFIGURED__ = true;
}());

// Push the settings above into every phone, text, email, address, social, and booking link
(function applySettings() {
  const addressHtml = SALON.addressLines.map(function (line) {
    const span = document.createElement('span');
    span.textContent = line;
    return span.innerHTML;
  }).join('<br>');
  const addressQuery = encodeURIComponent(SALON.addressLines.join(', '));

  document.querySelectorAll('[data-salon-text]').forEach(function (a) {
    a.href = 'sms:' + SALON.textPhone;
    if (/\(\d{3}\)/.test(a.textContent)) a.textContent = SALON.textDisplay;
  });
  document.querySelectorAll('[data-salon-email]').forEach(function (a) { a.href = 'mailto:' + SALON.email; a.textContent = SALON.email; });
  document.querySelectorAll('[data-mail-subject]').forEach(function (a) {
    a.href = 'mailto:' + SALON.email + '?subject=' + encodeURIComponent(a.dataset.mailSubject);
  });
  document.querySelectorAll('[data-salon-address]').forEach(function (el) { el.innerHTML = addressHtml; });
  document.querySelectorAll('[data-salon-directions]').forEach(function (a) { a.href = 'https://www.google.com/maps/search/?api=1&query=' + addressQuery; });
  document.querySelectorAll('[data-salon-map]').forEach(function (f) { f.src = 'https://maps.google.com/maps?q=' + addressQuery + '&z=15&output=embed'; });
  document.querySelectorAll('[data-salon-instagram]').forEach(function (a) { a.href = SALON.instagram; });
  document.querySelectorAll('[data-salon-facebook]').forEach(function (a) { a.href = SALON.facebook; });
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  const href = bookingHref();
  document.querySelectorAll('[data-book]').forEach(function (a) {
    // Service links keep scrolling to the form so the service can be preselected, unless booking is external
    a.href = href;
    if (SALON.bookingUrl) { a.target = '_blank'; a.rel = 'noopener'; }
  });
  document.querySelectorAll('[data-booking-online]').forEach(function (a) {
    if (!SALON.bookingUrl) return;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.hidden = false;
  });
}());

// A click through to the online booking page (DaySmart). The booking itself can't be seen from here.
function trackBookingClick(from) {
  track('book_appointment', { destination: 'online', from: from });
  const config = tagConfig();
  if (window.__RUDYS_TAGS_CONFIGURED__ && config.bookingClickLabel) {
    window.gtag('event', 'conversion', { send_to: config.adsId + '/' + config.bookingClickLabel, event_label: from });
  }
}

// Track calls, texts, and external booking clicks
document.addEventListener('click', function (e) {
  const link = e.target.closest('a[href]');
  if (!link) return;
  const href = link.getAttribute('href') || '';
  if (href.startsWith('tel:')) {
    track('click_call');
    const config = tagConfig();
    if (window.__RUDYS_TAGS_CONFIGURED__ && config.callLabel) window.gtag('event', 'conversion', { send_to: config.adsId + '/' + config.callLabel });
  }
  else if (href.startsWith('sms:')) track('click_text');
  else if (link.hasAttribute('data-book') || link.hasAttribute('data-booking-online')) {
    if (SALON.bookingUrl) trackBookingClick('link');
    else track('book_appointment', { destination: 'form' });
  }
});

// Mobile menu
(function initMenu() {
  const header = document.querySelector('.site-header');
  const nav = header?.querySelector('.site-nav');
  const button = header?.querySelector('.menu-button');
  if (!header || !nav || !button) return;

  // "More" dropdown: opens on click or tap; closes on Escape, an outside click, or choosing a link
  const more = nav.querySelector('[data-nav-more]');
  const moreButton = more?.querySelector('.nav-more-button');
  const setMore = function (open) {
    if (!more) return;
    more.classList.toggle('is-open', open);
    moreButton.setAttribute('aria-expanded', String(open));
  };
  moreButton?.addEventListener('click', function () { setMore(!more.classList.contains('is-open')); });
  document.addEventListener('click', function (e) { if (more && !more.contains(e.target)) setMore(false); });
  more?.addEventListener('focusout', function (e) { if (e.relatedTarget && !more.contains(e.relatedTarget)) setMore(false); });

  const setOpen = function (open) {
    if (!open) setMore(false);
    // The phone menu covers everything below the header, so first bring the header to the top of the screen
    const headerTop = header.getBoundingClientRect().top;
    if (open && headerTop > 0) window.scrollBy({ top: headerTop, behavior: 'instant' });
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  button.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
  nav.querySelectorAll('a').forEach(function (link) { link.addEventListener('click', function () { setOpen(false); }); });
  document.addEventListener('keydown', function (e) { 
    if (e.key !== 'Escape') return;
    if (more?.classList.contains('is-open')) { setMore(false); moreButton.focus(); return; }
    setOpen(false);
  });
  document.addEventListener('click', function (e) {
    if (nav.classList.contains('is-open') && !header.contains(e.target)) setOpen(false);
  });

  const onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}());

// Live status, weekly hours with today highlighted, and the rotating announcement bar
(function initSalonStatus() {
  const status = getSalonStatus();

  document.querySelectorAll('[data-status-text]').forEach(function (el) { el.textContent = status.label; });
  document.querySelectorAll('[data-status-dot]').forEach(function (el) { el.classList.toggle('is-open', status.isOpen); });
  document.querySelectorAll('[data-status-pill]').forEach(function (el) {
    el.textContent = status.isOpen ? 'Open now' : 'Closed now';
    el.classList.toggle('is-open', status.isOpen);
  });

  document.querySelectorAll('[data-hours-list]').forEach(function (list) {
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      const time = document.createElement('span');
      name.textContent = DAY_NAMES[d];
      time.textContent = SALON.hours[d] ? formatHour(SALON.hours[d][0]) + ' – ' + formatHour(SALON.hours[d][1]) : 'Closed';
      if (d === status.day) li.classList.add('is-today');
      li.append(name, time);
      list.append(li);
    });
  });

  const rotator = document.querySelector('[data-announcement-rotator]');
  if (!rotator) return;
  const text = rotator.querySelector('[data-announcement-text]');
  const link = rotator.querySelector('[data-announcement-link]');
  const toggle = rotator.querySelector('[data-announcement-toggle]');
  const toggleIcon = rotator.querySelector('[data-announcement-toggle-icon]');
  const dot = rotator.querySelector('[data-status-dot]');
  const resolve = function (href) {
    if (href === 'instagram') return SALON.instagram;
    if (href === 'app') return SALON.appStore;
    if (href === 'text') return 'sms:' + SALON.textPhone;
    if (href === '#book') return bookingHref();
    return href;
  };
  const rotation = [{ text: status.label, href: bookingHref(), isStatus: true }]
    .concat(SALON.announcements.filter(function (a) { return !a.until || Date.now() < a.until; }).map(function (a) { return { text: a.text, href: resolve(a.href) }; }));
  let index = 0;
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;

  function render(next, animate) {
    index = (next + rotation.length) % rotation.length;
    const item = rotation[index];
    const update = function () {
      text.textContent = item.text;
      link.href = item.href;
      const external = item.href.startsWith('http');
      link.target = external ? '_blank' : '';
      link.rel = external ? 'noopener' : '';
      if (dot) dot.classList.toggle('is-announcement', !item.isStatus);
      text.classList.remove('is-changing');
    };
    if (animate) { text.classList.add('is-changing'); window.setTimeout(update, 180); } else update();
  }
  function schedule() {
    window.clearInterval(timer);
    if (!paused && rotation.length > 1) timer = window.setInterval(function () { render(index + 1, true); }, 5000);
  }
  function updateToggle() {
    toggle.setAttribute('aria-label', paused ? 'Play announcements' : 'Pause announcements');
    toggleIcon.textContent = paused ? '▶' : 'Ⅱ';
  }
  toggle.addEventListener('click', function () { paused = !paused; updateToggle(); schedule(); });
  rotator.addEventListener('mouseenter', function () { window.clearInterval(timer); });
  rotator.addEventListener('mouseleave', schedule);
  rotator.addEventListener('focusin', function () { window.clearInterval(timer); });
  rotator.addEventListener('focusout', schedule);
  render(0, false);
  updateToggle();
  schedule();
}());

// Size picker: swaps every service price to the chosen dog size
(function initSizePicker() {
  const buttons = Array.from(document.querySelectorAll('.size-picker [data-size]'));
  const order = ['s', 'm', 'l', 'xl'];
  if (!buttons.length) return;

  function select(button) {
    const i = order.indexOf(button.dataset.size);
    buttons.forEach(function (b) {
      b.setAttribute('aria-checked', String(b === button));
      b.tabIndex = b === button ? 0 : -1;
    });
    document.querySelectorAll('[data-prices]').forEach(function (el) {
      const amount = el.dataset.prices.split(',')[i];
      const prefix = el.textContent.trim().match(/^(From |\+ )?/)[0];
      el.classList.add('is-changing');
      window.setTimeout(function () { el.textContent = prefix + '$' + amount; el.classList.remove('is-changing'); }, 150);
    });
    try { window.localStorage.setItem('rudys-dog-size', button.dataset.size); } catch (_) {}
  }

  buttons.forEach(function (b, i) {
    b.addEventListener('click', function () { select(b); });
    b.addEventListener('keydown', function (e) {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = buttons[(i + step + buttons.length) % buttons.length];
      next.focus();
      select(next);
    });
  });

  let saved = null;
  try { saved = window.localStorage.getItem('rudys-dog-size'); } catch (_) {}
  const start = buttons.find(function (b) { return b.dataset.size === saved; });
  if (start && saved !== 's') select(start);
  else buttons.forEach(function (b, i) { b.tabIndex = i === 0 ? 0 : -1; });
}());

// Send a request to the salon inbox via Web3Forms, or fall back to the visitor's email app
function sendToSalon(subject, fields) {
  fields = Object.assign({}, fields, attributionFields());
  const body = Object.entries(fields)
    .filter(function (entry) { return entry[1]; })
    .map(function (entry) { return entry[0] + ': ' + entry[1]; })
    .join('\n');

  if (!SALON.web3formsKey) {
    window.location.href = 'mailto:' + SALON.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    return Promise.resolve('mailto');
  }
  return fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(Object.assign({ access_key: SALON.web3formsKey, subject: subject, from_name: SALON.name + ' website' }, fields))
  })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data.success) throw new Error(data.message || 'Send failed');
      return 'sent';
    });
}

// The Bark List: adds the visitor to the salon's OneSignal email list
function joinEmailList(email, firstName) {
  const joined = new Intl.DateTimeFormat('en-CA', { timeZone: SALON.timeZone }).format(new Date()); // YYYY-MM-DD
  return fetch('https://api.onesignal.com/apps/' + SALON.oneSignalAppId + '/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      properties: { tags: { first_name: firstName, bark_list: joined } },
      subscriptions: [{ type: 'Email', token: email, enabled: true }]
    })
  }).then(function (r) {
    if (!r.ok) throw new Error('OneSignal ' + r.status);
    return 'sent';
  });
}

// Appointment request form
(function initBookForm() {
  const form = document.querySelector('[data-book-form]');
  if (!form) return;
  const status = form.querySelector('.form-status');
  const submit = form.querySelector('[type="submit"]');

  // "Book a bath →" style links preselect their service
  document.querySelectorAll('[data-service]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (SALON.bookingUrl) return;
      form.elements.service.value = link.dataset.service;
      window.setTimeout(function () { form.elements.name.focus({ preventScroll: true }); }, 500);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (form.elements.botcheck.checked) return;

    let firstBad = null;
    ['name', 'phone', 'pet'].forEach(function (key) {
      const input = form.elements[key];
      const value = input.value.trim();
      const ok = key === 'phone' ? value.replace(/\D/g, '').length >= 10 : value.length >= 2;
      input.classList.toggle('is-invalid', !ok);
      input.setAttribute('aria-invalid', String(!ok));
      if (!ok && !firstBad) firstBad = input;
    });
    if (firstBad) {
      status.className = 'form-status is-error';
      status.textContent = 'Please add your name, a phone number, and your pet’s name.';
      firstBad.focus();
      return;
    }

    const fields = {
      Name: form.elements.name.value.trim(),
      Phone: form.elements.phone.value.trim(),
      Pet: form.elements.pet.value.trim(),
      Service: form.elements.service.value,
      'Preferred time': form.elements.when.value.trim(),
      Notes: form.elements.notes.value.trim()
    };
    submit.disabled = true;
    status.className = 'form-status';
    status.textContent = 'Sending…';

    sendToSalon('Appointment request: ' + fields.Pet, fields)
      .then(function (result) {
        track('appointment_request', { service: fields.Service, method: result });
        // mailto only opens the visitor's email app, so it can't count as a delivered lead
        if (result === 'sent') trackLeadConversion(fields.Phone, 'form');
        status.className = 'form-status is-ok';
        status.textContent = result === 'sent'
          ? 'Thanks! We’ll text you shortly to confirm a time.'
          : 'Your email app should open with the request ready. Just hit send!';
        if (result === 'sent') form.reset();
      })
      .catch(function () {
        status.className = 'form-status is-error';
        status.textContent = 'That didn’t go through. Please text us at ' + SALON.textDisplay + '.';
      })
      .finally(function () { submit.disabled = false; });
  });
}());

// Request forms on their own pages (/partner/, /careers/, /volunteer/, /gift-cards/).
// Each <form data-request-form="Subject prefix" data-subject-from="fieldName"> is sent to the salon:
// required fields are checked, and every named field is included under its label text.
(function initRequestForms() {
  document.querySelectorAll('[data-request-form]').forEach(function (form) {
    const status = form.querySelector('.form-status');
    const submit = form.querySelector('[type="submit"]');

    function labelFor(el) {
      const label = el.closest('label');
      if (!label) return el.name;
      // A consent box is reported with the exact words the visitor agreed to
      const consent = label.querySelector('[data-consent-text]');
      if (consent) return consent.textContent.trim();
      const text = Array.from(label.childNodes).filter(function (n) { return n.nodeType === 3; }).map(function (n) { return n.textContent; }).join(' ').trim();
      return text || el.name;
    }
    function isValid(el) {
      const value = el.value.trim();
      if (!el.required) return true;
      if (el.type === 'checkbox') return el.checked;
      if (el.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      if (el.type === 'tel') return value.replace(/\D/g, '').length >= 10;
      return value.length >= 2;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.elements.botcheck && form.elements.botcheck.checked) return;

      const inputs = Array.from(form.querySelectorAll('input[name], select[name], textarea[name]')).filter(function (el) { return el.name !== 'botcheck'; });
      let firstBad = null;
      inputs.forEach(function (el) {
        const ok = isValid(el);
        el.classList.toggle('is-invalid', !ok);
        el.setAttribute('aria-invalid', String(!ok));
        if (!ok && !firstBad) firstBad = el;
      });
      if (firstBad) {
        status.className = 'form-status is-error';
        status.textContent = 'Please fill in the highlighted fields.';
        firstBad.focus();
        return;
      }

      const fields = {};
      inputs.forEach(function (el) { fields[labelFor(el)] = el.type === 'checkbox' && !el.checked ? 'No' : el.value.trim(); });
      const subjectEl = form.elements[form.dataset.subjectFrom];
      const subject = form.dataset.requestForm + (subjectEl && subjectEl.value.trim() ? ': ' + subjectEl.value.trim() : '');

      submit.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending…';

      const request = form.hasAttribute('data-email-list')
        ? joinEmailList(form.elements.email.value.trim(), form.elements.name.value.trim())
        : sendToSalon(subject, fields);
      request
        .then(function (result) {
          track('request_form', { form: form.dataset.requestForm, method: result });
          status.className = 'form-status is-ok';
          status.textContent = result === 'sent'
            ? (form.dataset.thanks || 'Thanks! We’ll be in touch soon.')
            : 'Your email app should open with everything filled in. Just hit send!';
          if (result === 'sent') form.reset();
        })
        .catch(function () {
          status.className = 'form-status is-error';
          status.textContent = 'That didn’t go through. Please email us at ' + SALON.email + '.';
        })
        .finally(function () { submit.disabled = false; });
    });
  });
}());

// Gallery lightbox with keyboard and swipe
(function initLightbox() {
  const box = document.querySelector('.lightbox');
  const items = Array.from(document.querySelectorAll('.gallery-item'));
  if (!box || !items.length) return;
  const img = box.querySelector('.lightbox-img');
  const count = box.querySelector('.lightbox-count');
  let index = 0;
  let lastFocus = null;

  const show = function (i) {
    index = (i + items.length) % items.length;
    const source = items[index].querySelector('img');
    img.src = source.currentSrc || source.src;
    img.alt = source.alt;
    count.textContent = (index + 1) + ' / ' + items.length;
  };
  const open = function (i) {
    lastFocus = document.activeElement;
    show(i);
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    box.querySelector('.lightbox-close').focus();
  };
  const close = function () {
    box.hidden = true;
    document.body.style.overflow = '';
    lastFocus?.focus();
  };

  items.forEach(function (item, i) { item.addEventListener('click', function () { open(i); }); });
  box.querySelector('.lightbox-close').addEventListener('click', close);
  box.querySelector('.lightbox-prev').addEventListener('click', function () { show(index - 1); });
  box.querySelector('.lightbox-next').addEventListener('click', function () { show(index + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'Tab') {
      // keep focus inside the viewer
      const focusable = Array.from(box.querySelectorAll('button'));
      const at = focusable.indexOf(document.activeElement);
      e.preventDefault();
      focusable[(at + (e.shiftKey ? -1 : 1) + focusable.length) % focusable.length].focus();
    }
  });

  let touchX = null;
  box.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    touchX = null;
  });
}());

// Live Barki Social community feed: latest public posts, refreshed every 15 seconds while the tab is visible
(function initSocialFeed() {
  const feed = document.querySelector('[data-social-feed]');
  if (!feed) return;
  const fallback = document.querySelector('[data-social-feed-fallback]');
  const statusText = document.querySelector('[data-social-status]');
  const updatedTime = document.querySelector('[data-social-updated]');
  // Add ?localFeed to the page URL to preview against a Barki Social backend on localhost:3001
  const feedUrl = new URLSearchParams(window.location.search).has('localFeed')
    ? 'http://localhost:3001/api/public/feed?limit=7'
    : feed.dataset.feedUrl;
  // Shown when a post has no photo of its own
  const fallbackPictures = [
    { src: '/assets/photos/strip-cream-doodle-720.jpg', alt: 'Smiling cream doodle lying on a bed' },
    { src: '/assets/photos/strip-doodle-puppy-720.jpg', alt: 'Doodle puppy held against a yellow sweater' },
    { src: '/assets/photos/strip-doodle-hat-720.jpg', alt: 'Happy doodle wearing a denim bucket hat' },
    { src: '/assets/photos/strip-red-doodle-720.jpg', alt: "Fluffy red doodle held in its owner's arms" }
  ];
  const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  let hasPosts = false;
  let lastUpdated = null;
  let snapshot = new Map();
  let lastDrawn = '';

  function timeAgo(value) {
    const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
    const ranges = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
    for (const [unit, size] of ranges) {
      if (Math.abs(seconds) >= size) return relativeTime.format(Math.round(seconds / size), unit);
    }
    return 'just now';
  }

  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function externalLink(href, className, text, label) {
    const a = make('a', className, text);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    if (label) a.setAttribute('aria-label', label);
    return a;
  }

  function fallbackPictureFor(post) {
    const key = String(post.id || post.author.handle);
    const hash = Array.from(key).reduce(function (total, ch) { return ((total * 31) + ch.charCodeAt(0)) >>> 0; }, 0);
    return fallbackPictures[hash % fallbackPictures.length];
  }

  // Starter profiles are samples made by Barki Social, not real members; the note above the cards says so
  function isSample(post) {
    return String(post.id).startsWith('mock-') || /\/starter-profiles\//.test(post.author.avatarUrl || '');
  }

  // Line icons, the same ones Barki Social uses (Lucide, ISC license)
  const ICONS = {
    pin: '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    heart: '<path d="M19 14c1.490-1.460 3-3.210 3-5.500A5.500 5.500 0 0 0 16.500 3c-1.760 0-3 .5-4.500 2-1.500-1.500-2.740-2-4.500-2A5.500 5.500 0 0 0 2 8.500c0 2.300 1.500 4.050 3 5.500l7 7Z"/>',
    comment: '<path d="M7.900 20A9 9 0 1 0 4 16.100L2 22Z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.600 13.500 6.800 4M15.400 6.500l-6.800 4"/>'
  };
  function icon(name) {
    const el = make('span', 'bs-icon');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + '</svg>';
    return el;
  }

  function avatarFor(author, className) {
    const letter = function () { return make('span', className, author.displayName.charAt(0).toUpperCase()); };
    if (!author.avatarUrl) return letter();
    const img = document.createElement('img');
    img.className = className;
    img.src = author.avatarUrl;
    img.alt = '';
    img.addEventListener('error', function () { img.replaceWith(letter()); }, { once: true });
    return img;
  }

  // Example cards each get a different one of Barki Social's six starter covers, so no photo repeats
  function coverFor(post, index) {
    if (/\/starter-profiles\//.test(post.author.avatarUrl || '')) {
      return new URL('/starter-profiles/pack-00' + (index % 6 + 1) + '?kind=cover', new URL(post.author.avatarUrl, window.location.href)).href;
    }
    return fallbackPictureFor(post).src;
  }

  const ROLE_EMOJI = { 'Dog owner': '🐶', 'Dog walker': '🦮', 'Dog sitter': '🏡', Groomer: '✂️', 'Grooming salon': '✂️' };

  // A Barki Social profile: cover, picture, Follow, name and @handle, then the latest post
  function cardFor(post, index) {
    const author = post.author;
    const sample = isSample(post);
    const profileUrl = author.profileUrl || post.postUrl;
    const card = make('article', 'bs-card');
    // A color the member picked on Barki Social wins over this card's usual one
    const color = author.color;
    if (color && /^#[0-9a-f]{6}$/i.test(color.pop) && /^#[0-9a-f]{6}$/i.test(color.soft)) {
      card.style.setProperty('--pop', color.pop);
      card.style.setProperty('--soft', color.soft);
    }

    const cover = externalLink(profileUrl, 'bs-cover');
    cover.tabIndex = -1;
    cover.setAttribute('aria-hidden', 'true');
    const coverImage = document.createElement('img');
    coverImage.src = coverFor(post, index);
    coverImage.alt = '';
    coverImage.addEventListener('error', function () { coverImage.src = fallbackPictureFor(post).src; }, { once: true });
    cover.append(coverImage);
    const badge = author.role ? make('span', 'bs-role', (ROLE_EMOJI[author.role] || '🐾') + ' ' + author.role) : null;

    const top = make('div', 'bs-top');
    top.append(avatarFor(author, 'bs-avatar'), externalLink(profileUrl, 'bs-follow', 'Follow', 'Follow ' + author.displayName + ' on Barki Social'));

    const name = make('h3', 'bs-name');
    name.append(externalLink(profileUrl, '', author.displayName));
    if (author.verified) name.append(make('span', 'bs-verified', ' ✓'));
    const handle = make('p', 'bs-handle', '@' + author.handle);

    const head = make('div', 'bs-head');
    head.append(top, name);
    head.append(handle);
    if (author.location) {
      const place = make('p', 'bs-place');
      place.append(icon('pin'), author.location);
      head.append(place);
    }

    const latest = make('div', 'bs-post');
    const bubble = make('div', 'bs-bubble');
    bubble.append(make('p', 'bs-text', post.body || 'Shared a new moment with the pack.'));
    if (!sample) bubble.append(make('p', 'bs-when', timeAgo(post.createdAt)));
    latest.append(bubble);
    const photoUrl = post.media && (post.media.kind === 'VIDEO' ? post.media.posterUrl : post.media.url);
    if (photoUrl) {
      const photo = externalLink(post.postUrl, 'bs-photo', undefined, 'Open this post on Barki Social');
      const img = document.createElement('img');
      img.src = photoUrl;
      img.alt = 'Photo from ' + author.displayName;
      img.addEventListener('error', function () { photo.remove(); }, { once: true });
      photo.append(img);
      if (post.media.kind === 'VIDEO') photo.append(make('span', 'bs-play', '▶'));
      latest.append(photo);
    }

    // Sample posts leave out the counts, because nobody real liked or commented
    const bar = make('div', 'bs-bar');
    [['heart', 'like', 'Like', post.likeCount], ['comment', 'comment', 'Comment', post.commentCount], ['share', 'share', 'Share', 0]].forEach(function (item) {
      const a = externalLink(post.postUrl, 'bs-act bs-' + item[1], undefined, item[2] + ' this post on Barki Social');
      a.append(icon(item[0]), !sample && item[3] ? String(item[3]) : item[2]);
      bar.append(a);
    });
    latest.append(bar);
    card.append(cover);
    if (badge) card.append(badge);
    card.append(head, latest);
    return card;
  }

  function activityMessage(posts) {
    if (!hasPosts) return 'Connected · likes and comments update automatically';
    let newPosts = 0;
    let newLikes = 0;
    let newComments = 0;
    posts.forEach(function (post) {
      const previous = snapshot.get(post.id);
      if (!previous) { newPosts += 1; return; }
      newLikes += Math.max(0, post.likeCount - previous.likeCount);
      newComments += Math.max(0, post.commentCount - previous.commentCount);
    });
    const updates = [];
    if (newPosts) updates.push(newPosts + (newPosts === 1 ? ' new post' : ' new posts'));
    if (newLikes) updates.push(newLikes + (newLikes === 1 ? ' new like' : ' new likes'));
    if (newComments) updates.push(newComments + (newComments === 1 ? ' new comment' : ' new comments'));
    return updates.length ? updates.join(' · ') : 'Watching for new likes, comments, and posts';
  }

  function updateTimestamp() {
    if (!updatedTime || !lastUpdated) return;
    updatedTime.dateTime = lastUpdated.toISOString();
    updatedTime.textContent = 'updated ' + timeAgo(lastUpdated);
  }

  function loadFeed() {
        return fetch(feedUrl, { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error('Feed unavailable');
        return response.json();
      })
      .then(function (data) {
        // Barki Pet Grooming's own posts aren't shown on the Bark-Ber Shop site
        if (Array.isArray(data.posts)) data.posts = data.posts.filter(function (post) { return !post.author || post.author.handle !== 'barki_pet_grooming'; }).slice(0, 6);
        if (!Array.isArray(data.posts) || data.posts.length === 0) throw new Error('No posts');
        if (statusText) statusText.textContent = activityMessage(data.posts);
        // This line is for real members' activity; the note above the cards covers the examples
        if (statusText) statusText.parentElement.hidden = data.posts.every(isSample);
        // Redraw only when something changed, so cards don't jump under the pointer every 15 seconds
        const drawn = JSON.stringify(data.posts);
        if (drawn !== lastDrawn || !data.posts.every(isSample)) {
          feed.classList.toggle('is-first', !hasPosts);
          feed.replaceChildren(...data.posts.map(cardFor));
          lastDrawn = drawn;
        }
        snapshot = new Map(data.posts.map(function (post) { return [post.id, { likeCount: post.likeCount, commentCount: post.commentCount }]; }));
        feed.hidden = false;
        feed.setAttribute('aria-busy', 'false');
        if (fallback) fallback.hidden = true;
        hasPosts = true;
        lastUpdated = new Date(data.updatedAt || Date.now());
        updateTimestamp();
      })
      .catch(function () {
        feed.setAttribute('aria-busy', 'false');
        if (statusText) statusText.textContent = hasPosts
          ? 'Connection interrupted · showing the latest activity'
          : 'The live feed is temporarily unavailable';
        if (!hasPosts) {
          feed.hidden = true;
          if (fallback) fallback.hidden = false;
        }
      });
  }

  loadFeed();
  window.setInterval(function () { if (document.visibilityState === 'visible') loadFeed(); }, 15 * 1000);
  window.setInterval(updateTimestamp, 30 * 1000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') loadFeed(); });
}());

// Fade sections in as they scroll into view
(function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-visible'); }); return; }
  const io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach(function (el) { io.observe(el); });
}());

// Once opening day is over, take the grand opening flyer and its card out of the slideshow.
if (Date.now() >= Date.UTC(2027, 0, 3, 5)) {
  document.querySelectorAll('[data-opening-only]').forEach(function (el) { el.remove(); });
}

// New Year: countdown to midnight in Charlotte, and one burst of confetti as the page opens.
// Runs only while the New Year banner is showing; no confetti with reduced motion.
(function initNewYear() {
  const banner = document.querySelector('[data-ny-banner]');
  if (!banner || banner.hidden) return;
  const midnight = Date.UTC(2027, 0, 1, 5);
  const count = banner.querySelector('[data-ny-count]');
  const put = function (key, n) { count.querySelector('[data-' + key + ']').textContent = n; };
  let timer = null;
  function tick() {
    const left = Math.ceil((midnight - Date.now()) / 1000);
    if (left <= 0) { count.hidden = true; window.clearInterval(timer); return; }
    put('d', Math.floor(left / 86400));
    put('h', Math.floor(left / 3600) % 24);
    put('m', Math.floor(left / 60) % 60);
    put('s', left % 60);
    count.hidden = false;
  }
  timer = window.setInterval(tick, 1000);
  tick();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = 'ny-confetti';
  canvas.setAttribute('aria-hidden', 'true');
  const w = canvas.width = window.innerWidth;
  const h = canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const colors = ['#ffd23f', '#c8232c', '#6db8e8', '#0b1f38', '#fffbf3'];
  const bits = Array.from({ length: Math.min(170, Math.round(w / 6)) }, function (_, i) {
    return { x: Math.random() * w, y: -20 - Math.random() * h * .7, vy: 170 + Math.random() * 190, sway: Math.random() * 6.3, spin: 2 + Math.random() * 5, size: 7 + Math.random() * 7, color: colors[i % colors.length] };
  });
  let start = null;
  function frame(now) {
    if (start === null) start = now;
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, w, h);
    let falling = false;
    bits.forEach(function (b) {
      const y = b.y + b.vy * t;
      if (y > h + 20) return;
      falling = true;
      ctx.save();
      ctx.translate(b.x + Math.sin(b.sway + t * 2) * 26, y);
      ctx.rotate(b.sway + t * b.spin);
      ctx.scale(1, Math.cos(b.sway + t * b.spin * 1.4));
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
      ctx.restore();
    });
    if (falling && t < 12) window.requestAnimationFrame(frame); else canvas.remove();
  }
  window.requestAnimationFrame(frame);
}());

// Hero carousel: cross-fades every 5 seconds, each photo with its own announcement; pauses on hover, keyboard focus, or a hidden tab.
// Arrows, dots, swipe, and the left/right keys move it by hand. No autoplay with reduced motion.
(function initHeroCarousel() {
  const root = document.querySelector('[data-hero-carousel]');
  if (!root) return;
  const slides = Array.from(root.querySelectorAll('.hero-slide'));
  if (slides.length < 2) return;
  const dotsWrap = root.querySelector('[data-hero-dots]');
  const captions = Array.from(root.querySelectorAll('[data-hero-caption]'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let timer = null;
  let paused = false;

  const dots = slides.map(function (_, i) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', 'Show photo ' + (i + 1));
    dot.addEventListener('click', function () { go(i); restart(); });
    dotsWrap.appendChild(dot);
    return dot;
  });

  function go(i) {
    index = (i + slides.length) % slides.length;
    slides.forEach(function (slide, n) {
      const active = n === index;
      slide.classList.toggle('is-active', active);
      if (active) slide.removeAttribute('aria-hidden'); else slide.setAttribute('aria-hidden', 'true');
    });
    dots.forEach(function (dot, n) { dot.setAttribute('aria-current', String(n === index)); });
    // Show the announcement that goes with this photo; hidden ones can't be tabbed to
    captions.forEach(function (cap, n) {
      const active = n === index;
      cap.classList.toggle('is-active', active);
      if (active) { cap.removeAttribute('aria-hidden'); cap.removeAttribute('tabindex'); }
      else { cap.setAttribute('aria-hidden', 'true'); cap.setAttribute('tabindex', '-1'); }
    });
    // Warm up the next photo so the fade never shows a blank frame
    const next = slides[(index + 1) % slides.length].querySelector('img');
    if (next && next.loading === 'lazy') next.loading = 'eager';
  }
  function start() { if (!reduceMotion && !paused && !timer) timer = window.setInterval(function () { go(index + 1); }, 5000); }
  function stop() { window.clearInterval(timer); timer = null; }
  function restart() { stop(); start(); }

  root.querySelector('[data-hero-prev]').addEventListener('click', function () { go(index - 1); restart(); });
  root.querySelector('[data-hero-next]').addEventListener('click', function () { go(index + 1); restart(); });
  root.addEventListener('mouseenter', function () { paused = true; stop(); });
  root.addEventListener('mouseleave', function () { paused = false; start(); });
  root.addEventListener('focusin', function () { paused = true; stop(); });
  root.addEventListener('focusout', function () { paused = false; start(); });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { go(index - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { go(index + 1); e.preventDefault(); }
  });
  let touchX = null;
  root.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 40) { swipedAt = Date.now(); go(index + (dx < 0 ? 1 : -1)); restart(); }
  });
  // Clicking anywhere on a slide opens the same page as the button on its card.
  // The card itself is the real link, so keyboards and screen readers already have it.
  let swipedAt = 0;
  root.addEventListener('click', function (e) {
    if (!e.target.closest('.hero-slide') || Date.now() - swipedAt < 500) return;
    if (captions[index]) captions[index].click();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });

  go(0);
  start();
}());

// Phone action bar: hidden while the hero buttons or the footer are on screen
(function initActionBar() {
  const bar = document.querySelector('[data-action-bar]');
  const watch = [document.querySelector('.hero-actions'), document.querySelector('[data-footer]')].filter(Boolean);
  if (!bar) return;
  const mq = window.matchMedia('(max-width: 860px)');
  const sync = function () { document.body.classList.toggle('has-action-bar', mq.matches); };
  mq.addEventListener('change', sync);
  sync();
  if (!('IntersectionObserver' in window)) return;
  const visible = new Set();
  const io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) { entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target); });
    bar.classList.toggle('is-hidden', visible.size > 0);
  });
  watch.forEach(function (el) { io.observe(el); });
}());

// Chat assistant: answers common questions (hours, prices, booking, location, policies)
// and collects callback, text-back, or email follow-up requests, which go to the salon via sendToSalon.
(function initChat() {
  const status = getSalonStatus();
  const state = { opened: false, mode: null, step: -1, intake: {} };

  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'chat-launcher';
  launcher.setAttribute('aria-expanded', 'false');
  launcher.setAttribute('aria-controls', 'rudy-chat');
  launcher.setAttribute('aria-label', 'Chat with the Bark-Ber Shop');
  launcher.innerHTML = '<img src="/assets/mark-128.webp" alt="" width="34" height="34"><span>Questions? Ask us</span>';

  const panel = document.createElement('section');
  panel.className = 'chat-panel';
  panel.id = 'rudy-chat';
  panel.setAttribute('aria-label', 'Chat with the Bark-Ber Shop');
  panel.innerHTML =
    '<div class="chat-header">' +
      '<img src="/assets/mark-128.webp" alt="" width="42" height="42">' +
      '<div class="chat-title"><strong>Bark-Ber Shop</strong><small><span class="status-dot' + (status.isOpen ? ' is-open' : '') + '"></span><span></span></small></div>' +
      '<button type="button" class="chat-close" aria-label="Close chat">&times;</button>' +
    '</div>' +
    '<div class="chat-log" aria-live="polite"></div>' +
    '<form class="chat-input-row">' +
      '<input type="text" placeholder="Ask about hours, prices, booking…" autocomplete="off" aria-label="Type your message">' +
      '<button type="submit">Send</button>' +
    '</form>';
  panel.querySelector('.chat-title small span:last-child').textContent = status.label;
  document.body.append(launcher, panel);

  const log = panel.querySelector('.chat-log');
  const form = panel.querySelector('.chat-input-row');
  const input = form.querySelector('input');

  function scroll() { log.scrollTop = log.scrollHeight; }
  function addUser(text) {
    const b = document.createElement('div');
    b.className = 'chat-msg user';
    b.textContent = text;
    log.append(b);
    scroll();
  }
  // Bot replies get a short typing indicator so the conversation feels natural
  let queue = Promise.resolve();
  function say(text, options) {
    queue = queue.then(function () {
      return new Promise(function (resolve) {
        const b = document.createElement('div');
        b.className = 'chat-msg bot';
        b.innerHTML = '<span class="chat-typing"><i></i><i></i><i></i></span>';
        log.append(b);
        scroll();
        window.setTimeout(function () {
          b.textContent = text;
          if (options) addOptions(options);
          scroll();
          resolve();
        }, Math.min(900, 300 + text.length * 6));
      });
    });
  }
  function addOptions(options) {
    const row = document.createElement('div');
    row.className = 'chat-options';
    options.forEach(function (option) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.label;
      button.addEventListener('click', function () {
        row.remove();
        addUser(option.label);
        option.onClick();
      });
      row.append(button);
    });
    log.append(row);
    scroll();
  }
  function go(url, channel) {
    return function () {
      track('chat_contact_clicked', { channel: channel });
      if (channel === 'book' && SALON.bookingUrl) trackBookingClick('chat');
      if (url.startsWith('#')) { setOpen(false); document.querySelector(url)?.scrollIntoView({ behavior: 'smooth' }); }
      else if (url.startsWith('http')) window.open(url, '_blank', 'noopener');
      else window.location.href = url;
    };
  }

  const actions = {
    book: { label: SALON.bookingUrl ? 'Book online' : 'Request a time', onClick: go(bookingHref(), 'book') },
    text: { label: 'Text us', onClick: go('sms:' + SALON.textPhone, 'text') },
    textBack: { label: 'Have the salon text me', onClick: function () { startIntake('textBack'); } },
    callback: { label: 'Request a callback', onClick: function () { startIntake('callback'); } },
    email: { label: 'Email follow-up', onClick: function () { startIntake('email'); } },
    prices: { label: 'Prices', onClick: function () { answer('prices'); } },
    hours: { label: 'Hours', onClick: function () { answer('hours'); } },
    location: { label: 'Location', onClick: function () { answer('location'); } }
  };
  function primaryActions() {
    return status.isOpen
      ? [actions.book, actions.text, actions.callback]
      : [actions.book, actions.text, actions.textBack, actions.email];
  }

  const hoursText = [1, 2, 3, 4, 5, 6, 0].map(function (d) {
    return DAY_NAMES[d].slice(0, 3) + ': ' + (SALON.hours[d] ? formatHour(SALON.hours[d][0]) + ' – ' + formatHour(SALON.hours[d][1]) : 'Closed');
  }).join('\n');

  const intents = [
    { key: 'hours', words: ['hour', 'open', 'close', 'today', 'tomorrow', 'weekend', 'saturday', 'sunday', 'monday'],
      reply: function () { return status.label + '.\n\n' + hoursText; }, options: function () { return [actions.book, actions.location]; } },
    { key: 'prices', words: ['price', 'cost', 'how much', '$', 'rate', 'charge', 'expensive', 'cheap'],
      reply: function () { return 'Prices by size (S under 15 lb · M under 40 · L under 70 · XL 70+):\n• Full Groom $90 / $105 / $130 / $160\n• Neat & Tidy $80 / $95 / $105 / $130\n• Full Service Bath $75 / $90 / $105 / $120\n• Puppy Package $75\n• Nail trim $15 · clip & grind $20\n• Add-ons: shed treatment $60, flea treatment $35, nail painting $25, teeth cleaning $20\n\nA $20 matting fee applies to matted coats. Final price depends on coat and temperament.'; },
      options: function () { return [actions.book, actions.text]; } },
    { key: 'location', words: ['where', 'address', 'location', 'direction', 'park', 'find you', 'located'],
      reply: function () { return 'We’re at ' + SALON.addressLines.join(', ') + '.'; },
      options: function () { return [{ label: 'Get directions', onClick: go('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(SALON.addressLines.join(', ')), 'directions') }, actions.hours]; } },
    { key: 'book', words: ['book', 'appointment', 'schedule', 'availability', 'available', 'opening', 'slot', 'reserve'],
      reply: function () { return SALON.bookingUrl ? 'You can book online in about a minute, or reach us directly.' : 'Send a quick request and we’ll text you to confirm a time, or reach us directly.'; },
      options: primaryActions },
    { key: 'nervous', words: ['nervous', 'anxious', 'scared', 'aggressive', 'bite', 'senior', 'old dog', 'reactive', 'rescue'],
      reply: function () { return 'We go at your dog’s pace, with breaks whenever they need one, and never rush. Mention any anxieties or sensitive spots when you book so we can plan ahead.'; },
      options: function () { return [actions.book, actions.text]; } },
    { key: 'vaccines', words: ['vaccin', 'shot', 'rabies', 'bordetella', 'record'],
      reply: function () { return 'We ask for current rabies records; Bordetella is recommended. You can text or email a photo of them before the visit.'; },
      options: function () { return [actions.text, actions.email]; } },
    { key: 'matted', words: ['mat', 'tangle', 'knot', 'shave'],
      reply: function () { return 'Comfort comes first. Heavily matted coats are usually shaved short so the skin can breathe, and a $20 matting fee applies. We always talk with you before starting.'; },
      options: function () { return [actions.book]; } },
    { key: 'cancel', words: ['cancel', 'reschedule', 'late', 'no show', 'change my'],
      reply: function () { return 'Please give us 24 hours’ notice to cancel or reschedule. The quickest way is to text us.'; },
      options: function () { return [actions.text]; } },
    { key: 'duration', words: ['how long', 'take', 'pick up', 'pickup', 'ready', 'drop off', 'drop-off'],
      reply: function () { return 'Most full grooms take 2–3 hours and baths about 1–1.5 hours. We’ll text you a photo as soon as your pup is ready.'; },
      options: function () { return [actions.book]; } },
    { key: 'walkin', words: ['walk in', 'walk-in', 'walkin', 'nail', 'nails'],
      reply: function () { return 'Nail trims ($15) are walk-in friendly whenever a groomer is free. For baths and grooms, booking ahead guarantees your spot.'; },
      options: function () { return [actions.hours, actions.book]; } },
    { key: 'puppy', words: ['puppy', 'pup ', 'first groom', 'first time', 'young'],
      reply: function () { return 'Our Puppy Package is a short, positive first visit for young pups: bath, face and feet tidy, nails, and lots of treats. $75.'; },
      options: function () { return [actions.book]; } },
    { key: 'cats', words: ['cat', 'kitten', 'feline'],
      reply: function () { return 'We specialize in dogs. Text us and we can point you in the right direction for cats.'; },
      options: function () { return [actions.text]; } },
    { key: 'human', words: ['human', 'person', 'talk to', 'speak', 'call me', 'callback', 'someone'],
      reply: function () { return 'Happy to connect you with the team.'; }, options: primaryActions },
    { key: 'thanks', words: ['thank', 'thanks', 'great', 'awesome', 'perfect'],
      reply: function () { return 'Anytime! Give your pup a scratch behind the ears from me. 🐾'; } },
    { key: 'hello', words: ['hi', 'hello', 'hey', 'howdy'],
      reply: function () { return 'Hi there! What can I help with?'; }, options: function () { return [actions.prices, actions.hours, actions.book]; } }
  ];

  function answer(key) {
    const intent = intents.find(function (i) { return i.key === key; });
    say(intent.reply(), intent.options ? intent.options() : null);
    track('chat_answer', { topic: key });
  }

  function match(text) {
    const t = ' ' + text.toLowerCase() + ' ';
    return intents.find(function (intent) {
      return intent.words.some(function (w) { return w.length <= 3 ? new RegExp('\\b' + w.trim() + '\\b').test(t) : t.includes(w); });
    });
  }

  // Intake flows
  const nameStep = { key: 'name', prompt: 'What’s your name?', invalid: 'Please share your name.', validate: function (v) { return v.length >= 2; } };
  const phoneStep = { key: 'phone', prompt: 'What’s the best number to reach you?', invalid: 'Please enter a phone number with at least 10 digits.', validate: function (v) { return v.replace(/\D/g, '').length >= 10; } };
  const emailStep = { key: 'email', prompt: 'What email should we reply to?', invalid: 'That email doesn’t look quite right.', validate: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); } };
  const petStep = { key: 'pet', prompt: 'What’s your pup’s name and breed? (type “skip” to leave it out)', optional: true };
  const noteStep = { key: 'notes', prompt: 'What can we help with? (service, preferred time, questions)', invalid: 'Please add a short note.', validate: function (v) { return v.length >= 3; } };

  function stepsFor(mode) {
    if (mode === 'email') return [nameStep, emailStep, petStep, noteStep];
    return [nameStep, phoneStep, petStep, noteStep];
  }
  const modeTitles = { textBack: 'Text-back request', callback: 'Callback request', email: 'Email follow-up request' };

  function startIntake(mode) {
    state.mode = mode;
    state.step = 0;
    state.intake = {};
    say('Great, a few quick questions and I’ll pass this to the team.');
    say(stepsFor(mode)[0].prompt);
    input.focus();
  }

  function handleIntake(text) {
    const steps = stepsFor(state.mode);
    const step = steps[state.step];
    const value = text.trim();
    if (step.optional && /^skip$/i.test(value)) {
      state.intake[step.key] = '';
    } else if (step.validate && !step.validate(value)) {
      say(step.invalid);
      return;
    } else {
      state.intake[step.key] = value;
    }
    state.step++;
    if (state.step < steps.length) { say(steps[state.step].prompt); return; }

    const mode = state.mode;
    const data = state.intake;
    state.mode = null;
    say('Sending that to the team now…');
    sendToSalon(modeTitles[mode] + ' from ' + data.name, {
      'Request type': modeTitles[mode],
      Name: data.name,
      Phone: data.phone,
      Email: data.email,
      Pet: data.pet,
      Message: data.notes,
      'Sent from': 'Website chat'
    })
      .then(function (result) {
        track('chat_lead_submitted', { type: mode, method: result });
        if (result === 'sent') trackLeadConversion(data.phone || data.email, 'chat');
        say(result === 'sent'
          ? 'Done! Someone from the Bark-Ber Shop will reach out ' + (status.isOpen ? 'shortly' : 'when the salon opens') + '. Anything else?'
          : 'Your email app should open with everything filled in. Just hit send and we’ll get back to you.',
        [actions.prices, actions.hours]);
      })
      .catch(function () {
        say('Hmm, that didn’t send. The fastest way to reach us is a text.', [actions.text]);
      });
  }

  function respond(text) {
    if (state.mode) { handleIntake(text); return; }
    const intent = match(text);
    if (intent) { answer(intent.key); return; }
    say('I’m not sure about that one, but the team can help.', primaryActions());
  }

  function setOpen(open) {
    panel.classList.toggle('is-open', open);
    document.body.classList.toggle('chat-open', open);
    launcher.setAttribute('aria-expanded', String(open));
    if (open && !state.opened) {
      state.opened = true;
      track('chat_opened');
      say('Hi! Welcome to the Bark-Ber Shop 🐾 ' + status.label + '. Ask me about prices, hours, booking, or anything else.', [actions.prices, actions.hours, actions.book, actions.location]);
    }
    if (open) window.setTimeout(function () { input.focus(); }, 200);
    else launcher.focus({ preventScroll: true });
  }

  launcher.addEventListener('click', function () { setOpen(true); });
  panel.querySelector('.chat-close').addEventListener('click', function () { setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) setOpen(false); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    addUser(text);
    respond(text);
  });
}());

// Top app download banner: hide it for good once the visitor closes it
(function initAppBanner() {
  const banner = document.querySelector('[data-app-banner]');
  const close = document.querySelector('[data-app-banner-close]');
  if (!banner) return;
  const storageKey = 'barkber-app-banner-dismissed';
  try { if (window.localStorage.getItem(storageKey)) banner.hidden = true; } catch (error) {}
  if (close) close.addEventListener('click', function () {
    banner.hidden = true;
    try { window.localStorage.setItem(storageKey, '1'); } catch (error) {}
  });
}());
