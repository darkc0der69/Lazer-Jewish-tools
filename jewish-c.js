// Jewish hub Category C — Minyan & Shul (tools 31-42). Lazy ES module.
// Schedules, rotas and trackers are localStorage-only; prayer windows
// come from the clean-room engine in tools-jewish.js. Verify lema'aseh
// with your local Rav / shul calendar.
import {
  esc, clamp, HALACHIC_NOTICE, nextUid, q, qa, val, checked,
  textIn, numIn, dateIn, areaIn, selectIn, checkIn, btn, btnRow,
  outputBox, previewBox, statsBox, setStats, setOutput, setPreview,
  wireLive, copyDownloadRow, makeCtx, formatCountdownMs, isoOf,
  parseIsoDate, addDays, todayParts, prettyDate, dowOf, formatTime,
  epochOf, loadEngine, engineErrorHtml, normalizeCities,
  loadSavedLocation, locationPickerHtml, readLocation, wireLocation,
  zmanimTableHtml, zmanimTextLines, findZman, pad2,
} from './jewish-shared.js?v=1.73.0';

export const C_IDS = [
  'minyan-helper', 'saved-shuls', 'next-minyan', 'shacharit-window',
  'mincha-maariv-window', 'minyan-counter', 'kaddish-tracker',
  'aliyah-tracker', 'gabbai-rota', 'shul-notice-generator',
  'minyan-message-composer', 'kiddush-rota',
];

export const SHULS_KEY = 'vorhand-jewish:shuls';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
export const loadShuls = () => {
  const s = store.get(SHULS_KEY, []);
  return Array.isArray(s) ? s.filter((x) => x && x.name) : [];
};
export const saveShuls = (s) => store.set(SHULS_KEY, s);

export function parseTimeHM(v) {
  const m = String(v || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = +m[1]; const min = +m[2];
  return h <= 23 && min <= 59 ? { h, min, label: `${pad2(h)}:${pad2(min)}` } : null;
}
// Which weekdays a day-pattern covers (0=Sunday … 6=Shabbat).
export const DAY_PATTERNS = {
  daily: [0, 1, 2, 3, 4, 5, 6],
  weekdays: [1, 2, 3, 4, 5],
  'mon-thu': [1, 4],
  'sun-fri': [0, 1, 2, 3, 4, 5],
  shabbat: [6],
};
export const SERVICES = [
  ['shacharit', 'Shacharit'], ['mincha', 'Mincha'], ['maariv', 'Maariv'],
  ['shabbatShacharit', 'Shabbat Shacharit'], ['shabbatMincha', 'Shabbat Mincha/Maariv'],
];
// Epoch ms for a wall-clock time on a civil date in an IANA timezone.
export function wallToEpoch(parts, hm, tz) {
  const guess = Date.UTC(parts.y, parts.m - 1, parts.d, hm.h, hm.min);
  try {
    const offsetAt = (epoch) => {
      const p = new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit',
        day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
      }).formatToParts(new Date(epoch));
      const get = (t) => Number(p.find((x) => x.type === t).value);
      return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second')) - epoch;
    };
    let epoch = guess - offsetAt(guess);
    epoch = guess - offsetAt(epoch); // refine across DST edges
    return epoch;
  } catch { return guess; }
}
// Next occurrences of saved minyanim at/after `nowMs`, soonest first.
export function nextMinyanim(shuls, nowMs, tz, { count = 10, service = 'all', days = 14 } = {}) {
  const out = [];
  const start = todayParts(tz);
  for (let i = -1; i < days; i++) {
    const parts = addDays(start, i);
    const dow = dowOf(parts);
    for (const shul of shuls || []) {
      const pattern = DAY_PATTERNS[shul.days] || DAY_PATTERNS.daily;
      for (const [key, label] of SERVICES) {
        if (service !== 'all' && service !== key) continue;
        const hm = parseTimeHM(shul.times?.[key]);
        if (!hm) continue;
        const isShabbatService = key.startsWith('shabbat');
        if (isShabbatService ? dow !== 6 : !pattern.includes(dow)) continue;
        const epoch = wallToEpoch(parts, hm, tz);
        if (epoch >= nowMs - 60000) {
          out.push({ shul: shul.name, nusach: shul.nusach || '', service: key, label, parts, time: hm.label, epoch });
        }
      }
    }
  }
  return out.sort((a, b) => a.epoch - b.epoch).slice(0, count);
}
export function countMinyan(people) {
  const list = Array.isArray(people) ? people : [];
  const present = list.filter((p) => p.present).length;
  return {
    total: list.length, present, absent: list.length - present,
    needed: Math.max(0, 10 - present), hasMinyan: present >= 10,
    kaddish: list.filter((p) => p.present && p.kaddish).length,
  };
}
// Fair rotation: assign names in turn to weekly slots, skipping dates.
export function rotaRows(names, startParts, weeks, { offset = 0, skip = [], stepDays = 7 } = {}) {
  const clean = (names || []).map((n) => String(n).trim()).filter(Boolean);
  if (!clean.length) return [];
  const skipSet = new Set(skip);
  const rows = []; let turn = offset;
  for (let i = 0; i < weeks; i++) {
    const parts = addDays(startParts, i * stepDays);
    if (skipSet.has(isoOf(parts))) { rows.push({ parts, name: null, skipped: true }); continue; }
    rows.push({ parts, name: clean[((turn % clean.length) + clean.length) % clean.length], skipped: false });
    turn++;
  }
  return rows;
}
export function fairnessCounts(rows) {
  const counts = {};
  for (const r of rows) if (r.name) counts[r.name] = (counts[r.name] || 0) + 1;
  return counts;
}
export function composeMinyanMessage({ service, dateLabel, time, place, have, needed, tone, contact, note }) {
  const need = needed != null && needed !== '' ? Number(needed)
    : (have != null && have !== '' ? Math.max(0, 10 - Number(have)) : null);
  const bits = [];
  if (tone === 'urgent') bits.push(`🙏 Minyan needed${need ? ` — ${need} more` : ''}!`);
  else if (tone === 'friendly') bits.push(`Hi everyone — could you help make a minyan${need ? `? We need ${need} more` : ''}?`);
  else bits.push(`Minyan${need ? ` — ${need} more needed` : ''}.`);
  bits.push(`${service}${dateLabel ? ` ${dateLabel}` : ''}${time ? ` at ${time}` : ''}${place ? `, ${place}` : ''}.`);
  if (have != null && have !== '' && need) bits.push(`We have ${have} confirmed so far.`);
  if (note) bits.push(note);
  bits.push(tone === 'urgent' ? 'Please come if you can — and please reply so we know.' : 'Please reply if you can make it. Thank you!');
  if (contact) bits.push(`Contact: ${contact}`);
  return bits.join(' ');
}
export function noticeText({ template, shul, headline, when, body, contact, short }) {
  const titles = {
    times: 'Davening times', kiddush: 'Kiddush', shiur: 'Shiur',
    mazaltov: 'Mazal Tov!', condolences: 'Condolences',
    minyan: 'Minyan needed', general: 'Announcement',
  };
  const title = headline || titles[template] || 'Announcement';
  if (short) {
    return [`📣 ${shul ? `${shul}: ` : ''}${title}`,
      when ? `🗓️ ${when}` : '', body || '',
      contact ? `Contact: ${contact}` : ''].filter(Boolean).join('\n');
  }
  return [shul ? shul.toUpperCase() : '', '─'.repeat(28), title,
    when ? `\n${when}` : '', body ? `\n${body}` : '',
    contact ? `\nFor more information: ${contact}` : '',
    '\nAll are welcome.'].filter((x) => x !== '').join('\n');
}
export function validateShulBackup(text) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : data.shuls;
  if (!Array.isArray(list)) throw new Error('Backup must be a JSON array of shuls (or {shuls:[…]}).');
  return list.filter((s) => s && typeof s.name === 'string' && s.name.trim()).map((s) => ({
    id: String(s.id || `shul-${Math.random().toString(36).slice(2, 9)}`),
    name: s.name.trim(), nusach: String(s.nusach || ''), address: String(s.address || ''),
    notes: String(s.notes || ''), days: DAY_PATTERNS[s.days] ? s.days : 'daily',
    times: Object.fromEntries(SERVICES.map(([k]) => [k, parseTimeHM(s.times?.[k])?.label || ''])),
  }));
}
const backupRow = (uid) => areaIn(uid, 'import', 'Restore from JSON backup (paste, then press Restore)', '', 4)
  + btnRow(btn('restore', 'Restore backup (replaces saved list)'));
