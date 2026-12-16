// Shared helpers for the Jewish hub category modules (jewish-a.js,
// jewish-b.js, later jewish-c.js … jewish-g.js). Vanilla ES module, no
// dependencies, everything local. Reuses the clean-room engine in
// tools-jewish.js and the licence-clean siddur chunk
// (tools-siddur-ashkenaz.js: CC-BY Metsudah/Davis via Sefaria, Public
// Domain Daat for two sections — see THIRD-PARTY-NOTICES.md).
// Transliteration is not sourced in the chunk, so none is shown.

export const VERSION = '1.73.0';

export const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const pad2 = (n) => String(n).padStart(2, '0');
export const stripNikud = (t) => String(t ?? '')
  .replace(/[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g, '');

export const HALACHIC_NOTICE = '<p class="jewish-note" role="note">🕯️ Halachic notice: '
  + 'calculated times are a guide, not a psak. Zmanim vary by exact location, elevation and '
  + 'halachic opinion — verify lema\'aseh (in practice) with your local Rav / shul calendar. '
  + 'Everything is calculated on this device; nothing is uploaded.</p>';
export const LITURGY_NOTICE = '<p class="jewish-note" role="note">📖 Prayer text is shown in Hebrew first, '
  + 'from an established siddur edition for the nusach you chose (Ashkenaz, Nusach Sefard or '
  + 'Edot HaMizrach) — never a machine or home-made translation. English underneath is only a '
  + 'secondary translation from the named edition; the prayer itself is the Hebrew. Every section '
  + 'names its source edition and licence (see THIRD-PARTY-NOTICES.md). These are core sections, '
  + 'not a complete siddur: missing prayers are labelled as gaps, never faked, and no '
  + 'transliteration is shown unless a sourced edition provides it. Wording differs between '
  + 'communities — follow your own minhag and verify lema\'aseh with your local Rav / shul.</p>';

let seq = 0;
export const nextUid = (prefix) => `${prefix}-${++seq}`;
export const q = (root, s) => root.querySelector(s);
export const qa = (root, s) => [...root.querySelectorAll(s)];
export const val = (root, k) => q(root, `[data-field="${k}"]`)?.value ?? '';
export const checked = (root, k) => Boolean(q(root, `[data-field="${k}"]`)?.checked);

export function field(uid, key, label, inner, hint = '') {
  return `<div class="field"><label for="${uid}-${key}">${esc(label)}</label>${inner}`
    + (hint ? `<p class="field-hint">${esc(hint)}</p>` : '') + '</div>';
}
export const textIn = (uid, key, label, value = '', extra = '', hint = '') => field(uid, key, label,
  `<input id="${uid}-${key}" class="input" data-field="${key}" type="text" value="${esc(value)}" ${extra}>`, hint);
export const numIn = (uid, key, label, value, extra = '', hint = '') => field(uid, key, label,
  `<input id="${uid}-${key}" class="input" data-field="${key}" type="number" value="${esc(value)}" ${extra}>`, hint);
export const dateIn = (uid, key, label, value, hint = '') => field(uid, key, label,
  `<input id="${uid}-${key}" class="input" data-field="${key}" type="date" value="${esc(value)}">`, hint);
export const areaIn = (uid, key, label, value = '', rows = 6, extra = '') => field(uid, key, label,
  `<textarea id="${uid}-${key}" class="textarea" data-field="${key}" rows="${rows}" ${extra}>${esc(value)}</textarea>`);
export function selectIn(uid, key, label, options, value, hint = '') {
  const opts = options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  return field(uid, key, label, `<select id="${uid}-${key}" class="select" data-field="${key}">${opts}</select>`, hint);
}
export const checkIn = (key, label, isChecked = false) =>
  `<label class="check"><input type="checkbox" data-field="${key}"${isChecked ? ' checked' : ''}> ${esc(label)}</label>`;
export const btn = (action, label, primary = false, extra = '') =>
  `<button type="button" class="btn ${primary ? 'btn-primary' : 'btn-ghost'}" data-action="${action}" ${extra}>${esc(label)}</button>`;
export const btnRow = (buttons) => `<div class="row jewish-btn-row btn-group">${buttons}</div>`;
export const outputBox = (uid, label = 'Output (copy / download)', rows = 8, filename = '') => field(uid, 'output', label,
  `<textarea id="${uid}-output" class="textarea output" data-output${filename ? ` data-filename="${esc(filename)}"` : ''} rows="${rows}" readonly aria-live="polite" spellcheck="false"></textarea>`);
export const previewBox = (label) => `<div class="field"><label>${esc(label)}</label><div class="jewish-preview" data-preview aria-live="polite"></div></div>`;
export const statsBox = () => '<div class="stats" data-stats></div>';
export function setStats(root, items) {
  const box = q(root, '[data-stats]');
  if (box) box.innerHTML = items.map(([l, v]) => `<div class="stat"><strong>${esc(v)}</strong><span>${esc(l)}</span></div>`).join('');
}
export const setOutput = (root, text) => { const out = q(root, '[data-output]'); if (out) out.value = String(text ?? ''); };
export const setPreview = (root, html) => { const box = q(root, '[data-preview]'); if (box) box.innerHTML = html; };

// Live wiring: recompute on input/change, dispatch data-action clicks.
// copyOutput/downloadOutput use the hub workspace helpers.
export function wireLive(root, helpers, compute, actions = {}) {
  const update = () => {
    try { compute(); } catch (e) { helpers.setStatus(e.message, 'error'); }
  };
  root.addEventListener('input', update);
  root.addEventListener('change', update);
  root.addEventListener('click', async (e) => {
    const b = e.target.closest?.('[data-action]');
    if (!b || b.dataset.action === 'geo') return;
    try {
      if (b.dataset.action === 'copyOutput') await helpers.copy();
      else if (b.dataset.action === 'downloadOutput') helpers.download();
      else if (actions[b.dataset.action]) await actions[b.dataset.action](b, update);
    } catch (err) { helpers.setStatus(err.message, 'error'); }
  });
  return update;
}
export const copyDownloadRow = () => btnRow(btn('copyOutput', 'Copy output', true) + btn('downloadOutput', 'Download output'));

// Per-mount context: intervals + cancellation (hub calls cleanup on close).
export function makeCtx() {
  const intervals = [];
  let cancelled = false;
  return {
    get cancelled() { return cancelled; },
    every(ms, fn) { const id = setInterval(fn, ms); intervals.push(id); return id; },
    cleanup() { cancelled = true; intervals.forEach(clearInterval); intervals.length = 0; },
  };
}

export function formatCountdownMs(ms) {
  if (!Number.isFinite(ms)) return '';
  if (ms <= 0) return 'now';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (days > 0) return `${days}d ${h}h ${pad2(m)}m`;
  if (h > 0) return `${h}h ${pad2(m)}m ${pad2(s)}s`;
  if (m > 0) return `${m}m ${pad2(s)}s`;
  return `${s}s`;
}

/* ---------------- dates ---------------- */
export const isoOf = ({ y, m, d }) => `${y}-${pad2(m)}-${pad2(d)}`;
export function parseIsoDate(value) {
  const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
}
export function addDays(parts, days) {
  const dt = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + days));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}
