// Jewish hub Category E — Hebrew Language (tools 61-75). Lazy ES module.
// Everything is calculated locally. Transliteration is a rough,
// letter-by-letter approximation (labelled as such — never a siddur
// transliteration), and the shoresh inspector uses basic patterns only:
// no external dictionary is bundled or copied.
import {
  esc, clamp, HALACHIC_NOTICE, nextUid, q, qa, val, checked,
  textIn, numIn, dateIn, areaIn, selectIn, checkIn, btn, btnRow,
  outputBox, previewBox, statsBox, setStats, setOutput, setPreview,
  wireLive, copyDownloadRow, makeCtx, formatCountdownMs, isoOf,
  parseIsoDate, addDays, todayParts, prettyDate, loadEngine,
  engineErrorHtml, pad2, stripNikud,
} from './jewish-shared.js?v=1.73.0';

export const E_IDS = [
  'gematria-calculator', 'nikud-stripper', 'hebrew-keyboard',
  'transliteration-helper', 'hebrew-numerals', 'hebrew-name-spelling',
  'shoresh-inspector', 'atbash-and-albam', 'hebrew-word-counter',
  'teamim-inspector', 'final-letters-fixer', 'hebrew-date-writer',
  'tehillim-by-name-age', 'hebrew-typing-practice', 'hebrew-letter-chart',
];

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

/* ---------------- letters ---------------- */
// [letter, name, hechrachi, final form or '', sound hint]
export const LETTERS = [
  ['א', 'Alef', 1, '', 'silent / vowel carrier'], ['ב', 'Bet', 2, '', 'b / v'],
  ['ג', 'Gimel', 3, '', 'g'], ['ד', 'Dalet', 4, '', 'd'],
  ['ה', 'He', 5, '', 'h'], ['ו', 'Vav', 6, '', 'v / o / u'],
  ['ז', 'Zayin', 7, '', 'z'], ['ח', 'Chet', 8, '', 'ch (guttural)'],
  ['ט', 'Tet', 9, '', 't'], ['י', 'Yod', 10, '', 'y / i'],
  ['כ', 'Kaf', 20, 'ך', 'k / kh'], ['ל', 'Lamed', 30, '', 'l'],
  ['מ', 'Mem', 40, 'ם', 'm'], ['נ', 'Nun', 50, 'ן', 'n'],
  ['ס', 'Samekh', 60, '', 's'], ['ע', 'Ayin', 70, '', 'silent / guttural'],
  ['פ', 'Pe', 80, 'ף', 'p / f'], ['צ', 'Tzadi', 90, 'ץ', 'tz'],
  ['ק', 'Qof', 100, '', 'k'], ['ר', 'Resh', 200, '', 'r'],
  ['ש', 'Shin', 300, '', 'sh / s'], ['ת', 'Tav', 400, '', 't'],
];
export const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
export const REGULAR_TO_FINAL = { 'כ': 'ך', 'מ': 'ם', 'נ': 'ן', 'פ': 'ף', 'צ': 'ץ' };
const GADOL_FINALS = { 'ך': 500, 'ם': 600, 'ן': 700, 'ף': 800, 'ץ': 900 };
const INFO = new Map();
LETTERS.forEach(([letter, name, value, final, sound], i) => {
  INFO.set(letter, { letter, name, value, ordinal: i + 1, final, sound, isFinal: false });
  if (final) INFO.set(final, {
    letter: final, name: `${name} (final)`, value, ordinal: i + 1,
    final: '', sound, isFinal: true, regular: letter,
  });
});
export const letterInfo = (ch) => INFO.get(ch) || null;
export const isHebrewLetter = (ch) => INFO.has(ch);
const ALPHABET = LETTERS.map(([l]) => l);
const katanOf = (v) => { let x = v; while (x >= 10) x = String(x).split('').reduce((a, d) => a + +d, 0); return x; };

export function gematriaCalc(text) {
  const clean = stripNikud(String(text ?? ''));
  const breakdown = [];
  let hechrachi = 0; let gadol = 0; let katan = 0; let ordinal = 0;
  for (const ch of clean) {
    const info = INFO.get(ch);
    if (!info) continue;
    const g = GADOL_FINALS[ch] ?? info.value;
    const k = katanOf(info.value);
    hechrachi += info.value; gadol += g; katan += k; ordinal += info.ordinal;
    breakdown.push({ letter: ch, name: info.name, value: info.value, gadol: g, katan: k, ordinal: info.ordinal });
  }
  const words = clean.split(/\s+/).filter(Boolean).map((w) => ({
    word: w,
    value: [...w].reduce((a, ch) => a + (INFO.get(ch)?.value || 0), 0),
  })).filter((w) => w.value > 0);
  return { hechrachi, gadol, katan, ordinal, breakdown, words, letters: breakdown.length };
}