const hebrewDateStr = (engine, parts) => {
  try { return engine.hebrewDateString(engine.gregorianToHebrew(parts.y, parts.m, parts.d)); } catch { return ''; }
};
const tableHtml = (head, rows) => '<div class="jewish-table-wrap"><table class="jewish-table"><thead><tr>'
  + head.map((h) => `<th scope="col">${esc(h)}</th>`).join('') + '</tr></thead><tbody>'
  + rows.join('') + '</tbody></table></div>';
const shulFormHtml = (uid, s = {}) => '<div class="jewish-grid-2">'
  + textIn(uid, 'shulName', 'Shul name', s.name || '', 'placeholder="e.g. Main Street Shul"')
  + selectIn(uid, 'nusach', 'Nusach', [['', '—'], ['Ashkenaz', 'Ashkenaz'], ['Sefard', 'Sefard'],
    ['Edot HaMizrach', 'Edot HaMizrach'], ['Chabad', 'Chabad'], ['Other', 'Other']], s.nusach || '')
  + textIn(uid, 'address', 'Address / area note', s.address || '')
  + selectIn(uid, 'days', 'Weekday minyanim on', [['daily', 'Every day'], ['weekdays', 'Mon–Fri'],
    ['sun-fri', 'Sun–Fri'], ['mon-thu', 'Mon & Thu only']], s.days || 'daily')
  + '</div><div class="jewish-grid-3">'
  + SERVICES.map(([k, l]) => textIn(uid, `t-${k}`, `${l} (HH:MM)`, s.times?.[k] || '', 'placeholder="07:00" inputmode="numeric"')).join('')
  + '</div>' + textIn(uid, 'shulNotes', 'Notes (entrance, parking, contact…)', s.notes || '');
function readShulForm(root) {
  const name = val(root, 'shulName').trim();
  if (!name) throw new Error('Give the shul a name first.');
  const times = {};
  for (const [k, l] of SERVICES) {
    const raw = val(root, `t-${k}`).trim();
    if (raw && !parseTimeHM(raw)) throw new Error(`${l} time must be HH:MM (24-hour), e.g. 07:00.`);
    times[k] = raw ? parseTimeHM(raw).label : '';
  }
  if (!Object.values(times).some(Boolean)) throw new Error('Add at least one minyan time (HH:MM).');
  return {
    id: `shul-${Date.now().toString(36)}`, name, nusach: val(root, 'nusach'),
    address: val(root, 'address').trim(), notes: val(root, 'shulNotes').trim(),
    days: val(root, 'days') || 'daily', times,
  };
}
const shulLine = (s) => `${s.name}${s.nusach ? ` (${s.nusach})` : ''} — `
  + SERVICES.filter(([k]) => s.times?.[k]).map(([k, l]) => `${l} ${s.times[k]}`).join(' · ')
  + (s.address ? ` · ${s.address}` : '') + (s.notes ? ` · ${s.notes}` : '');

