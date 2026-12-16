// Jewish hub Category B — Zmanim (tools 16-30). Lazy ES module.
// All times come from the clean-room engine in tools-jewish.js, each
// labelled with its opinion. Verify lema'aseh with a local Rav / shul.
import {
  esc, clamp, HALACHIC_NOTICE, nextUid, q, qa, val, checked,
  numIn, dateIn, selectIn, checkIn, btn, btnRow, outputBox, previewBox,
  statsBox, setStats, setOutput, setPreview, wireLive, copyDownloadRow,
  makeCtx, formatCountdownMs, isoOf, parseIsoDate, addDays, todayParts,
  prettyDate, dowOf, formatTime, epochOf, loadEngine, engineErrorHtml,
  normalizeCities, loadSavedLocation, locationPickerHtml, readLocation,
  wireLocation, zmanimTableHtml, zmanimTextLines, findZman,
} from './jewish-shared.js?v=1.73.0';

export const B_IDS = [
  'zmanim-calculator', 'sunrise-and-sunset', 'sof-zman-shema',
  'sof-zman-tefillah', 'chatzot', 'mincha-gedolah-ketanah-and-plag',
  'shkiah-and-tzait', 'alot-and-misheyakir', 'candle-lighting', 'havdalah',
  'fast-start-and-end', 'shabbat-countdown', 'yom-tov-times',
  'monthly-zmanim-table', 'zmanim-alerts-and-location',
];

const CONFIG = {
  'zmanim-calculator': { ids: null, intro: 'All halachic times of day (zmanim) for any date and place — dawn, sunrise, latest Shema and tefillah, midday, Mincha, sunset and nightfall, each labelled with the opinion it follows.' },
  'sunrise-and-sunset': { ids: ['netz', 'chatzot', 'shkiah'], intro: 'Sunrise (netz hachamah), solar noon and sunset (shkiah), with day length and the proportional hour (sha\'ah zmanit).' },
  'sof-zman-shema': { ids: ['sof-shema-mga', 'sof-shema-gra'], intro: 'Latest time for reciting Shema in the morning, by Magen Avraham (MGA) and Vilna Gaon / Baal HaTanya (GRA), with a live countdown for today.' },
  'sof-zman-tefillah': { ids: ['sof-tefillah-mga', 'sof-tefillah-gra'], intro: 'Latest time for the Shacharit Amidah, by Magen Avraham (MGA) and GRA, with a live countdown for today.' },
  chatzot: { ids: ['chatzot'], intro: 'Halachic midday (chatzot hayom, solar noon) and midnight (chatzot halailah, twelve hours later).' },
  'mincha-gedolah-ketanah-and-plag': { ids: ['mincha-gedolah', 'mincha-ketanah', 'plag', 'shkiah'], intro: 'Earliest Mincha (gedolah), preferred Mincha (ketanah) and plag hamincha, by GRA proportional hours.' },
  'shkiah-and-tzait': { ids: ['shkiah', 'tzeit-8-5', 'tzeit-42', 'tzeit-50', 'tzeit-72'], intro: 'Sunset (shkiah) and nightfall (tzeit hakochavim) by the degree opinion and fixed minutes after sunset.' },
  'alot-and-misheyakir': { ids: ['alot', 'misheyakir', 'netz'], intro: 'Dawn (alot hashachar, sun 16.1° below horizon) and earliest tallit/tefillin (misheyakir, 11.5°). In high-latitude summer the sun may not reach these angles — shown as —.' },
};

export function nextFridayParts(parts) {
  return addDays(parts, (5 - dowOf(parts) + 7) % 7);
}
export function monthlyZmanimRows(engine, year, month, loc) {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cols = ['alot', 'netz', 'sof-shema-gra', 'sof-tefillah-gra', 'chatzot', 'mincha-ketanah', 'plag', 'shkiah', 'tzeit-42'];
  return Array.from({ length: days }, (_, i) => {
    const parts = { y: year, m: month, d: i + 1 };
    const rows = engine.zmanim(parts, loc.lat, loc.lon, loc.tz);
    return { parts, times: Object.fromEntries(cols.map((id) => [id, findZman(rows, id)?.time || null])) };
  });
}
export function upcomingFasts(engine, fromParts, israel = false, days = 400) {
  const events = engine.upcomingEvents(fromParts, days, { israel }) || [];
  return events.filter((ev) => ev.type === 'fast' || ev.name === 'Yom Kippur')
    .map((ev) => ({
      name: ev.name,
      parts: { y: ev.date.year, m: ev.date.month, d: ev.date.day },
      major: ev.name === 'Yom Kippur' || /Tisha/.test(ev.name),
    }));
}

