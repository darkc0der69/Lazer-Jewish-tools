// Jewish hub Category A — Liturgy (tools 1-15). Lazy ES module.
// Hebrew prayer text first, from established siddur editions per nusach
// (Ashkenaz / Nusach Sefard / Edot HaMizrach licence-clean chunks via
// Sefaria; per-section source + licence shown). English is secondary
// translation only. Prayers not sourced for a nusach are labelled gaps;
// no transliteration or translation is invented.
import {
  esc, clamp, stripNikud, LITURGY_NOTICE, nextUid, q, qa, val, checked,
  field, textIn, numIn, selectIn, checkIn, btn, btnRow, outputBox,
  previewBox, statsBox, setStats, setOutput, setPreview, wireLive,
  copyDownloadRow, loadSiddur, sectionHtml, sectionText, gapHtml,
  nusachPickerHtml, savedNusach, saveNusach, nusachLabel, resolveSections, VERSION,
} from './jewish-shared.js?v=1.73.0';

export const A_IDS = [
  'siddur-reader', 'shacharit-guide', 'mincha-guide', 'maariv-guide',
  'brachot-finder', 'birkat-hamazon', 'shema-al-hamitah',
  'tehillim-reader-and-tracker', 'shabbat-prayers', 'yom-tov-prayers',
  'tachanun-guide', 'kaddish-guide', 'amidah-practice', 'shema-practice',
  'tefillat-haderech-and-brachot',
];

const AMIDAH_IDS = Array.from({ length: 19 }, (_, i) => i + 1)
  .map((n) => ['amidah-01-avot', 'amidah-02-gevurot', 'amidah-03-kedushat-hashem',
    'amidah-04-daas', 'amidah-05-teshuvah', 'amidah-06-selichah', 'amidah-07-geulah',
    'amidah-08-refuah', 'amidah-09-birkat-hashanim', 'amidah-10-kibbutz-galuyot',
    'amidah-11-mishpat', 'amidah-12-birkat-haminim', 'amidah-13-al-hatzaddikim',
    'amidah-14-boneh-yerushalayim', 'amidah-15-matzmiach-keren', 'amidah-16-shomea-tefillah',
    'amidah-17-avodah', 'amidah-18-modim', 'amidah-19-sim-shalom'][n - 1]);