/* 31 Minyan Helper + 33 Next Minyan share the saved schedule. */
function mountHelper(id, root, helpers, engine, engineErr) {
  const isHelper = id === 'minyan-helper';
  const uid = nextUid('jc');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  const ctx = makeCtx();
  root.innerHTML = `<p class="muted small">${isHelper
    ? 'Today\'s prayer windows plus your saved minyan schedule and the next minyan, in one place. Add a shul below and it is remembered on this device.'
    : 'The next minyanim from your saved shul schedules, soonest first, with a live countdown and an optional local alert.'}</p>`
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + '<div class="jewish-grid-3">'
    + dateIn(uid, 'date', 'Date for prayer windows', isoOf(todayParts(loc0.tz)))
    + selectIn(uid, 'service', 'Service', [['all', 'All services'], ...SERVICES], 'all')
    + numIn(uid, 'lead', 'Alert minutes before (Next Minyan)', 15, 'min="0" max="180" step="1"')
    + '</div>'
    + '<p class="jewish-countdown" data-countdown aria-live="polite"></p>'
    + statsBox() + previewBox(isHelper ? 'Prayer windows & next minyanim' : 'Upcoming minyanim')
    + (isHelper ? '<fieldset class="jewish-location"><legend>Add a shul to your schedule</legend>'
      + shulFormHtml(uid) + btnRow(btn('addShul', '➕ Save shul', true)) + '</fieldset>'
      : btnRow(btn('setAlert', '🔔 Alert me before the next minyan', true)))
    + outputBox(uid, 'Summary (copy / download)', 10, `${id}.txt`)
    + copyDownloadRow() + HALACHIC_NOTICE;
  let next = null;
  function compute() {
    const loc = readLocation(root);
    const parts = parseIsoDate(val(root, 'date')) || todayParts(loc.tz);
    const shuls = loadShuls();
    const upcoming = nextMinyanim(shuls, Date.now(), loc.tz,
      { count: isHelper ? 5 : 12, service: val(root, 'service') || 'all' });
    next = upcoming[0] || null;
    let windowsHtml = ''; let windowLines = [];
    if (engine && isHelper) {
      const rows = engine.zmanim(parts, loc.lat, loc.lon, loc.tz);
      const ids = ['alot', 'netz', 'sof-shema-gra', 'sof-tefillah-gra',
        'mincha-gedolah', 'mincha-ketanah', 'plag', 'shkiah', 'tzeit-42'];
      const picked = ids.map((z) => findZman(rows, z)).filter(Boolean);
      windowsHtml = `<h3>Prayer windows — ${esc(prettyDate(parts))} (${esc(hebrewDateStr(engine, parts))})</h3>`
        + zmanimTableHtml(picked, loc.tz);
      windowLines = zmanimTextLines(picked, loc.tz);
    }
    const listHtml = upcoming.length
      ? '<h3>Next minyanim from your saved shuls</h3>' + tableHtml(['When', 'Service', 'Shul'], upcoming.map((u) =>
        `<tr><td class="jewish-time">${esc(prettyDate(u.parts))} ${esc(u.time)}</td><td>${esc(u.label)}</td><td>${esc(u.shul)}${u.nusach ? ` <span class="muted small">(${esc(u.nusach)})</span>` : ''}</td></tr>`))
      : '<p class="muted">No saved shul schedules yet — add one in Saved Shuls (tool 32)'
        + (isHelper ? ' or with the form below' : '') + ', and the next minyan will appear here.</p>';
    setPreview(root, windowsHtml + listHtml);
    setStats(root, [['Saved shuls', String(shuls.length)],
      ['Next minyan', next ? `${next.label} ${next.time}` : '—'],
      ['Where', next ? next.shul : '—'], ['Time zone', loc.tz.replace(/_/g, ' ')]]);
    setOutput(root, [
      ...(windowLines.length ? [`Prayer windows ${prettyDate(parts)} (${hebrewDateStr(engine, parts)})`, ...windowLines, ''] : []),
      'Next minyanim:', ...(upcoming.length
        ? upcoming.map((u) => `${prettyDate(u.parts)} ${u.time} — ${u.label} at ${u.shul}`)
        : ['(no saved schedules yet)']),
      '', 'Times you saved locally; zmanim are a calculated guide — verify lema\'aseh locally.',
    ].join('\n'));
    tick();
  }
  function tick() {
    const el = q(root, '[data-countdown]');
    if (el) el.textContent = next
      ? `⏳ Next: ${next.label} at ${next.shul}, ${next.time} — in ${formatCountdownMs(next.epoch - Date.now())}` : '';
  }
  const update = wireLive(root, helpers, compute, {
    addShul: () => {
      const shuls = loadShuls(); shuls.push(readShulForm(root)); saveShuls(shuls);
      helpers.setStatus('Shul saved on this device.', 'ok'); update();
    },
    setAlert: () => {
      if (!next) throw new Error('No upcoming minyan in your saved schedules yet.');
      const lead = clamp(Number(val(root, 'lead')) || 0, 0, 180);
      helpers.scheduleAlert?.({
        at: Math.max(Date.now() + 1000, next.epoch - lead * 60000),
        title: `🕍 ${next.label} at ${next.shul}${lead ? ` in ${lead} min` : ''}`,
        body: `${next.label} ${next.time} at ${next.shul}.`, tag: 'lazer-next-minyan',
      });
      helpers.setStatus('Local alert set — keep LAZER open or recently backgrounded.', 'ok');
    },
  });
  wireLocation(root, cities, helpers, update);
  ctx.every(1000, tick);
  update();
  return ctx;
}

/* 32 Saved Shuls — CRUD + JSON backup/restore. */
function mountSavedShuls(root, helpers) {
  const uid = nextUid('jc');
  root.innerHTML = '<p class="muted small">Your shuls, saved only in this browser: nusach, address notes and minyan times. '
    + 'These schedules power Minyan Helper and Next Minyan. Export a JSON backup before clearing browser data.</p>'
    + shulFormHtml(uid)
    + btnRow(btn('addShul', '➕ Add shul', true) + btn('exportJson', 'Export JSON backup'))
    + textIn(uid, 'filter', 'Filter saved shuls', '', 'placeholder="name, nusach, area…"')
    + statsBox() + previewBox('Saved shuls')
    + outputBox(uid, 'Saved shuls / JSON backup (copy / download)', 10, 'saved-shuls.txt')
    + copyDownloadRow() + backupRow(uid) + HALACHIC_NOTICE;
  function compute() {
    const shuls = loadShuls();
    const f = val(root, 'filter').trim().toLowerCase();
    const shown = shuls.map((s, i) => ({ s, i }))
      .filter(({ s }) => !f || shulLine(s).toLowerCase().includes(f));
    setStats(root, [['Saved shuls', String(shuls.length)], ['Showing', String(shown.length)]]);
    setPreview(root, shown.length
      ? '<ul class="jewish-list">' + shown.map(({ s, i }) =>
        `<li><strong>${esc(s.name)}</strong>${s.nusach ? ` (${esc(s.nusach)})` : ''}<br>`
        + `<span class="muted small">${esc(SERVICES.filter(([k]) => s.times?.[k]).map(([k, l]) => `${l} ${s.times[k]}`).join(' · ') || 'no times')} · ${esc(s.days || 'daily')}${s.address ? ` · ${esc(s.address)}` : ''}${s.notes ? ` · ${esc(s.notes)}` : ''}</span> `
        + `<button type="button" class="btn btn-ghost" data-action="delShul" data-i="${i}">Delete</button></li>`).join('') + '</ul>'
      : '<p class="muted">No shuls saved yet — add your first above.</p>');
    const out = q(root, '[data-output]');
    if (out && out.dataset.filename !== 'saved-shuls.json') {
      setOutput(root, shuls.length ? shuls.map(shulLine).join('\n') : 'No shuls saved yet.');
    }
  }
  const update = wireLive(root, helpers, compute, {
    addShul: () => {
      const shuls = loadShuls(); shuls.push(readShulForm(root)); saveShuls(shuls);
      const out = q(root, '[data-output]'); if (out) out.dataset.filename = 'saved-shuls.txt';
      helpers.setStatus('Shul saved on this device.', 'ok'); update();
    },
    delShul: (b) => {
      const shuls = loadShuls(); shuls.splice(Number(b.dataset.i), 1); saveShuls(shuls); update();
    },
    exportJson: () => {
      const out = q(root, '[data-output]');
      if (out) out.dataset.filename = 'saved-shuls.json';
      setOutput(root, JSON.stringify({ app: 'LAZER Jewish hub', kind: 'saved-shuls', shuls: loadShuls() }, null, 2));
      helpers.setStatus('JSON backup is in the output box — copy or download it.', 'ok');
    },
    restore: () => {
      saveShuls(validateShulBackup(val(root, 'import')));
      const out = q(root, '[data-output]'); if (out) out.dataset.filename = 'saved-shuls.txt';
      helpers.setStatus('Backup restored.', 'ok'); update();
    },
  });
  update();
  return { cleanup() {} };
}