function hebrewDateStr(engine, parts) {
  try {
    const h = engine.gregorianToHebrew(parts.y, parts.m, parts.d);
    return engine.hebrewDateString(h) || '';
  } catch { return ''; }
}

/* Generic single-day zmanim tool (16-23). */
function mountDayTool(id, root, helpers, engine, engineErr) {
  const cfg = CONFIG[id];
  const uid = nextUid('jb');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  const ctx = makeCtx();
  root.innerHTML = `<p class="muted small">${esc(cfg.intro)}</p>`
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + dateIn(uid, 'date', 'Date', isoOf(todayParts(loc0.tz)))
    + '<p class="jewish-countdown" data-countdown aria-live="polite"></p>'
    + statsBox()
    + previewBox('Times')
    + outputBox(uid, 'Times (copy / download)', 10, `${id}.txt`)
    + copyDownloadRow()
    + HALACHIC_NOTICE;
  let next = null;
  function compute() {
    const loc = readLocation(root);
    const parts = parseIsoDate(val(root, 'date')) || todayParts(loc.tz);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    let rows = engine.zmanim(parts, loc.lat, loc.lon, loc.tz);
    if (cfg.ids) rows = cfg.ids.map((zid) => findZman(rows, zid)).filter(Boolean);
    if (id === 'chatzot') {
      const noon = findZman(rows, 'chatzot');
      if (noon?.time) rows = [...rows, {
        id: 'chatzot-halailah', name: 'Chatzot Halailah (midnight)', hebrew: 'חצות הלילה',
        time: new Date(epochOf(noon.time) + 12 * 3600000),
        opinion: 'Solar noon + 12 hours', note: 'Halachic midnight following this midday.',
      }];
    }
    const hebrew = hebrewDateStr(engine, parts);
    const extraStats = [];
    if (id === 'sunrise-and-sunset') {
      const sha = engine.shaahZmanit(parts, loc.lat, loc.lon, loc.tz);
      const netz = findZman(rows, 'netz')?.time; const shkiah = findZman(rows, 'shkiah')?.time;
      if (netz && shkiah) extraStats.push(['Day length', formatCountdownMs(epochOf(shkiah) - epochOf(netz))]);
      if (sha?.graMinutes) extraStats.push(['Sha\'ah zmanit (GRA)', `${sha.graMinutes.toFixed(1)} min`]);
      if (sha?.mgaMinutes) extraStats.push(['Sha\'ah zmanit (MGA)', `${sha.mgaMinutes.toFixed(1)} min`]);
    }
    setStats(root, [
      ['Date', prettyDate(parts)], ['Hebrew date', hebrew || '—'],
      ['Location', `${loc.lat.toFixed(3)}, ${loc.lon.toFixed(3)}`],
      ['Time zone', loc.tz.replace(/_/g, ' ')], ...extraStats,
    ]);
    const now = Date.now();
    const upcoming = rows.map((r) => ({ ...r, epoch: epochOf(r.time) }))
      .filter((r) => r.epoch != null && r.epoch > now).sort((a, b) => a.epoch - b.epoch);
    next = isoOf(parts) === isoOf(todayParts(loc.tz)) && upcoming.length ? upcoming[0] : null;
    setPreview(root, zmanimTableHtml(rows, loc.tz, next?.id || ''));
    setOutput(root, [`${prettyDate(parts)}${hebrew ? ` (${hebrew})` : ''} — ${loc.lat}, ${loc.lon} (${loc.tz})`,
      '', ...zmanimTextLines(rows, loc.tz), '',
      'Calculated guide only — verify lema\'aseh with your local Rav / shul calendar.'].join('\n'));
    tick();
  }
  function tick() {
    const el = q(root, '[data-countdown]');
    if (el) el.textContent = next
      ? `⏳ Next: ${next.name} at ${formatTime(next.time, readLocation(root).tz)} — in ${formatCountdownMs(next.epoch - Date.now())}`
      : '';
  }
  const update = wireLive(root, helpers, compute);
  wireLocation(root, cities, helpers, update);
  ctx.every(1000, tick);
  update();
  return ctx;
}

