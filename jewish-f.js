// Jewish hub Category F — Home & Kitchen (tools 76-87). Lazy ES module.
// Trackers, checklists and planners are localStorage-only with JSON
// backup/restore. Timers reuse the site's local alerts (tools-alerts.js
// ringAlarm: sound + vibration + overlay) with an in-page fallback.
// Halachic amounts/customs are labelled opinions — verify lema'aseh
// with your local Rav.
import {
  esc, clamp, HALACHIC_NOTICE, nextUid, q, qa, val, checked,
  textIn, numIn, dateIn, areaIn, selectIn, checkIn, btn, btnRow,
  outputBox, previewBox, statsBox, setStats, setOutput, setPreview,
  wireLive, copyDownloadRow, makeCtx, formatCountdownMs, isoOf,
  parseIsoDate, addDays, todayParts, prettyDate, dowOf, formatTime,
  loadEngine, engineErrorHtml, normalizeCities, loadSavedLocation,
  loadSiddur, sectionHtml, sectionText, gapHtml, nusachPickerHtml,
  savedNusach, saveNusach, nusachLabel, resolveSections, LITURGY_NOTICE,
  locationPickerHtml, readLocation, wireLocation, pad2, VERSION,
} from './jewish-shared.js?v=1.73.0';

export const F_IDS = [
  'kosher-waiting-timers', 'challah-hafrasha', 'mezuzah-and-tefillin-tracker',
  'pre-shabbat-checklist', 'candle-lighting-checklist', 'kitchen-timers',
  'food-bracha-helper', 'maaser-tzedakah-calculator', 'chesed-tracker',
  'hospitality-planner', 'simcha-planner', 'jewish-home-checklist',
];

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const tableHtml = (head, rows) => '<div class="jewish-table-wrap"><table class="jewish-table"><thead><tr>'
  + head.map((h) => `<th scope="col">${esc(h)}</th>`).join('') + '</tr></thead><tbody>'
  + rows.join('') + '</tbody></table></div>';