/* 34 Shacharit window / 35 Mincha-Maariv window. */
function mountWindow(id, root, helpers, engine, engineErr) {
  const morning = id === 'shacharit-window';
  const uid = nextUid('jc');
  const cities = normalizeCities(engine);
  const loc0 = loadSavedLocation(cities);
  const ctx = makeCtx();
  root.innerHTML = `<p class="muted small">${morning
    ? 'Today\'s Shacharit window: alot hashachar, misheyakir, sunrise (netz — the ideal Amidah time), and the latest Shema and tefillah by MGA and GRA.'
    : 'Today\'s Mincha and Maariv window: chatzot, mincha gedolah and ketanah, plag hamincha, shkiah and tzeit — with the earliest Maariv opinions labelled.'}</p>`
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + locationPickerHtml(uid, cities, loc0)
    + '<div class="jewish-grid-2">'
    + dateIn(uid, 'date', 'Date', isoOf(todayParts(loc0.tz)))
    + (morning
      ? selectIn(uid, 'opinion', 'Highlight latest-time opinion', [['gra', 'GRA (sunrise–sunset)'], ['mga', 'MGA (72-minute day)']], 'gra')
      : selectIn(uid, 'tzeit', 'Maariv / nightfall opinion', [['tzeit-42', '42 minutes after sunset'], ['tzeit-50', '50 minutes'], ['tzeit-72', '72 minutes (Rabbeinu Tam)'], ['tzeit-8-5', 'Sun 8.5° below horizon']], 'tzeit-42'))
    + '</div>'
    + '<p class="jewish-countdown" data-countdown aria-live="polite"></p>'
    + statsBox() + previewBox(morning ? 'Shacharit window' : 'Mincha / Maariv window')
    + outputBox(uid, 'Window (copy / download)', 10, `${id}.txt`)
    + copyDownloadRow() + HALACHIC_NOTICE;
  let deadline = null;
  function compute() {
    const loc = readLocation(root);
    const parts = parseIsoDate(val(root, 'date')) || todayParts(loc.tz);
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); return; }
    const rows = engine.zmanim(parts, loc.lat, loc.lon, loc.tz);
    const ids = morning
      ? ['alot', 'misheyakir', 'netz', 'sof-shema-mga', 'sof-shema-gra', 'sof-tefillah-mga', 'sof-tefillah-gra']
      : ['chatzot', 'mincha-gedolah', 'mincha-ketanah', 'plag', 'shkiah', 'tzeit-8-5', 'tzeit-42', 'tzeit-50', 'tzeit-72'];
    const picked = ids.map((z) => findZman(rows, z)).filter(Boolean);
    const isToday = isoOf(parts) === isoOf(todayParts(loc.tz));
    const now = Date.now();
    const at = (zid) => epochOf(findZman(rows, zid)?.time);
    let status = '—';
    if (morning) {
      const op = val(root, 'opinion') || 'gra';
      deadline = isToday ? { label: `Sof Zman Tefillah (${op.toUpperCase()})`, epoch: at(`sof-tefillah-${op}`) } : null;
      if (isToday) {
        status = now < (at('alot') ?? 0) ? 'Before alot — too early for Shacharit'
          : now < (at('netz') ?? 0) ? 'After alot, before sunrise'
            : now <= (at(`sof-shema-${op}`) ?? 0) ? 'Within the Shema window'
              : now <= (at(`sof-tefillah-${op}`) ?? 0) ? 'Shema time passed; tefillah still in time'
                : 'Past sof zman tefillah — daven as soon as possible, ask a Rav';
      }
    } else {
      const tzeitId = val(root, 'tzeit') || 'tzeit-42';
      deadline = isToday ? { label: 'Shkiah (sunset)', epoch: at('shkiah') } : null;
      if (isToday) {
        status = now < (at('mincha-gedolah') ?? 0) ? 'Before mincha gedolah — too early for Mincha'
          : now < (at('plag') ?? 0) ? 'Mincha time (ketanah is the preferred start)'
            : now < (at('shkiah') ?? 0) ? 'After plag — Maariv may be said early by some opinions; Mincha still possible'
              : now < (at(tzeitId) ?? 0) ? 'Bein hashmashot / before your tzeit — Maariv time by most opinions soon'
                : 'Night — Maariv time';
      }
    }
    setStats(root, [['Date', prettyDate(parts)], ['Hebrew date', hebrewDateStr(engine, parts) || '—'],
      ['Status now', isToday ? status : 'Pick today for a live status']]);
    setPreview(root, zmanimTableHtml(picked, loc.tz)
      + (morning
        ? '<p class="muted small">Ideal: Shema after misheyakir, Amidah at sunrise. Latest times differ MGA vs GRA — follow your minhag.</p>'
        : '<p class="muted small">Mincha ideally before shkiah; Maariv from plag (some opinions), shkiah, or tzeit — follow your minhag and shul.</p>'));
    setOutput(root, [`${morning ? 'Shacharit' : 'Mincha/Maariv'} window — ${prettyDate(parts)} (${hebrewDateStr(engine, parts)}), ${loc.tz}`,
      '', ...zmanimTextLines(picked, loc.tz), '', `Status: ${status}`,
      'Calculated guide only — verify lema\'aseh with your local Rav / shul calendar.'].join('\n'));
    tick();
  }
  function tick() {
    const el = q(root, '[data-countdown]');
    if (el) el.textContent = deadline?.epoch && deadline.epoch > Date.now()
      ? `⏳ ${deadline.label} in ${formatCountdownMs(deadline.epoch - Date.now())}` : '';
  }
  const update = wireLive(root, helpers, compute);
  wireLocation(root, cities, helpers, update);
  ctx.every(1000, tick);
  update();
  return ctx;
}