/* 24/25: coming weeks candle lighting / havdalah. */
function mountWeeksTool(id, root, helpers, engine, engineErr) {
  const isCandle = id === 'candle-lighting';
  const uid = nextUid('jb');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  const ctx = makeCtx();
  root.innerHTML = `<p class="muted small">${isCandle
    ? 'Shabbat candle-lighting times for the coming weeks, with the parasha. Choose your custom: 18 minutes before sunset in most places, 40 in Jerusalem, 22 in Tel Aviv/Haifa.'
    : 'Havdalah times (Motzei Shabbat) for the coming weeks, with the parasha, by your nightfall opinion.'}</p>`
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + '<div class="jewish-grid-3">'
    + dateIn(uid, 'date', 'First Friday (or any date that week)', isoOf(nextFridayParts(todayParts(loc0.tz))))
    + (isCandle
      ? numIn(uid, 'candleMinutes', 'Minutes before sunset', 18, 'min="0" max="120" step="1"')
      : selectIn(uid, 'havdalah', 'Havdalah opinion', [['42', '42 minutes after sunset'], ['50', '50 minutes after sunset'], ['72', '72 minutes (Rabbeinu Tam)'], ['degrees', 'Sun 8.5° below horizon']], '42'))
    + numIn(uid, 'weeks', 'Weeks to show', 8, 'min="1" max="26" step="1"')
    + '</div>'
    + '<div class="jewish-checks">' + checkIn('israel', 'Israel (one-day Yom Tov) — untick for Diaspora', false) + '</div>'
    + previewBox(isCandle ? 'Candle lighting, coming weeks' : 'Havdalah, coming weeks')
    + outputBox(uid, 'Times (copy / download)', 10, `${id}.txt`)
    + copyDownloadRow()
    + HALACHIC_NOTICE;
  function compute() {
    const loc = readLocation(root);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const chosen = parseIsoDate(val(root, 'date')) || todayParts(loc.tz);
    const firstFriday = nextFridayParts(chosen);
    const weeks = clamp(Number(val(root, 'weeks')) || 8, 1, 26);
    const israel = checked(root, 'israel');
    const candleMinutes = isCandle ? clamp(Number(val(root, 'candleMinutes')) || 18, 0, 120) : 18;
    const havdalahOpt = isCandle ? 42 : (val(root, 'havdalah') === 'degrees' ? 'degrees' : Number(val(root, 'havdalah')) || 42);
    const rows = Array.from({ length: weeks }, (_, i) => {
      const friday = addDays(firstFriday, i * 7);
      const st = engine.shabbatTimes(friday, loc.lat, loc.lon, loc.tz,
        { candleMinutes, havdalah: havdalahOpt, israel });
      return { friday, saturday: addDays(friday, 1), ...st };
    });
    const parashaName = (p) => (typeof p === 'string' ? p : p?.name || p?.parasha || '');
    setPreview(root, '<div class="jewish-table-wrap"><table class="jewish-table"><thead><tr>'
      + `<th scope="col">Shabbat</th><th scope="col">${isCandle ? '🕯️ Candle lighting (Friday)' : '✨ Havdalah (Motzei Shabbat)'}</th>`
      + `<th scope="col">${isCandle ? 'Sunset (Friday)' : 'Sunset (Saturday)'}</th></tr></thead><tbody>`
      + rows.map((r) => `<tr><td>${esc(prettyDate(r.friday))}${parashaName(r.parasha) ? `<br><span class="muted small">Parashat ${esc(parashaName(r.parasha))}</span>` : ''}</td>`
        + `<td class="jewish-time">${esc(formatTime(isCandle ? r.candle : r.havdalah, loc.tz))}</td>`
        + `<td class="jewish-time">${esc(formatTime(isCandle ? r.sunsetFriday : r.sunsetSaturday, loc.tz))}</td></tr>`).join('')
      + '</tbody></table></div>'
      + '<p class="muted small">When Yom Tov falls on or next to Shabbat, arrangements change (lighting from an existing flame, combined havdalah/kiddush) — check your local calendar.</p>');
    setOutput(root, rows.map((r) => `${prettyDate(r.friday)}${parashaName(r.parasha) ? ` (Parashat ${parashaName(r.parasha)})` : ''}: `
      + (isCandle ? `candles ${formatTime(r.candle, loc.tz)} (${candleMinutes} min before sunset ${formatTime(r.sunsetFriday, loc.tz)})`
        : `havdalah ${formatTime(r.havdalah, loc.tz)} ${prettyDate(r.saturday)} (${r.havdalahOpinion})`)).join('\n')
      + '\n\nCalculated guide only — verify lema\'aseh with your local Rav / shul calendar.');
  }
  const update = wireLive(root, helpers, compute);
  wireLocation(root, cities, helpers, update);
  if (isCandle) {
    q(root, '[data-field="city"]')?.addEventListener('change', (e) => {
      const city = cities[Number(e.target.value)];
      if (city?.candleMinutes) { q(root, '[data-field="candleMinutes"]').value = String(city.candleMinutes); update(); }
    });
  }
  update();
  return ctx;
}