// Step = {title, sections:[chunk ids], gap:'labelled missing part', note}
export const GUIDE_STEPS = {
  'shacharit-guide': [
    { title: 'Modeh Ani & morning brachot', sections: ['modeh-ani', 'asher-yatzar', 'elokai-neshama', 'birkot-hatorah', 'birchot-hashachar'] },
    { title: 'Pesukei Dezimra (opening)', sections: ['baruch-sheamar', 'ashrei'], gap: 'The Pesukei Dezimra psalms between Baruch SheAmar and Ashrei, and Korbanot, are not in the licence-clean chunks.' },
    { title: 'Barchu & brachot of Shema', sections: ['barchu-shacharit', 'yotzer-or', 'ahavah-rabbah'] },
    { title: 'Shema', sections: ['shema-shacharit'] },
    { title: 'Emet Veyatziv', sections: ['emet-veyatziv'] },
    { title: 'Amidah (weekday, 19 brachot)', sections: AMIDAH_IDS, gap: 'Kedushah and the chazzan\'s repetition are not in the licence-clean chunks; seasonal insertions appear as their own paragraphs where the source segments them.' },
    { title: 'Elokai Netzor & Tachanun opening', sections: ['elokai-netzor', 'tachanun-nefilat-apayim', 'aleinu'], gap: 'Torah reading (Mon/Thu) and some closing prayers are not in the licence-clean chunks; Aleinu is included for Nusach Sefard/Edot HaMizrach, Tachanun in full for Nusach Sefard.' },
  ],
  'mincha-guide': [
    { title: 'Ashrei', sections: ['ashrei'], note: 'Mincha reuses Ashrei + the weekday Amidah; the chunk has no separate Mincha sections.' },
    { title: 'Amidah (weekday, 19 brachot)', sections: AMIDAH_IDS, gap: 'Kedushah / repetition and, on Shabbat, Torah reading and the Shabbat Amidah are not in the licence-clean chunks.' },
    { title: 'Tachanun opening (weekdays)', sections: ['tachanun-nefilat-apayim', 'aleinu'], gap: 'Tachanun is omitted on many days — see the Tachanun Guide. Aleinu is included for Nusach Sefard/Edot HaMizrach.' },
  ],
  'maariv-guide': [
    { title: 'Barchu & HaMaariv Aravim', sections: ['maariv-aravim'], gap: 'Barchu (Maariv form) is not a separate section in the chunk; the Shacharit Barchu text is in the Siddur Reader.' },
    { title: 'Ahavat Olam', sections: ['ahavat-olam'] },
    { title: 'Shema', sections: ['shema-shacharit'], note: 'The chunk does not duplicate Shema for Maariv; the same Shema text is shown here.' },
    { title: 'Emet VeEmunah & Hashkivenu', sections: ['emet-veemunah', 'hashkivenu'] },
    { title: 'Amidah (weekday, 19 brachot)', sections: ['?amidah-maariv-full', ...AMIDAH_IDS], gap: 'Ashkenaz Maariv Amidah ending (Shalom Rav) is not a separate section here; Nusach Sefard/Edot HaMizrach Maariv Amidah is shown as its whole leaf. Follow your siddur.' },
  ],
  'birkat-hamazon': [
    { title: 'Birkat HaMazon (core, with Zimun & HaRachaman)', sections: ['birkat-hamazon'], gap: 'Intro psalms (e.g. Shir HaMaalot on Shabbat) and the laws for forgetting Yaaleh VeYavo / Al HaNisim are not in the licence-clean chunks.' },
    { title: 'Al HaMichyah (after mezonot, wine, fruits of Israel)', sections: ['al-hamichyah'], note: 'Hebrew only in the chunk (Public Domain Daat text); no English version exists there.' },
    { title: 'Borei Nefashot (after other foods)', sections: ['borei-nefashot'], note: 'Hebrew only in the chunk (Public Domain Daat text).' },
  ],
  'shema-al-hamitah': [
    { title: 'Shema al HaMitah (core)', sections: ['shema-al-hamitah'], gap: 'Additional bedtime passages in some siddurim (e.g. further psalms / HaMapil variations by minhag) beyond the core chunk are not included.' },
  ],
  'shabbat-prayers': [
    { title: 'Candle lighting bracha', sections: ['bracha-candle-shabbat'], gap: 'Included for Nusach Sefard and Edot HaMizrach; Ashkenaz candle lighting is a labelled gap here — say it from your siddur.' },
    { title: 'Kabbalat Shabbat — Lekha Dodi', sections: ['lekha-dodi'], gap: 'The Kabbalat Shabbat psalms before Lekha Dodi are not in every nusach chunk.' },
    { title: 'Kiddush — Friday night', sections: ['kiddush-shabbat-evening'], note: 'Nusach Sefard text from the Shabbat Siddur Sefard Linear Metsudah edition (CC-BY).' },
    { title: 'Havdalah — Motzaei Shabbat', sections: ['havdalah'], note: 'Nusach Sefard text from the Shabbat Siddur Sefard Linear Metsudah edition (CC-BY).' },
    { title: 'Maariv brachot & Shema (weekday forms shown)', sections: ['?maariv-shema-full', 'maariv-aravim', 'ahavat-olam', 'shema-shacharit', 'emet-veemunah', 'hashkivenu'], gap: 'Shabbat insertions (e.g. Veshamru) and the Shabbat Amidah (7 brachot) are not in the licence-clean chunks.' },
    { title: 'Shacharit opening & Shema brachot', sections: ['modeh-ani', 'birchot-hashachar', 'baruch-sheamar', 'ashrei', 'barchu-shacharit', 'yotzer-or', 'ahavah-rabbah', 'shema-shacharit', 'emet-veyatziv'], gap: 'Full Pesukei Dezimra, Nishmat, the Shabbat Amidah, Torah reading, Musaf and Mincha (Ashrei + Amidah; see Mincha Guide) are not in the licence-clean chunks.' },
  ],
  'yom-tov-prayers': [
    { title: 'Maariv & Shacharit framework (weekday forms shown)', sections: ['maariv-aravim', 'ahavat-olam', 'shema-shacharit', 'emet-veemunah', 'hashkivenu', 'barchu-shacharit', 'yotzer-or', 'ahavah-rabbah', 'emet-veyatziv'], gap: 'Yom Tov Amidah (with Yaaleh VeYavo), Hallel, Torah reading, Musaf, festival Kiddush and insertions are not in the licence-clean chunkss — use your machzor. (Shabbat Kiddush/Havdalah are in Shabbat Prayers.)' },
    { title: 'Birkat HaMazon on Yom Tov', sections: ['birkat-hamazon'], gap: 'Yaaleh VeYavo insertion placement follows your bentcher; intro psalms are not in the licence-clean chunks.' },
  ],
  'tachanun-guide': [
    { title: 'Nefilat Apayim (opening)', sections: ['tachanun-nefilat-apayim'], gap: 'The rest of Tachanun (including the longer Monday/Thursday form) is not in the licence-clean chunks.' },
  ],
  'tefillat-haderech-and-brachot': [
    { title: "Tefillat HaDerech (Traveller's Prayer)", sections: ['tefillat-haderech'], note: 'Nusach Sefard text from the Weekday Siddur Sefard Linear Metsudah edition (CC-BY).' },
    { title: 'Everyday brachot', sections: ['asher-yatzar', 'birchot-hashachar', 'birkot-hatorah'] },
    { title: 'After-food brachot', sections: ['al-hamichyah', 'borei-nefashot'], note: 'Hebrew only in the chunk. For bread, see Birkat HaMazon.' },
  ],
};