/* 36 Minyan Counter — names, present/absent, kaddish needs. */
const COUNTER_KEY = 'vorhand-jewish:minyan-counter';
function mountCounter(root, helpers) {
  const uid = nextUid('jc');
  let people = store.get(COUNTER_KEY, []);
  if (!Array.isArray(people)) people = [];
  root.innerHTML = '<p class="muted small">Count to ten (and beyond): add names, tap present/absent as people arrive, '
    + 'and flag who needs to say kaddish. Saved only on this device.</p>'
    + '<div class="jewish-grid-2">'
    + textIn(uid, 'person', 'Name', '', 'placeholder="e.g. Yankel"')
    + '<div class="jewish-checks">' + checkIn('kaddishNeed', 'Needs kaddish') + '</div></div>'
    + btnRow(btn('addPerson', '➕ Add person', true) + btn('addAnon', '+1 (no name)')
      + btn('removeAnon', '−1') + btn('resetCounter', 'Reset count'))
    + statsBox() + previewBox('Who is here')
    + outputBox(uid, 'Count (copy / download)', 8, 'minyan-counter.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  function compute() {
    const c = countMinyan(people);
    setStats(root, [['Present', String(c.present)], ['Still needed', String(c.needed)],
      ['Minyan?', c.hasMinyan ? '✅ Yes — 10+' : 'Not yet'], ['Kaddish needs present', String(c.kaddish)]]);
    setPreview(root, people.length
      ? '<ul class="jewish-list">' + people.map((p, i) =>
        `<li>${p.present ? '✅' : '⬜'} <strong>${esc(p.name)}</strong>${p.kaddish ? ' · kaddish' : ''} `
        + `<button type="button" class="btn btn-ghost" data-action="togglePresent" data-i="${i}">${p.present ? 'Mark absent' : 'Mark present'}</button> `
        + `<button type="button" class="btn btn-ghost" data-action="toggleKaddish" data-i="${i}">Kaddish</button> `
        + `<button type="button" class="btn btn-ghost" data-action="delPerson" data-i="${i}">Remove</button></li>`).join('') + '</ul>'
      : '<p class="muted">Nobody counted yet — add names or tap +1 as people arrive.</p>');
    setOutput(root, [`Minyan count: ${c.present} present, ${c.needed} still needed${c.hasMinyan ? ' — we have a minyan!' : ''}.`,
      ...people.map((p) => `${p.present ? '✅' : '⬜'} ${p.name}${p.kaddish ? ' (kaddish)' : ''}`)].join('\n'));
    store.set(COUNTER_KEY, people);
  }
  const update = wireLive(root, helpers, compute, {
    addPerson: () => {
      const name = val(root, 'person').trim();
      if (!name) throw new Error('Type a name first (or use +1).');
      people.push({ name, present: true, kaddish: checked(root, 'kaddishNeed') });
      q(root, '[data-field="person"]').value = ''; update();
    },
    addAnon: () => { people.push({ name: `Person ${people.length + 1}`, present: true, kaddish: false }); update(); },
    removeAnon: () => { people.pop(); update(); },
    resetCounter: () => { people = []; update(); },
    togglePresent: (b) => { const p = people[Number(b.dataset.i)]; if (p) p.present = !p.present; update(); },
    toggleKaddish: (b) => { const p = people[Number(b.dataset.i)]; if (p) p.kaddish = !p.kaddish; update(); },
    delPerson: (b) => { people.splice(Number(b.dataset.i), 1); update(); },
  });
  update();
  return { cleanup() {} };
}

/* Hebrew month order starting Tishrei, for anniversary maths. */
export const HEBREW_MONTH_ORDER = [7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6];
export function addHebrewMonths(engine, h, months) {
  let { year, month, day } = h;
  for (let i = 0; i < months; i++) {
    const order = HEBREW_MONTH_ORDER.filter((m) => m !== 13 || engine.isHebrewLeapYear(year));
    const idx = order.indexOf(month);
    if (idx === order.length - 1) { year++; month = 7; } else month = order[idx + 1];
  }
  day = Math.min(day, engine.hebrewMonthLength(year, month));
  return { year, month, day };
}

/* 37 Kaddish Tracker. */
const KADDISH_KEY = 'vorhand-jewish:kaddish-tracker';
function mountKaddish(root, helpers, engine, engineErr) {
  const uid = nextUid('jc');
  let entries = store.get(KADDISH_KEY, []);
  if (!Array.isArray(entries)) entries = [];
  root.innerHTML = '<p class="muted small">Track kaddish obligations locally: who you are saying kaddish for, '
    + 'the Hebrew date of passing, the 11-month kaddish period and coming yahrzeits. Customs vary — confirm dates with your Rav.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + textIn(uid, 'name', 'Name of the niftar/nifteret', '')
    + textIn(uid, 'relation', 'Relationship', '', 'placeholder="father, mother…"')
    + dateIn(uid, 'passing', 'Gregorian date of passing', isoOf(todayParts()))
    + '</div>'
    + btnRow(btn('addEntry', '➕ Add obligation', true) + btn('exportJson', 'Export JSON backup'))
    + statsBox() + previewBox('Obligations')
    + outputBox(uid, 'Kaddish tracker (copy / download)', 10, 'kaddish-tracker.txt')
    + copyDownloadRow() + backupRow(uid) + HALACHIC_NOTICE;
  function describe(e) {
    if (!engine) return { line: e.name, detail: '' };
    const p = parseIsoDate(e.passing);
    const h = engine.gregorianToHebrew(p.y, p.m, p.d);
    const endH = addHebrewMonths(engine, h, 11);
    const endG = engine.hebrewToGregorian(endH);
    const endParts = { y: endG.year, m: endG.month, d: endG.day };
    const next = engine.yahrzeitDates(h, 1, todayParts())[0];
    const daysLeft = Math.round((Date.UTC(endParts.y, endParts.m - 1, endParts.d)
      - Date.UTC(todayParts().y, todayParts().m - 1, todayParts().d)) / 86400000);
    return {
      line: `${e.name}${e.relation ? ` (${e.relation})` : ''} — niftar ${engine.hebrewDateString(h)} (${prettyDate(p)})`,
      detail: `11-month kaddish until about ${engine.hebrewDateString(endH)} (${prettyDate(endParts)})`
        + (daysLeft >= 0 ? ` — ${daysLeft} days to go` : ' — period complete')
        + (next ? ` · next yahrzeit ${next.iso} (${engine.hebrewDateString(next.hebrew)})` : '')
        + (e.saidOn === isoOf(todayParts()) ? ' · ✅ said today' : ''),
      h, endParts, next,
    };
  }
  function compute() {
    setStats(root, [['Obligations', String(entries.length)],
      ['Said today', String(entries.filter((e) => e.saidOn === isoOf(todayParts())).length)]]);
    setPreview(root, entries.length
      ? '<ul class="jewish-list">' + entries.map((e, i) => {
        const d = describe(e);
        return `<li><strong>${esc(d.line)}</strong><br><span class="muted small">${esc(d.detail)}</span> `
          + `<button type="button" class="btn btn-ghost" data-action="saidToday" data-i="${i}">Said today</button> `
          + `<button type="button" class="btn btn-ghost" data-action="delEntry" data-i="${i}">Delete</button></li>`;
      }).join('') + '</ul>'
      : '<p class="muted">No obligations saved yet.</p>');
    const out = q(root, '[data-output]');
    if (out && out.dataset.filename !== 'kaddish-tracker.json') {
      setOutput(root, entries.length
        ? entries.map((e) => { const d = describe(e); return `${d.line}\n  ${d.detail}`; }).join('\n')
          + '\n\nCustoms vary (11 months less a day, Adar cases) — confirm with your Rav.'
        : 'No kaddish obligations saved yet.');
    }
    store.set(KADDISH_KEY, entries);
  }
  const update = wireLive(root, helpers, compute, {
    addEntry: () => {
      const name = val(root, 'name').trim();
      if (!name) throw new Error('Add a name first.');
      if (!parseIsoDate(val(root, 'passing'))) throw new Error('Pick the Gregorian date of passing.');
      entries.push({ name, relation: val(root, 'relation').trim(), passing: val(root, 'passing'), saidOn: '' });
      update();
    },
    saidToday: (b) => { const e = entries[Number(b.dataset.i)]; if (e) e.saidOn = isoOf(todayParts()); update(); },
    delEntry: (b) => { entries.splice(Number(b.dataset.i), 1); update(); },
    exportJson: () => {
      const out = q(root, '[data-output]'); if (out) out.dataset.filename = 'kaddish-tracker.json';
      setOutput(root, JSON.stringify({ app: 'LAZER Jewish hub', kind: 'kaddish-tracker', entries }, null, 2));
    },
    restore: () => {
      const data = JSON.parse(val(root, 'import'));
      const list = Array.isArray(data) ? data : data.entries;
      if (!Array.isArray(list)) throw new Error('Backup must contain an entries array.');
      entries = list.filter((e) => e && e.name && parseIsoDate(e.passing));
      const out = q(root, '[data-output]'); if (out) out.dataset.filename = 'kaddish-tracker.txt';
      update();
    },
  });
  update();
  return { cleanup() {} };
}