const money = (n, cur = '£') => `${cur}${(Math.round(Number(n || 0) * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const uidOf = (p) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

let alertsPromise = null;
function loadAlerts() {
  if (!alertsPromise) {
    alertsPromise = import(`./tools-alerts.js?v=${VERSION}`)
      .catch((err) => { alertsPromise = null; throw err; });
  }
  return alertsPromise;
}
// Ring via the shared alerts alarm (sound/vibration/overlay/notification),
// falling back to the hub status line. Only ever called when a timer the
// user started finishes.
async function ringTimer(helpers, title, body) {
  helpers.setStatus(`🔔 ${title} — ${body}`, 'ok');
  try {
    const alerts = await loadAlerts();
    alerts.ringAlarm({ title, body, url: './' });
  } catch { /* in-page status already shown */ }
  try { helpers.alarm?.({ title, body }); } catch { /* ignore */ }
}
const progressHtml = (fraction) => {
  const pct = Math.round(clamp(fraction, 0, 1) * 100);
  return `<div class="jewish-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">`
    + `<div class="jewish-progress-bar" style="width:${pct}%"></div></div>`
    + `<p class="muted small">${pct}% elapsed</p>`;
};

/* ---------------- generic backup/restore ---------------- */
export function validateListBackup(text, kind) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : (data.items || data.entries || data[kind]);
  if (!Array.isArray(list)) throw new Error('Backup must be a JSON array (or an object with an items list).');
  return list.filter((x) => x && typeof x === 'object');
}
const backupFields = (uid) => areaIn(uid, 'import', 'Restore from JSON backup (paste, then press Restore)', '', 3)
  + btnRow(btn('exportJson', 'Export JSON backup') + btn('restore', 'Restore backup (replaces saved list)'));
function backupActions(root, helpers, kind, getList, setList, after) {
  return {
    exportJson: () => {
      setOutput(root, JSON.stringify({ kind, exportedAt: new Date().toISOString(), items: getList() }, null, 2));
      helpers.setStatus('Backup JSON is in the output box — copy or download it.', 'ok');
    },
    restore: () => {
      const text = val(root, 'import').trim();
      if (!text) throw new Error('Paste a JSON backup first.');
      setList(validateListBackup(text, kind));
      helpers.setStatus('Backup restored on this device.', 'ok');
      after();
    },
  };
}

/* Prayer text block: Hebrew first from the chosen nusach's siddur
   edition (licence-clean chunk), English secondary. Gaps labelled. */
function prayerBlockHtml(uid, label) {
  return nusachPickerHtml(uid)
    + `<div class="field"><label>${esc(label)}</label><div class="jewish-preview" data-prayer aria-live="polite"><p class="muted">Loading siddur text…</p></div></div>`;
}
function wirePrayerBlock(root, helpers, ids, onText) {
  let token = 0;
  async function load() {
    const nusach = val(root, 'nusach') || savedNusach();
    saveNusach(nusach);
    const my = ++token;
    const box = q(root, '[data-prayer]');
    try {
      const chunk = await loadSiddur(nusach);
      if (my !== token || !box) return;
      const resolved = resolveSections(chunk, typeof ids === 'function' ? ids() : ids);
      box.innerHTML = `<p class="muted small">Nusach: ${esc(nusachLabel(chunk.nusach))} — Hebrew first, English secondary translation only.</p>`
        + resolved.map((sec) => sec.missingId
          ? gapHtml(`"${sec.missingId}" is not sourced for ${nusachLabel(chunk.nusach)} in a licence-clean edition here — say it in Hebrew from your siddur.`)
          : sectionHtml(sec, {})).join('');
      if (onText) onText(resolved.filter((s) => !s.missingId).map((s) => sectionText(s, {})).join('\n\n'));
    } catch (e) {
      if (box) box.innerHTML = `<p class="error">Siddur text failed to load (${esc(e.message)}) — say it from your siddur.</p>`;
    }
  }
  q(root, '[data-field="nusach"]')?.addEventListener('change', load);
  load();
  return load;
}

/* ---------------- 76 Kosher Waiting Timers ---------------- */
export const WAITING_CUSTOMS = [
  { id: '6h', label: '6 hours (most common)', minutes: 360 },
  { id: '5.5h', label: '5½ hours (some customs)', minutes: 330 },
  { id: '5h', label: '5 hours (some customs)', minutes: 300 },
  { id: '3h', label: '3 hours (German / Yekke custom)', minutes: 180 },
  { id: '1h', label: '1 hour (Dutch custom)', minutes: 60 },
  { id: 'custom', label: 'Custom minutes…', minutes: null },
];
export function waitingEnd(startMs, minutes) {
  return startMs + Math.max(0, Number(minutes) || 0) * 60000;
}
function localInputValue(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function mountWaiting(root, helpers) {
  const uid = nextUid('jf');
  const ctx = makeCtx();
  let alarmCancel = null;
  root.innerHTML = '<p class="muted small">Meat-to-milk waiting timers by custom, with a live countdown and a local alarm. '
    + 'Customs differ (6h, 5½h, 3h, 1h…) and hard cheese / pareve cases have their own rules — follow your custom and ask your Rav when unsure.</p>'
    + '<div class="jewish-grid-3">'
    + selectIn(uid, 'direction', 'Direction', [
      ['meat-milk', 'Meat → milk'], ['milk-meat', 'Milk → meat'],
      ['hard-cheese-meat', 'Hard cheese → meat'], ['pareve', 'Pareve (no wait — info)'],
    ], 'meat-milk')
    + selectIn(uid, 'custom', 'Waiting custom', WAITING_CUSTOMS.map((c) => [c.id, c.label]), '6h')
    + numIn(uid, 'customMinutes', 'Custom minutes', 360, 'min="0" max="1440" step="5"')
    + '</div>'
    + `<div class="field"><label for="${uid}-start">Finished eating at</label>`
    + `<input id="${uid}-start" class="input" data-field="start" type="datetime-local" value="${localInputValue(Date.now())}"></div>`
    + btnRow(btn('now', '⏱ Finished just now', true) + btn('alarm', '🔔 Alarm me when the wait ends')
      + btn('cancelAlarm', 'Cancel alarm'))
    + '<p class="jewish-countdown" data-countdown aria-live="polite"></p>'
    + statsBox() + previewBox('Waiting time')
    + outputBox(uid, 'Waiting time (copy / download)', 6, 'kosher-waiting.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  function waitMinutes() {
    const dir = val(root, 'direction');
    if (dir === 'pareve') return 0;
    if (dir === 'milk-meat') return 0; // rinse mouth / eat pareve; no timed wait in most customs
    const custom = WAITING_CUSTOMS.find((c) => c.id === val(root, 'custom'));
    if (custom && custom.minutes != null) return custom.minutes;
    return clamp(Number(val(root, 'customMinutes')) || 0, 0, 1440);
  }
  function compute() {
    const startMs = Date.parse(val(root, 'start'));
    const mins = waitMinutes();
    const dir = val(root, 'direction');
    const endMs = Number.isFinite(startMs) ? waitingEnd(startMs, mins) : null;
    const remaining = endMs == null ? null : endMs - Date.now();
    const fmt = (ms) => new Date(ms).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
    setStats(root, [
      ['Wait', mins ? `${Math.floor(mins / 60)}h ${pad2(mins % 60)}m` : 'No timed wait'],
      ['Finished', Number.isFinite(startMs) ? fmt(startMs) : '—'],
      ['Can eat from', endMs ? fmt(endMs) : '—'],
      ['Remaining', remaining == null ? '—' : (remaining <= 0 ? 'Done ✓' : formatCountdownMs(remaining))],
    ]);
    const cd = q(root, '[data-countdown]');
    if (cd) cd.textContent = remaining == null ? ''
      : remaining <= 0 ? '✅ Waiting time complete.'
        : `⏳ ${formatCountdownMs(remaining)} left — until ${fmt(endMs)}`;
    const note = dir === 'milk-meat'
      ? 'After milk before meat, most customs require rinsing the mouth / eating something pareve and washing hands, with no timed wait — except hard/aged cheese, which many treat like meat (choose “Hard cheese → meat”).'
      : dir === 'pareve'
        ? 'Pareve food needs no waiting time either way (watch for meat/milk absorbed in cooking — ask your Rav).'
        : 'The wait is normally counted from when you finished eating the meat (some count from the end of the meal). Customs and opinions vary.';
    setPreview(root, `<p>${esc(note)}</p>`
      + (endMs && mins ? progressHtml(1 - Math.max(0, remaining) / (mins * 60000)) : ''));
    setOutput(root, [
      `Direction: ${dir}`, `Wait: ${mins} minutes`,
      `Finished: ${Number.isFinite(startMs) ? new Date(startMs).toLocaleString('en-GB') : '—'}`,
      `Can eat from: ${endMs ? new Date(endMs).toLocaleString('en-GB') : '—'}`,
      note, 'Verify lema\'aseh with your local Rav.',
    ].join('\n'));
    return { endMs, mins };
  }
  const update = wireLive(root, helpers, compute, {
    now: () => { q(root, '[data-field="start"]').value = localInputValue(Date.now()); update(); },
    alarm: () => {
      const { endMs } = compute();
      if (!endMs || endMs <= Date.now()) throw new Error('The wait has already finished (or no start time set).');
      if (alarmCancel) alarmCancel();
      alarmCancel = helpers.scheduleAlert({
        at: endMs, title: 'Kosher waiting time complete',
        body: 'You can eat milk/meat now (per your custom).', tag: 'lazer-waiting',
        onFire: () => ringTimer(helpers, 'Kosher waiting time complete', 'The wait you set has ended.'),
      });
      helpers.setStatus('Alarm set — keep this tab/app open for it to ring.', 'ok');
    },
    cancelAlarm: () => { if (alarmCancel) { alarmCancel(); alarmCancel = null; } helpers.setStatus('Alarm cancelled.', 'ok'); },
  });
  ctx.every(1000, update);
  update();
  return { cleanup() { ctx.cleanup(); if (alarmCancel) alarmCancel(); } };
}

/* ---------------- 77 Challah Hafrasha ---------------- */
export const CHALLAH_OPINIONS = [
  { id: 'common', label: 'Common: separate from ~1.2kg (no bracha), bracha from ~1.666kg', separateG: 1200, brachaG: 1666 },
  { id: 'strict', label: 'Stricter bracha threshold ~1.25kg (some opinions)', separateG: 1200, brachaG: 1250 },
  { id: 'custom', label: 'Custom thresholds…', separateG: null, brachaG: null },
];
export function challahCalc(flourG, opinion = CHALLAH_OPINIONS[0]) {
  const g = Math.max(0, Number(flourG) || 0);
  const separateG = opinion.separateG ?? 1200;
  const brachaG = opinion.brachaG ?? 1666;
  return {
    flourG: g, separateG, brachaG,
    status: g >= brachaG ? 'bracha' : g >= separateG ? 'separate-no-bracha' : 'below',
    toSeparate: Math.max(0, separateG - g),
    toBracha: Math.max(0, brachaG - g),
    cupsApprox: Math.round((g / 120) * 10) / 10,
  };
}
function mountChallah(root, helpers) {
  const uid = nextUid('jf');
  root.innerHTML = '<p class="muted small">Flour amounts and hafrashat challah thresholds, with opinions labelled. '
    + 'Thresholds are by flour weight (the shiur is classically 43.2 eggs\' volume); opinions differ, and dough composition/ownership matter — ask your Rav for your case.</p>'
    + '<div class="jewish-grid-3">'
    + numIn(uid, 'flour', 'Flour (grams)', 1666, 'min="0" max="20000" step="1"')
    + numIn(uid, 'cups', '…or cups (approx. 120g/cup)', '', 'min="0" step="0.25" placeholder="cups"')
    + selectIn(uid, 'opinion', 'Opinion', CHALLAH_OPINIONS.map((o) => [o.id, o.label]), 'common')
    + numIn(uid, 'sepG', 'Custom: separate from (g)', 1200, 'min="0" step="1"')
    + numIn(uid, 'brachaG', 'Custom: bracha from (g)', 1666, 'min="0" step="1"')
    + numIn(uid, 'loaves', 'Loaves / rolls planned', 2, 'min="1" max="100" step="1"')
    + '</div>'
    + statsBox() + previewBox('Hafrasha guidance') + prayerBlockHtml(uid, 'Hafrashat challah bracha — Hebrew first')
    + outputBox(uid, 'Challah hafrasha (copy / download)', 8, 'challah-hafrasha.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  function compute() {
    let flourG = Number(val(root, 'flour')) || 0;
    const cups = Number(val(root, 'cups'));
    if (cups > 0) flourG = Math.round(cups * 120);
    let opinion = CHALLAH_OPINIONS.find((o) => o.id === val(root, 'opinion')) || CHALLAH_OPINIONS[0];
    if (opinion.id === 'custom') {
      opinion = { ...opinion, separateG: Number(val(root, 'sepG')) || 1200, brachaG: Number(val(root, 'brachaG')) || 1666 };
    }
    const r = challahCalc(flourG, opinion);
    const loaves = clamp(Number(val(root, 'loaves')) || 1, 1, 100);
    const verdict = r.status === 'bracha'
      ? 'Separate challah WITH a bracha (per the selected opinion).'
      : r.status === 'separate-no-bracha'
        ? 'Separate challah WITHOUT a bracha (per the selected opinion — between the thresholds).'
        : 'Below the separation threshold (per the selected opinion) — no hafrasha.';
    setStats(root, [['Flour', `${r.flourG}g (~${r.cupsApprox} cups)`],
      ['Separate from', `${r.separateG}g`], ['Bracha from', `${r.brachaG}g`],
      ['Per loaf', `${Math.round(r.flourG / loaves)}g flour`]]);
    setPreview(root, `<p><strong>${esc(verdict)}</strong></p>`
      + `<p class="muted small">Opinion shown: ${esc(opinion.label)}. Cup conversion (~120g/cup) is approximate — weigh flour for accuracy. `
      + 'The separated piece is traditionally at least a kezayit-sized piece in some customs / a small piece in others, and is disposed of respectfully (not eaten); '
      + 'in Eretz Yisrael and for commercial/owned dough the rules differ. Verify lema\'aseh with your local Rav.</p>');
    setOutput(root, [
      `Flour: ${r.flourG}g (approx. ${r.cupsApprox} cups at 120g/cup)`,
      `Opinion: ${opinion.label}`,
      verdict,
      ...(r.toSeparate ? [`${r.toSeparate}g more flour reaches the separation threshold.`] : []),
      ...(r.status !== 'bracha' && r.toBracha ? [`${r.toBracha}g more flour reaches the bracha threshold.`] : []),
      'Verify lema\'aseh with your local Rav.',
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  wirePrayerBlock(root, helpers, ['bracha-challah']);
  return { cleanup() {} };
}

/* ---------------- generic tracker/planner scaffolding ---------------- */
function trackerShell(root, intro, fields, previewLabel, outputLabel, filename, uid) {
  root.innerHTML = `<p class="muted small">${esc(intro)}</p>` + fields
    + statsBox() + previewBox(previewLabel)
    + backupFields(uid)
    + outputBox(uid, outputLabel, 10, filename)
    + copyDownloadRow() + HALACHIC_NOTICE;
}

/* 78 Mezuzah & Tefillin Tracker */
export function addMonthsIso(iso, months) {
  const p = parseIsoDate(iso);
  if (!p) return '';
  const d = new Date(Date.UTC(p.y, p.m - 1 + Math.round(months), p.d));
  return isoOf({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() });
}
export function checkDueStatus(item, todayIso) {
  const due = addMonthsIso(item.lastChecked, item.intervalMonths);
  if (!due) return { due: '', status: 'unknown', days: null };
  const days = Math.round((Date.parse(due) - Date.parse(todayIso)) / 86400000);
  return { due, days, status: days < 0 ? 'overdue' : days <= 60 ? 'due-soon' : 'ok' };
}
const MEZ_KEY = 'vorhand-jewish:mezuzah-tefillin';
function mountMezuzah(root, helpers) {
  const uid = nextUid('jf');
  let items = store.get(MEZ_KEY, []);
  if (!Array.isArray(items)) items = [];
  trackerShell(root, 'Track mezuzah and tefillin checking dates. Mezuzot are commonly checked twice in seven years (every ~42 months); tefillin checking customs vary — set your own interval and ask your Rav/sofer.',
    '<div class="jewish-grid-3">'
    + selectIn(uid, 'type', 'Item', [['mezuzah', 'Mezuzah'], ['tefillin', 'Tefillin']], 'mezuzah')
    + textIn(uid, 'label', 'Label / door', '', 'placeholder="e.g. Front door"')
    + dateIn(uid, 'lastChecked', 'Last checked', isoOf(todayParts()))
    + numIn(uid, 'interval', 'Check every (months)', 42, 'min="1" max="120" step="1"')
    + textIn(uid, 'sofer', 'Sofer / notes', '')
    + '</div>'
    + btnRow(btn('add', '➕ Add item', true)),
    'Your items', 'Mezuzah & tefillin (copy / download)', 'mezuzah-tefillin.txt', uid);
  root.insertAdjacentHTML('beforeend', prayerBlockHtml(uid, 'Mezuzah and tefillin brachot — Hebrew first') + LITURGY_NOTICE);
  const save = () => store.set(MEZ_KEY, items);
  function compute() {
    const todayIso = isoOf(todayParts());
    const rows = items.map((it) => ({ it, ...checkDueStatus(it, todayIso) }))
      .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    setStats(root, [['Items', String(items.length)],
      ['Overdue', String(rows.filter((r) => r.status === 'overdue').length)],
      ['Due soon', String(rows.filter((r) => r.status === 'due-soon').length)],
      ['Next due', rows[0]?.due || '—']]);
    setPreview(root, rows.length ? tableHtml(['Item', 'Last checked', 'Next due', 'Status', ''], rows.map(({ it, due, status, days }) =>
      `<tr><td><strong>${esc(it.type === 'tefillin' ? 'Tefillin' : 'Mezuzah')}</strong> ${esc(it.label)}${it.sofer ? `<br><span class="muted small">${esc(it.sofer)}</span>` : ''}</td>`
      + `<td>${esc(it.lastChecked)}</td><td>${esc(due)}</td>`
      + `<td>${status === 'overdue' ? `🔴 overdue ${Math.abs(days)}d` : status === 'due-soon' ? `🟠 due in ${days}d` : `🟢 in ${days}d`}</td>`
      + `<td>${btn('checkedToday', 'Checked today', false, `data-id="${esc(it.id)}"`)} ${btn('remove', 'Remove', false, `data-id="${esc(it.id)}"`)}</td></tr>`))
      : '<p class="muted">No items yet — add your mezuzot and tefillin above. Saved only on this device.</p>');
    setOutput(root, rows.length ? rows.map(({ it, due, status }) =>
      `${it.type} ${it.label}: last checked ${it.lastChecked}, next due ${due} (${status})`).join('\n')
      : 'No mezuzah/tefillin items saved yet.');
  }
  wirePrayerBlock(root, helpers, ['bracha-mezuzah', 'bracha-tefillin']);
  const update = wireLive(root, helpers, compute, {
    add: () => {
      const label = val(root, 'label').trim();
      if (!label) throw new Error('Give the item a label (e.g. Front door).');
      items.push({
        id: uidOf('mez'), type: val(root, 'type'), label,
        lastChecked: val(root, 'lastChecked') || isoOf(todayParts()),
        intervalMonths: clamp(Number(val(root, 'interval')) || 42, 1, 120),
        sofer: val(root, 'sofer').trim(),
      });
      save(); helpers.setStatus('Saved on this device.', 'ok'); update();
    },
    checkedToday: (b) => {
      const it = items.find((x) => x.id === b.dataset.id);
      if (it) { it.lastChecked = isoOf(todayParts()); save(); }
      update();
    },
    remove: (b) => { items = items.filter((x) => x.id !== b.dataset.id); save(); update(); },
    ...backupActions(root, helpers, 'mezuzah-tefillin', () => items,
      (list) => { items = list.filter((x) => x.label); save(); }, () => update()),
  });
  update();
  return { cleanup() {} };
}

/* ---------------- checklists (79, 80, 87) ---------------- */
export const CHECKLISTS = {
  'pre-shabbat-checklist': [
    'Challah / bread ready', 'Wine / grape juice', 'Candles + matches/lighter',
    'Food cooked & warming set', 'Hot water / urn on', 'Timers set (lights)',
    'Fridge light dealt with', 'Eruv checked (if you rely on it)',
    'Tissues / toilet paper torn', 'Shabbat clothes ready', 'Table set',
    'Phones / devices put away plan', 'Guests confirmed', 'Tzedakah given',
    'Shower / mikveh done', 'Blech / hotplate ready',
  ],
  'candle-lighting-checklist': [
    'Candles in holders', 'Matches / lighter ready', 'Tzedakah before lighting',
    'Bracha ready — Hebrew text below (Edot HaMizrach edition; other nuschaot say it from your siddur)', 'Prayer / personal tefillot after lighting',
    'Children\'s candles (custom)', 'Shabbat accepted at lighting (custom)',
    'Fire safety: candles away from curtains/paper',
  ],
  'jewish-home-checklist': [
    'Mezuzot on doorposts (checked)', 'Siddur', 'Chumash', 'Tehillim',
    'Tallit & tefillin', 'Shabbat candlesticks', 'Kiddush cup', 'Challah cover & knife',
    'Havdalah candle, besamim & wine', 'Chanukiah & candles/oil', 'Megillat Esther (Purim)',
    'Matzah & seder plate (Pesach)', 'Lulav & etrog set (Sukkot)', 'Kosher kitchen basics (meat/milk separation)',
    'Tzedakah box', 'Netilat yadayim cup', 'Birkat HaMazon / benchers',
  ],
};
function mountChecklist(id, root, helpers, extra = null) {
  const uid = nextUid('jf');
  const KEY = `vorhand-jewish:checklist:${id}`;
  const saved = store.get(KEY, {});
  let custom = Array.isArray(saved.custom) ? saved.custom : [];
  let done = saved.done && typeof saved.done === 'object' ? saved.done : {};
  const intros = {
    'pre-shabbat-checklist': 'A pre-Shabbat checklist you can tick off and customise. Ticks and your own items are remembered on this device.',
    'candle-lighting-checklist': 'Candle-lighting preparation checklist with this Friday\'s lighting time for your location. Ticks are remembered on this device.',
    'jewish-home-checklist': 'Jewish home essentials checklist — tick what you have, add your own items. Remembered on this device.',
  };
  root.innerHTML = `<p class="muted small">${esc(intros[id] || '')}</p>`
    + (extra?.fields || '')
    + '<div class="jewish-grid-2">'
    + textIn(uid, 'newItem', 'Add your own item', '', 'placeholder="e.g. Extra challah for guests"')
    + '</div>'
    + btnRow(btn('addItem', '➕ Add item', true) + btn('resetTicks', '↺ Untick all'))
    + statsBox() + previewBox('Checklist')
    + backupFields(uid)
    + outputBox(uid, 'Checklist (copy / download)', 12, `${id}.txt`)
    + copyDownloadRow() + HALACHIC_NOTICE;
  const allItems = () => [...(CHECKLISTS[id] || []), ...custom];
  const save = () => store.set(KEY, { custom, done });
  function renderList() {
    const box = q(root, '[data-preview]');
    if (!box) return;
    box.innerHTML = '<div class="jewish-checklist">' + allItems().map((item, i) =>
      `<label class="check jewish-check-row"><input type="checkbox" data-check="${i}"${done[item] ? ' checked' : ''}> <span>${esc(item)}</span></label>`).join('')
      + '</div>' + (extra?.previewExtra ? extra.previewExtra() : '');
  }
  function compute() {
    // Sync ticks from the DOM without re-rendering the list (keeps focus).
    qa(root, '[data-check]').forEach((el) => {
      const item = allItems()[Number(el.dataset.check)];
      if (item) done[item] = Boolean(el.checked);
    });
    save();
    const items = allItems();
    const doneCount = items.filter((i) => done[i]).length;
    const extraStats = extra?.stats ? extra.stats() : [];
    setStats(root, [['Done', `${doneCount}/${items.length}`],
      ['Progress', `${items.length ? Math.round((doneCount / items.length) * 100) : 0}%`], ...extraStats]);
    setOutput(root, [
      ...(extra?.outputLines ? extra.outputLines() : []),
      ...items.map((i) => `${done[i] ? '☑' : '☐'} ${i}`),
      `${doneCount}/${items.length} done.`,
    ].join('\n'));
  }
  const actions = {
    addItem: () => {
      const item = val(root, 'newItem').trim();
      if (!item) throw new Error('Type an item first.');
      if (!allItems().includes(item)) custom.push(item);
      q(root, '[data-field="newItem"]').value = '';
      save(); renderList(); update();
    },
    resetTicks: () => { done = {}; save(); renderList(); update(); },
    ...backupActions(root, helpers, id,
      () => [{ custom, done }],
      (list) => {
        const first = list[0] || {};
        custom = Array.isArray(first.custom) ? first.custom : [];
        done = first.done && typeof first.done === 'object' ? first.done : {};
        save(); renderList();
      }, () => update()),
    ...(extra?.actions || {}),
  };
  const update = wireLive(root, helpers, compute, actions);
  renderList();
  update();
  if (extra?.wire) extra.wire(update);
  return { cleanup() { if (extra?.cleanup) extra.cleanup(); } };
}

/* 80 Candle Lighting Checklist (+ times) */
export function nextFridayParts(parts) {
  const dow = dowOf(parts);
  return addDays(parts, (5 - dow + 7) % 7);
}
async function mountCandleChecklist(root, helpers) {
  let engine = null; let engineErr = null;
  try { engine = await loadEngine(); } catch (e) { engineErr = e; }
  const uid = nextUid('jf');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  let candleMs = null; let candleLabel = '';
  const extra = {
    fields: (engineErr ? engineErrorHtml(engineErr) : '')
      + locationPickerHtml(uid, cities, loc0)
      + '<div class="jewish-grid-3">'
      + dateIn(uid, 'friday', 'Friday date', isoOf(nextFridayParts(todayParts(loc0.tz))))
      + numIn(uid, 'candleMinutes', 'Minutes before sunset', 18, 'min="0" max="60" step="1"')
      + '</div>'
      + btnRow(btn('candleAlarm', '🔔 Remind me 15 min before lighting'))
      + prayerBlockHtml(uid, 'Candle-lighting bracha — Hebrew first'),
    stats: () => [['Candle lighting', candleLabel || '—']],
    outputLines: () => candleLabel ? [`Candle lighting: ${candleLabel}`] : [],
    actions: {
      candleAlarm: () => {
        if (!candleMs) throw new Error('Candle-lighting time unavailable — check location/date.');
        const at = candleMs - 15 * 60000;
        if (at <= Date.now()) throw new Error('That reminder time has already passed.');
        helpers.scheduleAlert({
          at, title: 'Candle lighting soon', body: `Lighting at ${candleLabel} — 15 minutes to go.`,
          tag: 'lazer-candles',
          onFire: () => ringTimer(helpers, 'Candle lighting soon', `Lighting at ${candleLabel}.`),
        });
        helpers.setStatus('Reminder set — keep this tab/app open for it to ring.', 'ok');
      },
    },
    wire: (update) => {
      wirePrayerBlock(root, helpers, ['bracha-candle-shabbat']);
      const recompute = () => {
        try {
          const loc = readLocation(root);
          const friday = parseIsoDate(val(root, 'friday')) || nextFridayParts(todayParts(loc.tz));
          if (engine) {
            const times = engine.shabbatTimes(friday, loc.lat, loc.lon, loc.tz, {
              candleMinutes: clamp(Number(val(root, 'candleMinutes')) || 18, 0, 60),
            });
            candleMs = times.candle instanceof Date ? times.candle.getTime() : Number(times.candle);
            candleLabel = `${prettyDate(friday)} ${formatTime(candleMs, loc.tz)} (${loc.tz})`;
          }
        } catch { candleMs = null; candleLabel = ''; }
        update();
      };
      wireLocation(root, cities, helpers, recompute);
      root.addEventListener('input', recompute);
      root.addEventListener('change', recompute);
      recompute();
    },
  };
  return mountChecklist('candle-lighting-checklist', root, helpers, extra);
}

/* ---------------- 81 Kitchen Timers ---------------- */
export const TIMER_PRESETS = [
  ['Soft egg', 6], ['Hard egg', 10], ['Rice', 18], ['Pasta', 10],
  ['Challah bake', 30], ['Roast chicken', 60], ['Soup simmer', 45], ['Tea steep', 4],
];
const TIMERS_KEY = 'vorhand-jewish:kitchen-timers';
function mountKitchenTimers(root, helpers) {
  const uid = nextUid('jf');
  const ctx = makeCtx();
  let timers = store.get(TIMERS_KEY, []);
  if (!Array.isArray(timers)) timers = [];
  // Drop long-finished timers on load; keep running ones (end time persisted).
  timers = timers.filter((t) => t && t.endAt > Date.now() - 3600000);
  root.innerHTML = '<p class="muted small">Multiple named kitchen timers, local only. Timers keep their end time on this device; '
    + 'the alarm rings with sound/vibration while this tab/app is open (a fully closed app cannot guarantee an alarm).</p>'
    + '<div class="jewish-grid-3">'
    + textIn(uid, 'name', 'Timer name', 'Challah', '')
    + numIn(uid, 'minutes', 'Minutes', 30, 'min="0" max="1440" step="1"')
    + numIn(uid, 'seconds', 'Seconds', 0, 'min="0" max="59" step="1"')
    + '</div>'
    + btnRow(btn('start', '▶ Start timer', true)
      + TIMER_PRESETS.map(([label, mins]) => btn('preset', `${label} ${mins}m`, false,
        `data-name="${esc(label)}" data-minutes="${mins}"`)).join(''))
    + statsBox() + previewBox('Timers')
    + outputBox(uid, 'Timers (copy / download)', 8, 'kitchen-timers.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  const save = () => store.set(TIMERS_KEY, timers);
  function startTimer(name, totalSeconds) {
    if (!(totalSeconds > 0)) throw new Error('Set a time above zero first.');
    timers.push({
      id: uidOf('timer'), name: name || 'Timer',
      endAt: Date.now() + totalSeconds * 1000, totalMs: totalSeconds * 1000,
      pausedRemaining: null, rung: false,
    });
    save(); update();
  }
  function compute() {
    const now = Date.now();
    for (const t of timers) {
      if (!t.pausedRemaining && !t.rung && t.endAt <= now) {
        t.rung = true; save();
        ringTimer(helpers, `⏰ ${t.name} done`, 'Your kitchen timer has finished.');
      }
    }
    const running = timers.filter((t) => !t.rung && !t.pausedRemaining).length;
    setStats(root, [['Timers', String(timers.length)], ['Running', String(running)]]);
    setPreview(root, timers.length ? timers.map((t) => {
      const remaining = t.pausedRemaining ?? Math.max(0, t.endAt - now);
      const elapsed = t.totalMs ? 1 - remaining / t.totalMs : 1;
      return `<div class="jewish-timer-card"><p><strong>${esc(t.name)}</strong> — `
        + `${t.rung ? '✅ done' : `${formatCountdownMs(remaining)} left${t.pausedRemaining ? ' (paused)' : ''}`}</p>`
        + progressHtml(elapsed)
        + btnRow(
          (t.pausedRemaining
            ? btn('resume', '▶ Resume', false, `data-id="${esc(t.id)}"`)
            : (!t.rung ? btn('pause', '⏸ Pause', false, `data-id="${esc(t.id)}"`) : ''))
          + btn('addMinute', '+1 min', false, `data-id="${esc(t.id)}"`)
          + btn('removeTimer', 'Remove', false, `data-id="${esc(t.id)}"`))
        + '</div>';
    }).join('') : '<p class="muted">No timers yet — start one above or tap a preset.</p>');
    setOutput(root, timers.length ? timers.map((t) => {
      const remaining = t.pausedRemaining ?? Math.max(0, t.endAt - now);
      return `${t.name}: ${t.rung ? 'done' : `${formatCountdownMs(remaining)} left`}`;
    }).join('\n') : 'No kitchen timers running.');
  }
  const update = wireLive(root, helpers, compute, {
    start: () => startTimer(val(root, 'name').trim(),
      (Number(val(root, 'minutes')) || 0) * 60 + (Number(val(root, 'seconds')) || 0)),
    preset: (b) => startTimer(b.dataset.name, Number(b.dataset.minutes) * 60),
    pause: (b) => {
      const t = timers.find((x) => x.id === b.dataset.id);
      if (t) { t.pausedRemaining = Math.max(0, t.endAt - Date.now()); save(); }
      update();
    },
    resume: (b) => {
      const t = timers.find((x) => x.id === b.dataset.id);
      if (t && t.pausedRemaining) { t.endAt = Date.now() + t.pausedRemaining; t.pausedRemaining = null; t.rung = false; save(); }
      update();
    },
    addMinute: (b) => {
      const t = timers.find((x) => x.id === b.dataset.id);
      if (t) {
        if (t.pausedRemaining) t.pausedRemaining += 60000;
        else { t.endAt += 60000; t.rung = false; }
        t.totalMs += 60000; save();
      }
      update();
    },
    removeTimer: (b) => { timers = timers.filter((x) => x.id !== b.dataset.id); save(); update(); },
  });
  ctx.every(500, update);
  update();
  return { cleanup() { ctx.cleanup(); } };
}

/* ---------------- 82 Food Bracha Helper ---------------- */
export const BRACHA_CATEGORIES = {
  hamotzi: { section: 'bracha-hamotzi', afterSection: 'birkat-hamazon', before: 'Hamotzi lechem min ha\'aretz', after: 'Birkat HaMazon', hebrew: 'המוציא לחם מן הארץ' },
  mezonot: { section: 'bracha-mezonot', afterSection: 'al-hamichyah', before: 'Borei minei mezonot', after: 'Al HaMichyah', hebrew: 'בורא מיני מזונות' },
  hagafen: { section: 'bracha-hagafen', afterSection: 'al-hamichyah', before: 'Borei pri hagafen', after: 'Al HaGefen', hebrew: 'בורא פרי הגפן' },
  haetz: { section: 'bracha-haetz', afterSection: 'borei-nefashot', before: 'Borei pri ha\'etz', after: 'Borei Nefashot (or Al HaEtz for the seven species)', hebrew: 'בורא פרי העץ' },
  haadama: { section: 'bracha-haadamah', afterSection: 'borei-nefashot', before: 'Borei pri ha\'adamah', after: 'Borei Nefashot', hebrew: 'בורא פרי האדמה' },
  shehakol: { section: 'bracha-shehakol', afterSection: 'borei-nefashot', before: 'Shehakol nihyah bidvaro', after: 'Borei Nefashot', hebrew: 'שהכל נהיה בדברו' },
};
// Basic, well-known cases only. Mixtures/composites are flagged, not decided.
export const FOODS = [
  ['Bread / challah / pita', 'hamotzi'], ['Cake / biscuits / crackers', 'mezonot'],
  ['Pasta / noodles', 'mezonot'], ['Rice (cooked)', 'mezonot'],
  ['Porridge / oats', 'mezonot'], ['Wine / grape juice', 'hagafen'],
  ['Apple / pear', 'haetz'], ['Orange / lemon', 'haetz'], ['Grapes', 'haetz'],
  ['Olives', 'haetz'], ['Dates / figs / pomegranate', 'haetz'], ['Nuts (tree)', 'haetz'],
  ['Banana', 'haadama'], ['Potato', 'haadama'], ['Carrot / cucumber / tomato', 'haadama'],
  ['Peanuts', 'haadama'], ['Melon / watermelon', 'haadama'],
  ['Meat / chicken / fish / egg', 'shehakol'], ['Cheese / milk / yoghurt', 'shehakol'],
  ['Water / tea / coffee / juice (not grape)', 'shehakol'], ['Chocolate / sweets', 'shehakol'],
  ['Mushrooms', 'shehakol'], ['Honey', 'shehakol'],
];
export function brachaForFood(query) {
  const qStr = String(query || '').trim().toLowerCase();
  if (!qStr) return null;
  const hit = FOODS.find(([name]) => name.toLowerCase().includes(qStr)
    || qStr.split(/\s+/).some((w) => w.length > 2 && name.toLowerCase().includes(w)));
  if (!hit) return null;
  return { food: hit[0], category: hit[1], ...BRACHA_CATEGORIES[hit[1]] };
}
function mountBracha(root, helpers) {
  const uid = nextUid('jf');
  root.innerHTML = '<p class="muted small">Which bracha for this food? The full bracha is shown in Hebrew first '
    + 'from your nusach\'s siddur edition (English underneath is secondary translation only). A basic helper for '
    + 'common, clear-cut cases — not a psak. Mixtures, composites, soups, salads and processed foods are complex: consult your rabbi.</p>'
    + nusachPickerHtml(uid)
    + '<div class="jewish-grid-2">'
    + textIn(uid, 'food', 'Search a food', 'apple', 'placeholder="e.g. banana, rice, wine"')
    + selectIn(uid, 'category', '…or pick a category', [
      ['', '—'], ['hamotzi', 'Bread (hamotzi)'], ['mezonot', 'Grains/cake (mezonot)'],
      ['hagafen', 'Wine/grape juice (hagafen)'], ['haetz', 'Tree fruit (ha\'etz)'],
      ['haadama', 'Ground produce (ha\'adamah)'], ['shehakol', 'Everything else (shehakol)'],
    ], '')
    + '</div>'
    + statsBox() + previewBox('Bracha — Hebrew first')
    + outputBox(uid, 'Bracha (copy / download)', 10, 'food-bracha.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  let chunk = null; let token = 0;
  function current() {
    const byFood = brachaForFood(val(root, 'food'));
    const catKey = val(root, 'category') || byFood?.category || '';
    return { byFood, catKey, cat: BRACHA_CATEGORIES[catKey] };
  }
  function compute() {
    const { byFood, cat } = current();
    setStats(root, [['Food', byFood?.food || val(root, 'food') || '—'],
      ['Bracha before', cat?.before || '—'], ['After', cat?.after || '—'],
      ['Nusach', nusachLabel(val(root, 'nusach') || savedNusach())]]);
    if (!cat) {
      setPreview(root, '<p class="muted">Search a common food or pick a category. If it is a mixture/composite, consult your rabbi — this helper does not decide those.</p>'
        + tableHtml(['Food (basic cases)', 'Bracha before (Hebrew ending)'], FOODS.map(([name, c]) =>
          `<tr><td>${esc(name)}</td><td><span class="jewish-he" dir="rtl" lang="he">${esc(BRACHA_CATEGORIES[c].hebrew)}</span> (${esc(BRACHA_CATEGORIES[c].before)})</td></tr>`)));
      setOutput(root, 'No basic match — consult your rabbi for this food.');
      return;
    }
    if (!chunk) { setPreview(root, '<p class="muted">Loading siddur text…</p>'); return; }
    const resolved = resolveSections(chunk, [cat.section, cat.afterSection]);
    setPreview(root, `<p class="muted small">Nusach: ${esc(nusachLabel(chunk.nusach))}. Say the Hebrew; English underneath is secondary translation only. After-bracha depends on shiur (kezayit/revi\'it) and food type — consult your rabbi for doubtful cases.</p>`
      + resolved.map((sec, i) => (i === 1 ? '<h3 class="jewish-subhead">After eating</h3>' : '<h3 class="jewish-subhead">Before eating</h3>')
        + (sec.missingId
          ? gapHtml(`"${sec.missingId}" is not sourced for ${nusachLabel(chunk.nusach)} in a licence-clean edition here (Nusach Sefard food brachot: only a CC-BY-NC Hebrew version on Sefaria, not copied) — say the full bracha in Hebrew from your siddur/bentcher.`)
          : sectionHtml(sec, {}))).join(''));
    setOutput(root, [`Food: ${byFood?.food || val(root, 'food')}`, `Nusach: ${nusachLabel(chunk.nusach)}`,
      ...resolved.map((sec) => sec.missingId ? `(Gap for ${nusachLabel(chunk.nusach)}: ${sec.missingId})` : sectionText(sec, {})),
      'Basic helper only — consult your rabbi for mixtures/complex cases.'].join('\n\n'));
  }
  async function load() {
    const nusach = val(root, 'nusach') || savedNusach();
    saveNusach(nusach);
    const my = ++token; chunk = null; compute();
    try {
      const c = await loadSiddur(nusach);
      if (my !== token) return;
      chunk = c; compute();
    } catch (e) { helpers.setStatus(`Siddur text failed to load (${e.message}).`, 'error'); }
  }
  const update = wireLive(root, helpers, compute); update();
  q(root, '[data-field="nusach"]')?.addEventListener('change', load);
  load();
  return { cleanup() { token++; } };
}