export const BRACHOT_SITUATIONS = [
  { id: 'waking', label: 'Waking up / Modeh Ani', sections: ['modeh-ani'] },
  { id: 'bathroom', label: 'After the bathroom (Asher Yatzar)', sections: ['asher-yatzar', 'birchot-hashachar'] },
  { id: 'morning', label: 'Morning blessings (Birchot HaShachar)', sections: ['birchot-hashachar', 'elokai-neshama'] },
  { id: 'torah', label: 'Torah blessings (Birkot HaTorah)', sections: ['birkot-hatorah'] },
  { id: 'tallit-tefillin', label: 'Tallit and tefillin brachot', sections: ['bracha-tallit', 'bracha-tefillin'] },
  { id: 'food-before', label: 'Before eating (bracha rishonah)', sections: ['bracha-netilat-yadayim', 'bracha-hamotzi', 'bracha-mezonot', 'bracha-hagafen', 'bracha-haetz', 'bracha-haadamah', 'bracha-shehakol'], gap: 'Nusach Sefard food brachot are a labelled gap (only a CC-BY-NC Hebrew version on Sefaria, not copied). Ask your Rav which bracha applies to each food.' },
  { id: 'bread', label: 'After bread (Birkat HaMazon)', sections: ['birkat-hamazon'] },
  { id: 'mezonot', label: 'After mezonot / wine / Israel fruits (Al HaMichyah)', sections: ['al-hamichyah'] },
  { id: 'other-food', label: 'After other foods (Borei Nefashot)', sections: ['borei-nefashot'] },
  { id: 'travel', label: "Travelling (Tefillat HaDerech)", sections: ['tefillat-haderech'], note: 'Nusach Sefard included (Linear Metsudah, CC-BY).' },
  { id: 'candle', label: 'Shabbat candle lighting', sections: ['bracha-candle-shabbat'], gap: 'Included for Nusach Sefard and Edot HaMizrach; Ashkenaz is a labelled gap here.' },
  { id: 'kiddush', label: 'Kiddush — Friday night', sections: ['kiddush-shabbat-evening'], note: 'Nusach Sefard included (Linear Metsudah, CC-BY).' },
  { id: 'havdalah', label: 'Havdalah', sections: ['havdalah'], note: 'Nusach Sefard included (Linear Metsudah, CC-BY).' },
  { id: 'chanukah', label: 'Chanukah candles', sections: ['chanukah-brachot', 'hanerot-hallalu', '?maoz-tzur'], note: 'Nusach Sefard included (Linear Metsudah, CC-BY).' },
  { id: 'mezuzah-challah', label: 'Mezuzah and hafrashat challah', sections: ['bracha-mezuzah', 'bracha-challah'], gap: 'Nusach Sefard mezuzah/challah brachot are a labelled gap (CC-BY-NC source not copied).' },
  { id: 'shehecheyanu', label: 'Shehecheyanu', sections: ['bracha-shehecheyanu'], gap: 'Licence-clean text included for Edot HaMizrach (and inside Chanukah brachot); other nuschaot are labelled gaps here.' },
  { id: 'purim', label: 'Purim Megillah brachot', sections: ['purim-megillah-brachot'], gap: 'Included for Nusach Sefard and Edot HaMizrach; Ashkenaz is a labelled gap here.' },
  { id: 'hallel', label: 'Hallel', sections: ['hallel'], gap: 'Included for Nusach Sefard (Linear Metsudah, CC-BY); other nuschaot are labelled gaps here.' },
  { id: 'kiddush-levanah', label: 'Kiddush Levanah', sections: ['kiddush-levanah'], gap: 'Included for Nusach Sefard (Linear Metsudah, CC-BY); other nuschaot are labelled gaps here.' },
  { id: 'omer', label: 'Counting the Omer (bracha and counts)', sections: ['sefirat-haomer'] },
  { id: 'bedtime', label: 'Before sleep (Shema al HaMitah)', sections: ['shema-al-hamitah'] },
];

export const KADDISH_TYPES = [
  { id: 'chatzi', section: 'kaddish-half', label: 'Chatzi Kaddish (half Kaddish)', when: 'Said by the chazzan at transitions in the service (e.g. before the Amidah, after Torah reading).' },
  { id: 'shaleim', section: 'kaddish-shalem', label: 'Kaddish Shaleim (full Kaddish)', when: 'Said by the chazzan after the Amidah repetition, with Titkabel.' },
  { id: 'yatom', section: 'kaddish-mourners', label: 'Kaddish Yatom (mourner\'s Kaddish)', when: 'Said by mourners / those with yahrzeit, usually near the end of the service; customs vary by community.' },
  { id: 'derabbanan', section: 'kaddish-derabbanan', label: 'Kaddish DeRabbanan', when: 'Said after learning Torah SheBeal Peh (e.g. after a shiur / mishnah).' },
  { id: 'siyum', label: 'Kaddish after a siyum / burial (Kaddish DeIthadeta)', when: 'Said at a siyum and at burial, with its additional passages.' },
];

export function tachanunGuidance(dayType) {
  const map = {
    'mon-thu': 'Monday/Thursday: longer Tachanun (with the additional passages) in Ashkenaz practice. Only the opening is in the chunk.',
    weekday: 'Regular weekday: Tachanun (Nefilat Apayim) after the Amidah, unless it is a day Tachanun is omitted.',
    'no-tachanun': 'Shabbat, Yom Tov, Rosh Chodesh, Chol HaMoed, Chanukah, Purim and other festive days: Tachanun is omitted (exact list varies by minhag).',
    'mincha-erev': 'Mincha before Shabbat/Yom Tov and some other times: Tachanun is commonly omitted.',
  };
  return map[dayType] || map.weekday;
}

/* ---------------- Tehillim (tracker + references only) ---------------- */
export const TEHILLIM_CHAPTERS = 150;
export function tehillimPlan(startChapter, perDay) {
  const start = clamp(Math.floor(Number(startChapter) || 1), 1, TEHILLIM_CHAPTERS);
  const per = clamp(Math.floor(Number(perDay) || 5), 1, TEHILLIM_CHAPTERS);
  const remaining = TEHILLIM_CHAPTERS - start + 1;
  const days = Math.ceil(remaining / per);
  const finish = new Date();
  finish.setDate(finish.getDate() + days - 1);
  return { start, perDay: per, remaining, days, finishIso: finish.toISOString().slice(0, 10) };
}
export function tehillimDailyPortion(dayOfMonth) {
  // Even split planner (5 chapters/day over 30 days) — labelled as a
  // planner, not claimed as any traditional division.
  const day = clamp(Math.floor(Number(dayOfMonth) || 1), 1, 30);
  const from = (day - 1) * 5 + 1;
  return { day, from, to: Math.min(from + 4, TEHILLIM_CHAPTERS) };
}