export function todayParts(tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date());
    const get = (t) => Number(parts.find((p) => p.type === t)?.value);
    return { y: get('year'), m: get('month'), d: get('day') };
  } catch {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  }
}
export const prettyDate = (parts) => new Date(Date.UTC(parts.y, parts.m - 1, parts.d))
  .toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const dowOf = (parts) => new Date(Date.UTC(parts.y, parts.m - 1, parts.d)).getUTCDay();

export function formatTime(value, tz) {
  if (value == null || value === '') return '—';
  const epoch = value instanceof Date ? value.getTime()
    : typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(epoch)) return String(value);
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone: tz || undefined, hour: '2-digit', minute: '2-digit', hour12: false })
      .format(new Date(epoch));
  } catch {
    return new Date(epoch).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
}
export const epochOf = (value) => (value instanceof Date ? value.getTime()
  : typeof value === 'number' && Number.isFinite(value) ? value : null);

/* ---------------- engine + siddur loading ---------------- */
let enginePromise = null;
export function loadEngine() {
  if (!enginePromise) {
    enginePromise = import(`./tools-jewish.js?v=${VERSION}`)
      .catch((err) => { enginePromise = null; throw err; });
  }
  return enginePromise;
}
export const NUSCHAOT = [
  { id: 'ashkenaz', label: 'Ashkenaz (אשכנז)', file: 'tools-siddur-ashkenaz.js' },
  { id: 'sefard', label: 'Nusach Sefard (נוסח ספרד)', file: 'tools-siddur-sefard.js' },
  { id: 'edot-hamizrach', label: 'Edot HaMizrach (עדות המזרח)', file: 'tools-siddur-edot-hamizrach.js' },
];
export const NUSACH_LS_KEY = 'vorhand-jewish:nusach';
export function savedNusach() {
  try {
    const v = localStorage.getItem(NUSACH_LS_KEY);
    if (NUSCHAOT.some((n) => n.id === v)) return v;
  } catch { /* private mode */ }
  return 'ashkenaz';
}
export function saveNusach(id) {
  try { localStorage.setItem(NUSACH_LS_KEY, id); } catch { /* private mode */ }
}
export const nusachLabel = (id) => (NUSCHAOT.find((n) => n.id === id) || NUSCHAOT[0]).label;
export function nusachPickerHtml(uid, value = savedNusach()) {
  return selectIn(uid, 'nusach', 'Nusach (prayer version)', NUSCHAOT.map((n) => [n.id, n.label]), value,
    'Hebrew text comes from the named siddur edition for this nusach; your choice is remembered on this device.');
}
const siddurPromises = new Map();
export function loadSiddur(nusach = savedNusach()) {
  const entry = NUSCHAOT.find((n) => n.id === nusach) || NUSCHAOT[0];
  if (!siddurPromises.has(entry.id)) {
    siddurPromises.set(entry.id, import(`./${entry.file}?v=${VERSION}`)
      .then((mod) => ({ nusach: entry.id, meta: mod.SIDDUR_META || {}, sections: Array.isArray(mod.SECTIONS) ? mod.SECTIONS : [] }))
      .catch((err) => { siddurPromises.delete(entry.id); throw err; }));
  }
  return siddurPromises.get(entry.id);
}
// Guide steps name Ashkenaz-granularity ids; Sefard/Edot chunks carry
// some prayers as one whole leaf. Resolve + dedupe so a whole-leaf
// section is shown once, never repeated per sub-step.
export const SECTION_FALLBACKS = {
  'barchu-shacharit': 'shema-full', 'yotzer-or': 'shema-full',
  'ahavah-rabbah': 'shema-full', 'shema-shacharit': 'shema-full',
  'emet-veyatziv': 'shema-full',
  'maariv-aravim': 'maariv-shema-full', 'ahavat-olam': 'maariv-shema-full',
  'emet-veemunah': 'maariv-shema-full', 'hashkivenu': 'maariv-shema-full',
  'elokai-netzor': 'amidah-full', 'tachanun-nefilat-apayim': 'tachanun-full',
  'baruch-sheamar': 'pesukei-dezimra-full', 'ashrei': 'ashrei-full',
};
export function resolveSections(chunk, ids) {
  const map = new Map((chunk?.sections || []).map((s) => [s.id, s]));
  const out = []; const seen = new Set();
  for (const rawId of ids || []) {
    const optional = rawId.startsWith('?');
    const id = optional ? rawId.slice(1) : rawId;
    let sec = map.get(id);
    if (!sec && id.startsWith('amidah-')) sec = map.get('amidah-full');
    if (!sec && SECTION_FALLBACKS[id]) sec = map.get(SECTION_FALLBACKS[id]);
    if (sec && sec.id === 'amidah-maariv-full') {
      // whole-leaf Maariv Amidah replaces the granular weekday sections
      for (const s of out) seen.add(s.id);
      out.length = 0; seen.add(sec.id); out.push(sec);
      return out;
    }
    if (sec && !seen.has(sec.id)) { seen.add(sec.id); out.push(sec); }
    else if (!sec && !optional) out.push({ missingId: id });
  }
  return out;
}
export const engineErrorHtml = (err) => '<p class="error">The Jewish calendar engine could not be loaded'
  + (err?.message ? ` (${esc(err.message)})` : '')
  + '. Controls are shown so you can see what this tool does, but results need that file — check your connection and reopen the tool.</p>';