/* ---------------- nikud / teamim ---------------- */
export const NIKUD_NAMES = {
  '\u05B0': 'Sheva', '\u05B1': 'Chataf Segol', '\u05B2': 'Chataf Patach',
  '\u05B3': 'Chataf Qamats', '\u05B4': 'Chiriq', '\u05B5': 'Tzere',
  '\u05B6': 'Segol', '\u05B7': 'Patach', '\u05B8': 'Qamats', '\u05B9': 'Cholam',
  '\u05BA': 'Cholam (haser)', '\u05BB': 'Qubuts', '\u05BC': 'Dagesh',
  '\u05BD': 'Meteg', '\u05BF': 'Rafe', '\u05C1': 'Shin dot', '\u05C2': 'Sin dot',
  '\u05C4': 'Upper dot', '\u05C5': 'Lower dot', '\u05C7': 'Qamats Qatan',
};
export const TEAMIM_NAMES = {
  '\u0591': 'Etnahta', '\u0592': 'Segol (ta\'am)', '\u0593': 'Shalshelet',
  '\u0594': 'Zaqef Qatan', '\u0595': 'Zaqef Gadol', '\u0596': 'Tipeha',
  '\u0597': 'Revia', '\u0598': 'Zarqa', '\u0599': 'Pashta', '\u059A': 'Yetiv',
  '\u059B': 'Tevir', '\u059C': 'Geresh', '\u059D': 'Geresh Muqdam',
  '\u059E': 'Gershayim (ta\'am)', '\u059F': 'Qarney Para', '\u05A0': 'Telisha Gedola',
  '\u05A1': 'Pazer', '\u05A2': 'Atnah Hafukh', '\u05A3': 'Munah',
  '\u05A4': 'Mahapakh', '\u05A5': 'Merkha', '\u05A6': 'Merkha Kefula',
  '\u05A7': 'Darga', '\u05A8': 'Qadma', '\u05A9': 'Telisha Qetana',
  '\u05AA': 'Yerah Ben Yomo', '\u05AB': 'Ole', '\u05AC': 'Illuy',
  '\u05AD': 'Dehi', '\u05AE': 'Zinor', '\u05AF': 'Masora Circle',
};
const NIKUD_RE = /[\u05B0-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g;
const TEAMIM_RE = /[\u0591-\u05AF]/g;
export function stripMarks(text, { nikud = true, teamim = true } = {}) {
  let out = String(text ?? '');
  const before = out.length;
  if (teamim) out = out.replace(TEAMIM_RE, '');
  if (nikud) out = out.replace(NIKUD_RE, '');
  return { text: out, removed: before - out.length };
}
export function inspectTeamim(text) {
  const str = String(text ?? '');
  const found = [];
  const counts = {};
  let lastLetter = '';
  for (const ch of str) {
    if (isHebrewLetter(ch)) lastLetter = ch;
    else if (TEAMIM_NAMES[ch]) {
      found.push({ mark: ch, name: TEAMIM_NAMES[ch], code: `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`, onLetter: lastLetter });
      counts[TEAMIM_NAMES[ch]] = (counts[TEAMIM_NAMES[ch]] || 0) + 1;
    }
  }
  return { found, counts, total: found.length, stripped: stripMarks(str, { nikud: false, teamim: true }).text };
}

/* ---------------- ciphers ---------------- */
const ATBASH = new Map(ALPHABET.map((l, i) => [l, ALPHABET[21 - i]]));
const ALBAM = new Map(ALPHABET.map((l, i) => [l, ALPHABET[(i + 11) % 22]]));
export function cipherText(text, kind = 'atbash') {
  const map = kind === 'albam' ? ALBAM : ATBASH;
  return [...stripNikud(String(text ?? ''))].map((ch) => {
    const regular = FINALS[ch] || ch;
    return map.get(regular) || ch;
  }).join('');
}

/* ---------------- final letters ---------------- */
export function fixFinalLetters(text) {
  const str = String(text ?? '');
  const chars = [...str];
  const isMark = (ch) => /[\u0591-\u05C7]/.test(ch);
  let changes = 0;
  const out = chars.map((ch, i) => {
    if (!isHebrewLetter(ch)) return ch;
    // Is there another Hebrew letter later in this word (skipping marks)?
    let j = i + 1;
    while (j < chars.length && isMark(chars[j])) j++;
    const wordContinues = j < chars.length && isHebrewLetter(chars[j]);
    if (!wordContinues && REGULAR_TO_FINAL[ch]) { changes++; return REGULAR_TO_FINAL[ch]; }
    if (wordContinues && FINALS[ch]) { changes++; return FINALS[ch]; }
    return ch;
  });
  return { text: out.join(''), changes };
}

/* ---------------- word counter ---------------- */
export function hebrewTextStats(text) {
  const str = String(text ?? '');
  const clean = stripNikud(str);
  const words = clean.split(/[\s\u05BE]+/).filter((w) => [...w].some(isHebrewLetter));
  const letters = [...clean].filter(isHebrewLetter);
  const freq = {};
  for (const ch of letters) freq[FINALS[ch] || ch] = (freq[FINALS[ch] || ch] || 0) + 1;
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 8)
    .map(([letter, count]) => ({ letter, name: INFO.get(letter)?.name || letter, count }));
  const g = gematriaCalc(str);
  return {
    characters: [...str].length,
    words: words.length,
    letters: letters.length,
    finals: letters.filter((c) => FINALS[c]).length,
    nikud: (str.match(NIKUD_RE) || []).length,
    teamim: (str.match(TEAMIM_RE) || []).length,
    sentences: (str.match(/[.!?…]+/g) || []).length,
    avgWordLetters: words.length ? Math.round((letters.length / words.length) * 10) / 10 : 0,
    longestWord: words.sort((a, b) => [...b].filter(isHebrewLetter).length - [...a].filter(isHebrewLetter).length)[0] || '',
    gematria: g.hechrachi,
    top,
  };
}

/* ---------------- Hebrew numerals ---------------- */
export function numberToHebrewNumeral(n, { omitThousands = false } = {}) {
  const num = Math.floor(Number(n));
  if (!Number.isInteger(num) || num <= 0 || num > 999999) throw new Error('Enter a whole number from 1 to 999,999.');
  const units = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const tens = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
  const hundreds = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
  const under1000 = (x) => {
    let s = hundreds[Math.floor(x / 100)];
    const rest = x % 100;
    if (rest === 15) s += 'טו';
    else if (rest === 16) s += 'טז';
    else s += tens[Math.floor(rest / 10)] + units[rest % 10];
    return s;
  };
  let prefix = ''; let rest = num;
  if (num >= 1000) {
    const thousands = Math.floor(num / 1000);
    rest = num % 1000;
    if (!omitThousands) prefix = under1000(thousands) + '׳';
    if (rest === 0) return prefix || under1000(thousands) + '׳';
  }
  const body = under1000(rest);
  if (!prefix && body.length === 1) return body + '׳';
  if (body.length === 1) return prefix + body;
  return prefix + body.slice(0, -1) + '״' + body.slice(-1);
}
export function hebrewNumeralToNumber(text) {
  const str = stripNikud(String(text ?? '')).trim();
  if (!str) return null;
  const gereshAt = str.indexOf('׳');
  let total = 0; let body = str;
  if (gereshAt > 0 && gereshAt < str.length - 1) {
    const thousands = [...str.slice(0, gereshAt)].reduce((a, ch) => a + (INFO.get(ch)?.value || 0), 0);
    total += thousands * 1000;
    body = str.slice(gereshAt + 1);
  }
  const letters = [...body].filter(isHebrewLetter);
  if (!letters.length && !total) return null;
  total += letters.reduce((a, ch) => a + INFO.get(ch).value, 0);
  return total || null;
}