/* 38 Aliyah Tracker. */
const ALIYAH_KEY = 'vorhand-jewish:aliyah-tracker';
export const ALIYOT = ['Kohen', 'Levi', 'Shlishi', 'Revi\'i', 'Chamishi', 'Shishi', 'Shevi\'i',
  'Acharon', 'Maftir', 'Hagbah', 'Gelilah', 'Pesichah', 'Other honour'];
export function aliyahStats(entries) {
  const byPerson = {};
  for (const e of entries || []) {
    const p = byPerson[e.person] || (byPerson[e.person] = { count: 0, last: '' });
    p.count++; if (e.date > p.last) p.last = e.date;
  }
  const waiting = Object.entries(byPerson)
    .sort((a, b) => a[1].last.localeCompare(b[1].last) || a[1].count - b[1].count)
    .map(([person, s]) => ({ person, ...s }));
  return { byPerson, waiting };
}
function mountAliyah(root, helpers, engine, engineErr) {
  const uid = nextUid('jc');
  let entries = store.get(ALIYAH_KEY, []);
  if (!Array.isArray(entries)) entries = [];
  root.innerHTML = '<p class="muted small">Log aliyot and honours locally — who received what, on which Shabbat (parasha filled in for you) — '
    + 'with counts and who has waited longest, to help the gabbai share honours fairly.</p>'
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-3">'
    + textIn(uid, 'person', 'Person', '')
    + selectIn(uid, 'aliyah', 'Aliyah / honour', ALIYOT.map((a) => [a, a]), 'Shlishi')
    + dateIn(uid, 'date', 'Shabbat / date', isoOf(todayParts()))
    + '</div>'
    + textIn(uid, 'notes', 'Notes (yahrzeit, simcha…)', '')
    + '<div class="jewish-checks">' + checkIn('israel', 'Israel parasha — untick for Diaspora') + '</div>'
    + btnRow(btn('addEntry', '➕ Log aliyah', true) + btn('exportJson', 'Export JSON backup'))
    + statsBox() + previewBox('Log & fairness')
    + outputBox(uid, 'Aliyah log (copy / download)', 10, 'aliyah-tracker.txt')
    + copyDownloadRow() + backupRow(uid) + HALACHIC_NOTICE;
  const parashaFor = (iso, israel) => {
    if (!engine) return '';
    try { return engine.parashaForShabbat(iso, { israel })?.parasha || '(festival Shabbat)'; } catch { return ''; }
  };
  function compute() {
    const { waiting } = aliyahStats(entries);
    setStats(root, [['Logged', String(entries.length)], ['People', String(waiting.length)],
      ['Waiting longest', waiting[0] ? `${waiting[0].person} (since ${waiting[0].last})` : '—']]);
    const rows = [...entries].sort((a, b) => b.date.localeCompare(a.date)).map((e) => {
      const i = entries.indexOf(e);
      return `<tr><td class="jewish-time">${esc(e.date)}</td><td>${esc(e.parasha || '')}</td><td>${esc(e.person)}</td>`
        + `<td>${esc(e.aliyah)}</td><td>${esc(e.notes || '')}</td>`
        + `<td><button type="button" class="btn btn-ghost" data-action="delEntry" data-i="${i}">Delete</button></td></tr>`;
    });
    setPreview(root, (entries.length
      ? tableHtml(['Date', 'Parasha', 'Person', 'Aliyah', 'Notes', ''], rows)
        + '<p class="muted small">Waiting longest: '
        + esc(waiting.slice(0, 5).map((w) => `${w.person} ×${w.count} (last ${w.last})`).join(' · ')) + '</p>'
      : '<p class="muted">No aliyot logged yet.</p>'));
    const out = q(root, '[data-output]');
    if (out && out.dataset.filename !== 'aliyah-tracker.json') {
      setOutput(root, entries.length
        ? [...entries].sort((a, b) => a.date.localeCompare(b.date))
          .map((e) => `${e.date} ${e.parasha || ''} — ${e.person}: ${e.aliyah}${e.notes ? ` (${e.notes})` : ''}`).join('\n')
        : 'No aliyot logged yet.');
    }
    store.set(ALIYAH_KEY, entries);
  }
  const update = wireLive(root, helpers, compute, {
    addEntry: () => {
      const person = val(root, 'person').trim();
      if (!person) throw new Error('Add a person first.');
      const date = val(root, 'date');
      if (!parseIsoDate(date)) throw new Error('Pick a date.');
      entries.push({
        person, aliyah: val(root, 'aliyah'), date,
        parasha: parashaFor(date, checked(root, 'israel')), notes: val(root, 'notes').trim(),
      });
      q(root, '[data-field="person"]').value = ''; update();
    },
    delEntry: (b) => { entries.splice(Number(b.dataset.i), 1); update(); },
    exportJson: () => {
      const out = q(root, '[data-output]'); if (out) out.dataset.filename = 'aliyah-tracker.json';
      setOutput(root, JSON.stringify({ app: 'LAZER Jewish hub', kind: 'aliyah-tracker', entries }, null, 2));
    },
    restore: () => {
      const data = JSON.parse(val(root, 'import'));
      const list = Array.isArray(data) ? data : data.entries;
      if (!Array.isArray(list)) throw new Error('Backup must contain an entries array.');
      entries = list.filter((e) => e && e.person && e.date);
      const out = q(root, '[data-output]'); if (out) out.dataset.filename = 'aliyah-tracker.txt';
      update();
    },
  });
  update();
  return { cleanup() {} };
}