/* ---------------- location picker (shared, remembered locally) ---------------- */
export const LOC_LS_KEY = 'vorhand-jewish:location';
const COMMON_TZ = ['Europe/London', 'Europe/Dublin', 'Europe/Paris', 'Europe/Berlin', 'Europe/Zurich',
  'Europe/Brussels', 'Asia/Jerusalem', 'America/New_York', 'America/Toronto', 'America/Chicago',
  'America/Denver', 'America/Los_Angeles', 'America/Sao_Paulo', 'Africa/Johannesburg',
  'Asia/Dubai', 'Asia/Mumbai', 'Asia/Singapore', 'Australia/Sydney', 'Australia/Melbourne',
  'Pacific/Auckland', 'UTC'];
export const FALLBACK_CITIES = [
  { name: 'London', lat: 51.5074, lon: -0.1278, tz: 'Europe/London', candleMinutes: 18 },
  { name: 'Jerusalem', lat: 31.7767, lon: 35.2345, tz: 'Asia/Jerusalem', candleMinutes: 40 },
];
export function normalizeCities(engine) {
  const raw = engine?.CITIES;
  if (!Array.isArray(raw) || !raw.length) return FALLBACK_CITIES;
  const cities = raw.map((c) => ({
    name: String(c?.name || 'City'), lat: Number(c?.lat), lon: Number(c?.lon),
    tz: String(c?.tz || 'UTC'), candleMinutes: Number(c?.candleMinutes) || 18,
  })).filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lon));
  return cities.length ? cities : FALLBACK_CITIES;
}
export function loadSavedLocation(cities) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(LOC_LS_KEY) || 'null'); } catch { saved = null; }
  const fallback = cities[0] || FALLBACK_CITIES[0];
  if (saved && Number.isFinite(Number(saved.lat)) && Number.isFinite(Number(saved.lon))) {
    return { city: String(saved.city ?? 'custom'), lat: Number(saved.lat), lon: Number(saved.lon), tz: String(saved.tz || fallback.tz) };
  }
  return { city: '0', lat: fallback.lat, lon: fallback.lon, tz: fallback.tz };
}
export function saveLocation(loc) {
  try { localStorage.setItem(LOC_LS_KEY, JSON.stringify(loc)); } catch { /* private mode */ }
}
export function locationPickerHtml(uid, cities, loc) {
  const cityOptions = cities.map((c, i) => [String(i), c.name]).concat([['custom', 'Custom coordinates…']]);
  const tzOptions = [...new Set([loc.tz, ...COMMON_TZ])].map((tz) => [tz, tz.replace(/_/g, ' ')]);
  return '<fieldset class="jewish-location"><legend>Location</legend>'
    + selectIn(uid, 'city', 'City preset', cityOptions, loc.city)
    + '<div class="jewish-grid-3">'
    + numIn(uid, 'lat', 'Latitude', loc.lat, 'step="any" min="-90" max="90"')
    + numIn(uid, 'lon', 'Longitude', loc.lon, 'step="any" min="-180" max="180"')
    + selectIn(uid, 'tz', 'Time zone', tzOptions, loc.tz)
    + '</div>'
    + btnRow(btn('geo', '📍 Use my location (only on click)'))
    + '<p class="field-hint">Presets fill the coordinates; edit them for your exact spot. '
    + 'Your location is remembered only in this browser and never uploaded.</p></fieldset>';
}
export function readLocation(root) {
  const lat = Number(val(root, 'lat'));
  const lon = Number(val(root, 'lon'));
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new Error('Latitude must be a number between -90 and 90.');
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new Error('Longitude must be a number between -180 and 180.');
  const loc = { city: String(val(root, 'city') || 'custom'), lat, lon, tz: String(val(root, 'tz') || 'UTC') };
  saveLocation(loc);
  return loc;
}
export function wireLocation(root, cities, helpers, onChange) {
  const citySel = q(root, '[data-field="city"]');
  citySel?.addEventListener('change', () => {
    const city = cities[Number(citySel.value)];
    if (city) {
      q(root, '[data-field="lat"]').value = String(city.lat);
      q(root, '[data-field="lon"]').value = String(city.lon);
      const tzSel = q(root, '[data-field="tz"]');
      if (tzSel && ![...tzSel.options].some((o) => o.value === city.tz)) {
        const opt = document.createElement('option');
        opt.value = city.tz; opt.textContent = city.tz.replace(/_/g, ' ');
        tzSel.appendChild(opt);
      }
      if (tzSel) tzSel.value = city.tz;
    }
    onChange();
  });
  q(root, '[data-action="geo"]')?.addEventListener('click', () => {
    if (!navigator?.geolocation) { helpers.setStatus('Geolocation is not available in this browser — type coordinates instead.', 'error'); return; }
    helpers.setStatus('Asking your browser for your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        q(root, '[data-field="lat"]').value = String(Math.round(pos.coords.latitude * 1e6) / 1e6);
        q(root, '[data-field="lon"]').value = String(Math.round(pos.coords.longitude * 1e6) / 1e6);
        const cityEl = q(root, '[data-field="city"]');
        if (cityEl) cityEl.value = 'custom';
        try {
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
          const tzSel = q(root, '[data-field="tz"]');
          if (tz && tzSel && [...tzSel.options].some((o) => o.value === tz)) tzSel.value = tz;
        } catch { /* keep chosen tz */ }
        helpers.setStatus('Location set from your device — coordinates stayed on this device.', 'ok');
        onChange();
      },
      (err) => helpers.setStatus(`Could not get your location (${err?.message || 'permission denied'}) — type coordinates instead.`, 'error'),
      { timeout: 10000 },
    );
  });
}

