// Jewish hub Category D — Calendar (tools 43-60). Lazy ES module.
// Everything is calculated locally by the clean-room engine in
// tools-jewish.js. Israel/Diaspora is explicit where it matters, and
// lists can be copied as text or downloaded as .ics calendar files.
// Verify lema'aseh with your local Rav / shul calendar.
import {
  esc, clamp, HALACHIC_NOTICE, nextUid, q, val, checked,
  textIn, numIn, dateIn, selectIn, checkIn, btn, btnRow,
  outputBox, previewBox, statsBox, setStats, setOutput, setPreview,
  wireLive, copyDownloadRow, makeCtx, formatCountdownMs, isoOf,
  parseIsoDate, addDays, todayParts, prettyDate, dowOf, formatTime,
  epochOf, loadEngine, engineErrorHtml, normalizeCities,
  loadSavedLocation, locationPickerHtml, readLocation, wireLocation,
  findZman, pad2, nusachPickerHtml, savedNusach, saveNusach, nusachLabel, LITURGY_NOTICE,
} from './jewish-shared.js?v=1.73.0';

export const D_IDS = [
  'hebrew-date-converter', 'today-in-hebrew', 'parashat-hashavua',
  'daf-yomi', 'sefirat-haomer', 'holidays-countdown', 'rosh-chodesh',
  'fast-days', 'yahrzeit-calculator', 'bar-bat-mitzvah-date',
  'hebrew-birthday', 'molad-and-kiddush-levana', 'birkat-hachamah',
  'hebrew-leap-year', 'hebrew-month-calendar', 'year-holidays-list',
  'shmita-and-yovel', 'tekufot',
];

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Shabbat'];
// Month choices in year order (Tishrei first); values are the engine's
// Nisan-based numbering. Adar II only exists in leap years — the engine
// validates and the error is shown plainly.
export const MONTH_OPTIONS = [
  [7, 'Tishrei'], [8, 'Cheshvan'], [9, 'Kislev'], [10, 'Tevet'],
  [11, 'Shevat'], [12, 'Adar / Adar I'], [13, 'Adar II (leap years)'],
  [1, 'Nisan'], [2, 'Iyar'], [3, 'Sivan'], [4, 'Tammuz'], [5, 'Av'], [6, 'Elul'],
];
export const partsOf = (g) => ({ y: g.year, m: g.month, d: g.day });
export const daysBetween = (a, b) => Math.round(
  (Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
const tableHtml = (head, rows) => '<div class="jewish-table-wrap"><table class="jewish-table"><thead><tr>'
  + head.map((h) => `<th scope="col">${esc(h)}</th>`).join('') + '</tr></thead><tbody>'
  + rows.join('') + '</tbody></table></div>';
const israelCheck = (saved = false) => '<div class="jewish-checks">'
  + checkIn('israel', 'Israel (one-day Yom Tov) — untick for Diaspora', saved) + '</div>';
const formatSelect = (uid) => selectIn(uid, 'format', 'Output format',
  [['text', 'Text'], ['ics', 'Calendar (.ics)']], 'text');

// All-day .ics from [{parts, title, desc}]; deterministic UIDs.
export function makeIcs(events, kind = 'jewish-calendar') {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const escIcs = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;')
    .replace(/,/g, '\\,').replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LAZER Jewish hub//EN',
    ...(events || []).flatMap((e, i) => ['BEGIN:VEVENT',
      `UID:${kind}-${isoOf(e.parts)}-${i}@vorhand.co.uk`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${isoOf(e.parts).replace(/-/g, '')}`,
      `DTEND;VALUE=DATE:${isoOf(addDays(e.parts, 1)).replace(/-/g, '')}`,
      `SUMMARY:${escIcs(e.title)}`,
      ...(e.desc ? [`DESCRIPTION:${escIcs(e.desc)}`] : []),
      'END:VEVENT']),
    'END:VCALENDAR'].join('\r\n');
}
function setListOutput(root, id, format, lines, events) {
  const out = q(root, '[data-output]');
  if (format === 'ics') {
    if (out) out.dataset.filename = `${id}.ics`;
    setOutput(root, makeIcs(events, id));
  } else {
    if (out) out.dataset.filename = `${id}.txt`;
    setOutput(root, lines.join('\n'));
  }
}
const hebrewInputs = (uid, h) => '<div class="jewish-grid-3">'
  + numIn(uid, 'hyear', 'Hebrew year', h.year, 'min="1" max="9999" step="1"')
  + selectIn(uid, 'hmonth', 'Hebrew month', MONTH_OPTIONS.map(([v, l]) => [String(v), l]), String(h.month))
  + numIn(uid, 'hday', 'Hebrew day', h.day, 'min="1" max="30" step="1"')
  + '</div>';
const readHebrew = (root) => ({
  year: clamp(Number(val(root, 'hyear')) || 5786, 1, 9999),
  month: Number(val(root, 'hmonth')) || 7,
  day: clamp(Number(val(root, 'hday')) || 1, 1, 30),
});
const eventRows = (events) => events.map((e) =>
  `<tr><td><strong>${esc(e.title)}</strong>${e.desc ? `<br><span class="muted small">${esc(e.desc)}</span>` : ''}</td>`
  + `<td class="jewish-time">${esc(prettyDate(e.parts))}</td></tr>`);
const eventLines = (events) => events.map((e) =>
  `${prettyDate(e.parts)} — ${e.title}${e.desc ? ` (${e.desc})` : ''}`);

/* 43 Hebrew Date Converter — both directions, sunset aware. */
function mountConverter(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const today = todayParts();
  const h0 = engine ? engine.gregorianToHebrew(today.y, today.m, today.d) : { year: 5786, month: 9, day: 25 };
  root.innerHTML = '<p class="muted small">Convert Gregorian ↔ Hebrew dates both ways, with Hebrew numerals, '
    + 'weekday and any holiday on that day. The Hebrew day begins at sunset — tick the box for an evening date.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-2">'
    + dateIn(uid, 'gdate', 'Gregorian date', isoOf(today))
    + '<div class="jewish-checks">' + checkIn('afterSunset', 'After sunset (next Hebrew day)') + '</div></div>'
    + hebrewInputs(uid, h0) + israelCheck()
    + statsBox() + previewBox('Conversion')
    + outputBox(uid, 'Conversion (copy / download)', 8, 'hebrew-date-converter.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const g = parseIsoDate(val(root, 'gdate')) || today;
    const gShifted = checked(root, 'afterSunset') ? addDays(g, 1) : g;
    const hFromG = engine.gregorianToHebrew(gShifted.y, gShifted.m, gShifted.d);
    const holidays = engine.holidaysOnHebrewDate(hFromG, { israel: checked(root, 'israel') });
    const hIn = readHebrew(root);
    const gFromH = partsOf(engine.hebrewToGregorian(hIn)); // throws plainly if invalid
    setStats(root, [
      ['Gregorian → Hebrew', engine.hebrewDateString(hFromG)],
      ['In Hebrew', engine.hebrewDateString(hFromG, { hebrew: true })],
      ['Hebrew → Gregorian', prettyDate(gFromH)],
      ['Weekday', DOW[dowOf(g)]],
    ]);
    setPreview(root, `<p>${esc(prettyDate(g))}${checked(root, 'afterSunset') ? ' after sunset' : ''} is `
      + `<strong>${esc(engine.hebrewDateString(hFromG))}</strong> `
      + `<span class="jewish-he" dir="rtl" lang="he">${esc(engine.hebrewDateString(hFromG, { hebrew: true }))}</span>`
      + `${holidays.length ? ` — ${esc(holidays.map((x) => x.name).join(', '))}` : ''}.</p>`
      + `<p>${esc(engine.hebrewDateString(hIn))} falls on <strong>${esc(prettyDate(gFromH))}</strong>.</p>`);
    setOutput(root, [
      `${prettyDate(g)}${checked(root, 'afterSunset') ? ' (after sunset)' : ''} = ${engine.hebrewDateString(hFromG)} (${engine.hebrewDateString(hFromG, { hebrew: true })})`,
      ...(holidays.length ? [`Holiday: ${holidays.map((x) => x.name).join(', ')}`] : []),
      `${engine.hebrewDateString(hIn)} = ${prettyDate(gFromH)}`,
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 44 Today in Hebrew. */
function mountToday(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  root.innerHTML = '<p class="muted small">Today at a glance: Hebrew date (and tonight\'s, after sunset), '
    + 'parasha, daf yomi, omer, holidays and what is coming next.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + '<div class="jewish-grid-2">'
    + dateIn(uid, 'date', 'Date', isoOf(todayParts(loc0.tz))) + '</div>'
    + israelCheck() + statsBox() + previewBox('Today')
    + outputBox(uid, 'Today (copy / download)', 10, 'today-in-hebrew.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  function compute() {
    const loc = readLocation(root);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const parts = parseIsoDate(val(root, 'date')) || todayParts(loc.tz);
    const israel = checked(root, 'israel');
    const h = engine.gregorianToHebrew(parts.y, parts.m, parts.d);
    const hTonight = engine.gregorianToHebrew(...Object.values(addDays(parts, 1)));
    const holidays = engine.holidaysOnHebrewDate(h, { israel });
    const parasha = engine.parashaForShabbat(isoOf(parts), { israel });
    const daf = engine.dafYomi(isoOf(parts));
    const omer = engine.omerForHebrewDate(h);
    const rows = engine.zmanim(parts, loc.lat, loc.lon, loc.tz);
    const shkiah = findZman(rows, 'shkiah')?.time;
    const upcoming = engine.upcomingEvents(addDays(parts, 1), 120, { israel })
      .filter((e) => ['major', 'minor', 'fast'].includes(e.type)).slice(0, 3);
    setStats(root, [
      ['Hebrew date', engine.hebrewDateString(h)],
      ['Tonight (after sunset)', engine.hebrewDateString(hTonight)],
      ['Parasha', parasha ? parasha.parasha : '— (festival Shabbat)'],
      ['Daf Yomi', `${daf.tractate} ${daf.daf}`],
      ['Omer', omer ? `Day ${omer.day}` : '—'],
      ['Sunset', formatTime(shkiah, loc.tz)],
    ]);
    const lines = [
      `${prettyDate(parts)} = ${engine.hebrewDateString(h)} (${engine.hebrewDateString(h, { hebrew: true })})`,
      `After sunset tonight (${formatTime(shkiah, loc.tz)} ${loc.tz}): ${engine.hebrewDateString(hTonight)}`,
      ...(holidays.length ? [`Today: ${holidays.map((x) => x.name).join(', ')}`] : []),
      parasha ? `Shabbat parasha: ${parasha.parasha} (${prettyDate(partsOf(parasha.date))})` : 'This Shabbat: festival reading (no regular parasha)',
      `Daf Yomi: ${daf.tractate} ${daf.daf} (cycle ${daf.cycle}, day ${daf.dayInCycle})`,
      ...(omer ? [`Sefirat HaOmer: ${engine.omerCountText(omer.day).english}`] : []),
      ...upcoming.map((e) => `Coming: ${e.name} — ${prettyDate(partsOf(e.date))} (${daysBetween(parts, partsOf(e.date))} days)`),
    ];
    setPreview(root, '<ul class="jewish-list">' + lines.map((l) => `<li>${esc(l)}</li>`).join('') + '</ul>');
    setOutput(root, lines.join('\n'));
  }
  const update = wireLive(root, helpers, compute);
  wireLocation(root, cities, helpers, update);
  update();
  return { cleanup() {} };
}

/* 45 Parashat HaShavua — this Shabbat + coming weeks. */
export function parashaWeeks(engine, fromParts, weeks, israel) {
  const out = [];
  let saturday = addDays(fromParts, (6 - dowOf(fromParts) + 7) % 7);
  for (let i = 0; i < weeks; i++) {
    const p = engine.parashaForShabbat(isoOf(saturday), { israel });
    const h = engine.gregorianToHebrew(saturday.y, saturday.m, saturday.d);
    const fest = engine.holidaysOnHebrewDate(h, { israel })
      .filter((x) => x.type === 'major' || x.type === 'chol-hamoed').map((x) => x.name);
    out.push({
      parts: saturday, hebrew: engine.hebrewDateString(h),
      title: p ? `Parashat ${p.parasha}` : 'Festival Shabbat (special reading)',
      desc: [engine.hebrewDateString(h), p?.combined ? 'combined portions' : '',
        fest.join(', ')].filter(Boolean).join(' · '),
    });
    saturday = addDays(saturday, 7);
  }
  return out;
}
function mountParasha(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  root.innerHTML = '<p class="muted small">This week\'s parasha and the coming weeks. Israel and Diaspora '
    + 'sometimes differ after Pesach/Shavuot — choose yours.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + dateIn(uid, 'date', 'From date', isoOf(todayParts()))
    + numIn(uid, 'weeks', 'Shabbatot to show', 10, 'min="1" max="30" step="1"')
    + formatSelect(uid) + '</div>' + israelCheck()
    + statsBox() + previewBox('Parasha schedule')
    + outputBox(uid, 'Parashiyot (copy / download)', 12, 'parashat-hashavua.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const from = parseIsoDate(val(root, 'date')) || todayParts();
    const weeks = clamp(Number(val(root, 'weeks')) || 10, 1, 30);
    const events = parashaWeeks(engine, from, weeks, checked(root, 'israel'));
    setStats(root, [['This Shabbat', events[0]?.title || '—'],
      ['Date', events[0] ? prettyDate(events[0].parts) : '—'],
      ['Schedule', checked(root, 'israel') ? 'Israel' : 'Diaspora']]);
    setPreview(root, tableHtml(['Parasha', 'Shabbat'], eventRows(events)));
    setListOutput(root, 'parashat-hashavua', val(root, 'format'),
      [...eventLines(events), '', `Schedule: ${checked(root, 'israel') ? 'Israel' : 'Diaspora'}.`], events);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 46 Daf Yomi — today, coming dapim, and find a daf's date. */
export function dafDate(engine, tractate, daf, fromParts) {
  const entry = engine.DAF_YOMI_TRACTATES.find(([name]) => name === tractate);
  if (!entry || daf < entry[1] || daf > entry[2]) return null;
  // Walk forward from `fromParts` until the daf matches (≤ one cycle).
  for (let i = 0; i <= engine.DAF_YOMI_CYCLE_DAYS; i++) {
    const parts = addDays(fromParts, i);
    const d = engine.dafYomi(isoOf(parts));
    if (d.tractate === tractate && d.daf === daf) return { parts, ...d };
  }
  return null;
}
function mountDaf(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const tractates = engine ? engine.DAF_YOMI_TRACTATES.map(([n]) => n) : ['Berakhot'];
  root.innerHTML = '<p class="muted small">Today\'s daf, your place in the 2,711-day cycle, the coming dapim — '
    + 'and the date any tractate/daf will be learned.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + dateIn(uid, 'date', 'Date', isoOf(todayParts()))
    + selectIn(uid, 'tractate', 'Find tractate', tractates.map((t) => [t, t]), tractates[0])
    + numIn(uid, 'daf', 'Daf', 2, 'min="2" max="200" step="1"')
    + '</div>' + formatSelect(uid)
    + statsBox() + previewBox('Daf Yomi')
    + outputBox(uid, 'Daf Yomi (copy / download)', 12, 'daf-yomi.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const parts = parseIsoDate(val(root, 'date')) || todayParts();
    const today = engine.dafYomi(isoOf(parts));
    const coming = Array.from({ length: 14 }, (_, i) => {
      const p = addDays(parts, i); const d = engine.dafYomi(isoOf(p));
      return { parts: p, title: `${d.tractate} ${d.daf}`, desc: `cycle ${d.cycle}, day ${d.dayInCycle}` };
    });
    const found = dafDate(engine, val(root, 'tractate'), clamp(Number(val(root, 'daf')) || 2, 2, 200), parts);
    setStats(root, [['Daf', `${today.tractate} ${today.daf}`], ['Cycle', String(today.cycle)],
      ['Day in cycle', `${today.dayInCycle} / ${engine.DAF_YOMI_CYCLE_DAYS}`],
      ['Progress', `${Math.round((today.dayInCycle / engine.DAF_YOMI_CYCLE_DAYS) * 100)}%`]]);
    setPreview(root, `<p><strong>${esc(today.tractate)} ${today.daf}</strong> on ${esc(prettyDate(parts))}. `
      + (found ? `${esc(val(root, 'tractate'))} ${esc(val(root, 'daf'))} is learned on <strong>${esc(prettyDate(found.parts))}</strong>.`
        : `${esc(val(root, 'tractate'))} has no daf ${esc(val(root, 'daf'))} in the Daf Yomi cycle.`)
      + '</p>' + tableHtml(['Daf', 'Date'], eventRows(coming)));
    setListOutput(root, 'daf-yomi', val(root, 'format'),
      [`Daf Yomi ${prettyDate(parts)}: ${today.tractate} ${today.daf} (cycle ${today.cycle}, day ${today.dayInCycle}/${engine.DAF_YOMI_CYCLE_DAYS})`,
        ...(found ? [`${val(root, 'tractate')} ${val(root, 'daf')}: ${prettyDate(found.parts)}`] : []),
        '', ...eventLines(coming)], coming);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 47 Sefirat HaOmer. */
function mountOmer(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  root.innerHTML = '<p class="muted small">ספירת העומר — the Omer bracha and count in Hebrew first, from your '
    + 'nusach\'s siddur edition, with the English meaning underneath and the full 49-day table. '
    + 'The count is said at night, for the Hebrew day beginning that evening.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + nusachPickerHtml(uid)
    + '<div class="jewish-grid-2">'
    + dateIn(uid, 'date', 'Date (Hebrew day counted that evening)', isoOf(todayParts()))
    + formatSelect(uid) + '</div>'
    + statsBox() + previewBox('Omer count')
    + outputBox(uid, 'Omer (copy / download)', 12, 'sefirat-haomer.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const parts = parseIsoDate(val(root, 'date')) || todayParts();
    const h = engine.gregorianToHebrew(parts.y, parts.m, parts.d);
    const omer = engine.omerForHebrewDate(h);
    const startParts = partsOf(engine.hebrewToGregorian({ year: h.year, month: 1, day: 16 }));
    const nusach = val(root, 'nusach') || savedNusach();
    saveNusach(nusach);
    const table = Array.from({ length: 49 }, (_, i) => {
      const p = addDays(startParts, i);
      const t = engine.omerCountText(i + 1, nusach);
      return { parts: p, title: `Omer day ${i + 1}${i + 1 === 33 ? ' — Lag BaOmer' : ''}`, desc: `${t.hebrew} ${t.english}.` };
    });
    const nextStart = daysBetween(parts, startParts) > 0 ? startParts
      : partsOf(engine.hebrewToGregorian({ year: h.year + 1, month: 1, day: 16 }));
    setStats(root, [['Hebrew date', engine.hebrewDateString(h)],
      ['Omer day', omer ? String(omer.day) : 'Not in the Omer'],
      ['Weeks / days', omer ? `${omer.weeks}w ${omer.days}d` : '—'],
      ['Next Omer begins', prettyDate(nextStart)]]);
    const oc = omer ? engine.omerCountText(omer.day, nusach) : null;
    const countHtml = omer
      ? `<p class="muted small">Nusach: ${esc(nusachLabel(nusach))} — say the Hebrew bracha, then the Hebrew count. English underneath is the meaning only.</p>`
        + `<p class="jewish-prayer-he" dir="rtl" lang="he">${esc(oc.bracha)}</p>`
        + `<p class="jewish-prayer-he" dir="rtl" lang="he">${esc(oc.hebrew)}</p>`
        + `<p class="muted small"><strong>English meaning (secondary):</strong> ${esc(oc.brachaEnglish || '')} ${esc(oc.english)}.</p>`
      : `<p class="muted">${esc(prettyDate(parts))} is not during Sefirat HaOmer. `
        + `The next count begins the evening of ${esc(prettyDate(addDays(nextStart, -1)))} (day 1 on ${esc(prettyDate(nextStart))}).</p>`;
    setPreview(root, countHtml + tableHtml(['Count', 'Date'], eventRows(table)));
    setListOutput(root, 'sefirat-haomer', val(root, 'format'),
      [...(omer ? [`Nusach: ${nusachLabel(nusach)}`, oc.bracha, oc.hebrew, `English meaning (secondary): ${oc.brachaEnglish || ''} ${oc.english}.`, ''] : []),
        ...eventLines(table)], table);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 48 Holidays Countdown + 58 Year Holidays List share event listing. */
export function yearEvents(engine, hebrewYear, israel, types = null) {
  const start = partsOf(engine.hebrewToGregorian({ year: hebrewYear, month: 7, day: 1 }));
  const days = engine.hebrewYearLength(hebrewYear);
  return engine.upcomingEvents(start, days, { israel })
    .filter((e) => !types || types.includes(e.type))
    .map((e) => ({
      parts: partsOf(e.date), title: e.name, type: e.type,
      desc: engine.hebrewDateString(e.hebrew),
    }));
}
function mountCountdown(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const ctx = makeCtx();
  root.innerHTML = '<p class="muted small">Countdown to the coming holidays and fasts, with Hebrew dates. '
    + 'Download as .ics to put them in your calendar.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + dateIn(uid, 'date', 'From date', isoOf(todayParts()))
    + selectIn(uid, 'filter', 'Show', [['all', 'Holidays & fasts'], ['major', 'Yom Tov only'],
      ['fast', 'Fasts only'], ['minor', 'Minor festivals']], 'all')
    + formatSelect(uid) + '</div>' + israelCheck()
    + '<p class="jewish-countdown" data-countdown aria-live="polite"></p>'
    + statsBox() + previewBox('Coming up')
    + outputBox(uid, 'Holidays (copy / download)', 12, 'holidays-countdown.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  let next = null;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const from = parseIsoDate(val(root, 'date')) || todayParts();
    const filter = val(root, 'filter');
    const types = filter === 'all' ? ['major', 'minor', 'fast', 'modern'] : [filter];
    const events = engine.upcomingEvents(from, 400, { israel: checked(root, 'israel') })
      .filter((e) => types.includes(e.type)).slice(0, 20)
      .map((e) => ({
        parts: partsOf(e.date), title: e.name,
        desc: `${engine.hebrewDateString(e.hebrew)} · in ${daysBetween(from, partsOf(e.date))} days`,
      }));
    next = events[0] || null;
    setStats(root, [['Next', next ? next.title : '—'],
      ['In', next ? `${daysBetween(from, next.parts)} days` : '—'],
      ['Schedule', checked(root, 'israel') ? 'Israel' : 'Diaspora']]);
    setPreview(root, events.length ? tableHtml(['Holiday / fast', 'Date'], eventRows(events))
      : '<p class="muted">Nothing found — try a wider filter.</p>');
    setListOutput(root, 'holidays-countdown', val(root, 'format'), eventLines(events), events);
    tick();
  }
  function tick() {
    const el = q(root, '[data-countdown]');
    if (el) el.textContent = next
      ? `⏳ ${next.title} — ${prettyDate(next.parts)} (${daysBetween(todayParts(), next.parts)} days away)` : '';
  }
  const update = wireLive(root, helpers, compute);
  ctx.every(60000, tick);
  update();
  return ctx;
}

/* 49 Rosh Chodesh + molad. */
export function roshChodeshList(engine, fromParts, count = 12) {
  const out = [];
  let cursor = fromParts;
  while (out.length < count) {
    const h = engine.gregorianToHebrew(cursor.y, cursor.m, cursor.d);
    // First of next month after the current Hebrew month.
    const order = [7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6]
      .filter((m) => m !== 13 || engine.isHebrewLeapYear(h.year));
    const idx = order.indexOf(h.month);
    const nextMonth = idx === order.length - 1 ? 7 : order[idx + 1];
    const nextYear = idx === order.length - 1 ? h.year + 1 : h.year;
    const first = partsOf(engine.hebrewToGregorian({ year: nextYear, month: nextMonth, day: 1 }));
    const prevLen = engine.hebrewMonthLength(h.year, h.month);
    const twoDays = prevLen === 30;
    const molad = engine.molad(nextYear, nextMonth);
    out.push({
      parts: twoDays ? addDays(first, -1) : first,
      title: `Rosh Chodesh ${engine.monthName(nextYear, nextMonth)}`,
      desc: `${twoDays ? `two days (${prettyDate(addDays(first, -1))} & ${prettyDate(first)})` : 'one day'}`
        + ` · molad ${molad.announced}`,
      molad,
    });
    cursor = addDays(first, 1);
  }
  return out;
}
function mountRoshChodesh(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  root.innerHTML = '<p class="muted small">Upcoming Rosh Chodesh dates — one or two days — with the molad announced on the Shabbat before.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + dateIn(uid, 'date', 'From date', isoOf(todayParts()))
    + numIn(uid, 'count', 'Months to show', 12, 'min="1" max="24" step="1"')
    + formatSelect(uid) + '</div>'
    + statsBox() + previewBox('Rosh Chodesh')
    + outputBox(uid, 'Rosh Chodesh (copy / download)', 12, 'rosh-chodesh.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const from = parseIsoDate(val(root, 'date')) || todayParts();
    const events = roshChodeshList(engine, from, clamp(Number(val(root, 'count')) || 12, 1, 24));
    setStats(root, [['Next', events[0]?.title || '—'],
      ['Date', events[0] ? prettyDate(events[0].parts) : '—'],
      ['In', events[0] ? `${daysBetween(from, events[0].parts)} days` : '—']]);
    setPreview(root, tableHtml(['Rosh Chodesh', 'Begins'], eventRows(events)));
    setListOutput(root, 'rosh-chodesh', val(root, 'format'), eventLines(events), events);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 50 Fast Days for a Hebrew year, with local start/end times. */
export function fastDaysOfYear(engine, hebrewYear, israel) {
  return yearEvents(engine, hebrewYear, israel, ['fast'])
    .concat(yearEvents(engine, hebrewYear, israel, ['major'])
      .filter((e) => e.title === 'Yom Kippur'))
    .sort((a, b) => isoOf(a.parts).localeCompare(isoOf(b.parts)))
    .map((e) => ({
      ...e,
      major: e.title === 'Yom Kippur' || /Tisha/.test(e.title),
      postponed: /postponed|brought forward/.test(e.title),
    }));
}
function mountFastDays(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  const h0 = engine ? engine.gregorianToHebrew(todayParts().y, todayParts().m, todayParts().d) : { year: 5786 };
  root.innerHTML = '<p class="muted small">Every fast in a Hebrew year with observed dates (postponements applied) '
    + 'and local start/end times. Minor fasts: alot → tzeit. Yom Kippur and Tisha B\'Av begin before sunset the evening before.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + '<div class="jewish-grid-3">'
    + numIn(uid, 'hyear', 'Hebrew year', h0.year, 'min="5700" max="6000" step="1"')
    + selectIn(uid, 'tzeit', 'Fast ends (tzeit opinion)', [['tzeit-42', '42 minutes after sunset'],
      ['tzeit-50', '50 minutes'], ['tzeit-72', '72 minutes (Rabbeinu Tam)'], ['tzeit-8-5', 'Sun 8.5° below horizon']], 'tzeit-42')
    + formatSelect(uid) + '</div>' + israelCheck()
    + previewBox('Fast days')
    + outputBox(uid, 'Fast days (copy / download)', 12, 'fast-days.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  function compute() {
    const loc = readLocation(root);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const year = clamp(Number(val(root, 'hyear')) || h0.year, 5700, 6000);
    const fasts = fastDaysOfYear(engine, year, checked(root, 'israel')).map((f) => {
      const dayRows = engine.zmanim(f.parts, loc.lat, loc.lon, loc.tz);
      const end = findZman(dayRows, val(root, 'tzeit'))?.time;
      let start = findZman(dayRows, 'alot')?.time; let startLabel = 'alot hashachar';
      if (f.major) {
        const prev = addDays(f.parts, -1);
        start = findZman(engine.zmanim(prev, loc.lat, loc.lon, loc.tz), 'shkiah')?.time;
        startLabel = `before sunset ${prettyDate(prev)}`;
      }
      return {
        ...f, start, end, startLabel,
        desc: `${f.desc} · begins ${formatTime(start, loc.tz)} (${startLabel}) · ends ${formatTime(end, loc.tz)}`,
      };
    });
    setPreview(root, tableHtml([`Fasts of ${year}`, 'Date'], eventRows(fasts)));
    setListOutput(root, 'fast-days', val(root, 'format'),
      [...eventLines(fasts), '', 'Calculated guide only — verify lema\'aseh locally.'], fasts);
  }
  const update = wireLive(root, helpers, compute);
  wireLocation(root, cities, helpers, update);
  update();
  return { cleanup() {} };
}

/* 51 Yahrzeit / 53 Hebrew Birthday — anniversary lists with .ics. */
function mountAnniversary(id, root, helpers, engine, engineErr) {
  const yahrzeit = id === 'yahrzeit-calculator';
  const uid = nextUid('jd');
  const key = `vorhand-jewish:${id}`;
  const saved = store.get(key, {});
  root.innerHTML = `<p class="muted small">${yahrzeit
    ? 'Yahrzeit dates for the coming years from the date of passing, including Adar and 30 Cheshvan/Kislev cases where customs differ (alternatives labelled).'
    : 'Hebrew birthday dates for the coming years, with the age reached each year and Adar/leap-year handling.'} Saved on this device.</p>`
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + textIn(uid, 'name', 'Name', saved.name || '')
    + dateIn(uid, 'date', yahrzeit ? 'Gregorian date of passing' : 'Gregorian date of birth',
      saved.date || isoOf(todayParts()))
    + numIn(uid, 'count', 'Years to show', saved.count || 10, 'min="1" max="30" step="1"')
    + '</div>'
    + '<div class="jewish-checks">' + checkIn('afterSunset',
      yahrzeit ? 'Passing was after sunset (next Hebrew day)' : 'Born after sunset (next Hebrew day)', !!saved.afterSunset)
    + '</div>' + formatSelect(uid)
    + statsBox() + previewBox(yahrzeit ? 'Yahrzeits' : 'Hebrew birthdays')
    + outputBox(uid, `${yahrzeit ? 'Yahrzeits' : 'Birthdays'} (copy / download)`, 12, `${id}.txt`)
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const name = val(root, 'name').trim();
    const date = parseIsoDate(val(root, 'date')) || todayParts();
    const count = clamp(Number(val(root, 'count')) || 10, 1, 30);
    store.set(key, { name, date: isoOf(date), count, afterSunset: checked(root, 'afterSunset') });
    const shifted = checked(root, 'afterSunset') ? addDays(date, 1) : date;
    const h = engine.gregorianToHebrew(shifted.y, shifted.m, shifted.d);
    const list = yahrzeit
      ? engine.yahrzeitDates(h, count, todayParts())
      : engine.hebrewBirthdayDates(h, count, todayParts());
    const events = list.map((a) => ({
      parts: partsOf(a.gregorian),
      title: `${name ? `${name} — ` : ''}${yahrzeit ? 'Yahrzeit' : 'Hebrew birthday'} (${a.yearsSince}${yahrzeit ? ' years' : `, age ${a.age}`})`,
      desc: [engine.hebrewDateString(a.hebrew), DOW[a.weekday], a.note,
        ...(a.alternatives || []).map((alt) => `alternative: ${alt.label} ${alt.gregorian.year}-${pad2(alt.gregorian.month)}-${pad2(alt.gregorian.day)}`),
      ].filter(Boolean).join(' · '),
    }));
    setStats(root, [[yahrzeit ? 'Hebrew date of passing' : 'Hebrew birth date', engine.hebrewDateString(h)],
      ['Next', events[0] ? prettyDate(events[0].parts) : '—'],
      ['In', events[0] ? `${daysBetween(todayParts(), events[0].parts)} days` : '—']]);
    setPreview(root, tableHtml([yahrzeit ? 'Yahrzeit' : 'Birthday', 'Date'], eventRows(events))
      + '<p class="muted small">Adar and missing-30th cases: customs differ — alternatives are labelled; ask your Rav.</p>');
    setListOutput(root, id, val(root, 'format'), eventLines(events), events);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 52 Bar/Bat Mitzvah. */
function mountBarBat(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const key = 'vorhand-jewish:bar-bat-mitzvah-date';
  const saved = store.get(key, {});
  root.innerHTML = '<p class="muted small">Bar mitzvah (13th Hebrew birthday) or bat mitzvah (12th): the exact '
    + 'Hebrew and Gregorian dates, the celebration Shabbat on/after, and its parasha.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + textIn(uid, 'name', 'Child\'s name', saved.name || '')
    + dateIn(uid, 'date', 'Gregorian date of birth', saved.date || isoOf(todayParts()))
    + selectIn(uid, 'type', 'Celebration', [['bar', 'Bar mitzvah (13)'], ['bat', 'Bat mitzvah (12)']], saved.type || 'bar')
    + '</div>'
    + '<div class="jewish-checks">' + checkIn('afterSunset', 'Born after sunset (next Hebrew day)', !!saved.afterSunset) + '</div>'
    + israelCheck(!!saved.israel) + formatSelect(uid)
    + statsBox() + previewBox('Bar/Bat mitzvah')
    + outputBox(uid, 'Date (copy / download)', 8, 'bar-bat-mitzvah-date.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const name = val(root, 'name').trim();
    const date = parseIsoDate(val(root, 'date')) || todayParts();
    const type = val(root, 'type');
    store.set(key, { name, date: isoOf(date), type, afterSunset: checked(root, 'afterSunset'), israel: checked(root, 'israel') });
    const shifted = checked(root, 'afterSunset') ? addDays(date, 1) : date;
    const birth = engine.gregorianToHebrew(shifted.y, shifted.m, shifted.d);
    const r = engine.barBatMitzvah(birth, { type, israel: checked(root, 'israel') });
    const parts = partsOf(r.gregorian); const shabbat = partsOf(r.shabbat);
    const events = [
      { parts, title: `${name ? `${name} — ` : ''}${type === 'bat' ? 'Bat' : 'Bar'} mitzvah (${r.age})`, desc: engine.hebrewDateString(r.hebrew) },
      { parts: shabbat, title: `${name ? `${name} — ` : ''}celebration Shabbat`, desc: r.parasha ? `Parashat ${r.parasha.parasha}` : 'Festival Shabbat — check the reading' },
    ];
    setStats(root, [['Hebrew birth date', engine.hebrewDateString(birth)],
      [`${type === 'bat' ? 'Bat' : 'Bar'} mitzvah`, `${engine.hebrewDateString(r.hebrew)} · ${prettyDate(parts)}`],
      ['Celebration Shabbat', prettyDate(shabbat)],
      ['Parasha', r.parasha ? r.parasha.parasha : '— (festival)'],
      ['Countdown', daysBetween(todayParts(), parts) >= 0 ? `${daysBetween(todayParts(), parts)} days` : 'already passed']]);
    setPreview(root, `<p>${esc(name || 'The child')} becomes ${type === 'bat' ? 'bat' : 'bar'} mitzvah on `
      + `<strong>${esc(engine.hebrewDateString(r.hebrew))}</strong> (${esc(prettyDate(parts))}). `
      + `The Shabbat on/after is ${esc(prettyDate(shabbat))}`
      + `${r.parasha ? `, Parashat <strong>${esc(r.parasha.parasha)}</strong>` : ' (a festival Shabbat — check the reading with your shul)'}.</p>`
      + (r.note ? `<p class="muted small">${esc(r.note)}</p>` : ''));
    setListOutput(root, 'bar-bat-mitzvah-date', val(root, 'format'),
      [...eventLines(events), ...(r.note ? [r.note] : [])], events);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 54 Molad & Kiddush Levana. */
function mountMolad(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const h0 = engine ? engine.gregorianToHebrew(todayParts().y, todayParts().m, todayParts().d)
    : { year: 5786, month: 9 };
  root.innerHTML = '<p class="muted small">The molad (mean new moon) as announced in shul, and the Kiddush Levana '
    + 'window: earliest 3 days after the molad (some wait 7), latest half a lunation after. Said at night when the moon is visible.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + numIn(uid, 'hyear', 'Hebrew year', h0.year, 'min="5700" max="6000" step="1"')
    + selectIn(uid, 'hmonth', 'Month', MONTH_OPTIONS.map(([v, l]) => [String(v), l]), String(h0.month))
    + formatSelect(uid) + '</div>'
    + statsBox() + previewBox('Molad & Kiddush Levana')
    + outputBox(uid, 'Molad (copy / download)', 10, 'molad-and-kiddush-levana.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const year = clamp(Number(val(root, 'hyear')) || h0.year, 5700, 6000);
    const month = Number(val(root, 'hmonth')) || 7;
    const kl = engine.kiddushLevana(year, month); // throws plainly for Adar II in a common year
    const m = kl.molad;
    const fmt = (d) => `${prettyDate({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() })} `
      + `${formatTime(d, 'Asia/Jerusalem')} Jerusalem time`;
    const now = Date.now();
    const status = now < kl.earliest3Days.getTime() ? 'Too early (before 3 days after the molad)'
      : now <= kl.latest.getTime() ? 'Within the Kiddush Levana window (at night, moon visible)'
        : 'Past the latest time for this month';
    const events = [
      { parts: partsOf(m.civilDate), title: `Molad ${m.monthName} ${year}`, desc: m.announced },
      { parts: { y: kl.earliest3Days.getUTCFullYear(), m: kl.earliest3Days.getUTCMonth() + 1, d: kl.earliest3Days.getUTCDate() }, title: `Kiddush Levana earliest (${m.monthName})`, desc: '3 days after the molad' },
      { parts: { y: kl.latest.getUTCFullYear(), m: kl.latest.getUTCMonth() + 1, d: kl.latest.getUTCDate() }, title: `Kiddush Levana latest (${m.monthName})`, desc: 'half a lunation after the molad' },
    ];
    setStats(root, [['Molad', m.announced], ['Earliest (3 days)', fmt(kl.earliest3Days)],
      ['Earliest (7 days)', fmt(kl.earliest7Days)], ['Latest', fmt(kl.latest)], ['Status now', status]]);
    setPreview(root, `<p>Molad ${esc(m.monthName)} ${year}: <strong>${esc(m.announced)}</strong> `
      + `(${esc(prettyDate(partsOf(m.civilDate)))}, Jerusalem reckoning).</p>`
      + `<p>Kiddush Levana: from <strong>${esc(fmt(kl.earliest3Days))}</strong> `
      + `(7-day custom: ${esc(fmt(kl.earliest7Days))}) until <strong>${esc(fmt(kl.latest))}</strong>.</p>`
      + `<p class="muted small">${esc(kl.note)}</p>`);
    setListOutput(root, 'molad-and-kiddush-levana', val(root, 'format'),
      [`Molad ${m.monthName} ${year}: ${m.announced}`,
        `Kiddush Levana earliest (3 days): ${fmt(kl.earliest3Days)}`,
        `Kiddush Levana earliest (7 days): ${fmt(kl.earliest7Days)}`,
        `Kiddush Levana latest: ${fmt(kl.latest)}`, status, kl.note], events);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 55 Birkat HaChamah. */
function mountBirkat(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const ctx = makeCtx();
  root.innerHTML = '<p class="muted small">Birkat HaChamah, the blessing over the sun said once every 28 years '
    + 'when tekufat Nisan returns to Wednesday morning. Last: 8 April 2009. Next: 8 April 2037.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-2">'
    + dateIn(uid, 'date', 'Count from', isoOf(todayParts())) + formatSelect(uid) + '</div>'
    + '<p class="jewish-countdown" data-countdown aria-live="polite"></p>'
    + statsBox() + previewBox('Birkat HaChamah')
    + outputBox(uid, 'Birkat HaChamah (copy / download)', 8, 'birkat-hachamah.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  let target = null;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const from = parseIsoDate(val(root, 'date')) || todayParts();
    const r = engine.nextBirkatHaChamah(isoOf(from));
    target = partsOf(r.date);
    const prev = { y: r.date.year - 28, m: 4, d: 8 };
    const events = [{ parts: target, title: 'Birkat HaChamah', desc: engine.hebrewDateString(r.hebrew) }];
    setStats(root, [['Next', prettyDate(target)], ['Hebrew date', engine.hebrewDateString(r.hebrew)],
      ['Previous', prettyDate(prev)], ['Cycle', '28 years'],
      ['In', `${daysBetween(todayParts(), target)} days`]]);
    setPreview(root, `<p>Next Birkat HaChamah: <strong>${esc(prettyDate(target))}</strong> `
      + `(${esc(engine.hebrewDateString(r.hebrew))}), said in the morning after sunrise, ideally with a minyan.</p>`
      + `<p class="muted small">${esc(r.note)}</p>`);
    setListOutput(root, 'birkat-hachamah', val(root, 'format'),
      [`Birkat HaChamah: ${prettyDate(target)} (${engine.hebrewDateString(r.hebrew)})`, r.note], events);
    tick();
  }
  function tick() {
    const el = q(root, '[data-countdown]');
    if (el && target) el.textContent = `⏳ Birkat HaChamah in ${formatCountdownMs(
      Date.UTC(target.y, target.m - 1, target.d) - Date.now())} (${prettyDate(target)})`;
  }
  const update = wireLive(root, helpers, compute);
  ctx.every(60000, tick);
  update();
  return ctx;
}

/* 56 Hebrew Leap Year. */
export function leapYearInfo(engine, year) {
  const type = engine.hebrewYearType(year);
  const order = [7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6]
    .filter((m) => m !== 13 || type.leap);
  return {
    ...type,
    cyclePosition: ((year - 1) % 19) + 1,
    months: order.map((m) => ({ month: m, name: engine.monthName(year, m), length: engine.hebrewMonthLength(year, m) })),
    nextLeap: (() => { let y = year + 1; while (!engine.isHebrewLeapYear(y)) y++; return y; })(),
    prevLeap: (() => { let y = year - 1; while (!engine.isHebrewLeapYear(y)) y--; return y; })(),
  };
}
function mountLeap(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const h0 = engine ? engine.gregorianToHebrew(todayParts().y, todayParts().m, todayParts().d) : { year: 5786 };
  root.innerHTML = '<p class="muted small">Is it a leap year? Year length and type, position in the 19-year cycle, '
    + 'every month\'s length, and why Adar doubles so Pesach stays in spring.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + numIn(uid, 'hyear', 'Hebrew year', h0.year, 'min="5700" max="6000" step="1"')
    + statsBox() + previewBox('Year structure')
    + outputBox(uid, 'Leap year (copy / download)', 12, 'hebrew-leap-year.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const year = clamp(Number(val(root, 'hyear')) || h0.year, 5700, 6000);
    const info = leapYearInfo(engine, year);
    setStats(root, [['Leap year?', info.leap ? 'Yes — Adar I & Adar II' : 'No'],
      ['Length', `${info.length} days (${info.kind})`],
      ['19-year cycle', `year ${info.cyclePosition} of 19`],
      ['Next leap year', String(info.nextLeap)], ['Previous leap year', String(info.prevLeap)]]);
    setPreview(root, `<p>${year} is ${info.leap ? 'a <strong>leap year</strong> with two Adars (Adar I 30 days, Adar II 29; Purim in Adar II)'
      : 'a <strong>common year</strong> with one Adar (29 days)'}, ${info.length} days, ${esc(info.kind)} `
      + `(Cheshvan/Kislev lengths set the type). Leap years are 3, 6, 8, 11, 14, 17 and 19 of the 19-year cycle.</p>`
      + tableHtml(['Month', 'Days'], info.months.map((m) =>
        `<tr><td>${esc(m.name)}</td><td class="jewish-time">${m.length}</td></tr>`)));
    setOutput(root, [`${year}: ${info.leap ? 'leap year' : 'common year'}, ${info.length} days, ${info.kind}, cycle year ${info.cyclePosition}/19`,
      ...info.months.map((m) => `${m.name}: ${m.length} days`),
      `Next leap year ${info.nextLeap}; previous ${info.prevLeap}.`].join('\n'));
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 57 Hebrew Month Calendar. */
export function monthCalendar(engine, year, month, israel) {
  const length = engine.hebrewMonthLength(year, month);
  return Array.from({ length }, (_, i) => {
    const h = { year, month, day: i + 1 };
    const parts = partsOf(engine.hebrewToGregorian(h));
    return {
      h, parts, dow: dowOf(parts),
      holidays: engine.holidaysOnHebrewDate(h, { israel }).map((x) => x.name),
    };
  });
}
function mountMonthCalendar(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const h0 = engine ? engine.gregorianToHebrew(todayParts().y, todayParts().m, todayParts().d)
    : { year: 5786, month: 9 };
  root.innerHTML = '<p class="muted small">A whole Hebrew month at a glance: Gregorian dates, weekdays, '
    + 'holidays, fasts and Rosh Chodesh, with today highlighted.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + numIn(uid, 'hyear', 'Hebrew year', h0.year, 'min="5700" max="6000" step="1"')
    + selectIn(uid, 'hmonth', 'Month', MONTH_OPTIONS.map(([v, l]) => [String(v), l]), String(h0.month))
    + formatSelect(uid) + '</div>' + israelCheck()
    + statsBox() + previewBox('Month calendar')
    + outputBox(uid, 'Month (copy / download)', 14, 'hebrew-month-calendar.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const year = clamp(Number(val(root, 'hyear')) || h0.year, 5700, 6000);
    const month = Number(val(root, 'hmonth')) || 7;
    const days = monthCalendar(engine, year, month, checked(root, 'israel'));
    const todayIso = isoOf(todayParts());
    const events = days.filter((d) => d.holidays.length).map((d) => ({
      parts: d.parts, title: d.holidays.join(', '),
      desc: engine.hebrewDateString(d.h),
    }));
    setStats(root, [['Month', `${engine.monthName(year, month)} ${year}`],
      ['Days', String(days.length)],
      ['Begins', prettyDate(days[0].parts)], ['Ends', prettyDate(days[days.length - 1].parts)]]);
    const weeks = [];
    let week = Array(days[0].dow).fill(null);
    for (const d of days) { week.push(d); if (week.length === 7) { weeks.push(week); week = []; } }
    if (week.length) weeks.push([...week, ...Array(7 - week.length).fill(null)]);
    setPreview(root, tableHtml(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Shabbat'],
      weeks.map((w) => '<tr>' + w.map((d) => d
        ? `<td${isoOf(d.parts) === todayIso ? ' class="jewish-next"' : ''}><strong>${d.h.day}</strong> `
          + `<span class="muted small">${esc(isoOf(d.parts))}</span>`
          + `${d.holidays.length ? `<br><span class="small">${esc(d.holidays.join(', '))}</span>` : ''}</td>`
        : '<td></td>').join('') + '</tr>')));
    setListOutput(root, 'hebrew-month-calendar', val(root, 'format'),
      [`${engine.monthName(year, month)} ${year} (${days.length} days)`,
        ...days.map((d) => `${engine.hebrewDateString(d.h)} — ${prettyDate(d.parts)}${d.holidays.length ? `: ${d.holidays.join(', ')}` : ''}`)],
      events.length ? events : days.map((d) => ({ parts: d.parts, title: engine.hebrewDateString(d.h), desc: '' })));
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 58 Year Holidays List. */
function mountYearList(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const h0 = engine ? engine.gregorianToHebrew(todayParts().y, todayParts().m, todayParts().d) : { year: 5786 };
  root.innerHTML = '<p class="muted small">Every holiday, fast, Rosh Chodesh and modern observance in a Hebrew year, '
    + 'in order, with Gregorian dates. Download the lot as .ics.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + numIn(uid, 'hyear', 'Hebrew year', h0.year, 'min="5700" max="6000" step="1"')
    + selectIn(uid, 'filter', 'Show', [['all', 'Everything'], ['major', 'Yom Tov'],
      ['fast', 'Fasts'], ['minor', 'Minor festivals'], ['rosh-chodesh', 'Rosh Chodesh']], 'all')
    + formatSelect(uid) + '</div>' + israelCheck()
    + statsBox() + previewBox('Year holidays')
    + outputBox(uid, 'Year list (copy / download)', 16, 'year-holidays-list.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const year = clamp(Number(val(root, 'hyear')) || h0.year, 5700, 6000);
    const filter = val(root, 'filter');
    const events = yearEvents(engine, year, checked(root, 'israel'),
      filter === 'all' ? null : [filter]);
    setStats(root, [['Hebrew year', String(year)], ['Events', String(events.length)],
      ['Schedule', checked(root, 'israel') ? 'Israel' : 'Diaspora'],
      ['Year length', `${engine.hebrewYearLength(year)} days`]]);
    setPreview(root, tableHtml([`Holidays of ${year}`, 'Date'], eventRows(events)));
    setListOutput(root, 'year-holidays-list', val(root, 'format'), eventLines(events), events);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 59 Shmita & Yovel. */
export function shmitaInfo(engine, year) {
  const isShmita = year % 7 === 0;
  const cycleYear = ((year - 1) % 7) + 1;
  const nextShmita = isShmita ? year : year + (7 - (year % 7));
  const upcoming = Array.from({ length: 7 }, (_, i) => {
    const y = nextShmita + i * 7;
    return {
      year: y,
      start: partsOf(engine.hebrewToGregorian({ year: y, month: 7, day: 1 })),
      end: partsOf(engine.hebrewToGregorian({ year: y + 1, month: 7, day: 1 })),
    };
  });
  return { year, isShmita, cycleYear, nextShmita, upcoming };
}
function mountShmita(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const h0 = engine ? engine.gregorianToHebrew(todayParts().y, todayParts().m, todayParts().d) : { year: 5786 };
  root.innerHTML = '<p class="muted small">Shmita (the sabbatical year, every seventh year) and Yovel (the jubilee '
    + 'after seven shmita cycles): where a year sits in the cycle and when the coming shmita years fall.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-2">'
    + numIn(uid, 'hyear', 'Hebrew year', h0.year, 'min="5700" max="6000" step="1"')
    + formatSelect(uid) + '</div>'
    + statsBox() + previewBox('Shmita cycle')
    + outputBox(uid, 'Shmita (copy / download)', 12, 'shmita-and-yovel.txt')
    + copyDownloadRow() + LITURGY_NOTICE + HALACHIC_NOTICE;
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const year = clamp(Number(val(root, 'hyear')) || h0.year, 5700, 6000);
    const info = shmitaInfo(engine, year);
    const events = info.upcoming.map((s) => ({
      parts: s.start, title: `Shmita year ${s.year} begins`,
      desc: `1 Tishrei ${s.year} until Rosh Hashanah ${s.year + 1} (${prettyDate(s.end)})`,
    }));
    setStats(root, [['Year', String(year)],
      ['Shmita?', info.isShmita ? '✅ Yes — sabbatical year' : `No (year ${info.cycleYear} of 7)`],
      ['Next shmita', String(info.nextShmita)],
      ['Begins', prettyDate(info.upcoming[0].start)]]);
    setPreview(root, `<p>${year} is year ${info.cycleYear} of the seven-year cycle`
      + `${info.isShmita ? ' — a <strong>shmita year</strong>: land in Israel rests, produce has kedushat shevi\'it, debts are released (prozbul aside)' : ''}. `
      + `Shmita years are divisible by 7 (5782, 5789, …). After seven shmita cycles (49 years) comes <strong>Yovel</strong>, `
      + 'the jubilee of freedom and land returning — not observed in its full form today, and its counting '
      + '(a separate 50th year vs the uninterrupted seven-year cycle kept in practice) is a matter of opinion; '
      + 'the table follows the shmita cycle as observed.</p>'
      + tableHtml(['Coming shmita years', '1 Tishrei'], eventRows(events)));
    setListOutput(root, 'shmita-and-yovel', val(root, 'format'),
      [`${year}: year ${info.cycleYear} of 7${info.isShmita ? ' (shmita)' : ''}; next shmita ${info.nextShmita}`,
        ...eventLines(events)], events);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 60 Tekufot — traditional (Shmuel) season turning points. */
// Anchor: tekufat Nisan 5769 fell on the evening before Birkat
// HaChamah, 7 April 2009 (approx. 18:00 Jerusalem). Each tekufah is
// 91 days 7.5 hours; the Samuel year is 365.25 days. Labelled as the
// traditional reckoning — verify locally.
export const TEKUFAH_ANCHOR_MS = Date.UTC(2009, 3, 7, 15, 0);
export function tekufotForYear(hebrewYear) {
  const nisanMs = TEKUFAH_ANCHOR_MS + (hebrewYear - 5769) * 365.25 * 86400000;
  const step = 91.3125 * 86400000;
  return [
    { name: 'Tekufat Tishrei', season: 'autumn', epoch: nisanMs - 2 * step },
    { name: 'Tekufat Tevet', season: 'winter', epoch: nisanMs - step },
    { name: 'Tekufat Nisan', season: 'spring', epoch: nisanMs },
    { name: 'Tekufat Tammuz', season: 'summer', epoch: nisanMs + step },
  ].map((t) => ({ ...t, date: new Date(t.epoch) }));
}
function mountTekufot(root, helpers, engine, engineErr) {
  const uid = nextUid('jd');
  const h0 = engine ? engine.gregorianToHebrew(todayParts().y, todayParts().m, todayParts().d) : { year: 5786 };
  root.innerHTML = '<p class="muted small">The four tekufot — the traditional turning points of the seasons '
    + '(Shmuel\'s reckoning: a 365¼-day year, tekufot 91 days 7½ hours apart). Some avoid drinking water at the '
    + 'moment of a tekufah; customs vary — ask your Rav.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + numIn(uid, 'hyear', 'Hebrew year', h0.year, 'min="5700" max="6000" step="1"')
    + selectIn(uid, 'tz', 'Show times in', [['Asia/Jerusalem', 'Jerusalem'], ['Europe/London', 'London'],
      ['America/New_York', 'New York'], ['UTC', 'UTC']], 'Asia/Jerusalem')
    + formatSelect(uid) + '</div>'
    + statsBox() + previewBox('Tekufot')
    + outputBox(uid, 'Tekufot (copy / download)', 10, 'tekufot.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  function compute() {
    const year = clamp(Number(val(root, 'hyear')) || h0.year, 5700, 6000);
    const tz = val(root, 'tz') || 'Asia/Jerusalem';
    const list = tekufotForYear(year);
    const fmt = (d) => new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(d);
    const next = [...tekufotForYear(year), ...tekufotForYear(year + 1)]
      .find((t) => t.epoch > Date.now());
    const events = list.map((t) => ({
      parts: { y: t.date.getUTCFullYear(), m: t.date.getUTCMonth() + 1, d: t.date.getUTCDate() },
      title: `${t.name} ${year}`, desc: fmt(t.date),
    }));
    setStats(root, [['Hebrew year', String(year)],
      ['Next tekufah', next ? `${next.name} — ${fmt(next.date)}` : '—'],
      ['Reckoning', 'Shmuel (traditional)']]);
    setPreview(root, tableHtml(['Tekufah', `Date & time (${tz.replace(/_/g, ' ')})`],
      list.map((t) => `<tr><td><strong>${esc(t.name)}</strong> <span class="muted small">(${esc(t.season)})</span></td>`
        + `<td class="jewish-time">${esc(fmt(t.date))}</td></tr>`))
      + '<p class="muted small">Traditional mean reckoning, anchored to tekufat Nisan before Birkat HaChamah 2009; '
      + 'printed luachim may differ by minutes/hours — verify locally.</p>');
    setListOutput(root, 'tekufot', val(root, 'format'),
      [...list.map((t) => `${t.name} ${year} (${t.season}): ${fmt(t.date)} ${tz}`),
        'Traditional Shmuel reckoning — verify locally.'], events);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

export async function mountJewishD(id, root, helpers) {
  let engine = null; let engineErr = null;
  try { engine = await loadEngine(); } catch (e) { engineErr = e; }
  switch (id) {
    case 'hebrew-date-converter': return mountConverter(root, helpers, engine, engineErr);
    case 'today-in-hebrew': return mountToday(root, helpers, engine, engineErr);
    case 'parashat-hashavua': return mountParasha(root, helpers, engine, engineErr);
    case 'daf-yomi': return mountDaf(root, helpers, engine, engineErr);
    case 'sefirat-haomer': return mountOmer(root, helpers, engine, engineErr);
    case 'holidays-countdown': return mountCountdown(root, helpers, engine, engineErr);
    case 'rosh-chodesh': return mountRoshChodesh(root, helpers, engine, engineErr);
    case 'fast-days': return mountFastDays(root, helpers, engine, engineErr);
    case 'yahrzeit-calculator':
    case 'hebrew-birthday': return mountAnniversary(id, root, helpers, engine, engineErr);
    case 'bar-bat-mitzvah-date': return mountBarBat(root, helpers, engine, engineErr);
    case 'molad-and-kiddush-levana': return mountMolad(root, helpers, engine, engineErr);
    case 'birkat-hachamah': return mountBirkat(root, helpers, engine, engineErr);
    case 'hebrew-leap-year': return mountLeap(root, helpers, engine, engineErr);
    case 'hebrew-month-calendar': return mountMonthCalendar(root, helpers, engine, engineErr);
    case 'year-holidays-list': return mountYearList(root, helpers, engine, engineErr);
    case 'shmita-and-yovel': return mountShmita(root, helpers, engine, engineErr);
    case 'tekufot': return mountTekufot(root, helpers, engine, engineErr);
    default:
      root.innerHTML = '<p class="error">Unknown Category D tool.</p>';
      return { cleanup() {} };
  }
}
export default mountJewishD;