/* ---------------- number / name spelling in words ---------------- */
const ONES_M = ['', 'אחד', 'שניים', 'שלושה', 'ארבעה', 'חמישה', 'שישה', 'שבעה', 'שמונה', 'תשעה', 'עשרה'];
const ONES_F = ['', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר'];
const TEENS_M = ['עשרה', 'אחד עשר', 'שניים עשר', 'שלושה עשר', 'ארבעה עשר', 'חמישה עשר', 'שישה עשר', 'שבעה עשר', 'שמונה עשר', 'תשעה עשר'];
const TEENS_F = ['עשר', 'אחת עשרה', 'שתים עשרה', 'שלוש עשרה', 'ארבע עשרה', 'חמש עשרה', 'שש עשרה', 'שבע עשרה', 'שמונה עשרה', 'תשע עשרה'];
const TENS_WORDS = ['', '', 'עשרים', 'שלושים', 'ארבעים', 'חמישים', 'שישים', 'שבעים', 'שמונים', 'תשעים'];
const HUNDREDS_WORDS = ['', 'מאה', 'מאתיים', 'שלוש מאות', 'ארבע מאות', 'חמש מאות', 'שש מאות', 'שבע מאות', 'שמונה מאות', 'תשע מאות'];
export function hebrewNumberWords(n, gender = 'm') {
  const num = Math.floor(Number(n));
  if (!Number.isInteger(num) || num <= 0 || num > 9999) throw new Error('Enter a whole number from 1 to 9,999.');
  const ones = gender === 'f' ? ONES_F : ONES_M;
  const teens = gender === 'f' ? TEENS_F : TEENS_M;
  const under100 = (x) => {
    if (x < 10) return ones[x];
    if (x < 20) return teens[x - 10];
    const t = TENS_WORDS[Math.floor(x / 10)];
    const o = x % 10;
    return o ? `${t} ו${ones[o]}` : t;
  };
  const under1000 = (x) => {
    const h = Math.floor(x / 100); const rest = x % 100;
    if (!h) return under100(rest);
    return rest ? `${HUNDREDS_WORDS[h]} ו${under100(rest)}` : HUNDREDS_WORDS[h];
  };
  if (num < 1000) return under1000(num);
  const th = Math.floor(num / 1000); const rest = num % 1000;
  const thWord = th === 1 ? 'אלף' : th === 2 ? 'אלפיים' : `${under1000(th)} אלפים`;
  return rest ? `${thWord} ו${under1000(rest)}` : thWord;
}
export function spellHebrewName(name) {
  const clean = stripNikud(String(name ?? ''));
  return [...clean].filter(isHebrewLetter).map((ch) => ({
    letter: ch, name: INFO.get(ch).name, value: INFO.get(ch).value,
  }));
}

/* ---------------- transliteration (approximate) ---------------- */
const VOWELS = {
  '\u05B0': 'e', '\u05B1': 'e', '\u05B2': 'a', '\u05B3': 'o', '\u05B4': 'i',
  '\u05B5': 'e', '\u05B6': 'e', '\u05B7': 'a', '\u05B8': 'a', '\u05B9': 'o',
  '\u05BA': 'o', '\u05BB': 'u', '\u05C7': 'o',
};
export function transliterateApprox(text) {
  const str = String(text ?? '');
  const warnings = [
    'Approximate letter-by-letter aid only — not a siddur transliteration.',
    'Sheva is shown as “e” (it is often silent); qamats is shown as “a” (sometimes “o”); stress is not marked.',
  ];
  if (!/[\u05B0-\u05C7]/.test(str)) warnings.push('No nikud found: vowels cannot be known from unpointed text, so this is consonants only.');
  const chars = [...str];
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (!isHebrewLetter(ch)) {
      if (!/[\u0591-\u05C7]/.test(ch)) out += ch;
      continue;
    }
    const marks = [];
    let j = i + 1;
    while (j < chars.length && /[\u0591-\u05C7]/.test(chars[j])) { marks.push(chars[j]); j++; }
    const has = (m) => marks.includes(m);
    const vowelMark = marks.find((m) => VOWELS[m]);
    const vowel = vowelMark ? VOWELS[vowelMark] : '';
    const regular = FINALS[ch] || ch;
    let cons = '';
    switch (regular) {
      case 'א': cons = ''; break;
      case 'ב': cons = has('\u05BC') ? 'b' : 'v'; break;
      case 'ג': cons = 'g'; break;
      case 'ד': cons = 'd'; break;
      case 'ה': cons = (j >= chars.length || /\s/.test(chars[j] || ' ')) && !vowel ? '' : 'h'; break;
      case 'ו': cons = has('\u05B9') || has('\u05BA') ? '' : (has('\u05BC') ? '' : 'v'); break;
      case 'ז': cons = 'z'; break;
      case 'ח': cons = 'ch'; break;
      case 'ט': cons = 't'; break;
      case 'י': cons = vowel ? 'y' : ''; break;
      case 'כ': cons = has('\u05BC') ? 'k' : 'kh'; break;
      case 'ל': cons = 'l'; break;
      case 'מ': cons = 'm'; break;
      case 'נ': cons = 'n'; break;
      case 'ס': cons = 's'; break;
      case 'ע': cons = "'"; break;
      case 'פ': cons = has('\u05BC') ? 'p' : 'f'; break;
      case 'צ': cons = 'tz'; break;
      case 'ק': cons = 'k'; break;
      case 'ר': cons = 'r'; break;
      case 'ש': cons = has('\u05C2') ? 's' : 'sh'; break;
      case 'ת': cons = 't'; break;
      default: cons = '';
    }
    // Vav with dagesh = shuruk "u"; vav cholam handled by vowel "o".
    const v = regular === 'ו' && has('\u05BC') && !vowelMark ? 'u' : vowel;
    // Patach furtivum: vowel before final ח/הּ/ע sounds before the letter.
    if (vowelMark === '\u05B7' && ['ח', 'ע'].includes(regular)
      && (j >= chars.length || /\s/.test(chars[j] || ' '))) out += v + cons;
    else out += cons + v;
    i = j - 1;
  }
  return { text: out.replace(/\s+/g, ' ').trim(), warnings };
}

/* ---------------- shoresh (basic patterns, no dictionary) ---------------- */
const PREFIXES = ['וה', 'וב', 'ול', 'ומ', 'וש', 'מה', 'שה', 'בה', 'לה', 'כה', 'ו', 'ה', 'ב', 'כ', 'ל', 'מ', 'ש'];
const SUFFIXES = ['יהם', 'יהן', 'יכם', 'יכן', 'ינו', 'יתם', 'יתו', 'יתה', 'יתי', 'תם', 'תן', 'כם', 'כן', 'הם', 'הן', 'נו', 'תי', 'תה', 'תו', 'ים', 'ות', 'יה', 'יו', 'יך', 'ה', 'ת', 'י', 'ך'];
export function shoreshGuess(word) {
  const clean = stripNikud(String(word ?? '')).trim().split(/\s+/)[0] || '';
  const lettersOnly = [...clean].filter(isHebrewLetter).join('');
  const notes = ['Basic pattern guess only — no dictionary is used, so check a real dictionary / teacher.'];
  if (!lettersOnly) return { word: clean, candidates: [], notes: ['Type a Hebrew word first.'] };
  const regularOf = (x) => [...x].map((c) => FINALS[c] || c).join('');
  // Candidate stems, most plausible first: suffix stripped, as written,
  // then prefix+suffix stripped (a root letter can look like a prefix,
  // e.g. the ל of לומדים, so stripped guesses rank lower).
  const variants = [];
  const seenStem = new Set();
  const addVariant = (stem, stripped) => {
    const r = regularOf(stem);
    if (r.length >= 2 && !seenStem.has(r)) { seenStem.add(r); variants.push({ stem: r, stripped }); }
  };
  let suffixStem = lettersOnly; let suffixNote = '';
  for (const sfx of SUFFIXES) {
    if (suffixStem.endsWith(sfx) && suffixStem.length - sfx.length >= 3) {
      suffixNote = `suffix ${sfx}`; suffixStem = suffixStem.slice(0, -sfx.length); break;
    }
  }
  addVariant(suffixStem, suffixNote ? [suffixNote] : []);
  addVariant(lettersOnly, []);
  for (const p of PREFIXES) {
    if (suffixStem.startsWith(p) && suffixStem.length - p.length >= 3) {
      addVariant(suffixStem.slice(p.length), [`prefix ${p}`, ...(suffixNote ? [suffixNote] : [])]);
      break;
    }
  }
  const candidates = [];
  const add = (root, why, confidence) => {
    if (root && root.length >= 2 && !candidates.some((c) => c.root === root)) {
      candidates.push({ root, why, confidence });
    }
  };
  for (const { stem: regular, stripped } of variants) {
    const via = stripped.length ? ` (after stripping ${stripped.join(' + ')})` : '';
    if (/^הת/.test(regular) && regular.length >= 5) add(regular.slice(2, 5), `hitpa'el pattern (הת־ prefix)${via}`, 'medium');
    if (/^נ/.test(regular) && regular.length === 4) add(regular.slice(1), `possible nif'al (נ־ prefix)${via}`, 'low');
    if (regular.length === 3) add(regular, `three-letter stem${via}`, stripped.some((x) => x.startsWith('prefix')) ? 'low' : 'medium');
    if (regular.length === 4) {
      if ('וי'.includes(regular[1])) add(regular[0] + regular[2] + regular[3], `dropped a possible weak middle letter (ו/י)${via}`, 'medium');
      if ('וי'.includes(regular[2])) add(regular[0] + regular[1] + regular[3], `dropped a possible weak third letter (ו/י)${via}`, 'low');
      add(regular, `four-letter root as written${via}`, 'low');
      if (regular[0] === regular[2] && regular[1] === regular[3]) add(regular.slice(0, 2), 'doubled two-letter pattern', 'low');
    }
    if (regular.length > 4) {
      add(regular.slice(0, 3), `first three letters of a longer stem${via}`, 'low');
      add(regular.slice(-3), `last three letters of a longer stem${via}`, 'low');
    }
    if (regular.length === 2) add(regular, 'two letters — weak root (א/ה/ו/י may be missing)', 'low');
  }
  const stem = variants[0]?.stem || regularOf(lettersOnly);
  if (/[אהוי]/.test(stem)) notes.push('Contains a weak letter (א ה ו י), which often drops or changes in conjugations.');
  const strippedAll = [...new Set(variants.flatMap((v) => v.stripped))];
  if (strippedAll.length) notes.push(`Considered stripping ${strippedAll.join(', ')} — a root letter can look like a prefix/suffix, so several stems are tried.`);
  return { word: lettersOnly, stem, stripped: strippedAll, candidates: candidates.slice(0, 6), notes };
}