/* ---------------- zmanim rendering ---------------- */
export function zmanimTableHtml(rows, tz, highlightId = '') {
  if (!rows.length) return '<p class="muted">No times returned for this date/location.</p>';
  const body = rows.map((r) => `<tr${r.id && r.id === highlightId ? ' class="jewish-next"' : ''}>`
    + `<td>${esc(r.name || r.id || 'Zman')}${r.hebrew ? ` <span class="jewish-he" dir="rtl" lang="he">${esc(r.hebrew)}</span>` : ''}</td>`
    + `<td class="jewish-time">${esc(formatTime(r.time, tz))}</td>`
    + `<td>${esc(r.opinion || '')}</td>`
    + `<td class="muted small">${esc(r.note || '')}</td></tr>`).join('');
  return '<div class="jewish-table-wrap"><table class="jewish-table"><thead><tr>'
    + '<th scope="col">Zman</th><th scope="col">Time</th><th scope="col">Opinion</th><th scope="col">Note</th>'
    + `</tr></thead><tbody>${body}</tbody></table></div>`;
}
export const zmanimTextLines = (rows, tz) => rows.map((r) =>
  `${r.name || r.id}: ${formatTime(r.time, tz)}${r.opinion ? ` (${r.opinion})` : ''}`);
export const findZman = (rows, id) => rows.find((r) => r.id === id) || null;