/* 39 Gabbai Rota + 42 Kiddush Rota share the fair-rotation engine. */
function mountRota(id, root, helpers, engine, engineErr) {
  const kiddush = id === 'kiddush-rota';
  const uid = nextUid('jc');
  const key = `vorhand-jewish:${id}`;
  const saved = store.get(key, {});
  root.innerHTML = `<p class="muted small">${kiddush
    ? 'Plan who sponsors and who sets up kiddush, Shabbat by Shabbat, with the parasha for each week. Two fair rotations, saved locally.'
    : 'Plan gabbai duty week by week: a fair rotation of gabbaim and backups, with skip dates for holidays. Saved locally.'}</p>`
    + (engineErr ? engineErrorHtml(engineErr) : '')
    + areaIn(uid, 'names', kiddush ? 'Sponsors / families (one per line)' : 'Gabbaim (one per line)',
      saved.names || '', 5)
    + (kiddush ? areaIn(uid, 'names2', 'Setup helpers (one per line, optional)', saved.names2 || '', 3) : '')
    + '<div class="jewish-grid-3">'
    + dateIn(uid, 'start', kiddush ? 'First Shabbat' : 'First week starting', saved.start || isoOf(todayParts()))
    + numIn(uid, 'weeks', 'Weeks', saved.weeks || 12, 'min="1" max="52" step="1"')
    + selectIn(uid, 'format', 'Output format', [['text', 'Text'], ['ics', 'Calendar (.ics)']], 'text')
    + '</div>'
    + textIn(uid, 'skip', 'Skip dates (YYYY-MM-DD, comma separated)', saved.skip || '')
    + '<div class="jewish-checks">' + checkIn('israel', 'Israel parasha — untick for Diaspora', !!saved.israel) + '</div>'
    + statsBox() + previewBox(kiddush ? 'Kiddush rota' : 'Gabbai rota')
    + outputBox(uid, 'Rota (copy / download)', 12, `${id}.txt`)
    + copyDownloadRow() + HALACHIC_NOTICE;
  function compute() {
    const names = val(root, 'names').split('\n');
    const names2 = kiddush ? val(root, 'names2').split('\n') : [];
    const start = parseIsoDate(val(root, 'start')) || todayParts();
    const weeks = clamp(Number(val(root, 'weeks')) || 12, 1, 52);
    const skip = val(root, 'skip').split(',').map((s) => s.trim()).filter((s) => parseIsoDate(s));
    const israel = checked(root, 'israel');
    store.set(key, {
      names: val(root, 'names'), names2: kiddush ? val(root, 'names2') : '',
      start: isoOf(start), weeks, skip: val(root, 'skip'), israel,
    });
    const main = rotaRows(names, start, weeks, { skip });
    const second = kiddush
      ? rotaRows(names2.filter((n) => n.trim()).length ? names2 : names, start, weeks, { skip, offset: 1 })
      : rotaRows(names, start, weeks, { skip, offset: 1 });
    const parashaOf = (parts) => {
      if (!engine) return '';
      try { return engine.parashaForShabbat(isoOf(parts), { israel })?.parasha || '(festival)'; } catch { return ''; }
    };
    const rows = main.map((r, i) => ({ ...r, second: second[i]?.name || null, parasha: parashaOf(r.parts) }));
    const counts = fairnessCounts(main);
    setStats(root, [['Weeks', String(weeks)],
      [kiddush ? 'Sponsors' : 'Gabbaim', String(Object.keys(counts).length)],
      ['Fairness', Object.entries(counts).map(([n, c]) => `${n} ×${c}`).join(' · ') || '—']]);
    setPreview(root, rows.length && main.some((r) => r.name)
      ? tableHtml(['Date', 'Parasha', kiddush ? 'Sponsor' : 'Gabbai', kiddush ? 'Setup' : 'Backup'],
        rows.map((r) => `<tr><td class="jewish-time">${esc(prettyDate(r.parts))}</td><td>${esc(r.parasha)}</td>`
          + `<td>${r.skipped ? '<span class="muted">— skipped —</span>' : esc(r.name || '')}</td>`
          + `<td>${r.skipped ? '' : esc(r.second || '')}</td></tr>`))
      : '<p class="muted">Add names (one per line) to build the rota.</p>');
    const out = q(root, '[data-output]');
    const live = rows.filter((r) => !r.skipped && r.name);
    if (val(root, 'format') === 'ics') {
      if (out) out.dataset.filename = `${id}.ics`;
      const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      setOutput(root, ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LAZER Jewish hub//EN',
        ...live.flatMap((r) => ['BEGIN:VEVENT',
          `UID:${id}-${isoOf(r.parts)}@vorhand.co.uk`, `DTSTAMP:${stamp}`,
          `DTSTART;VALUE=DATE:${isoOf(r.parts).replace(/-/g, '')}`,
          `DTEND;VALUE=DATE:${isoOf(addDays(r.parts, 1)).replace(/-/g, '')}`,
          `SUMMARY:${kiddush ? 'Kiddush' : 'Gabbai duty'}: ${r.name}${r.parasha ? ` (${r.parasha})` : ''}`,
          `DESCRIPTION:${kiddush ? 'Setup' : 'Backup'}: ${r.second || ''}`,
          'END:VEVENT']),
        'END:VCALENDAR'].join('\r\n'));
    } else {
      if (out) out.dataset.filename = `${id}.txt`;
      setOutput(root, live.length
        ? live.map((r) => `${prettyDate(r.parts)}${r.parasha ? ` (${r.parasha})` : ''} — `
          + `${kiddush ? 'sponsor' : 'gabbai'}: ${r.name}; ${kiddush ? 'setup' : 'backup'}: ${r.second || '—'}`).join('\n')
        : 'Add names to build the rota.');
    }
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

/* 40 Shul Notice Generator. */
const NOTICE_KEY = 'vorhand-jewish:shul-notices';
function mountNotice(root, helpers, engine) {
  const uid = nextUid('jc');
  let drafts = store.get(NOTICE_KEY, []);
  if (!Array.isArray(drafts)) drafts = [];
  const shuls = loadShuls();
  root.innerHTML = '<p class="muted small">Generate a shul notice or announcement to copy, print or send — '
    + 'full notice-board version or a short message version. Drafts are saved on this device.</p>'
    + '<div class="jewish-grid-2">'
    + selectIn(uid, 'template', 'Notice type', [['times', 'Davening times'], ['kiddush', 'Kiddush'],
      ['shiur', 'Shiur / class'], ['mazaltov', 'Mazal Tov'], ['condolences', 'Condolences'],
      ['minyan', 'Minyan needed'], ['general', 'General announcement']], 'general')
    + textIn(uid, 'shul', 'Shul name', shuls[0]?.name || '')
    + textIn(uid, 'headline', 'Headline (optional)', '')
    + textIn(uid, 'when', 'When', '', 'placeholder="e.g. Shabbat, after davening"')
    + '</div>'
    + areaIn(uid, 'body', 'Details', '', 4)
    + '<div class="jewish-grid-2">'
    + textIn(uid, 'contact', 'Contact (optional)', '')
    + selectIn(uid, 'format', 'Format', [['full', 'Notice board (full)'], ['short', 'Short message']], 'full')
    + '</div>'
    + btnRow(btn('saveDraft', '💾 Save draft', true) + btn('addTimes', 'Insert this week\'s parasha'))
    + previewBox('Notice preview')
    + outputBox(uid, 'Notice (copy / download)', 12, 'shul-notice.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  function current() {
    return {
      template: val(root, 'template'), shul: val(root, 'shul').trim(),
      headline: val(root, 'headline').trim(), when: val(root, 'when').trim(),
      body: val(root, 'body').trim(), contact: val(root, 'contact').trim(),
      short: val(root, 'format') === 'short',
    };
  }
  function compute() {
    const text = noticeText(current());
    setPreview(root, `<pre class="jewish-notice">${esc(text)}</pre>`
      + (drafts.length ? `<p class="muted small">Saved drafts: ${esc(drafts.map((d) => d.headline || d.template).join(' · '))}</p>` : ''));
    setOutput(root, text);
  }
  const update = wireLive(root, helpers, compute, {
    saveDraft: () => {
      drafts.unshift(current()); drafts = drafts.slice(0, 20); store.set(NOTICE_KEY, drafts);
      helpers.setStatus('Draft saved on this device.', 'ok'); update();
    },
    addTimes: () => {
      if (!engine) throw new Error('Calendar engine unavailable.');
      const p = engine.parashaForShabbat(isoOf(todayParts()), {});
      const when = q(root, '[data-field="when"]');
      if (when && p) when.value = `Shabbat Parashat ${p.parasha}, ${prettyDate({ y: p.date.year, m: p.date.month, d: p.date.day })}`;
      update();
    },
  });
  update();
  return { cleanup() {} };
}

/* 41 Minyan Message Composer. */
function mountMessage(root, helpers) {
  const uid = nextUid('jc');
  const shuls = loadShuls();
  root.innerHTML = '<p class="muted small">Compose a clear minyan-needed message with service, time and place — '
    + 'then copy it into WhatsApp or wherever your minyan group lives. Nothing is sent from here.</p>'
    + '<div class="jewish-grid-3">'
    + selectIn(uid, 'service', 'Service', SERVICES.map(([, l]) => [l, l]), 'Mincha')
    + dateIn(uid, 'date', 'Date', isoOf(todayParts()))
    + textIn(uid, 'time', 'Time (HH:MM)', '', 'placeholder="19:30" inputmode="numeric"')
    + '</div><div class="jewish-grid-3">'
    + (shuls.length
      ? selectIn(uid, 'place', 'Place (saved shuls)', shuls.map((s) => [s.name, s.name]), shuls[0].name)
      : textIn(uid, 'place', 'Place', '', 'placeholder="shul / address"'))
    + numIn(uid, 'have', 'Confirmed so far', '', 'min="0" max="50" step="1" placeholder="e.g. 7"')
    + selectIn(uid, 'tone', 'Tone', [['friendly', 'Friendly'], ['urgent', 'Urgent'], ['plain', 'Plain']], 'friendly')
    + '</div>'
    + '<div class="jewish-grid-2">'
    + textIn(uid, 'contact', 'Contact / reply to (optional)', '')
    + textIn(uid, 'note', 'Extra note (optional)', '', 'placeholder="e.g. kaddish tonight"')
    + '</div>'
    + statsBox() + previewBox('Message')
    + outputBox(uid, 'Message (copy / download)', 6, 'minyan-message.txt')
    + copyDownloadRow() + HALACHIC_NOTICE;
  function compute() {
    const parts = parseIsoDate(val(root, 'date'));
    const haveRaw = val(root, 'have');
    const have = haveRaw === '' ? null : clamp(Number(haveRaw) || 0, 0, 50);
    const timeRaw = val(root, 'time').trim();
    const msg = composeMinyanMessage({
      service: val(root, 'service'),
      dateLabel: parts ? (isoOf(parts) === isoOf(todayParts()) ? 'today' : prettyDate(parts)) : '',
      time: timeRaw ? (parseTimeHM(timeRaw)?.label || timeRaw) : '',
      place: val(root, 'place').trim(), have, tone: val(root, 'tone'),
      contact: val(root, 'contact').trim(), note: val(root, 'note').trim(),
    });
    setStats(root, [['Confirmed', have == null ? '—' : String(have)],
      ['Still needed', have == null ? '—' : String(Math.max(0, 10 - have))],
      ['Characters', String(msg.length)]]);
    setPreview(root, `<p>${esc(msg)}</p>`);
    setOutput(root, msg);
  }
  const update = wireLive(root, helpers, compute);
  update();
  return { cleanup() {} };
}

export async function mountJewishC(id, root, helpers) {
  let engine = null; let engineErr = null;
  try { engine = await loadEngine(); } catch (e) { engineErr = e; }
  switch (id) {
    case 'minyan-helper':
    case 'next-minyan': return mountHelper(id, root, helpers, engine, engineErr);
    case 'saved-shuls': return mountSavedShuls(root, helpers);
    case 'shacharit-window':
    case 'mincha-maariv-window': return mountWindow(id, root, helpers, engine, engineErr);
    case 'minyan-counter': return mountCounter(root, helpers);
    case 'kaddish-tracker': return mountKaddish(root, helpers, engine, engineErr);
    case 'aliyah-tracker': return mountAliyah(root, helpers, engine, engineErr);
    case 'gabbai-rota':
    case 'kiddush-rota': return mountRota(id, root, helpers, engine, engineErr);
    case 'shul-notice-generator': return mountNotice(root, helpers, engine);
    case 'minyan-message-composer': return mountMessage(root, helpers);
    default:
      root.innerHTML = '<p class="error">Unknown Category C tool.</p>';
      return { cleanup() {} };
  }
}
export default mountJewishC;