/* ---------------- shared guide mount ---------------- */
function readingControls(uid) {
  return '<div class="jewish-checks">'
    + checkIn('nikud', 'Show nikud (vowel points)', true)
    + checkIn('translation', 'Show English translation (where available)', true)
    + '</div><div class="jewish-grid-2">'
    + field(uid, 'font', 'Hebrew text size (%)',
      `<input id="${uid}-font" class="range" data-field="font" type="range" min="90" max="220" step="5" value="125">`)
    + field(uid, 'spacing', 'Line spacing (%)',
      `<input id="${uid}-spacing" class="range" data-field="spacing" type="range" min="130" max="240" step="5" value="170">`)
    + '</div>';
}
const readOpts = (root) => ({
  nikud: checked(root, 'nikud'), translation: checked(root, 'translation'),
  font: clamp(Number(val(root, 'font')) || 125, 90, 220),
  spacing: clamp(Number(val(root, 'spacing')) || 170, 130, 240),
});

function mountGuide(id, root, helpers, opts = {}) {
  const uid = nextUid('ja');
  const steps = opts.steps || GUIDE_STEPS[id] || [];
  root.innerHTML = `<p class="muted small">${esc(opts.intro || '')}</p>`
    + nusachPickerHtml(uid)
    + '<p class="jewish-note" data-nusach-banner role="note"></p>'
    + (opts.extraHtml ? opts.extraHtml(uid) : '')
    + selectIn(uid, 'step', 'Step', steps.map((s, i) => [String(i), `${i + 1}. ${s.title}`]), '0')
    + btnRow(btn('prevStep', '← Previous step') + btn('nextStep', 'Next step →', true))
    + readingControls(uid)
    + previewBox('Prayer text — Hebrew first')
    + outputBox(uid, 'Step text (copy / download)', 8, `${id}.txt`)
    + copyDownloadRow()
    + LITURGY_NOTICE;
  let chunk = null;
  let loadToken = 0;
  function banner() {
    const b = q(root, '[data-nusach-banner]');
    if (b) b.textContent = `Nusach: ${nusachLabel(val(root, 'nusach') || savedNusach())}. `
      + 'Hebrew text below is from the named siddur edition for this nusach; English underneath is secondary translation only.';
  }
  function compute() {
    banner();
    const idx = clamp(Number(val(root, 'step')) || 0, 0, Math.max(0, steps.length - 1));
    const step = steps[idx];
    if (!step) { setPreview(root, '<p class="muted">No steps.</p>'); return; }
    const o = readOpts(root);
    const extra = opts.extraCompute ? opts.extraCompute(root) : { html: '', text: '' };
    if (!chunk) {
      setPreview(root, '<p class="muted">Loading siddur text from this site…</p>' + extra.html);
      setOutput(root, extra.text || '');
      return;
    }
    const resolved = resolveSections(chunk, step.sections);
    const html = `<h3 class="jewish-subhead">Step ${idx + 1} of ${steps.length}: ${esc(step.title)}</h3>`
      + (step.note ? `<p class="muted small">${esc(step.note)}</p>` : '')
      + resolved.map((sec) => sec.missingId
        ? gapHtml(`"${sec.missingId}" is not sourced for ${nusachLabel(chunk.nusach)} in a licence-clean edition here — say it in Hebrew from your siddur.`)
        : sectionHtml(sec, o)).join('')
      + (step.gap ? gapHtml(step.gap) : '') + extra.html;
    setPreview(root, html);
    setOutput(root, [`Nusach: ${nusachLabel(chunk.nusach)}`, `Step ${idx + 1}: ${step.title}`,
      ...resolved.map((sec) => sec.missingId ? `(Gap for ${nusachLabel(chunk.nusach)}: ${sec.missingId} — not sourced licence-clean here.)` : sectionText(sec, o)),
      step.gap ? `(Gap: ${step.gap})` : '', extra.text].filter(Boolean).join('\n\n'));
  }
  function load() {
    const nusach = val(root, 'nusach') || savedNusach();
    saveNusach(nusach);
    const token = ++loadToken;
    chunk = null; compute();
    loadSiddur(nusach).then((c) => {
      if (token !== loadToken) return;
      chunk = c;
      helpers.setStatus(`Siddur text loaded (${nusachLabel(c.nusach)}, ${c.sections.length} sections).`, 'ok');
      compute();
    }).catch((e) => {
      if (token !== loadToken) return;
      helpers.setStatus(`Siddur text failed to load (${e.message}) — gaps are labelled, nothing faked.`, 'error');
      compute();
    });
  }
  const move = (d) => {
    const sel = q(root, '[data-field="step"]');
    const next = clamp((Number(sel.value) || 0) + d, 0, steps.length - 1);
    sel.value = String(next);
    compute();
  };
  wireLive(root, helpers, compute, { prevStep: () => move(-1), nextStep: () => move(1) });
  q(root, '[data-field="nusach"]')?.addEventListener('change', load);
  load();
  return { cleanup() { loadToken++; } };
}