/* ---------------- tehillim by name / age ---------------- */
export function tehillimByNameAge(name, age) {
  const letters = spellHebrewName(name);
  const byLetter = letters.map((l) => {
    const pos = INFO.get(l.letter).ordinal;
    return {
      letter: l.letter, name: l.name, chapter: pos,
      psalm119Verses: `${(pos - 1) * 8 + 1}–${pos * 8}`,
    };
  });
  const ageNum = Number(age);
  const ageChapter = Number.isFinite(ageNum) && ageNum >= 0
    ? Math.min(150, Math.floor(ageNum) + 1) : null;
  return {
    byLetter,
    uniqueChapters: [...new Set(byLetter.map((x) => x.chapter))],
    ageChapter,
    gematria: gematriaCalc(name).hechrachi,
    notes: [
      'Customs vary: many say the Psalm 119 section for each letter of the name, and/or the chapter for the coming year of age (age + 1).',
      'Chapter references only — no psalm text is reproduced here. Follow your family/community custom; ask your Rav if unsure.',
    ],
  };
}

/* ---------------- typing practice ---------------- */
export const TYPING_DRILLS = {
  letters: ['אבגדהוזחטי', 'כלמנסעפצקרשת', 'ךםןףץ', 'שבת שלום', 'בוקר טוב'],
  words: ['שלום עולם', 'תודה רבה', 'בית ספר', 'מים לחם', 'יום טוב', 'לילה טוב'],
  phrases: ['מה שלומך היום', 'אני לומד עברית', 'שבת שלום ומבורך', 'בוקר טוב לכולם'],
};
export function typingScore(target, input, seconds) {
  const t = String(target ?? ''); const s = String(input ?? '');
  let correct = 0;
  for (let i = 0; i < Math.min(t.length, s.length); i++) if (t[i] === s[i]) correct++;
  const typed = s.length;
  const accuracy = typed ? Math.round((correct / typed) * 100) : 100;
  const complete = s === t && t.length > 0;
  const wpm = seconds > 0 ? Math.round(((correct / 5) / (seconds / 60)) * 10) / 10 : 0;
  return { correct, typed, targetLength: t.length, accuracy, complete, wpm };
}

/* ---------------- shared mount helpers ---------------- */
const tableHtml = (head, rows) => '<div class="jewish-table-wrap"><table class="jewish-table"><thead><tr>'
  + head.map((h) => `<th scope="col">${esc(h)}</th>`).join('') + '</tr></thead><tbody>'
  + rows.join('') + '</tbody></table></div>';
const he = (s) => `<span class="jewish-he" dir="rtl" lang="he">${esc(s)}</span>`;
const heBig = (s) => `<p class="jewish-prayer-he" dir="rtl" lang="he">${esc(s)}</p>`;
function shell(root, intro, fields, previewLabel, outputLabel, filename, extra = '') {
  root.innerHTML = `<p class="muted small">${esc(intro)}</p>` + fields + extra
    + statsBox() + previewBox(previewLabel)
    + outputBox(nextUid('je'), outputLabel, 8, filename)
    + copyDownloadRow() + HALACHIC_NOTICE;
}
const SAMPLE = 'בְּרֵאשִׁית בָּרָא אֱלֹהִים';