/* 26 Fast start & end. */
function mountFasts(root, helpers, engine, engineErr) {
  const uid = nextUid('jb');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  root.innerHTML = '<p class="muted small">Start and end times for the coming fasts. Minor fasts run alot hashachar → tzeit; '
    + 'Yom Kippur and Tisha B\'Av begin before sunset the evening before (labelled).</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + '<div class="jewish-grid-2">'
    + dateIn(uid, 'date', 'From date', isoOf(todayParts(loc0.tz)))
    + selectIn(uid, 'tzeit', 'Fast ends (tzeit opinion)', [['tzeit-42', '42 minutes after sunset'], ['tzeit-50', '50 minutes after sunset'], ['tzeit-72', '72 minutes (Rabbeinu Tam)'], ['tzeit-8-5', 'Sun 8.5° below horizon']], 'tzeit-42')
    + '</div>'
    + '<div class="jewish-checks">' + checkIn('israel', 'Israel — untick for Diaspora', false) + '</div>'
    + previewBox('Coming fasts')
    + outputBox(uid, 'Fast times (copy / download)', 10, 'fast-times.txt')
    + copyDownloadRow()
    + HALACHIC_NOTICE;
  function compute() {
    const loc = readLocation(root);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const from = parseIsoDate(val(root, 'date')) || todayParts(loc.tz);
    const tzeitId = val(root, 'tzeit') || 'tzeit-42';
    const fasts = upcomingFasts(engine, from, checked(root, 'israel')).slice(0, 8);
    const rows = fasts.map((f) => {
      const dayRows = engine.zmanim(f.parts, loc.lat, loc.lon, loc.tz);
      const alot = findZman(dayRows, 'alot')?.time;
      const end = findZman(dayRows, tzeitId)?.time;
      let start = alot; let startLabel = 'alot hashachar';
      if (f.major) {
        const prev = addDays(f.parts, -1);
        const prevRows = engine.zmanim(prev, loc.lat, loc.lon, loc.tz);
        start = findZman(prevRows, 'shkiah')?.time;
        startLabel = `before sunset ${prettyDate(prev)} (shkiah shown)`;
      }
      return { ...f, start, startLabel, alot, end };
    });
    setPreview(root, rows.length
      ? '<div class="jewish-table-wrap"><table class="jewish-table"><thead><tr><th scope="col">Fast</th><th scope="col">Begins</th><th scope="col">Ends</th></tr></thead><tbody>'
        + rows.map((r) => `<tr><td><strong>${esc(r.name)}</strong><br><span class="muted small">${esc(prettyDate(r.parts))} · ${esc(hebrewDateStr(engine, r.parts))}</span></td>`
          + `<td class="jewish-time">${esc(formatTime(r.start, loc.tz))}<br><span class="muted small">${esc(r.startLabel)}</span></td>`
          + `<td class="jewish-time">${esc(formatTime(r.end, loc.tz))}</td></tr>`).join('')
        + '</tbody></table></div>'
      : '<p class="muted">No fasts found in the next 400 days from that date.</p>');
    setOutput(root, rows.map((r) => `${r.name} — ${prettyDate(r.parts)}: begins ${formatTime(r.start, loc.tz)} (${r.startLabel}), ends ${formatTime(r.end, loc.tz)}`).join('\n')
      + '\n\nCalculated guide only — verify lema\'aseh with your local Rav / shul calendar.');
  }
  const update = wireLive(root, helpers, compute);
  wireLocation(root, cities, helpers, update);
  update();
  return { cleanup() {} };
}