/* ---------------- 1 Siddur Reader ---------------- */
function mountReader(root, helpers) {
  const uid = nextUid('ja');
  root.innerHTML = '<p class="muted small">Choose your nusach, then read its licence-clean siddur sections in Hebrew '
    + 'first (right-to-left, with nikud), English translation underneath where the edition provides it. '
    + 'Search by English or Hebrew title.</p>'
    + nusachPickerHtml(uid)
    + '<p class="jewish-note" data-nusach-banner role="note"></p>'
    + textIn(uid, 'search', 'Search sections', '', 'placeholder="e.g. Ashrei, אשרי, Amidah, bentching…" dir="auto" lang="he"')
    + selectIn(uid, 'service', 'Service', [['all', 'All services']], 'all')
    + selectIn(uid, 'section', 'Section', [['', 'Loading siddur text…']], '')
    + btnRow(btn('prevSection', '← Previous') + btn('nextSection', 'Next →', true) + btn('printSection', '🖨 Print'))
    + readingControls(uid)
    + previewBox('Prayer text')
    + outputBox(uid, 'Section text (copy / download)', 8, 'siddur-section.txt')
    + copyDownloadRow()
    + '<p class="jewish-note" data-meta-note>Loading siddur text…</p>'
    + LITURGY_NOTICE;
  let chunk = null;
  let filtered = [];
  let loadToken = 0;
  const serviceLabel = (s) => ({ shacharit: 'Shacharit', maariv: 'Maariv', bentcher: 'Bentcher (after meals)', bedtime: 'Bedtime', shabbat: 'Shabbat', brachot: 'Brachot', festivals: 'Festivals', kaddish: 'Kaddish' }[s] || s);
  function refreshList(keepId) {
    const needle = stripNikud(val(root, 'search')).toLowerCase().trim();
    const service = val(root, 'service') || 'all';
    filtered = (chunk?.sections || []).filter((s) =>
      (service === 'all' || s.service === service)
      && (!needle || `${s.titleEn} ${stripNikud(s.titleHe || '')} ${s.id}`.toLowerCase().includes(needle)));
    const sel = q(root, '[data-field="section"]');
    sel.innerHTML = filtered.length
      ? filtered.map((s) => `<option value="${esc(s.id)}">${esc(s.titleEn)} — ${esc(serviceLabel(s.service))}</option>`).join('')
      : '<option value="">No sections match</option>';
    if (keepId && filtered.some((s) => s.id === keepId)) sel.value = keepId;
  }
  function compute() {
    if (!chunk) { setPreview(root, '<p class="muted">Loading siddur text…</p>'); return; }
    const keep = val(root, 'section');
    refreshList(keep);
    const section = filtered.find((s) => s.id === val(root, 'section')) || filtered[0];
    if (!section) { setPreview(root, '<p class="muted">No section matches — clear the search.</p>'); setOutput(root, ''); return; }
    q(root, '[data-field="section"]').value = section.id;
    const o = readOpts(root);
    const banner = q(root, '[data-nusach-banner]');
    if (banner) banner.textContent = `Nusach: ${nusachLabel(chunk.nusach)} — ${chunk.sections.length} licence-clean sections. Hebrew first; English is secondary translation only.`;
    setPreview(root, `<p class="muted small">${esc(serviceLabel(section.service))} · ${filtered.length} section(s) shown of ${chunk.sections.length}</p>`
      + sectionHtml(section, o));
    setOutput(root, `Nusach: ${nusachLabel(chunk.nusach)}\n\n` + sectionText(section, o));
  }
  const move = (d) => {
    const idx = filtered.findIndex((s) => s.id === val(root, 'section'));
    const next = filtered[clamp(idx + d, 0, filtered.length - 1)];
    if (next) { q(root, '[data-field="section"]').value = next.id; compute(); }
  };
  wireLive(root, helpers, compute, {
    prevSection: () => move(-1), nextSection: () => move(1),
    printSection: () => { if (typeof window !== 'undefined' && window.print) window.print(); },
  });
  function load() {
    const nusach = val(root, 'nusach') || savedNusach();
    saveNusach(nusach);
    const token = ++loadToken;
    chunk = null;
    loadSiddur(nusach).then((c) => {
      if (token !== loadToken) return;
      chunk = c;
      const services = [...new Set(c.sections.map((s) => s.service))];
      q(root, '[data-field="service"]').innerHTML = '<option value="all">All services</option>'
        + services.map((s) => `<option value="${esc(s)}">${esc(serviceLabel(s))}</option>`).join('');
      const note = q(root, '[data-meta-note]');
      if (note) note.textContent = `Nusach: ${c.meta.nusach || nusachLabel(c.nusach)}. Licence: ${c.meta.licence || ''}. `
        + `Attribution: ${c.meta.attribution || ''} Coverage: ${c.meta.coverage || ''}`;
      helpers.setStatus(`Siddur loaded (${nusachLabel(c.nusach)}, ${c.sections.length} sections).`, 'ok');
      compute();
    }).catch((e) => { if (token === loadToken) helpers.setStatus(`Siddur text failed to load (${e.message}).`, 'error'); });
  }
  q(root, '[data-field="nusach"]')?.addEventListener('change', load);
  load();
  compute();
  return { cleanup() {} };
}

/* ---------------- 5 Brachot Finder ---------------- */
function mountBrachot(root, helpers) {
  return mountGuide('brachot-finder', root, helpers, {
    intro: 'Pick your nusach and the situation. The bracha is shown in Hebrew first from that nusach\'s siddur edition; where no licence-clean text is sourced for that nusach, the gap is labelled instead of faking it.',
    steps: BRACHOT_SITUATIONS.map((s) => ({ title: s.label, sections: s.sections, gap: s.gap })),
  });
}