/* 61 Gematria */
function mountGematria(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Gematria with a letter-by-letter breakdown: standard (hechrachi), gadol (finals 500–900), katan (reduced) and ordinal values, plus per-word totals.',
    areaIn(uid, 'text', 'Hebrew text', 'חי', 3, 'dir="rtl" lang="he"')
    + textIn(uid, 'compare', 'Compare with (optional)', 'יח', 'dir="rtl" lang="he"'),
    'Breakdown', 'Gematria (copy / download)', 'gematria.txt');
  function compute() {
    const g = gematriaCalc(val(root, 'text'));
    const cmpRaw = val(root, 'compare').trim();
    const cmp = cmpRaw ? gematriaCalc(cmpRaw) : null;
    setStats(root, [['Hechrachi', String(g.hechrachi)], ['Gadol', String(g.gadol)],
      ['Katan', String(g.katan)], ['Ordinal', String(g.ordinal)], ['Letters', String(g.letters)],
      ...(cmp ? [['Compare', `${cmp.hechrachi}${cmp.hechrachi === g.hechrachi ? ' ✓ equal' : ''}`]] : [])]);
    setPreview(root, (g.breakdown.length
      ? tableHtml(['Letter', 'Name', 'Value', 'Gadol', 'Katan', 'Ordinal'],
        g.breakdown.map((b) => `<tr><td>${he(b.letter)}</td><td>${esc(b.name)}</td><td>${b.value}</td><td>${b.gadol}</td><td>${b.katan}</td><td>${b.ordinal}</td></tr>`))
      : '<p class="muted">Type Hebrew letters to see the breakdown.</p>')
      + (g.words.length > 1 ? `<p>Per word: ${g.words.map((w) => `${he(w.word)} = ${w.value}`).join(' · ')}</p>` : ''));
    setOutput(root, [
      `Text: ${val(root, 'text')}`,
      `Hechrachi: ${g.hechrachi} · Gadol: ${g.gadol} · Katan: ${g.katan} · Ordinal: ${g.ordinal}`,
      ...g.breakdown.map((b) => `${b.letter} ${b.name} = ${b.value}`),
      ...(cmp ? [`Compare “${cmpRaw}” = ${cmp.hechrachi}${cmp.hechrachi === g.hechrachi ? ' (equal)' : ''}`] : []),
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 62 Nikud Stripper */
function mountNikud(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Strip nikud (vowel points) and/or teamim (cantillation marks) from Hebrew text. Letters and punctuation stay untouched.',
    areaIn(uid, 'text', 'Hebrew text with nikud / teamim', SAMPLE, 5, 'dir="rtl" lang="he"')
    + '<div class="jewish-checks">' + checkIn('nikud', 'Strip nikud', true)
    + checkIn('teamim', 'Strip teamim', true) + '</div>',
    'Stripped text', 'Stripped text (copy / download)', 'nikud-stripped.txt');
  function compute() {
    const src = val(root, 'text');
    const r = stripMarks(src, { nikud: checked(root, 'nikud'), teamim: checked(root, 'teamim') });
    const stats = hebrewTextStats(src);
    setStats(root, [['Marks removed', String(r.removed)], ['Nikud in source', String(stats.nikud)],
      ['Teamim in source', String(stats.teamim)], ['Letters', String(stats.letters)]]);
    setPreview(root, heBig(r.text || '—'));
    setOutput(root, r.text);
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 63 Hebrew Keyboard */
export const KEYBOARD_ROWS = [
  ['ק', 'ר', 'א', 'ט', 'ו', 'ן', 'ם', 'פ'],
  ['ש', 'ד', 'ג', 'כ', 'ע', 'י', 'ח', 'ל', 'ך', 'ף'],
  ['ז', 'ס', 'ב', 'ה', 'נ', 'מ', 'צ', 'ת', 'ץ'],
];
export const NIKUD_KEYS = ['\u05B0', '\u05B1', '\u05B2', '\u05B3', '\u05B4', '\u05B5', '\u05B6',
  '\u05B7', '\u05B8', '\u05B9', '\u05BB', '\u05BC', '\u05C1', '\u05C2', '\u05BD', '\u05C7'];
function mountKeyboard(root, helpers) {
  const uid = nextUid('je');
  const keyBtn = (ch, label) => `<button type="button" class="btn jewish-key" data-action="key" data-char="${esc(ch)}" aria-label="${esc(label || ch)}">${esc(label || ch)}</button>`;
  shell(root, 'Type Hebrew with nikud and teamim on any device. Tap letters, then a nikud mark to point the last letter; the text box also accepts your real keyboard.',
    areaIn(uid, 'text', 'Your Hebrew text', 'שלום', 4, 'dir="rtl" lang="he" placeholder="הקלד כאן…"')
    + `<div class="jewish-keyboard" dir="rtl">${KEYBOARD_ROWS.map((row) =>
      `<div class="jewish-key-row">${row.map((c) => keyBtn(c)).join('')}</div>`).join('')}</div>`
    + `<h3 class="jewish-subhead">Nikud (points the previous letter)</h3><div class="jewish-keyboard" dir="rtl"><div class="jewish-key-row">`
    + NIKUD_KEYS.map((m) => keyBtn(m, `◌${m}`)).join('') + '</div></div>'
    + '<div class="jewish-grid-2">'
    + selectIn(uid, 'taam', 'Teamim mark', Object.entries(TEAMIM_NAMES).map(([m, n]) => [m, `${n} ◌${m}`]), '\u0591')
    + '</div>'
    + btnRow(btn('insertTaam', 'Insert ta\'am') + btn('space', 'Space') + btn('backspace', '⌫ Backspace')
      + btn('newline', '↵ New line') + btn('clear', 'Clear', false)),
    'Preview', 'Hebrew text (copy / download)', 'hebrew-keyboard.txt');
  const box = () => q(root, '[data-field="text"]');
  function insert(ch) {
    const el = box(); if (!el) return;
    // Unfocused box: append at the end rather than prepending at 0.
    const focused = typeof document !== 'undefined' && document.activeElement === el;
    const start = focused ? (el.selectionStart ?? el.value.length) : el.value.length;
    const end = focused ? (el.selectionEnd ?? el.value.length) : el.value.length;
    el.value = el.value.slice(0, start) + ch + el.value.slice(end);
    const pos = start + ch.length;
    try { el.focus(); el.setSelectionRange(pos, pos); } catch { /* shim */ }
  }
  function compute() {
    const text = val(root, 'text');
    const stats = hebrewTextStats(text);
    setStats(root, [['Letters', String(stats.letters)], ['Words', String(stats.words)],
      ['Nikud marks', String(stats.nikud)], ['Gematria', String(stats.gematria)]]);
    setPreview(root, text ? heBig(text) : '<p class="muted">Tap the keys above to start typing.</p>');
    setOutput(root, text);
  }
  const update = wireLive(root, helpers, compute, {
    key: (b) => { insert(b.dataset.char || ''); update(); },
    insertTaam: () => { insert(val(root, 'taam')); update(); },
    space: () => { insert(' '); update(); },
    newline: () => { insert('\n'); update(); },
    backspace: () => {
      const el = box(); if (!el) return;
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      if (start !== end) el.value = el.value.slice(0, start) + el.value.slice(end);
      else if (start > 0) el.value = el.value.slice(0, start - 1) + el.value.slice(start);
      update();
    },
    clear: () => { const el = box(); if (el) el.value = ''; update(); },
  });
  update();
  return { cleanup() {} };
}

/* 64 Transliteration (approximate, labelled) */
function mountTranslit(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'A rough letter-by-letter transliteration aid for pointed Hebrew. Approximate only — it is not a siddur transliteration and cannot know vowels in unpointed text.',
    areaIn(uid, 'text', 'Pointed Hebrew text', 'שָׁלוֹם עוֹלָם', 4, 'dir="rtl" lang="he"'),
    'Approximate transliteration', 'Transliteration (copy / download)', 'transliteration.txt');
  function compute() {
    const r = transliterateApprox(val(root, 'text'));
    setStats(root, [['Result', r.text || '—'], ['Method', 'letter-by-letter (approx.)']]);
    setPreview(root, `<p><strong>${esc(r.text || '—')}</strong></p>`
      + r.warnings.map((w) => `<p class="muted small">⚠️ ${esc(w)}</p>`).join(''));
    setOutput(root, `${r.text}\n\n(${r.warnings.join(' ')})`);
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 65 Hebrew Numerals */
function mountNumerals(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Numbers as Hebrew numerals and back — 15 is ט״ו and 16 is ט״ז, thousands take a geresh (ה׳תשפ״ו), with the common omit-thousands year style (תשפ״ו).',
    '<div class="jewish-grid-2">'
    + numIn(uid, 'number', 'Number', 5786, 'min="1" max="999999" step="1"')
    + textIn(uid, 'hebrew', 'Hebrew numeral → number', 'ט״ו', 'dir="rtl" lang="he"')
    + '</div><div class="jewish-checks">' + checkIn('omit', 'Omit thousands (year style)') + '</div>',
    'Numerals', 'Hebrew numerals (copy / download)', 'hebrew-numerals.txt');
  function compute() {
    const n = clamp(Math.floor(Number(val(root, 'number')) || 0), 0, 999999);
    const omit = checked(root, 'omit');
    const asHebrew = n > 0 ? numberToHebrewNumeral(n, { omitThousands: omit }) : '—';
    const back = hebrewNumeralToNumber(val(root, 'hebrew'));
    setStats(root, [['Number', n ? String(n) : '—'], ['Hebrew numeral', asHebrew],
      ['Parsed back', back == null ? '—' : String(back)]]);
    const table = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 1000];
    setPreview(root, `<p>${n} = ${he(asHebrew)}${back != null ? ` · ${he(val(root, 'hebrew'))} = ${back}` : ''}</p>`
      + tableHtml(['Number', 'Hebrew'], table.map((x) =>
        `<tr><td>${x}</td><td>${he(numberToHebrewNumeral(x))}</td></tr>`)));
    setOutput(root, [`${n} = ${asHebrew}`,
      ...(back != null ? [`${val(root, 'hebrew')} = ${back}`] : []),
      '', ...table.map((x) => `${x} = ${numberToHebrewNumeral(x)}`)].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 66 Name Spelling */
function mountNameSpelling(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Spell a Hebrew name letter by letter (for a mi sheberach, a ketubah, or checking a get — always verify names with a Rav/sofer), and write numbers and dates in Hebrew words.',
    '<div class="jewish-grid-2">'
    + textIn(uid, 'name', 'Hebrew name', 'משה', 'dir="rtl" lang="he"')
    + numIn(uid, 'number', 'Number in words', 21, 'min="1" max="9999" step="1"')
    + selectIn(uid, 'gender', 'Number gender', [['m', 'Masculine (אחד)'], ['f', 'Feminine (אחת)']], 'm')
    + '</div>',
    'Spelling', 'Name spelling (copy / download)', 'name-spelling.txt');
  function compute() {
    const letters = spellHebrewName(val(root, 'name'));
    const g = gematriaCalc(val(root, 'name'));
    const n = clamp(Math.floor(Number(val(root, 'number')) || 0), 0, 9999);
    const words = n > 0 ? hebrewNumberWords(n, val(root, 'gender')) : '—';
    setStats(root, [['Letters', String(letters.length)], ['Gematria', String(g.hechrachi)],
      ['Number in words', words]]);
    setPreview(root, (letters.length
      ? tableHtml(['Letter', 'Name', 'Value'], letters.map((l) =>
        `<tr><td>${he(l.letter)}</td><td>${esc(l.name)}</td><td>${l.value}</td></tr>`))
        + `<p>Spelled out: ${he(letters.map((l) => l.name).join(' – '))}</p>`
      : '<p class="muted">Type a Hebrew name.</p>')
      + `<p>${n} in words: ${he(words)}</p>`);
    setOutput(root, [
      `Name: ${val(root, 'name')}`,
      `Spelling: ${letters.map((l) => `${l.letter} (${l.name})`).join(' – ')}`,
      `Gematria: ${g.hechrachi}`,
      `${n} in Hebrew words: ${words}`,
      'Verify names for halachic documents with a Rav / sofer.',
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 67 Shoresh Inspector (basic patterns) */
function mountShoresh(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Inspect a Hebrew word for likely root (shoresh) patterns: prefixes/suffixes are stripped and binyan patterns guessed. Basic patterns only — no dictionary is bundled, so treat every result as a guess.',
    textIn(uid, 'word', 'Hebrew word', 'לומדים', 'dir="rtl" lang="he"'),
    'Likely roots (guesses)', 'Shoresh (copy / download)', 'shoresh.txt');
  function compute() {
    const r = shoreshGuess(val(root, 'word'));
    setStats(root, [['Word', r.word || '—'], ['Stem', r.stem || '—'],
      ['Candidates', String(r.candidates.length)]]);
    setPreview(root, (r.candidates.length
      ? tableHtml(['Candidate root', 'Why', 'Confidence'], r.candidates.map((c) =>
        `<tr><td>${he(c.root)}</td><td>${esc(c.why)}</td><td>${esc(c.confidence)}</td></tr>`))
      : '<p class="muted">Type a Hebrew word to inspect.</p>')
      + r.notes.map((n) => `<p class="muted small">${esc(n)}</p>`).join(''));
    setOutput(root, [`Word: ${r.word}`, `Stem after stripping: ${r.stem || '—'}`,
      ...r.candidates.map((c) => `Candidate: ${c.root} — ${c.why} (${c.confidence} confidence)`),
      ...r.notes].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 68 Atbash & Albam */
function mountCipher(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Atbash (א↔ת, ב↔ש…) and Albam (א↔ל, ב↔מ…) cipher conversion for Hebrew text. Both ciphers are their own inverse — convert again to decode.',
    areaIn(uid, 'text', 'Hebrew text', 'שלום', 3, 'dir="rtl" lang="he"'),
    'Ciphers', 'Atbash & Albam (copy / download)', 'atbash-albam.txt');
  function compute() {
    const src = val(root, 'text');
    const atbash = cipherText(src, 'atbash');
    const albam = cipherText(src, 'albam');
    setStats(root, [['Atbash', atbash || '—'], ['Albam', albam || '—'],
      ['Gematria (source)', String(gematriaCalc(src).hechrachi)]]);
    setPreview(root, `<p>Source: ${he(stripNikud(src))}</p><p>Atbash: ${he(atbash)}</p><p>Albam: ${he(albam)}</p>`
      + tableHtml(['Letter', 'Atbash', 'Albam'], ALPHABET.map((l) =>
        `<tr><td>${he(l)}</td><td>${he(ATBASH.get(l))}</td><td>${he(ALBAM.get(l))}</td></tr>`)));
    setOutput(root, [`Source: ${stripNikud(src)}`, `Atbash: ${atbash}`, `Albam: ${albam}`].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 69 Word Counter */
function mountCounter(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Count Hebrew words, letters, final forms, nikud and teamim marks, sentences and total gematria in a text, with the most frequent letters.',
    areaIn(uid, 'text', 'Hebrew text', `${SAMPLE} אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ`, 6, 'dir="rtl" lang="he"'),
    'Counts', 'Word count (copy / download)', 'hebrew-word-count.txt');
  function compute() {
    const s = hebrewTextStats(val(root, 'text'));
    setStats(root, [['Words', String(s.words)], ['Letters', String(s.letters)],
      ['Characters', String(s.characters)], ['Final forms', String(s.finals)],
      ['Nikud', String(s.nikud)], ['Teamim', String(s.teamim)],
      ['Avg letters/word', String(s.avgWordLetters)], ['Gematria', String(s.gematria)]]);
    setPreview(root, `<p>Longest word: ${he(s.longestWord || '—')} · Sentences: ${s.sentences}</p>`
      + (s.top.length ? tableHtml(['Letter', 'Name', 'Count'], s.top.map((t) =>
        `<tr><td>${he(t.letter)}</td><td>${esc(t.name)}</td><td>${t.count}</td></tr>`)) : ''));
    setOutput(root, [
      `Words: ${s.words}`, `Letters: ${s.letters}`, `Characters: ${s.characters}`,
      `Final forms: ${s.finals}`, `Nikud marks: ${s.nikud}`, `Teamim marks: ${s.teamim}`,
      `Sentences: ${s.sentences}`, `Average letters per word: ${s.avgWordLetters}`,
      `Longest word: ${s.longestWord}`, `Total gematria: ${s.gematria}`,
      `Most frequent: ${s.top.map((t) => `${t.letter}×${t.count}`).join(' ')}`,
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 70 Teamim Inspector */
function mountTeamim(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Identify teamim (cantillation marks) in pasted Hebrew: each mark, its name, Unicode code point and the letter it sits on.',
    areaIn(uid, 'text', 'Hebrew with teamim', 'בְּרֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים', 4, 'dir="rtl" lang="he"'),
    'Teamim found', 'Teamim (copy / download)', 'teamim.txt');
  function compute() {
    const r = inspectTeamim(val(root, 'text'));
    setStats(root, [['Teamim found', String(r.total)],
      ['Distinct', String(Object.keys(r.counts).length)]]);
    setPreview(root, (r.found.length
      ? tableHtml(['Mark', 'Name', 'Code', 'On letter'], r.found.map((f) =>
        `<tr><td>${he(`◌${f.mark}`)}</td><td>${esc(f.name)}</td><td>${esc(f.code)}</td><td>${he(f.onLetter || '—')}</td></tr>`))
      : '<p class="muted">No teamim found — paste pointed Torah text with cantillation marks.</p>')
      + `<p>Without teamim: ${he(r.stripped)}</p>`);
    setOutput(root, [
      ...r.found.map((f) => `${f.name} (${f.code}) on ${f.onLetter || '—'}`),
      `Total: ${r.total}`,
      `Text without teamim: ${r.stripped}`,
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 71 Final Letters Fixer */
function mountFinals(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Fix final-letter forms (ך ם ן ף ץ) at word ends, and restore regular forms mid-word. Nikud is preserved.',
    areaIn(uid, 'text', 'Hebrew text', 'שלומ עולמ', 4, 'dir="rtl" lang="he"'),
    'Fixed text', 'Fixed text (copy / download)', 'final-letters.txt');
  function compute() {
    const r = fixFinalLetters(val(root, 'text'));
    setStats(root, [['Corrections', String(r.changes)], ['Result', r.text || '—']]);
    setPreview(root, heBig(r.text || '—')
      + '<p class="muted small">Pairs: כ↔ך · מ↔ם · נ↔ן · פ↔ף · צ↔ץ</p>');
    setOutput(root, r.text);
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 72 Hebrew Date Writer */
const MONTH_HE = { 1: 'ניסן', 2: 'אייר', 3: 'סיוון', 4: 'תמוז', 5: 'אב', 6: 'אלול', 7: 'תשרי', 8: 'חשוון', 9: 'כסלו', 10: 'טבת', 11: 'שבט', 12: 'אדר', 13: 'אדר ב׳' };
export function hebrewDateInWords(h, { leap = false } = {}) {
  const monthHe = h.month === 12 && leap ? 'אדר א׳' : (MONTH_HE[h.month] || '');
  const dayWords = hebrewNumberWords(h.day, 'm');
  const yearNumeral = numberToHebrewNumeral(h.year);
  const yearShort = numberToHebrewNumeral(h.year, { omitThousands: true });
  return {
    numerals: `${numberToHebrewNumeral(h.day)} ${monthHe} ${yearNumeral}`,
    shortYear: `${numberToHebrewNumeral(h.day)} ${monthHe} ${yearShort}`,
    words: `יום ${dayWords} לחודש ${monthHe}, שנת ${yearNumeral}`,
    document: `ביום ${numberToHebrewNumeral(h.day)} לחודש ${monthHe} שנת ${yearNumeral} לבריאת העולם`,
    monthHe, dayWords,
  };
}
function mountDateWriter(root, helpers, engine, engineErr) {
  const uid = nextUid('je');
  const today = todayParts();
  shell(root, 'Write a Hebrew date in full for documents, invitations and plaques: numerals, short-year style, full words and a document formula. The Hebrew day begins at sunset.',
    (engineErr ? engineErrorHtml(engineErr) : '')
    + '<div class="jewish-grid-2">'
    + dateIn(uid, 'gdate', 'Gregorian date', isoOf(today))
    + '<div class="jewish-checks">' + checkIn('afterSunset', 'After sunset (next Hebrew day)') + '</div></div>'
    + textIn(uid, 'occasion', 'Occasion / names (optional)', '', 'placeholder="e.g. Bar Mitzvah of …"'),
    'Date in Hebrew', 'Hebrew date (copy / download)', 'hebrew-date-writer.txt');
  function compute() {
    if (!engine) { setPreview(root, '<p class="muted">Engine unavailable — see the note above.</p>'); setOutput(root, 'Engine unavailable.'); return; }
    const g = parseIsoDate(val(root, 'gdate')) || today;
    const shifted = checked(root, 'afterSunset') ? addDays(g, 1) : g;
    const h = engine.gregorianToHebrew(shifted.y, shifted.m, shifted.d);
    const leap = engine.isHebrewLeapYear(h.year);
    const w = hebrewDateInWords(h, { leap });
    const occasion = val(root, 'occasion').trim();
    setStats(root, [['Hebrew date', engine.hebrewDateString(h)], ['Numerals', w.numerals],
      ['Short year', w.shortYear]]);
    setPreview(root, heBig(w.document)
      + `<p>Numerals: ${he(w.numerals)} · Short year: ${he(w.shortYear)}</p>`
      + `<p>Words: ${he(w.words)}</p>`
      + `<p class="muted small">${esc(prettyDate(g))}${checked(root, 'afterSunset') ? ' after sunset' : ''} = ${esc(engine.hebrewDateString(h))}. Verify dates for halachic documents (ketubah/get) with a Rav/sofer.</p>`);
    setOutput(root, [
      ...(occasion ? [occasion] : []),
      w.document, w.words, w.numerals, w.shortYear,
      `${prettyDate(g)}${checked(root, 'afterSunset') ? ' (after sunset)' : ''} = ${engine.hebrewDateString(h)}`,
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 73 Tehillim by Name/Age */
function mountTehillimName(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'Tehillim chapters by the letters of a name (Psalm 119 sections) and by age (the coming year\'s chapter), as references. Customs vary — follow your family/community custom.',
    '<div class="jewish-grid-2">'
    + textIn(uid, 'name', 'Hebrew name', 'משה', 'dir="rtl" lang="he"')
    + numIn(uid, 'age', 'Age (years)', 12, 'min="0" max="150" step="1"')
    + '</div>',
    'Chapters', 'Tehillim by name/age (copy / download)', 'tehillim-by-name.txt');
  function compute() {
    const r = tehillimByNameAge(val(root, 'name'), val(root, 'age'));
    setStats(root, [['Name chapters', r.uniqueChapters.join(', ') || '—'],
      ['Age chapter', r.ageChapter == null ? '—' : String(r.ageChapter)],
      ['Name gematria', String(r.gematria)]]);
    setPreview(root, (r.byLetter.length
      ? tableHtml(['Letter', 'Name', 'Chapter (letter position)', 'Psalm 119 verses'], r.byLetter.map((x) =>
        `<tr><td>${he(x.letter)}</td><td>${esc(x.name)}</td><td>${x.chapter}</td><td>${esc(x.psalm119Verses)}</td></tr>`))
      : '<p class="muted">Type a Hebrew name.</p>')
      + (r.ageChapter ? `<p>For the coming year of age: <strong>Tehillim chapter ${r.ageChapter}</strong>.</p>` : '')
      + r.notes.map((n) => `<p class="muted small">${esc(n)}</p>`).join(''));
    setOutput(root, [
      `Name: ${val(root, 'name')}`,
      ...r.byLetter.map((x) => `${x.letter} (${x.name}): chapter ${x.chapter}; Psalm 119 verses ${x.psalm119Verses}`),
      ...(r.ageChapter ? [`Age chapter (age + 1): ${r.ageChapter}`] : []),
      ...r.notes,
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

/* 74 Typing Practice */
const TYPING_BEST_KEY = 'vorhand-jewish:typing-best';
function mountTyping(root, helpers) {
  const uid = nextUid('je');
  const ctx = makeCtx();
  let drill = TYPING_DRILLS.words[0];
  let startedAt = null;
  let finishedSeconds = null;
  shell(root, 'Practise Hebrew typing with timed drills. Pick a level, press New drill, and type the target exactly — accuracy and speed update live. Best score is remembered on this device.',
    '<div class="jewish-grid-2">'
    + selectIn(uid, 'level', 'Level', [['letters', 'Letters'], ['words', 'Words'], ['phrases', 'Phrases']], 'words')
    + '</div>'
    + btnRow(btn('newDrill', '🎯 New drill', true) + btn('restart', '↺ Restart'))
    + `<div class="field"><label>Target</label><div class="jewish-preview jewish-target" data-target dir="rtl" lang="he"></div></div>`
    + areaIn(uid, 'input', 'Type here', '', 3, 'dir="rtl" lang="he" autocomplete="off" autocapitalize="off" spellcheck="false"'),
    'Score', 'Typing score (copy / download)', 'typing-practice.txt');
  const targetEl = () => q(root, '[data-target]');
  const inputEl = () => q(root, '[data-field="input"]');
  function newDrill() {
    const list = TYPING_DRILLS[val(root, 'level')] || TYPING_DRILLS.words;
    drill = list[Math.floor(Math.random() * list.length)];
    startedAt = null; finishedSeconds = null;
    const el = inputEl(); if (el) el.value = '';
    if (targetEl()) targetEl().textContent = drill;
    update();
    try { inputEl()?.focus(); } catch { /* shim */ }
  }
  function compute() {
    if (targetEl() && !targetEl().textContent) targetEl().textContent = drill;
    const input = val(root, 'input');
    if (input && startedAt == null) startedAt = Date.now();
    const elapsed = finishedSeconds != null ? finishedSeconds
      : (startedAt ? (Date.now() - startedAt) / 1000 : 0);
    const score = typingScore(drill, input, elapsed);
    if (score.complete && finishedSeconds == null && startedAt) {
      finishedSeconds = Math.max(0.1, (Date.now() - startedAt) / 1000);
      const finalScore = typingScore(drill, input, finishedSeconds);
      const best = store.get(TYPING_BEST_KEY, null);
      if (!best || finalScore.wpm > best.wpm) {
        store.set(TYPING_BEST_KEY, { wpm: finalScore.wpm, accuracy: finalScore.accuracy, drill });
      }
      helpers.setStatus(`🎉 Drill complete — ${finalScore.accuracy}% accuracy, ${finalScore.wpm} wpm.`, 'ok');
    }
    const best = store.get(TYPING_BEST_KEY, null);
    const shown = typingScore(drill, input, finishedSeconds ?? elapsed);
    setStats(root, [['Accuracy', `${shown.accuracy}%`], ['Correct', `${shown.correct}/${shown.targetLength}`],
      ['Speed', `${shown.wpm} wpm`], ['Time', startedAt ? formatCountdownMs(Math.round((finishedSeconds ?? elapsed) * 1000)) : '—'],
      ['Best', best ? `${best.wpm} wpm` : '—']]);
    setPreview(root, `<p>${shown.complete ? '✅ Complete!' : `Type the target above (${shown.typed}/${shown.targetLength} characters).`}</p>`
      + `<p class="muted small">Target: ${he(drill)}${best ? ` · Best so far: ${best.wpm} wpm (${best.accuracy}%)` : ''}</p>`);
    setOutput(root, [
      `Drill: ${drill}`, `Typed: ${input}`,
      `Accuracy: ${shown.accuracy}% · Correct: ${shown.correct}/${shown.targetLength} · Speed: ${shown.wpm} wpm`,
      ...(best ? [`Best: ${best.wpm} wpm`] : []),
    ].join('\n'));
  }
  const update = wireLive(root, helpers, compute, {
    newDrill: () => newDrill(),
    restart: () => { startedAt = null; finishedSeconds = null; const el = inputEl(); if (el) el.value = ''; update(); },
  });
  ctx.every(500, () => { if (startedAt && finishedSeconds == null) update(); });
  update();
  return { cleanup() { ctx.cleanup(); } };
}

/* 75 Letter Chart */
function mountChart(root, helpers) {
  const uid = nextUid('je');
  shell(root, 'The alef-bet chart: every letter with its name, sound, gematria value, ordinal position and final form. Filter by name or letter.',
    '<div class="jewish-grid-2">'
    + textIn(uid, 'filter', 'Filter (name or letter)', '', 'placeholder="e.g. shin or ש"')
    + selectIn(uid, 'sort', 'Order', [['alefbet', 'Alef-bet order'], ['value', 'By value']], 'alefbet')
    + '</div>',
    'Alef-bet', 'Letter chart (copy / download)', 'hebrew-letter-chart.txt');
  function compute() {
    const f = val(root, 'filter').trim().toLowerCase();
    let rows = LETTERS.map(([letter, name, value, final, sound], i) => ({
      letter, name, value, final, sound, ordinal: i + 1,
    }));
    if (f) rows = rows.filter((r) => r.name.toLowerCase().includes(f) || r.letter === f || r.final === f);
    if (val(root, 'sort') === 'value') rows = [...rows].sort((a, b) => a.value - b.value);
    setStats(root, [['Letters shown', String(rows.length)], ['Total letters', '22 + 5 finals']]);
    setPreview(root, tableHtml(['Letter', 'Name', 'Sound', 'Value', 'Ordinal', 'Final'], rows.map((r) =>
      `<tr><td>${he(r.letter)}</td><td>${esc(r.name)}</td><td>${esc(r.sound)}</td><td>${r.value}</td><td>${r.ordinal}</td><td>${r.final ? he(r.final) : '—'}</td></tr>`)));
    setOutput(root, rows.map((r) =>
      `${r.letter} ${r.name} — ${r.sound}, value ${r.value}, position ${r.ordinal}${r.final ? `, final ${r.final}` : ''}`).join('\n'));
  }
  const update = wireLive(root, helpers, compute); update();
  return { cleanup() {} };
}

export async function mountJewishE(id, root, helpers) {
  switch (id) {
    case 'gematria-calculator': return mountGematria(root, helpers);
    case 'nikud-stripper': return mountNikud(root, helpers);
    case 'hebrew-keyboard': return mountKeyboard(root, helpers);
    case 'transliteration-helper': return mountTranslit(root, helpers);
    case 'hebrew-numerals': return mountNumerals(root, helpers);
    case 'hebrew-name-spelling': return mountNameSpelling(root, helpers);
    case 'shoresh-inspector': return mountShoresh(root, helpers);
    case 'atbash-and-albam': return mountCipher(root, helpers);
    case 'hebrew-word-counter': return mountCounter(root, helpers);
    case 'teamim-inspector': return mountTeamim(root, helpers);
    case 'final-letters-fixer': return mountFinals(root, helpers);
    case 'hebrew-date-writer': {
      let engine = null; let engineErr = null;
      try { engine = await loadEngine(); } catch (e) { engineErr = e; }
      return mountDateWriter(root, helpers, engine, engineErr);
    }
    case 'tehillim-by-name-age': return mountTehillimName(root, helpers);
    case 'hebrew-typing-practice': return mountTyping(root, helpers);
    case 'hebrew-letter-chart': return mountChart(root, helpers);
    default:
      root.innerHTML = '<p class="error">Unknown Category E tool.</p>';
      return { cleanup() {} };
  }
}
export default mountJewishE;