/* 27 Shabbat countdown. */
function mountShabbatCountdown(root, helpers, engine, engineErr) {
  const uid = nextUid('jb');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  const ctx = makeCtx();
  root.innerHTML = '<p class="muted small">Live countdown to candle lighting and to havdalah for this Shabbat, with the parasha.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + '<div class="jewish-grid-2">'
    + numIn(uid, 'candleMinutes', 'Candle lighting: minutes before sunset', 18, 'min="0" max="120" step="1"')
    + selectIn(uid, 'havdalah', 'Havdalah opinion', [['42', '42 minutes after sunset'], ['50', '50 minutes after sunset'], ['72', '72 minutes (Rabbeinu Tam)'], ['degrees', 'Sun 8.5° below horizon']], '42')
    + '</div>'
    + '<p class="jewish-countdown" data-countdown aria-live="polite"></p>'
    + statsBox()
    + previewBox('This Shabbat')
    + outputBox(uid, 'Shabbat times (copy / download)', 6, 'shabbat-countdown.txt')
    + copyDownloadRow()
    + HALACHIC_NOTICE;
  let target = null;
  function compute() {
    const loc = readLocation(root);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const today = todayParts(loc.tz);
    // Friday of this week; if havdalah already passed, roll to next week.
    let friday = addDays(today, -((dowOf(today) - 5 + 7) % 7));
    const candleMinutes = clamp(Number(val(root, 'candleMinutes')) || 18, 0, 120);
    const havdalahOpt = val(root, 'havdalah') === 'degrees' ? 'degrees' : Number(val(root, 'havdalah')) || 42;
    let st = engine.shabbatTimes(friday, loc.lat, loc.lon, loc.tz, { candleMinutes, havdalah: havdalahOpt });
    if (epochOf(st.havdalah) != null && epochOf(st.havdalah) < Date.now()) {
      friday = addDays(friday, 7);
      st = engine.shabbatTimes(friday, loc.lat, loc.lon, loc.tz, { candleMinutes, havdalah: havdalahOpt });
    }
    const parasha = typeof st.parasha === 'string' ? st.parasha : st.parasha?.name || '';
    const now = Date.now();
    target = epochOf(st.candle) > now
      ? { label: '🕯️ Candle lighting', epoch: epochOf(st.candle), tz: loc.tz }
      : { label: '✨ Havdalah (Shabbat ends)', epoch: epochOf(st.havdalah), tz: loc.tz };
    setStats(root, [
      ['Parasha', parasha || '— (Yom Tov / no regular reading)'],
      ['Candle lighting', `${formatTime(st.candle, loc.tz)} ${prettyDate(friday)}`],
      ['Havdalah', `${formatTime(st.havdalah, loc.tz)} ${prettyDate(addDays(friday, 1))}`],
      ['Opinion', st.havdalahOpinion || ''],
    ]);
    setPreview(root, `<p>Shabbat ${parasha ? `Parashat <strong>${esc(parasha)}</strong>` : ''} — candles `
      + `<strong>${esc(formatTime(st.candle, loc.tz))}</strong> on ${esc(prettyDate(friday))}, havdalah `
      + `<strong>${esc(formatTime(st.havdalah, loc.tz))}</strong> on ${esc(prettyDate(addDays(friday, 1)))}.</p>`);
    setOutput(root, `Shabbat${parasha ? ` Parashat ${parasha}` : ''}: candles ${formatTime(st.candle, loc.tz)} ${prettyDate(friday)}, havdalah ${formatTime(st.havdalah, loc.tz)} ${prettyDate(addDays(friday, 1))} (${st.havdalahOpinion}). Calculated guide — verify lema'aseh locally.`);
    tick();
  }
  function tick() {
    const el = q(root, '[data-countdown]');
    if (el && target) el.textContent = `⏳ ${target.label} in ${formatCountdownMs(target.epoch - Date.now())}`;
  }
  const update = wireLive(root, helpers, compute);
  wireLocation(root, cities, helpers, update);
  ctx.every(1000, tick);
  update();
  return ctx;
}