/* ---------------- 83 Maaser / Tzedakah ---------------- */
export function maaserCalc({ income, deductions = 0, rate = 10, alreadyGiven = 0 }) {
  const base = Math.max(0, (Number(income) || 0) - (Number(deductions) || 0));
  const due = base * (clamp(Number(rate) || 0, 0, 100) / 100);
  const given = Math.max(0, Number(alreadyGiven) || 0);
  return { base, due, given, remaining: Math.max(0, due - given), over: Math.max(0, given - due) };
}
const MAASER_KEY = 'vorhand-jewish:maaser-ledger';
function mountMaaser(root, helpers) {
  const uid = nextUid('jf');
  let ledger = store.get(MAASER_KEY, []);
  if (!Array.isArray(ledger)) ledger = [];
  trackerShell(root, 'Maaser kesafim and tzedakah calculations, with a local giving ledger. What counts as income/deductions and the rate (a tenth, a fifth…) are matters of custom and psak — ask your Rav.',
    '<div class="jewish-grid-3">'
    + numIn(uid, 'income', 'Income (£)', 3000, 'min="0" step="0.01"')
    + numIn(uid, 'deductions', 'Deductions (£)', 0, 'min="0" step="0.01"')
    + selectIn(uid, 'rate', 'Rate', [['10', 'Maaser — 10%'], ['20', 'Chomesh — 20%'], ['custom', 'Custom %…']], '10')
    + numIn(uid, 'customRate', 'Custom rate (%)', 10, 'min="0" max="100" step="0.5"')
    + selectIn(uid, 'period', 'Period', [['month', 'Monthly'], ['year', 'Yearly'], ['once', 'One-off']], 'month')
    + '</div>'
    + '<div class="jewish-grid-3">'
    + textIn(uid, 'giveTo', 'Gave to', '', 'placeholder="charity / cause"')
    + numIn(uid, 'giveAmount', 'Amount (£)', '', 'min="0" step="0.01"')
    + dateIn(uid, 'giveDate', 'Date', isoOf(todayParts()))
    + '</div>'
    + btnRow(btn('addGiving', '➕ Record giving', true)),
    'Maaser summary & ledger', 'Maaser / tzedakah (copy / download)', 'maaser-tzedakah.txt', uid);
  const save = () => store.set(MAASER_KEY, ledger);
  function compute() {
    const rate = val(root, 'rate') === 'custom' ? Number(val(root, 'customRate')) || 0 : Number(val(root, 'rate'));
    const givenTotal = ledger.reduce((a, x) => a + (Number(x.amount) || 0), 0);
    const r = maaserCalc({
      income: val(root, 'income'), deductions: val(root, 'deductions'),
      rate, alreadyGiven: givenTotal,
    });
    setStats(root, [['Base', money(r.base)], [`Due (${rate}%)`, money(r.due)],
      ['Given (ledger)', money(r.given)], ['Remaining', money(r.remaining)],
      ...(r.over ? [['Over', money(r.over)]] : [])]);
    setPreview(root, `<p>On ${money(r.base)} at ${rate}%, maaser is <strong>${money(r.due)}</strong> per ${esc(val(root, 'period')) === 'once' ? 'one-off' : val(root, 'period')}; `
      + `${money(r.remaining)} remains after ${money(r.given)} recorded giving.</p>`
      + (ledger.length ? tableHtml(['Date', 'To', 'Amount', ''], [...ledger].reverse().map((x) =>
        `<tr><td>${esc(x.date)}</td><td>${esc(x.to)}</td><td>${money(x.amount)}</td>`
        + `<td>${btn('removeGiving', 'Remove', false, `data-id="${esc(x.id)}"`)}</td></tr>`))
        : '<p class="muted">No giving recorded yet — the ledger is saved only on this device.</p>'));
    setOutput(root, [
      `Income: ${money(val(root, 'income'))} · Deductions: ${money(val(root, 'deductions'))} · Base: ${money(r.base)}`,
      `Rate: ${rate}% · Due: ${money(r.due)} · Given: ${money(r.given)} · Remaining: ${money(r.remaining)}`,
      ...ledger.map((x) => `${x.date} — ${x.to}: ${money(x.amount)}`),
      'Verify maaser practice lema\'aseh with your local Rav.',
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute, {
    addGiving: () => {
      const amount = Number(val(root, 'giveAmount'));
      if (!(amount > 0)) throw new Error('Enter an amount above zero.');
      ledger.push({
        id: uidOf('give'), to: val(root, 'giveTo').trim() || 'Tzedakah',
        amount, date: val(root, 'giveDate') || isoOf(todayParts()),
      });
      save(); helpers.setStatus('Giving recorded on this device.', 'ok'); update();
    },
    removeGiving: (b) => { ledger = ledger.filter((x) => x.id !== b.dataset.id); save(); update(); },
    ...backupActions(root, helpers, 'maaser-ledger', () => ledger,
      (list) => { ledger = list.filter((x) => Number(x.amount) > 0); save(); }, () => update()),
  });
  update();
  return { cleanup() {} };
}

/* ---------------- 84 Chesed Tracker ---------------- */
const CHESED_KEY = 'vorhand-jewish:chesed';
export function chesedStats(entries, todayIso) {
  const list = Array.isArray(entries) ? entries : [];
  const today = parseIsoDate(todayIso) || todayParts();
  const weekAgo = isoOf(addDays(today, -7));
  const monthPrefix = todayIso.slice(0, 7);
  return {
    total: list.length,
    minutes: list.reduce((a, x) => a + (Number(x.minutes) || 0), 0),
    thisWeek: list.filter((x) => x.date >= weekAgo && x.date <= todayIso).length,
    thisMonth: list.filter((x) => String(x.date).startsWith(monthPrefix)).length,
    people: new Set(list.map((x) => String(x.person || '').trim().toLowerCase()).filter(Boolean)).size,
  };
}
function mountChesed(root, helpers) {
  const uid = nextUid('jf');
  let entries = store.get(CHESED_KEY, []);
  if (!Array.isArray(entries)) entries = [];
  trackerShell(root, 'Track chesed acts and visits locally — bikur cholim, lifts, meals, calls. Private to this device; export a JSON backup any time.',
    '<div class="jewish-grid-3">'
    + selectIn(uid, 'kind', 'Kind', [['visit', 'Visit (bikur cholim)'], ['meal', 'Meal / food'],
      ['lift', 'Lift / errand'], ['call', 'Call / message'], ['help', 'Practical help'], ['other', 'Other']], 'visit')
    + textIn(uid, 'person', 'For whom', '', 'placeholder="name (private, local only)"')
    + dateIn(uid, 'date', 'Date', isoOf(todayParts()))
    + numIn(uid, 'minutes', 'Minutes', 30, 'min="0" max="1440" step="5"')
    + textIn(uid, 'notes', 'Notes', '')
    + '</div>'
    + btnRow(btn('add', '➕ Record chesed', true)),
    'Your chesed log', 'Chesed log (copy / download)', 'chesed-tracker.txt', uid);
  const save = () => store.set(CHESED_KEY, entries);
  function compute() {
    const s = chesedStats(entries, isoOf(todayParts()));
    setStats(root, [['Total acts', String(s.total)], ['This week', String(s.thisWeek)],
      ['This month', String(s.thisMonth)], ['Time given', `${Math.floor(s.minutes / 60)}h ${pad2(s.minutes % 60)}m`],
      ['People helped', String(s.people)]]);
    setPreview(root, entries.length ? tableHtml(['Date', 'Kind', 'For', 'Minutes', ''], [...entries].reverse().map((x) =>
      `<tr><td>${esc(x.date)}</td><td>${esc(x.kind)}</td><td>${esc(x.person)}${x.notes ? `<br><span class="muted small">${esc(x.notes)}</span>` : ''}</td><td>${esc(x.minutes)}</td>`
      + `<td>${btn('remove', 'Remove', false, `data-id="${esc(x.id)}"`)}</td></tr>`))
      : '<p class="muted">Nothing logged yet — record your first act above.</p>');
    setOutput(root, entries.length
      ? entries.map((x) => `${x.date} — ${x.kind} for ${x.person} (${x.minutes} min)${x.notes ? `: ${x.notes}` : ''}`).join('\n')
      : 'No chesed acts logged yet.');
  }
  wirePrayerBlock(root, helpers, ['bracha-mezuzah', 'bracha-tefillin']);
  const update = wireLive(root, helpers, compute, {
    add: () => {
      entries.push({
        id: uidOf('chesed'), kind: val(root, 'kind'),
        person: val(root, 'person').trim() || '—',
        date: val(root, 'date') || isoOf(todayParts()),
        minutes: clamp(Number(val(root, 'minutes')) || 0, 0, 1440),
        notes: val(root, 'notes').trim(),
      });
      save(); helpers.setStatus('Recorded on this device. Yasher koach!', 'ok'); update();
    },
    remove: (b) => { entries = entries.filter((x) => x.id !== b.dataset.id); save(); update(); },
    ...backupActions(root, helpers, 'chesed', () => entries,
      (list) => { entries = list.filter((x) => x.date); save(); }, () => update()),
  });
  update();
  return { cleanup() {} };
}

/* ---------------- 85 Hospitality Planner ---------------- */
const HOSP_KEY = 'vorhand-jewish:hospitality';
export function hospitalityStats(guests, seats, beds) {
  const list = Array.isArray(guests) ? guests : [];
  const people = list.reduce((a, g) => a + (Number(g.people) || 1), 0);
  const sleeping = list.filter((g) => g.sleeping).reduce((a, g) => a + (Number(g.people) || 1), 0);
  return {
    parties: list.length, people, sleeping,
    seatsLeft: (Number(seats) || 0) - people,
    bedsLeft: (Number(beds) || 0) - sleeping,
    meals: [...new Set(list.map((g) => g.meal).filter(Boolean))],
  };
}
function mountHospitality(root, helpers) {
  const uid = nextUid('jf');
  const saved = store.get(HOSP_KEY, {});
  let guests = Array.isArray(saved.guests) ? saved.guests : [];
  trackerShell(root, 'Plan guests, meals and beds for Shabbat and Yom Tov (hachnasat orchim). Guest details stay on this device.',
    '<div class="jewish-grid-3">'
    + textIn(uid, 'occasion', 'Occasion', saved.occasion || 'Shabbat', '')
    + dateIn(uid, 'date', 'Date', saved.date || isoOf(nextFridayParts(todayParts())))
    + numIn(uid, 'seats', 'Seats at table', saved.seats ?? 10, 'min="0" max="200" step="1"')
    + numIn(uid, 'beds', 'Beds available', saved.beds ?? 2, 'min="0" max="50" step="1"')
    + '</div><div class="jewish-grid-3">'
    + textIn(uid, 'guest', 'Guest / family', '', 'placeholder="e.g. Cohens"')
    + numIn(uid, 'people', 'People', 2, 'min="1" max="50" step="1"')
    + selectIn(uid, 'meal', 'Meal', [['Friday night', 'Friday night'], ['Shabbat lunch', 'Shabbat lunch'],
      ['Seudah shlishit', 'Seudah shlishit'], ['Yom Tov meal', 'Yom Tov meal'], ['All meals', 'All meals']], 'Friday night')
    + textIn(uid, 'dietary', 'Dietary / notes', '', 'placeholder="allergies, highchair…"')
    + '<div class="jewish-checks">' + checkIn('sleeping', 'Sleeping over') + '</div>'
    + '</div>'
    + btnRow(btn('addGuest', '➕ Add guest', true)),
    'Guest plan', 'Hospitality plan (copy / download)', 'hospitality-planner.txt', uid);
  const save = () => store.set(HOSP_KEY, {
    guests, occasion: val(root, 'occasion'), date: val(root, 'date'),
    seats: Number(val(root, 'seats')) || 0, beds: Number(val(root, 'beds')) || 0,
  });
  function compute() {
    save();
    const s = hospitalityStats(guests, val(root, 'seats'), val(root, 'beds'));
    setStats(root, [['Guests', `${s.people} people (${s.parties} parties)`],
      ['Seats left', String(s.seatsLeft)], ['Sleeping over', String(s.sleeping)],
      ['Beds left', String(s.bedsLeft)]]);
    setPreview(root, (s.seatsLeft < 0 ? '<p class="error">⚠️ More people than seats.</p>' : '')
      + (s.bedsLeft < 0 ? '<p class="error">⚠️ More sleepers than beds.</p>' : '')
      + (guests.length ? tableHtml(['Guest', 'People', 'Meal', 'Sleeping', ''], guests.map((g) =>
        `<tr><td><strong>${esc(g.name)}</strong>${g.dietary ? `<br><span class="muted small">${esc(g.dietary)}</span>` : ''}</td>`
        + `<td>${esc(g.people)}</td><td>${esc(g.meal)}</td><td>${g.sleeping ? '🛏️ yes' : '—'}</td>`
        + `<td>${btn('removeGuest', 'Remove', false, `data-id="${esc(g.id)}"`)}</td></tr>`))
        : '<p class="muted">No guests yet — add your first guests above.</p>'));
    setOutput(root, [
      `${val(root, 'occasion')} — ${val(root, 'date')}`,
      ...guests.map((g) => `${g.name} ×${g.people} — ${g.meal}${g.sleeping ? ' (sleeping)' : ''}${g.dietary ? ` · ${g.dietary}` : ''}`),
      `Total: ${s.people} people · seats left ${s.seatsLeft} · beds left ${s.bedsLeft}`,
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute, {
    addGuest: () => {
      const name = val(root, 'guest').trim();
      if (!name) throw new Error('Enter a guest name first.');
      guests.push({
        id: uidOf('guest'), name,
        people: clamp(Number(val(root, 'people')) || 1, 1, 50),
        meal: val(root, 'meal'), dietary: val(root, 'dietary').trim(),
        sleeping: checked(root, 'sleeping'),
      });
      save(); helpers.setStatus('Guest added (local only).', 'ok'); update();
    },
    removeGuest: (b) => { guests = guests.filter((g) => g.id !== b.dataset.id); save(); update(); },
    ...backupActions(root, helpers, 'hospitality', () => guests,
      (list) => { guests = list.filter((g) => g.name); save(); }, () => update()),
  });
  update();
  return { cleanup() {} };
}

/* ---------------- 86 Simcha Planner ---------------- */
const SIMCHA_KEY = 'vorhand-jewish:simcha';
export function simchaCountdown(dateIso, todayIso) {
  const days = Math.round((Date.parse(dateIso) - Date.parse(todayIso)) / 86400000);
  return { days, label: days > 0 ? `${days} days to go` : days === 0 ? 'Today! 🎉' : `${Math.abs(days)} days ago` };
}
function mountSimcha(root, helpers) {
  const uid = nextUid('jf');
  let events = store.get(SIMCHA_KEY, []);
  if (!Array.isArray(events)) events = [];
  trackerShell(root, 'Plan a simcha: dates, venue, guests, budget and a task list, with a countdown. Saved only on this device.',
    '<div class="jewish-grid-3">'
    + textIn(uid, 'title', 'Simcha', '', 'placeholder="e.g. Bar Mitzvah"')
    + selectIn(uid, 'kind', 'Kind', [['bar-mitzvah', 'Bar Mitzvah'], ['bat-mitzvah', 'Bat Mitzvah'],
      ['wedding', 'Wedding'], ['brit', 'Brit Milah'], ['baby-naming', 'Baby naming'],
      ['engagement', 'Engagement'], ['other', 'Other']], 'bar-mitzvah')
    + dateIn(uid, 'date', 'Date', isoOf(addDays(todayParts(), 90)))
    + textIn(uid, 'venue', 'Venue', '')
    + numIn(uid, 'guests', 'Expected guests', 100, 'min="0" max="5000" step="1"')
    + numIn(uid, 'budget', 'Budget (£)', 5000, 'min="0" step="50"')
    + '</div>'
    + areaIn(uid, 'tasks', 'Tasks (one per line)', 'Book venue\nBook caterer\nInvitations\nPhotographer', 4)
    + btnRow(btn('addEvent', '➕ Save simcha', true)),
    'Your simchas', 'Simcha plan (copy / download)', 'simcha-planner.txt', uid);
  const save = () => store.set(SIMCHA_KEY, events);
  function compute() {
    const todayIso = isoOf(todayParts());
    const sorted = [...events].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const next = sorted.find((e) => e.date >= todayIso);
    setStats(root, [['Simchas saved', String(events.length)],
      ['Next', next ? `${next.title} — ${simchaCountdown(next.date, todayIso).label}` : '—']]);
    setPreview(root, sorted.length ? sorted.map((e) => {
      const cd = simchaCountdown(e.date, todayIso);
      const tasks = String(e.tasks || '').split('\n').filter(Boolean);
      return `<div class="jewish-timer-card"><p><strong>${esc(e.title)}</strong> — ${esc(e.date)} (${esc(cd.label)})`
        + `${e.venue ? ` · ${esc(e.venue)}` : ''} · ${esc(e.guests)} guests · budget ${money(e.budget)}</p>`
        + (tasks.length ? `<ul class="jewish-list">${tasks.map((t) => `<li>☐ ${esc(t)}</li>`).join('')}</ul>` : '')
        + btnRow(btn('removeEvent', 'Remove', false, `data-id="${esc(e.id)}"`)) + '</div>';
    }).join('') : '<p class="muted">No simchas saved yet — plan your first above. Mazal tov!</p>');
    setOutput(root, sorted.length ? sorted.flatMap((e) => [
      `${e.title} (${e.kind}) — ${e.date} (${simchaCountdown(e.date, todayIso).label})`,
      `Venue: ${e.venue || '—'} · Guests: ${e.guests} · Budget: ${money(e.budget)}`,
      ...String(e.tasks || '').split('\n').filter(Boolean).map((t) => `☐ ${t}`),
      '',
    ]).join('\n') : 'No simchas saved yet.');
  }
  const update = wireLive(root, helpers, compute, {
    addEvent: () => {
      const title = val(root, 'title').trim();
      if (!title) throw new Error('Give the simcha a name first.');
      events.push({
        id: uidOf('simcha'), title, kind: val(root, 'kind'),
        date: val(root, 'date') || isoOf(todayParts()),
        venue: val(root, 'venue').trim(),
        guests: clamp(Number(val(root, 'guests')) || 0, 0, 5000),
        budget: Math.max(0, Number(val(root, 'budget')) || 0),
        tasks: val(root, 'tasks'),
      });
      save(); helpers.setStatus('Simcha saved on this device. Mazal tov!', 'ok'); update();
    },
    removeEvent: (b) => { events = events.filter((e) => e.id !== b.dataset.id); save(); update(); },
    ...backupActions(root, helpers, 'simcha', () => events,
      (list) => { events = list.filter((e) => e.title && e.date); save(); }, () => update()),
  });
  update();
  return { cleanup() {} };
}

export async function mountJewishF(id, root, helpers) {
  switch (id) {
    case 'kosher-waiting-timers': return mountWaiting(root, helpers);
    case 'challah-hafrasha': return mountChallah(root, helpers);
    case 'mezuzah-and-tefillin-tracker': return mountMezuzah(root, helpers);
    case 'pre-shabbat-checklist': return mountChecklist(id, root, helpers);
    case 'candle-lighting-checklist': return mountCandleChecklist(root, helpers);
    case 'kitchen-timers': return mountKitchenTimers(root, helpers);
    case 'food-bracha-helper': return mountBracha(root, helpers);
    case 'maaser-tzedakah-calculator': return mountMaaser(root, helpers);
    case 'chesed-tracker': return mountChesed(root, helpers);
    case 'hospitality-planner': return mountHospitality(root, helpers);
    case 'simcha-planner': return mountSimcha(root, helpers);
    case 'jewish-home-checklist': return mountChecklist(id, root, helpers);
    default:
      root.innerHTML = '<p class="error">Unknown Category F tool.</p>';
      return { cleanup() {} };
  }
}
export default mountJewishF;