/* ---------------- 8 Tehillim tracker ---------------- */
const TEHILLIM_LS = 'vorhand-jewish:tehillim-done';
function mountTehillim(root, helpers) {
  const uid = nextUid('ja');
  let done = new Set();
  try { done = new Set(JSON.parse(localStorage.getItem(TEHILLIM_LS) || '[]')); } catch { done = new Set(); }
  const save = () => { try { localStorage.setItem(TEHILLIM_LS, JSON.stringify([...done])); } catch { /* ignore */ } };
  root.innerHTML = '<p class="muted small">Read selected Tehillim chapters in Hebrew first (Tanach with Nikkud, '
    + 'Public Domain via Sefaria; English JPS 1917, Public Domain, underneath), and track all 150 chapters. '
    + 'Chapters included here: 1, 13, 20, 23, 27, 67, 91, 121, 130 and 145 — other chapters are tracker '
    + 'references to read in your own Tehillim, labelled as such, never faked.</p>'
    + selectIn(uid, 'psalm', 'Read chapter (Hebrew first)', [['', 'Loading Tehillim text…']], '')
    + readingControls(uid)
    + previewBox('Tehillim text — Hebrew first')
    + '<div class="jewish-grid-3">'
    + numIn(uid, 'start', 'Start chapter (1–150)', 1, 'min="1" max="150"')
    + numIn(uid, 'perDay', 'Chapters per day', 5, 'min="1" max="150"')
    + numIn(uid, 'dayOfMonth', 'Day of month (portion planner)', new Date().getDate(), 'min="1" max="30"')
    + '</div>'
    + textIn(uid, 'name', 'For whom (optional, for the summary)', '', 'placeholder="e.g. for a refuah sheleimah for…"')
    + btnRow(btn('markPortion', 'Mark today\'s portion done', true) + btn('clearDone', 'Clear tracker'))
    + statsBox()
    + '<div class="field"><label>Chapter tracker (tap a chapter to toggle done)</label><div class="jewish-preview" data-tracker aria-live="polite"></div></div>'
    + outputBox(uid, 'Plan & progress (copy / download)', 8, 'tehillim-plan.txt')
    + copyDownloadRow()
    + LITURGY_NOTICE;
  let psalms = [];
  function compute() {
    const plan = tehillimPlan(val(root, 'start'), val(root, 'perDay'));
    const portion = tehillimDailyPortion(val(root, 'dayOfMonth'));
    setStats(root, [
      ['Chapters done', `${done.size} / 150`],
      ['Remaining from start', String(plan.remaining)],
      ['Days to finish', String(plan.days)],
      ['Finish date', plan.finishIso],
    ]);
    const buttons = Array.from({ length: 150 }, (_, i) => i + 1).map((ch) =>
      `<button type="button" class="btn ${done.has(ch) ? 'btn-primary' : 'btn-ghost'} jewish-chapter-btn" data-action="toggleChapter" data-ch="${ch}" aria-pressed="${done.has(ch)}" title="Tehillim ${ch}:1 reference">${ch}</button>`).join('');
    const psalm = psalms.find((s) => s.id === val(root, 'psalm')) || psalms[0];
    setPreview(root, psalm ? sectionHtml(psalm, readOpts(root)) : '<p class="muted">Loading Tehillim text…</p>');
    const tracker = q(root, '[data-tracker]');
    if (tracker) tracker.innerHTML = `<p>Portion planner (even split, 5/day — a planner, not a claimed traditional division): `
      + `day ${portion.day} = <strong>Tehillim ${portion.from}–${portion.to}</strong> (references ${portion.from}:1 … ${portion.to}:1). `
      + `From chapter ${plan.start} at ${plan.perDay}/day you finish in ${plan.days} day(s), by ${plan.finishIso}.</p>`
      + `<div class="jewish-chapter-grid btn-group">${buttons}</div>`;
    const name = val(root, 'name').trim();
    setOutput(root, [`Tehillim plan${name ? ` — ${name}` : ''}`,
      `Start: Tehillim ${plan.start}:1 · ${plan.perDay} chapter(s)/day · ${plan.days} day(s) · finish ${plan.finishIso}`,
      `Portion for day ${portion.day}: Tehillim ${portion.from}–${portion.to}`,
      `Progress: ${done.size}/150 chapters marked done${done.size ? ` (${[...done].sort((a, b) => a - b).join(', ')})` : ''}`,
      psalm ? sectionText(psalm, readOpts(root)) : '',
      'Tracker covers all 150 chapters; full Hebrew text here for chapters 1, 13, 20, 23, 27, 67, 91, 121, 130, 145 (Tanach with Nikkud / JPS 1917, Public Domain via Sefaria).'].filter(Boolean).join('\n\n'));
  }
  wireLive(root, helpers, compute, {
    toggleChapter: (b) => {
      const ch = Number(b.dataset.ch);
      if (done.has(ch)) done.delete(ch); else done.add(ch);
      save(); compute();
    },
    markPortion: () => {
      const portion = tehillimDailyPortion(val(root, 'dayOfMonth'));
      for (let ch = portion.from; ch <= portion.to; ch++) done.add(ch);
      save(); helpers.setStatus(`Marked Tehillim ${portion.from}–${portion.to} done.`, 'ok'); compute();
    },
    clearDone: () => { done = new Set(); save(); helpers.setStatus('Tracker cleared.', 'ok'); compute(); },
  });
  import(`./tools-tehillim.js?v=${VERSION}`).then((mod) => {
    psalms = Array.isArray(mod.SECTIONS) ? mod.SECTIONS : [];
    q(root, '[data-field="psalm"]').innerHTML = psalms.map((s) =>
      `<option value="${esc(s.id)}">${esc(s.titleHe)} — ${esc(s.titleEn)}</option>`).join('');
    helpers.setStatus(`Tehillim loaded (${psalms.length} chapters, Hebrew first).`, 'ok');
    compute();
  }).catch((e) => helpers.setStatus(`Tehillim text failed to load (${e.message}).`, 'error'));
  compute();
  return { cleanup() {} };
}