/* 28 Yom Tov times. */
function mountYomTov(root, helpers, engine, engineErr) {
  const uid = nextUid('jb');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  root.innerHTML = '<p class="muted small">Upcoming Yom Tov days with approximate candle-lighting (evening before, your minutes custom) '
    + 'and end-of-day tzeit. Multi-day Yom Tov and Yom Tov next to Shabbat have special arrangements — check your local calendar.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + '<div class="jewish-grid-2">'
    + dateIn(uid, 'date', 'From date', isoOf(todayParts(loc0.tz)))
    + numIn(uid, 'candleMinutes', 'Candle lighting: minutes before sunset', 18, 'min="0" max="120" step="1"')
    + '</div>'
    + '<div class="jewish-checks">' + checkIn('israel', 'Israel (one-day Yom Tov) — untick for Diaspora', false) + '</div>'
    + previewBox('Upcoming Yom Tov')
    + outputBox(uid, 'Yom Tov times (copy / download)', 10, 'yom-tov-times.txt')
    + copyDownloadRow()
    + HALACHIC_NOTICE;
  function compute() {
    const loc = readLocation(root);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const from = parseIsoDate(val(root, 'date')) || todayParts(loc.tz);
    const candleMinutes = clamp(Number(val(root, 'candleMinutes')) || 18, 0, 120);
    const events = (engine.upcomingEvents(from, 370, { israel: checked(root, 'israel') }) || [])
      .filter((ev) => ev.type === 'major').slice(0, 14);
    const rows = events.map((ev) => {
      const parts = { y: ev.date.year, m: ev.date.month, d: ev.date.day };
      const prevRows = engine.zmanim(addDays(parts, -1), loc.lat, loc.lon, loc.tz);
      const dayRows = engine.zmanim(parts, loc.lat, loc.lon, loc.tz);
      const prevSunset = epochOf(findZman(prevRows, 'shkiah')?.time);
      return {
        name: ev.name, parts,
        candle: prevSunset != null ? new Date(prevSunset - candleMinutes * 60000) : null,
        tzeit: findZman(dayRows, 'tzeit-42')?.time,
      };
    });
    setPreview(root, rows.length
      ? '<div class="jewish-table-wrap"><table class="jewish-table"><thead><tr><th scope="col">Yom Tov</th><th scope="col">🕯️ Candles (evening before)</th><th scope="col">Tzeit 42 (that evening)</th></tr></thead><tbody>'
        + rows.map((r) => `<tr><td><strong>${esc(r.name)}</strong><br><span class="muted small">${esc(prettyDate(r.parts))} · ${esc(hebrewDateStr(engine, r.parts))}</span></td>`
          + `<td class="jewish-time">${esc(formatTime(r.candle, loc.tz))}</td><td class="jewish-time">${esc(formatTime(r.tzeit, loc.tz))}</td></tr>`).join('')
        + '</tbody></table></div>'
      : '<p class="muted">No Yom Tov found in the next year from that date.</p>');
    setOutput(root, rows.map((r) => `${r.name} — ${prettyDate(r.parts)}: candles (evening before) ${formatTime(r.candle, loc.tz)}, tzeit 42 ${formatTime(r.tzeit, loc.tz)}`).join('\n')
      + '\n\nApproximate guide only — multi-day Yom Tov / Shabbat adjacency changes arrangements; verify lema\'aseh locally.');
  }
  const update = wireLive(root, helpers, compute);
  wireLocation(root, cities, helpers, update);
  update();
  return { cleanup() {} };
}