/* ---------------- siddur section rendering ---------------- */
export function sectionHtml(section, { nikud = true, translation = true, font = 125, spacing = 170 } = {}) {
  if (!section) return '<p class="muted">Section not in the licence-clean chunk — labelled gap, use your printed siddur.</p>';
  const heParas = (Array.isArray(section.he) ? section.he : [section.he]).filter(Boolean);
  const enParas = Array.isArray(section.en) ? section.en.filter(Boolean) : (section.en ? [section.en] : []);
  const titleHe = section.titleHe
    ? `<span class="jewish-he" dir="rtl" lang="he">${esc(nikud ? section.titleHe : stripNikud(section.titleHe))}</span> ` : '';
  const head = `<h3 class="jewish-section-title">${titleHe}${esc(section.titleEn || section.id)}</h3>`
    + (section.nusach || section.source
      ? `<p class="muted small jewish-source">Nusach: ${esc(section.nusach || '')}`
        + `${section.source ? ` · Source: ${esc(section.source)}` : ''}`
        + `${section.licence ? ` · ${esc(section.licence)}` : ''}</p>` : '');
  if (!heParas.length) {
    return `<article class="jewish-section">${head}`
      + '<div class="jewish-gap" role="note"><strong>Hebrew text not sourced for this section</strong> — '
      + 'any English below is a translation-only reference, not the prayer. Say it in Hebrew from your siddur.</div>'
      + (translation && enParas.length
        ? `<div class="jewish-prayer-en"><p class="muted small"><strong>English translation only (secondary):</strong></p>${enParas.map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : '')
      + '</article>';
  }
  const heHtml = heParas.map((p) => `<p class="jewish-prayer-he" dir="rtl" lang="he" `
    + `style="font-size:${font}%;line-height:${spacing / 100}">${esc(nikud ? p : stripNikud(p))}</p>`).join('');
  const enHtml = translation && enParas.length
    ? `<div class="jewish-prayer-en"><p class="muted small"><strong>English translation (secondary — the prayer is the Hebrew above):</strong></p>${enParas.map((p) => `<p>${esc(p)}</p>`).join('')}</div>`
    : (translation && !enParas.length
      ? '<p class="muted small">No English translation is included for this section in this edition (Hebrew only).</p>' : '');
  return `<article class="jewish-section">${head}${heHtml}${enHtml}</article>`;
}
export function sectionText(section, { nikud = true, translation = true } = {}) {
  if (!section) return '(section not in the licence-clean chunk — gap labelled, not faked)';
  const heParas = (Array.isArray(section.he) ? section.he : [section.he]).filter(Boolean);
  const enParas = Array.isArray(section.en) ? section.en.filter(Boolean) : (section.en ? [section.en] : []);
  const head = `${section.titleHe ? `${nikud ? section.titleHe : stripNikud(section.titleHe)} — ` : ''}${section.titleEn || section.id}`
    + (section.nusach ? `\nNusach: ${section.nusach}${section.source ? ` · Source: ${section.source}` : ''}${section.licence ? ` · ${section.licence}` : ''}` : '');
  if (!heParas.length) {
    return [head, '(Hebrew text not sourced — English below is translation-only reference, not the prayer.)',
      ...(translation && enParas.length ? ['', 'English translation only (secondary):', ...enParas] : [])].join('\n\n');
  }
  return [head,
    ...heParas.map((p) => (nikud ? p : stripNikud(p))),
    ...(translation && enParas.length ? ['', 'English translation (secondary):', ...enParas] : [])].join('\n\n');
}
export const gapHtml = (label) => `<div class="jewish-gap" role="note"><strong>Gap — not in the chunk:</strong> ${esc(label)} `
  + 'Use your printed siddur for this part; nothing is faked here.</div>';