/* ---------------- 12 Kaddish / 11 Tachanun / 15 Derech extras ---------------- */
function mountKaddish(root, helpers) {
  return mountGuide('kaddish-guide', root, helpers, {
    intro: 'Which Kaddish, when, and who says it — with the Hebrew/Aramaic text first where a licence-clean edition is sourced (Ashkenaz: Daat Siddur Ashkenaz, Public Domain; Hebrew only, no sourced English). Other nuschaot are labelled gaps here.',
    steps: KADDISH_TYPES.map((k) => ({ title: k.label, sections: k.section ? [k.section] : [], note: k.when, gap: k.section ? '' : `${k.label} text is not sourced licence-clean here — say it from your siddur.` })),
    extraHtml: (uid) => selectIn(uid, 'context', 'Your situation', [
      ['mourner', 'I am a mourner / have yahrzeit'], ['chazzan', 'I am the chazzan'],
      ['learning', 'After learning'], ['siyum', 'Siyum / burial'],
    ], 'mourner'),
    extraCompute: (rootEl) => {
      const ctx = val(rootEl, 'context');
      const tip = {
        mourner: 'Mourners usually say Kaddish Yatom; exact periods and precedence follow your community — ask your Rav/gabbai.',
        chazzan: 'The chazzan says Chatzi Kaddish and Kaddish Shaleim at the set points in the service.',
        learning: 'After Torah SheBeal Peh learning, Kaddish DeRabbanan is said (with a minyan).',
        siyum: 'At a siyum or burial, the longer Kaddish DeIthadeta form is used.',
      }[ctx] || '';
      return { html: `<p class="jewish-note">${esc(tip)}</p>`, text: tip };
    },
  });
}
function mountTachanun(root, helpers) {
  return mountGuide('tachanun-guide', root, helpers, {
    intro: 'When Tachanun is said or omitted, with the Nefilat Apayim opening from the chunk.',
    extraHtml: (uid) => selectIn(uid, 'dayType', 'Day type', [
      ['weekday', 'Regular weekday'], ['mon-thu', 'Monday / Thursday'],
      ['no-tachanun', 'Shabbat / Yom Tov / Rosh Chodesh / festive day'],
      ['mincha-erev', 'Mincha before Shabbat / Yom Tov'],
    ], 'weekday'),
    extraCompute: (rootEl) => {
      const g = tachanunGuidance(val(rootEl, 'dayType'));
      return { html: `<p class="jewish-note">${esc(g)} Verify lema'aseh with your local Rav / shul.</p>`, text: g };
    },
  });
}
function mountDerech(root, helpers) {
  return mountGuide('tefillat-haderech-and-brachot', root, helpers, {
    intro: 'Tefillat HaDerech in Hebrew first from your nusach\'s edition (all three nuschaot sourced), plus everyday brachot and a journey reminder card.',
    extraHtml: (uid) => '<div class="jewish-grid-2">'
      + textIn(uid, 'from', 'Travelling from', '', 'placeholder="e.g. London"')
      + textIn(uid, 'to', 'Travelling to', '', 'placeholder="e.g. Manchester"')
      + '</div>' + selectIn(uid, 'mode', 'How', [['car', 'Car'], ['train', 'Train'], ['plane', 'Plane'], ['bus', 'Bus'], ['walk', 'Walking / other']], 'car'),
    extraCompute: (rootEl) => {
      const from = val(rootEl, 'from').trim() || '(from)';
      const to = val(rootEl, 'to').trim() || '(to)';
      const mode = val(rootEl, 'mode');
      const card = `Journey: ${from} → ${to} by ${mode}. Reminder: say Tefillat HaDerech (Hebrew text above) once properly on the way (customs vary — ask your Rav). Safe travels!`;
      return { html: `<p class="jewish-note">🧳 ${esc(card)}</p>`, text: card };
    },
  });
}
function mountBirkatHaMazon(root, helpers) {
  return mountGuide('birkat-hamazon', root, helpers, {
    intro: 'Bentching after bread, plus the after-blessings for other foods. Tell it how many ate bread together for zimun guidance.',
    extraHtml: (uid) => numIn(uid, 'eaters', 'How many ate bread together?', 1, 'min="1" max="100"'),
    extraCompute: (rootEl) => {
      const n = clamp(Number(val(rootEl, 'eaters')) || 1, 1, 100);
      const g = n >= 10
        ? 'Ten or more: zimun with “Elokeinu” (in Ashkenaz practice) — follow your bentcher.'
        : n >= 3 ? 'Three or more who ate bread together: zimun is said before Birkat HaMazon.'
          : 'Fewer than three: no zimun; begin Birkat HaMazon directly (some say the “Baruch…” introduction by custom).';
      return { html: `<p class="jewish-note">${esc(g)}</p>`, text: g };
    },
  });
}