/* 29 Monthly table. */
function mountMonthly(root, helpers, engine, engineErr) {
  const uid = nextUid('jb');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  const today = todayParts(loc0.tz);
  root.innerHTML = '<p class="muted small">A whole month of key zmanim in one table. Copy as text or switch the output to CSV and download.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + '<div class="jewish-grid-3">'
    + numIn(uid, 'year', 'Year', today.y, 'min="1900" max="2200" step="1"')
    + selectIn(uid, 'month', 'Month', Array.from({ length: 12 }, (_, i) => [String(i + 1),
      new Date(Date.UTC(2026, i, 1)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })]), String(today.m))
    + selectIn(uid, 'format', 'Output format', [['text', 'Text'], ['csv', 'CSV']], 'text')
    + '</div>'
    + previewBox('Monthly zmanim')
    + outputBox(uid, 'Month (copy / download)', 10, 'monthly-zmanim.txt')
    + copyDownloadRow()
    + HALACHIC_NOTICE;
  const COLS = [['alot', 'Alot'], ['netz', 'Netz'], ['sof-shema-gra', 'Sof Shema GRA'],
    ['sof-tefillah-gra', 'Sof Tefillah GRA'], ['chatzot', 'Chatzot'],
    ['mincha-ketanah', 'Mincha Ketanah'], ['plag', 'Plag'], ['shkiah', 'Shkiah'], ['tzeit-42', 'Tzeit 42']];
  function compute() {
    const loc = readLocation(root);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const year = clamp(Number(val(root, 'year')) || today.y, 1900, 2200);
    const month = clamp(Number(val(root, 'month')) || today.m, 1, 12);
    const rows = monthlyZmanimRows(engine, year, month, loc);
    setPreview(root, '<div class="jewish-table-wrap"><table class="jewish-table"><thead><tr><th scope="col">Date</th>'
      + COLS.map(([, l]) => `<th scope="col">${esc(l)}</th>`).join('') + '</tr></thead><tbody>'
      + rows.map((r) => `<tr><td class="jewish-time">${esc(isoOf(r.parts))}</td>`
        + COLS.map(([id]) => `<td class="jewish-time">${esc(formatTime(r.times[id], loc.tz))}</td>`).join('') + '</tr>').join('')
      + '</tbody></table></div>');
    const out = q(root, '[data-output]');
    if (val(root, 'format') === 'csv') {
      if (out) out.dataset.filename = `zmanim-${year}-${String(month).padStart(2, '0')}.csv`;
      setOutput(root, [['Date', ...COLS.map(([, l]) => l)].join(','),
        ...rows.map((r) => [isoOf(r.parts), ...COLS.map(([id]) => formatTime(r.times[id], loc.tz))].join(','))].join('\n'));
    } else {
      if (out) out.dataset.filename = 'monthly-zmanim.txt';
      setOutput(root, rows.map((r) => `${isoOf(r.parts)}  `
        + COLS.map(([id, l]) => `${l} ${formatTime(r.times[id], loc.tz)}`).join(' · ')).join('\n')
        + '\n\nCalculated guide only — verify lema\'aseh with your local Rav / shul calendar.');
    }
  }
  const update = wireLive(root, helpers, compute);
  wireLocation(root, cities, helpers, update);
  update();
  return { cleanup() {} };
}