/* ---------------- 13/14 practice ---------------- */
function mountPractice(id, root, helpers) {
  const isAmidah = id === 'amidah-practice';
  const uid = nextUid('ja');
  const lsKey = `vorhand-jewish:${id}-done`;
  let done = new Set();
  try { done = new Set(JSON.parse(localStorage.getItem(lsKey) || '[]')); } catch { done = new Set(); }
  const save = () => { try { localStorage.setItem(lsKey, JSON.stringify([...done])); } catch { /* ignore */ } };
  root.innerHTML = `<p class="muted small">${isAmidah
    ? 'Practise the weekday Amidah brachah by brachah (19 brachot + Elokai Netzor). Reveal the text when ready, mark each brachah practised.'
    : 'Practise Shema and its brachot paragraph by paragraph, morning and evening. Reveal the text when ready, mark each part practised.'}</p>`
    + nusachPickerHtml(uid)
    + '<p class="jewish-note" data-nusach-banner role="note"></p>'
    + selectIn(uid, 'part', isAmidah ? 'Brachah' : 'Part', [['', 'Loading…']], '')
    + '<div class="jewish-checks">' + checkIn('reveal', 'Reveal text', true) + checkIn('nikud', 'Show nikud', true)
    + checkIn('translation', 'Show English (secondary)', true) + '</div>'
    + '<div class="jewish-grid-2">'
    + field(uid, 'font', 'Hebrew text size (%)', `<input id="${uid}-font" class="range" data-field="font" type="range" min="90" max="220" step="5" value="140">`)
    + field(uid, 'spacing', 'Line spacing (%)', `<input id="${uid}-spacing" class="range" data-field="spacing" type="range" min="130" max="240" step="5" value="180">`)
    + '</div>'
    + btnRow(btn('prevPart', '← Previous') + btn('markDone', '✓ Mark practised', true) + btn('nextPart', 'Next →') + btn('resetProgress', 'Reset progress'))
    + statsBox()
    + previewBox('Practice text')
    + outputBox(uid, 'Part text (copy / download)', 8, `${id}.txt`)
    + copyDownloadRow()
    + LITURGY_NOTICE;
  let parts = [];
  function compute() {
    if (!parts.length) { setPreview(root, '<p class="muted">Loading siddur text…</p>'); return; }
    const section = parts.find((s) => s.id === val(root, 'part')) || parts[0];
    q(root, '[data-field="part"]').value = section.id;
    const o = readOpts(root);
    setStats(root, [['Practised', `${done.size} / ${parts.length}`], ['Part', section.titleEn]]);
    setPreview(root, checked(root, 'reveal')
      ? sectionHtml(section, o)
      : `<p class="jewish-section-title">${esc(section.titleEn)}</p><p class="muted">Text hidden — say it from memory, then tick “Reveal text” to check. No transliteration is shown (none is sourced).</p>`);
    setOutput(root, sectionText(section, o));
  }
  const move = (d) => {
    const idx = parts.findIndex((s) => s.id === val(root, 'part'));
    const next = parts[clamp(idx + d, 0, parts.length - 1)];
    if (next) { q(root, '[data-field="part"]').value = next.id; compute(); }
  };
  wireLive(root, helpers, compute, {
    prevPart: () => move(-1), nextPart: () => move(1),
    markDone: () => { done.add(val(root, 'part')); save(); helpers.setStatus('Marked practised.', 'ok'); move(1); },
    resetProgress: () => { done = new Set(); save(); helpers.setStatus('Progress reset.', 'ok'); compute(); },
  });
  let loadToken = 0;
  function load() {
    const nusach = val(root, 'nusach') || savedNusach();
    saveNusach(nusach);
    const token = ++loadToken;
    parts = [];
    const banner = q(root, '[data-nusach-banner]');
    if (banner) banner.textContent = `Nusach: ${nusachLabel(nusach)}. Hebrew first; English is secondary translation only. Whole-leaf nuschaot practise as one part.`;
    loadSiddur(nusach).then((c) => {
      if (token !== loadToken) return;
      const ids = isAmidah ? [...AMIDAH_IDS, 'elokai-netzor']
        : ['yotzer-or', 'ahavah-rabbah', 'shema-shacharit', 'emet-veyatziv', 'maariv-aravim', 'ahavat-olam', 'emet-veemunah', 'hashkivenu'];
      parts = resolveSections(c, ids).filter((s) => !s.missingId);
      q(root, '[data-field="part"]').innerHTML = parts.map((s) =>
        `<option value="${esc(s.id)}">${esc(s.titleEn)}${done.has(s.id) ? ' ✓' : ''}</option>`).join('');
      helpers.setStatus(`Practice text loaded (${nusachLabel(c.nusach)}).`, 'ok');
      compute();
    }).catch((e) => { if (token === loadToken) helpers.setStatus(`Siddur text failed to load (${e.message}).`, 'error'); });
  }
  q(root, '[data-field="nusach"]')?.addEventListener('change', load);
  load();
  compute();
  return { cleanup() { loadToken++; } };
}

const INTROS = {
  'shacharit-guide': 'The morning service in order. Sections in the chunk are shown in full; missing parts are labelled gaps.',
  'mincha-guide': 'The afternoon service: Ashrei, Amidah and Tachanun opening (weekday forms from the chunk).',
  'maariv-guide': 'The evening service: Maariv brachot of Shema, Shema and Amidah (weekday forms from the chunk).',
  'shema-al-hamitah': 'Bedtime Shema core text, with a short wind-down checklist in the summary.',
  'shabbat-prayers': 'Shabbat prayer order in your nusach: candle lighting, Lekha Dodi, Kiddush and Havdalah where sourced; Shabbat Amidah, Torah reading and Musaf are labelled gaps.',
  'yom-tov-prayers': 'Yom Tov prayer framework; festival Amidah, Hallel and Musaf are labelled gaps — use your machzor.',
};

export function mountJewishA(id, root, helpers) {
  switch (id) {
    case 'siddur-reader': return mountReader(root, helpers);
    case 'brachot-finder': return mountBrachot(root, helpers);
    case 'tehillim-reader-and-tracker': return mountTehillim(root, helpers);
    case 'kaddish-guide': return mountKaddish(root, helpers);
    case 'tachanun-guide': return mountTachanun(root, helpers);
    case 'tefillat-haderech-and-brachot': return mountDerech(root, helpers);
    case 'birkat-hamazon': return mountBirkatHaMazon(root, helpers);
    case 'amidah-practice':
    case 'shema-practice': return mountPractice(id, root, helpers);
    default:
      if (GUIDE_STEPS[id]) return mountGuide(id, root, helpers, { intro: INTROS[id] || '' });
      root.innerHTML = '<p class="error">Unknown Category A tool.</p>';
      return { cleanup() {} };
  }
}
export default mountJewishA;