/* 30 Alerts & location. */
const ALERT_LS = 'vorhand-jewish:zmanim-alerts';
function mountAlerts(root, helpers, engine, engineErr) {
  const uid = nextUid('jb');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  const ctx = makeCtx();
  let prefs = { zmanim: ['sof-shema-gra', 'shkiah', 'tzeit-42'], lead: 10 };
  try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(ALERT_LS) || '{}') }; } catch { /* defaults */ }
  const CHOICES = [['alot', 'Alot Hashachar'], ['netz', 'Sunrise'], ['sof-shema-gra', 'Sof Zman Shema (GRA)'],
    ['sof-tefillah-gra', 'Sof Zman Tefillah (GRA)'], ['chatzot', 'Chatzot'], ['mincha-ketanah', 'Mincha Ketanah'],
    ['plag', 'Plag Hamincha'], ['shkiah', 'Shkiah (sunset)'], ['tzeit-42', 'Tzeit (42 min)']];
  root.innerHTML = '<p class="muted small">Save your location (shared by all Jewish tools, only in this browser) and set local '
    + 'alerts for chosen zmanim. Alerts fire while LAZER stays open or recently backgrounded — a closed web app cannot ring (no push server).</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + `<div class="field"><label>Alert me for</label><div class="jewish-checks">${CHOICES.map(([id, l]) =>
      `<label class="check"><input type="checkbox" data-zman="${id}"${prefs.zmanim.includes(id) ? ' checked' : ''}> ${esc(l)}</label>`).join('')}</div></div>`
    + numIn(uid, 'lead', 'Minutes before each zman', prefs.lead, 'min="0" max="120" step="1"')
    + btnRow(btn('setAlerts', '🔔 Set alerts for today/tomorrow', true) + btn('clearAlerts', 'Clear alerts'))
    + '<p class="jewish-countdown" data-countdown aria-live="polite"></p>'
    + previewBox('Upcoming chosen zmanim')
    + outputBox(uid, 'Alert plan (copy / download)', 8, 'zmanim-alerts.txt')
    + copyDownloadRow()
    + HALACHIC_NOTICE;
  let upcoming = [];
  let cancels = [];
  function compute() {
    const loc = readLocation(root);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const chosen = qa(root, '[data-zman]').filter((el) => el.checked).map((el) => el.dataset.zman);
    const lead = clamp(Number(val(root, 'lead')) || 0, 0, 120);
    try { localStorage.setItem(ALERT_LS, JSON.stringify({ zmanim: chosen, lead })); } catch { /* ignore */ }
    const today = todayParts(loc.tz);
    upcoming = [];
    for (const parts of [today, addDays(today, 1)]) {
      for (const row of engine.zmanim(parts, loc.lat, loc.lon, loc.tz)) {
        if (chosen.includes(row.id) && epochOf(row.time) > Date.now()) {
          upcoming.push({ ...row, epoch: epochOf(row.time), parts });
        }
      }
    }
    upcoming.sort((a, b) => a.epoch - b.epoch);
    setPreview(root, upcoming.length
      ? '<ul class="jewish-list">' + upcoming.map((r) => `<li><strong>${esc(r.name)}</strong> — ${esc(formatTime(r.time, loc.tz))} ${esc(prettyDate(r.parts))} (alert ${lead} min before)</li>`).join('') + '</ul>'
      : '<p class="muted">Tick at least one zman above.</p>');
    setOutput(root, upcoming.map((r) => `${r.name}: ${formatTime(r.time, loc.tz)} ${prettyDate(r.parts)} (alert ${lead} min before)`).join('\n')
      || 'No zmanim chosen.');
    tick();
  }
  function tick() {
    const el = q(root, '[data-countdown]');
    if (el) el.textContent = upcoming.length
      ? `⏳ Next chosen zman: ${upcoming[0].name} in ${formatCountdownMs(upcoming[0].epoch - Date.now())}` : '';
  }
  const update = wireLive(root, helpers, compute, {
    setAlerts: () => {
      if (!upcoming.length) throw new Error('Tick at least one upcoming zman first.');
      cancels.forEach((c) => c && c());
      const lead = clamp(Number(val(root, 'lead')) || 0, 0, 120);
      cancels = upcoming.map((r) => helpers.scheduleAlert?.({
        at: Math.max(Date.now() + 1000, r.epoch - lead * 60000),
        title: `🕯️ ${r.name}${lead ? ` in ${lead} min` : ''}`,
        body: `${r.name} at ${formatTime(r.time, readLocation(root).tz)}. Calculated guide — follow your local calendar.`,
        tag: `lazer-zman-${r.id}`,
      }));
      helpers.setStatus(`Set ${cancels.length} local alert(s). Keep LAZER open or recently backgrounded — a closed web app cannot ring.`, 'ok');
    },
    clearAlerts: () => { cancels.forEach((c) => c && c()); cancels = []; helpers.setStatus('Alerts cleared.', 'ok'); },
  });
  wireLocation(root, cities, helpers, update);
  ctx.every(1000, tick);
  const baseCleanup = ctx.cleanup.bind(ctx);
  ctx.cleanup = () => { cancels.forEach((c) => c && c()); baseCleanup(); };
  update();
  return ctx;
}

export async function mountJewishB(id, root, helpers) {
  let engine = null; let engineErr = null;
  try { engine = await loadEngine(); } catch (e) { engineErr = e; }
  if (CONFIG[id]) return mountDayTool(id, root, helpers, engine, engineErr);
  switch (id) {
    case 'candle-lighting':
    case 'havdalah': return mountWeeksTool(id, root, helpers, engine, engineErr);
    case 'fast-start-and-end': return mountFasts(root, helpers, engine, engineErr);
    case 'shabbat-countdown': return mountShabbatCountdown(root, helpers, engine, engineErr);
    case 'yom-tov-times': return mountYomTov(root, helpers, engine, engineErr);
    case 'monthly-zmanim-table': return mountMonthly(root, helpers, engine, engineErr);
    case 'zmanim-alerts-and-location': return mountAlerts(root, helpers, engine, engineErr);
    default:
      root.innerHTML = '<p class="error">Unknown Category B tool.</p>';
      return { cleanup() {} };
  }
}
export default mountJewishB;
