// Jewish hub Category G — Learning & Community (tools 88-100). Lazy ES
// module; this completes the 100-tool Jewish hub. Everything is
// localStorage-only with JSON backup/restore and text export. All
// learning prompts, vocabulary and quiz questions here are original,
// written for this site — no text is copied from any sefer, siddur or
// website. Halacha Daily is a learning prompt, never a psak: consult
// your rabbi for practice.
import {
  esc, clamp, HALACHIC_NOTICE, nextUid, q, val, checked,
  textIn, numIn, dateIn, areaIn, selectIn, checkIn, btn, btnRow,
  outputBox, previewBox, statsBox, setStats, setOutput, setPreview,
  wireLive, copyDownloadRow, isoOf, addDays, todayParts, prettyDate,
  loadEngine,
} from './jewish-shared.js?v=1.73.0';

export const G_IDS = [
  'learning-tracker', 'mishnah-tracker', 'chumash-tracker', 'halacha-daily',
  'mussar-journal', 'community-directory-local', 'event-planner',
  'volunteer-rota', 'donation-tracker', 'shiur-notes',
  'hebrew-vocabulary-flashcards', 'parasha-quiz', 'jewish-year-in-review',
];

export const G_KEYS = {
  learning: 'vorhand-jewish:g-learning',
  mishnah: 'vorhand-jewish:g-mishnah',
  chumash: 'vorhand-jewish:g-chumash',
  halacha: 'vorhand-jewish:g-halacha',
  mussar: 'vorhand-jewish:g-mussar',
  directory: 'vorhand-jewish:g-directory',
  events: 'vorhand-jewish:g-events',
  volunteers: 'vorhand-jewish:g-volunteers',
  donations: 'vorhand-jewish:g-donations',
  shiur: 'vorhand-jewish:g-shiur-notes',
  flashcards: 'vorhand-jewish:g-flashcards',
  quiz: 'vorhand-jewish:g-quiz',
};

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const uidOf = (p) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const money = (n) => `£${(Math.round(Number(n || 0) * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const todayIso = () => isoOf(todayParts());
const progressHtml = (fraction, label = 'complete') => {
  const pct = Math.round(clamp(fraction, 0, 1) * 100);
  return `<div class="jewish-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">`
    + `<div class="jewish-progress-bar" style="width:${pct}%"></div></div>`
    + `<p class="muted small">${pct}% ${esc(label)}</p>`;
};

/* ---------------- pure logic (tested) ---------------- */

// Consecutive-day streak ending today (or yesterday, so today is not
// yet a miss). dates: array of yyyy-mm-dd strings.
export function streakCalc(dates, today) {
  const set = new Set((dates || []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d))));
  const dayMs = 86400000;
  const toMs = (iso) => Date.parse(`${iso}T00:00:00Z`);
  let cursor = toMs(today);
  if (!set.has(today)) cursor -= dayMs; // grace: yesterday can still extend
  let streak = 0;
  while (set.has(new Date(cursor).toISOString().slice(0, 10))) { streak++; cursor -= dayMs; }
  return { streak, activeDays: set.size, learnedToday: set.has(today) };
}

export function validateListBackup(text, kind) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : (data.items || data.entries || data[kind]);
  if (!Array.isArray(list)) throw new Error('Backup must be a JSON array (or an object with an items list).');
  return list.filter((x) => x && typeof x === 'object');
}

export function filterItems(items, query, filterValue, filterKey) {
  const needle = String(query || '').trim().toLowerCase();
  return (items || []).filter((item) => {
    if (filterKey && filterValue && filterValue !== 'all'
      && String(item[filterKey] ?? '') !== String(filterValue)) return false;
    if (!needle) return true;
    return Object.values(item).join(' ').toLowerCase().includes(needle);
  });
}

export const pctOf = (done, total) => (total > 0 ? Math.round(clamp(done / total, 0, 1) * 100) : 0);

/* ---------------- reference data (original / factual lists) ---------------- */

// The 63 masechtot of the Mishnah, by seder (names only — no text).
export const MASECHTOT = [
  ['Zeraim', ['Berakhot', 'Peah', 'Demai', 'Kilayim', 'Sheviit', 'Terumot', 'Maasrot', 'Maaser Sheni', 'Challah', 'Orlah', 'Bikkurim']],
  ['Moed', ['Shabbat', 'Eruvin', 'Pesachim', 'Shekalim', 'Yoma', 'Sukkah', 'Beitzah', 'Rosh Hashanah', 'Taanit', 'Megillah', 'Moed Katan', 'Chagigah']],
  ['Nashim', ['Yevamot', 'Ketubot', 'Nedarim', 'Nazir', 'Sotah', 'Gittin', 'Kiddushin']],
  ['Nezikin', ['Bava Kamma', 'Bava Metzia', 'Bava Batra', 'Sanhedrin', 'Makkot', 'Shevuot', 'Eduyot', 'Avodah Zarah', 'Avot', 'Horayot']],
  ['Kodashim', ['Zevachim', 'Menachot', 'Chullin', 'Bekhorot', 'Arakhin', 'Temurah', 'Keritot', 'Meilah', 'Tamid', 'Middot', 'Kinnim']],
  ['Taharot', ['Kelim', 'Oholot', 'Negaim', 'Parah', 'Taharot', 'Mikvaot', 'Niddah', 'Makhshirin', 'Zavim', 'Tevul Yom', 'Yadayim', 'Uktzin']],
];
export const MASECHET_NAMES = MASECHTOT.flatMap(([seder, names]) => names.map((n) => `${n} (${seder})`));

// The 54 parashiyot by sefer (names only).
export const PARASHIYOT_BY_BOOK = [
  ['Bereshit', ['Bereshit', 'Noach', 'Lech Lecha', 'Vayera', 'Chayei Sarah', 'Toldot', 'Vayetzei', 'Vayishlach', 'Vayeshev', 'Miketz', 'Vayigash', 'Vayechi']],
  ['Shemot', ['Shemot', 'Vaera', 'Bo', 'Beshalach', 'Yitro', 'Mishpatim', 'Terumah', 'Tetzaveh', 'Ki Tisa', 'Vayakhel', 'Pekudei']],
  ['Vayikra', ['Vayikra', 'Tzav', 'Shemini', 'Tazria', 'Metzora', 'Acharei Mot', 'Kedoshim', 'Emor', 'Behar', 'Bechukotai']],
  ['Bamidbar', ['Bamidbar', 'Naso', 'Behaalotcha', 'Shelach', 'Korach', 'Chukat', 'Balak', 'Pinchas', 'Matot', 'Masei']],
  ['Devarim', ['Devarim', 'Vaetchanan', 'Ekev', 'Reeh', 'Shoftim', 'Ki Tetzei', 'Ki Tavo', 'Nitzavim', 'Vayelech', 'Haazinu', 'Vezot Haberachah']],
];
export const PARASHA_NAMES = PARASHIYOT_BY_BOOK.flatMap(([, names]) => names);
export const bookOfParasha = (name) =>
  (PARASHIYOT_BY_BOOK.find(([, names]) => names.includes(name)) || [''])[0];

// Original daily halacha learning topics: a topic to learn and a
// question to take to a source or your rabbi. Deliberately no rulings.
export const HALACHA_TOPICS = [
  ['Brachot', 'Blessings before food', 'Which bracha fits the foods you eat most often, and what makes a food ha\'etz, ha\'adamah or shehakol?'],
  ['Brachot', 'Borei nefashot and al hamichyah', 'When is each after-blessing said, and what quantity (shiur) triggers it?'],
  ['Shabbat', 'Preparing before Shabbat', 'What is your household\'s pre-Shabbat checklist, and which items are halachic musts versus nice-to-haves?'],
  ['Shabbat', 'Kiddush on Friday night', 'What are the parts of Friday-night Kiddush, and who should hear or say it?'],
  ['Shabbat', 'Havdalah', 'What are the four parts of Havdalah, and when is the earliest/latest time to say it?'],
  ['Davening', 'Shema and its brachot', 'What are the three paragraphs of Shema about, and what are the latest times in the morning?'],
  ['Davening', 'The Amidah structure', 'How is the weekday Amidah structured (praise, requests, thanks), and where do insertions go?'],
  ['Davening', 'Minyan basics', 'What needs a minyan of ten, and who counts towards it in your community?'],
  ['Kashrut', 'Meat and milk waiting times', 'What is your family custom for waiting, and how do hard cheese and pareve fit in?'],
  ['Kashrut', 'Checking produce', 'Which fruits and vegetables need checking for insects, and how is it done?'],
  ['Kashrut', 'Kashering a kitchen', 'What are the basic methods (libun, hagalah, irui) and which items need which?'],
  ['Tzedakah', 'Maaser kesafim', 'How do people calculate a tenth of income, and what counts as giving?'],
  ['Chesed', 'Bikur cholim (visiting the sick)', 'What makes a visit helpful rather than tiring, and what should you avoid saying?'],
  ['Speech', 'Lashon hara basics', 'What is the difference between lashon hara, rechilut and motzi shem ra?'],
  ['Speech', 'Ona\'at devarim (hurtful words)', 'What kinds of remarks count as verbal wronging, even when they are true?'],
  ['Calendar', 'Rosh Chodesh', 'What changes in davening on Rosh Chodesh, and what is Yaaleh Veyavo?'],
  ['Calendar', 'Sefirat HaOmer', 'Why do we count 49 days, and what customs apply during the Omer period?'],
  ['Yom Tov', 'Eruv tavshilin', 'When is an eruv tavshilin made, and what does it permit?'],
  ['Yom Tov', 'The four species (arba minim)', 'What are the four species, and what makes each one kosher or pasul?'],
  ['Yom Tov', 'Chanukah lights', 'Where and when are Chanukah candles lit, and how many each night?'],
  ['Yom Tov', 'Purim mitzvot', 'What are the four mitzvot of Purim day, and what are their minimum shiurim?'],
  ['Home', 'Mezuzah placement', 'Which doorways need a mezuzah, and where exactly on the doorpost does it go?'],
  ['Home', 'Hafrashat challah', 'How much flour triggers separating challah, and when is the bracha said?'],
  ['Home', 'Tevilat keilim (immersing vessels)', 'Which new utensils need immersion in a mikveh, and which do not?'],
  ['Family', 'Kibbud av va\'em (honouring parents)', 'What are practical examples of honour and reverence, and where are the limits?'],
  ['Family', 'Shalom bayit (peace in the home)', 'What small habits does your household use to keep peace, and what do sources suggest?'],
  ['Learning', 'Kovea itim (fixed learning times)', 'What fixed daily learning slot could you protect, and what will you learn in it?'],
  ['Learning', 'Chavruta learning', 'What makes a good chavruta session: preparation, questions, review?'],
];
export function halachaTopicForDate(iso) {
  const ms = Date.parse(`${iso}T00:00:00Z`);
  const day = Number.isFinite(ms) ? Math.floor(ms / 86400000) : 0;
  const idx = ((day % HALACHA_TOPICS.length) + HALACHA_TOPICS.length) % HALACHA_TOPICS.length;
  const [category, topic, prompt] = HALACHA_TOPICS[idx];
  return { index: idx, category, topic, prompt };
}

export const MIDDOT = ['Anavah (humility)', 'Savlanut (patience)', 'Zerizut (alacrity)', 'Simcha (joy)',
  'Hakarat hatov (gratitude)', 'Shmirat halashon (guarded speech)', 'Chesed (kindness)',
  'Emunah (faith/trust)', 'Seder (order)', 'Nekiyut (cleanliness of habit)', 'Other'];

// Original basic vocabulary deck (common words, written for this site).
export const VOCAB_DECK = [
  ['שלום', 'shalom', 'peace / hello / goodbye', 'Greetings'], ['תודה', 'todah', 'thank you', 'Greetings'],
  ['בבקשה', 'bevakasha', 'please / you\'re welcome', 'Greetings'], ['בוקר טוב', 'boker tov', 'good morning', 'Greetings'],
  ['ערב טוב', 'erev tov', 'good evening', 'Greetings'], ['לילה טוב', 'lailah tov', 'good night', 'Greetings'],
  ['כן', 'ken', 'yes', 'Basics'], ['לא', 'lo', 'no / not', 'Basics'],
  ['אני', 'ani', 'I', 'Basics'], ['אתה', 'atah', 'you (m.)', 'Basics'],
  ['את', 'at', 'you (f.)', 'Basics'], ['הוא', 'hu', 'he', 'Basics'],
  ['היא', 'hi', 'she', 'Basics'], ['אנחנו', 'anachnu', 'we', 'Basics'],
  ['מה', 'mah', 'what', 'Questions'], ['מי', 'mi', 'who', 'Questions'],
  ['איפה', 'eifo', 'where', 'Questions'], ['מתי', 'matai', 'when', 'Questions'],
  ['למה', 'lamah', 'why', 'Questions'], ['איך', 'eich', 'how', 'Questions'],
  ['בית', 'bayit', 'house / home', 'Home'], ['מים', 'mayim', 'water', 'Home'],
  ['לחם', 'lechem', 'bread', 'Home'], ['ספר', 'sefer', 'book', 'Home'],
  ['שולחן', 'shulchan', 'table', 'Home'], ['כסא', 'kisei', 'chair', 'Home'],
  ['ילד', 'yeled', 'boy / child', 'People'], ['ילדה', 'yaldah', 'girl', 'People'],
  ['איש', 'ish', 'man', 'People'], ['אישה', 'ishah', 'woman', 'People'],
  ['חבר', 'chaver', 'friend (m.)', 'People'], ['משפחה', 'mishpacha', 'family', 'People'],
  ['יום', 'yom', 'day', 'Time'], ['לילה', 'lailah', 'night', 'Time'],
  ['שבוע', 'shavua', 'week', 'Time'], ['שנה', 'shanah', 'year', 'Time'],
  ['היום', 'hayom', 'today', 'Time'], ['מחר', 'machar', 'tomorrow', 'Time'],
  ['טוב', 'tov', 'good', 'Describing'], ['גדול', 'gadol', 'big / great', 'Describing'],
  ['קטן', 'katan', 'small', 'Describing'], ['חדש', 'chadash', 'new', 'Describing'],
  ['יפה', 'yafeh', 'beautiful / nice', 'Describing'], ['חשוב', 'chashuv', 'important', 'Describing'],
].map(([he, translit, en, category], i) => ({ id: `vocab-${i}`, he, translit, en, category }));

// Simple spaced repetition: box 1-5, intervals in days.
export const SRS_INTERVALS = [0, 1, 3, 7, 14];
export function srsNext(card, knew, today) {
  const box = clamp(Number(card?.box) || 1, 1, 5);
  const nextBox = knew ? clamp(box + 1, 1, 5) : 1;
  const due = isoOf(addDays(
    { y: +today.slice(0, 4), m: +today.slice(5, 7), d: +today.slice(8, 10) },
    SRS_INTERVALS[nextBox - 1],
  ));
  return { box: nextBox, due, seen: (Number(card?.seen) || 0) + 1, known: (Number(card?.known) || 0) + (knew ? 1 : 0) };
}

// Original parasha quiz bank (questions written for this site).
export const QUIZ_BANK = [
  ['Bereshit', 'What does Hashem create on the first day?', ['Light', 'Animals', 'The sun and moon', 'People'], 0, 'Day one: "Let there be light."'],
  ['Bereshit', 'On which day are Adam and Chavah created?', ['Third', 'Fifth', 'Sixth', 'Seventh'], 2, 'Humanity is created on day six.'],
  ['Noach', 'How many of each kosher animal does Noach take?', ['Two', 'Seven pairs', 'Ten', 'One pair'], 1, 'Kosher animals: seven pairs; others: one pair.'],
  ['Noach', 'What sign is given after the Flood?', ['A dove', 'A rainbow', 'An olive branch', 'A star'], 1, 'The rainbow is the sign of the covenant.'],
  ['Lech Lecha', 'Where is Avram told to go?', ['Egypt', 'The land Hashem will show him', 'Babylon', 'Nineveh'], 1, '"Lech lecha" — to the land I will show you.'],
  ['Vayera', 'Who visits Avraham at the start of Vayera?', ['Three angels (as men)', 'Yitzchak', 'Lot only', 'Pharaoh'], 0, 'Three visitors arrive; Avraham runs to host them.'],
  ['Chayei Sarah', 'What does Avraham buy from Efron?', ['A well', 'The cave of Machpelah', 'A flock', 'A house in Chevron'], 1, 'Me\'arat Hamachpelah, as a burial place for Sarah.'],
  ['Toldot', 'Who are Yitzchak and Rivkah\'s twin sons?', ['Kayin and Hevel', 'Yaakov and Esav', 'Yosef and Binyamin', 'Moshe and Aharon'], 1, 'Esav is born first, Yaakov holding his heel.'],
  ['Vayetzei', 'What does Yaakov dream of at Beit El?', ['A burning bush', 'A ladder to heaven', 'Seven cows', 'A rainbow'], 1, 'The ladder with angels ascending and descending.'],
  ['Vayishlach', 'What new name is Yaakov given?', ['Yisrael', 'Yeshurun', 'Avram', 'Yehudah'], 0, 'Yaakov is renamed Yisrael after wrestling.'],
  ['Vayeshev', 'What does Yaakov give Yosef that angers his brothers?', ['A ring', 'A special coat', 'A staff', 'A blessing'], 1, 'The ketonet passim — the special coat.'],
  ['Miketz', 'What does Pharaoh dream about?', ['Ladders', 'Cows and ears of grain', 'Stars bowing', 'A flood'], 1, 'Seven fat cows, seven thin cows; seven ears of grain.'],
  ['Shemot', 'Where does Moshe first encounter Hashem?', ['Mount Sinai', 'The burning bush', 'The Nile', 'Midian\'s well'], 1, 'The bush that burns but is not consumed.'],
  ['Vaera', 'Which plague comes first?', ['Frogs', 'Blood', 'Hail', 'Darkness'], 1, 'The Nile turns to blood.'],
  ['Bo', 'What is the last plague?', ['Darkness', 'Locusts', 'Death of the firstborn', 'Boils'], 2, 'Makat bechorot, on the night of the Exodus.'],
  ['Beshalach', 'What food falls from heaven in the desert?', ['Quail only', 'Manna', 'Dates', 'Bread from Egypt'], 1, 'The manna, gathered daily (double on Friday).'],
  ['Yitro', 'What is given at Mount Sinai in Yitro?', ['The Mishkan plan', 'The Ten Commandments', 'The golden calf', 'The census'], 1, 'The Aseret Hadibrot.'],
  ['Mishpatim', 'Mishpatim mainly contains…', ['Civil laws between people', 'Sacrifices', 'The calendar', 'Genealogies'], 0, 'Laws of damages, loans, workers and more.'],
  ['Terumah', 'What is built from the donations in Terumah?', ['The altar only', 'The Mishkan', 'A city', 'The ark of Noach'], 1, 'The Mishkan (Tabernacle) and its vessels.'],
  ['Ki Tisa', 'What do the people make while Moshe is on the mountain?', ['A menorah', 'The golden calf', 'A golden table', 'An ephod'], 1, 'The egel hazahav.'],
  ['Vayikra', 'Vayikra mainly describes…', ['Sacrifices (korbanot)', 'Wars', 'Dreams', 'The Exodus'], 0, 'The laws of offerings.'],
  ['Shemini', 'On which day does the Mishkan service begin in Shemini?', ['The first day', 'The eighth day', 'The fortieth day', 'Rosh Chodesh Nisan of year two'], 1, '"On the eighth day" Moshe calls Aharon.'],
  ['Kedoshim', 'Which famous verse is in Kedoshim?', ['"Love your neighbour as yourself"', '"Hear O Israel"', '"In the beginning"', '"Remember the Shabbat"'], 0, 'Ve\'ahavta lere\'acha kamocha.'],
  ['Emor', 'Emor lists…', ['The festivals of the year', 'The kings of Edom', 'The plagues', 'The tribal princes'], 0, 'Pesach, Shavuot, Rosh Hashanah, Yom Kippur, Sukkot.'],
  ['Bamidbar', 'Bamidbar opens with…', ['A census of Bnei Yisrael', 'A battle', 'The spies', 'A song'], 0, 'Counting the tribes in the wilderness.'],
  ['Shelach', 'How many spies scout the land?', ['Two', 'Ten', 'Twelve', 'Seventy'], 2, 'Twelve — one from each tribe; Yehoshua and Kalev dissent.'],
  ['Korach', 'What blossoms to show Aharon was chosen?', ['A vine', 'Aharon\'s staff (almonds)', 'A fig tree', 'A rose'], 1, 'Aharon\'s staff sprouts almonds.'],
  ['Chukat', 'What is the parah adumah?', ['A red heifer', 'A golden menorah', 'A blue thread', 'A silver trumpet'], 0, 'The red heifer used for purification.'],
  ['Balak', 'Whose donkey speaks in Balak?', ['Bilam\'s', 'Balak\'s', 'Moshe\'s', 'Pinchas\'s'], 0, 'Bilam\'s donkey sees the angel first.'],
  ['Pinchas', 'What do the daughters of Tzelofchad ask for?', ['A blessing', 'Their father\'s inheritance', 'Water', 'A husband'], 1, 'They ask to inherit in the Land — and are upheld.'],
  ['Devarim', 'Devarim is mostly…', ['Moshe\'s farewell speeches', 'Sacrifices', 'Building the Mishkan', 'The Exodus story'], 0, 'Moshe reviews the journey before his death.'],
  ['Vaetchanan', 'Which central prayer is in Vaetchanan?', ['Shema Yisrael', 'Ashrei', 'Alenu', 'Kaddish'], 0, 'Shema and Ve\'ahavta.'],
  ['Ekev', 'Ekev warns against forgetting Hashem when…', ['In exile', 'Prosperous in the Land', 'At war', 'In the desert'], 1, '"When you eat and are satisfied… take care lest you forget."'],
  ['Reeh', 'Reeh opens with a choice between…', ['Blessing and curse', 'Life and death', 'Light and darkness', 'Two mountains only'], 0, '"See, I set before you today blessing and curse."'],
  ['Shoftim', 'Shoftim commands appointing…', ['Judges and officers', 'Priests only', 'Kings immediately', 'Prophets'], 0, '"Judges and officers you shall appoint in all your gates."'],
  ['Ki Tavo', 'Ki Tavo describes bringing…', ['First fruits (bikkurim)', 'The red heifer', 'Manna', 'The census money'], 0, 'Bikkurim, with the declaration of gratitude.'],
  ['Nitzavim', 'Nitzavim says the Torah is…', ['In heaven', 'Very near, in your mouth and heart', 'Across the sea', 'Only for scholars'], 1, '"It is very near to you."'],
  ['Haazinu', 'Haazinu is…', ['A song/poem of Moshe', 'A census', 'A list of journeys', 'A blessing of tribes'], 0, 'Moshe\'s song, taught to all Israel.'],
  ['Vezot Haberachah', 'Vezot Haberachah ends with…', ['The Exodus', 'The death of Moshe', 'Entering the Land', 'The giving of Torah'], 1, 'Moshe dies on Mount Nevo; Yehoshua leads on.'],
].map(([parasha, question, options, answer, note], i) => ({ id: `quiz-${i}`, parasha, question, options, answer, note }));

export function quizScore(answers, questions) {
  let correct = 0;
  (questions || []).forEach((qq, i) => { if (answers && answers[i] === qq.answer) correct++; });
  return { correct, total: (questions || []).length, pct: pctOf(correct, (questions || []).length) };
}

// Aggregate the Category G local data into a year-in-review summary.
export function aggregateReview(data, range = null) {
  const inRange = (item) => {
    if (!range) return true;
    const d = String(item.date || item.due || '');
    return !d || (d >= range.from && d < range.to);
  };
  const list = (k) => (Array.isArray(data?.[k]) ? data[k].filter(inRange) : []);
  const learning = list('learning');
  const donations = list('donations');
  const chumash = list('chumash');
  const mishnah = list('mishnah');
  const cards = data?.flashcards?.progress || {};
  const cardValues = Object.values(cards);
  return {
    learningSessions: learning.length,
    learningMinutes: learning.reduce((s, x) => s + (Number(x.minutes) || 0), 0),
    learningDays: new Set(learning.map((x) => x.date).filter(Boolean)).size,
    mishnahEntries: mishnah.length,
    mishnahPerakim: mishnah.reduce((s, x) => s + Math.min(Number(x.reached) || 0, Number(x.total) || 0), 0),
    chumashDone: new Set(chumash.filter((x) => x.status === 'done').map((x) => x.parasha)).size,
    halachaDays: new Set(list('halacha').map((x) => x.date).filter(Boolean)).size,
    mussarEntries: list('mussar').length,
    contacts: list('directory').length,
    events: list('events').length,
    volunteerShifts: list('volunteers').length,
    donationsCount: donations.length,
    donationsPaid: donations.filter((x) => x.status === 'paid').reduce((s, x) => s + (Number(x.amount) || 0), 0),
    donationsPledged: donations.filter((x) => x.status !== 'paid').reduce((s, x) => s + (Number(x.amount) || 0), 0),
    shiurNotes: list('shiur').length,
    flashcardsSeen: cardValues.filter((c) => (Number(c.seen) || 0) > 0).length,
    flashcardsKnown: cardValues.filter((c) => (Number(c.box) || 1) >= 4).length,
    quizBest: Number(data?.quiz?.best) || 0,
    quizAttempts: Number(data?.quiz?.attempts) || 0,
  };
}

export function loadGData() {
  return {
    learning: store.get(G_KEYS.learning, []), mishnah: store.get(G_KEYS.mishnah, []),
    chumash: store.get(G_KEYS.chumash, []), halacha: store.get(G_KEYS.halacha, []),
    mussar: store.get(G_KEYS.mussar, []), directory: store.get(G_KEYS.directory, []),
    events: store.get(G_KEYS.events, []), volunteers: store.get(G_KEYS.volunteers, []),
    donations: store.get(G_KEYS.donations, []), shiur: store.get(G_KEYS.shiur, []),
    flashcards: store.get(G_KEYS.flashcards, { progress: {}, custom: [] }),
    quiz: store.get(G_KEYS.quiz, { best: 0, attempts: 0, history: [] }),
  };
}

/* ---------------- generic CRUD shell ---------------- */

function fieldHtml(uid, f) {
  const value = typeof f.default === 'function' ? f.default() : (f.default ?? '');
  if (f.type === 'select') return selectIn(uid, f.key, f.label, f.options, value, f.hint || '');
  if (f.type === 'number') return numIn(uid, f.key, f.label, value, f.extra || 'step="any"', f.hint || '');
  if (f.type === 'date') return dateIn(uid, f.key, f.label, value || todayIso(), f.hint || '');
  if (f.type === 'textarea') return areaIn(uid, f.key, f.label, value, f.rows || 3);
  if (f.type === 'checkbox') return `<div class="field">${checkIn(f.key, f.label, Boolean(value))}</div>`;
  return textIn(uid, f.key, f.label, value, f.placeholder ? `placeholder="${esc(f.placeholder)}"` : '', f.hint || '');
}

function mountCrud(root, helpers, cfg) {
  const uid = nextUid('jg');
  let items = store.get(cfg.key, []);
  if (!Array.isArray(items)) items = [];
  let editingId = null;
  const filterField = cfg.fields.find((f) => f.key === cfg.filterKey);
  root.innerHTML = `<p class="muted small">${esc(cfg.intro)}</p>`
    + `<div class="jewish-grid-3">${cfg.fields.map((f) => fieldHtml(uid, f)).join('')}</div>`
    + btnRow(btn('saveItem', cfg.saveLabel || '➕ Save', true) + btn('clearForm', 'Clear form'))
    + '<div class="jewish-grid-2">'
    + textIn(uid, 'search', 'Search saved entries', '', 'placeholder="Type to filter…"')
    + (filterField && filterField.options
      ? selectIn(uid, 'filter', `Filter by ${filterField.label.toLowerCase()}`,
        [['all', 'All']].concat(filterField.options), 'all')
      : '')
    + '</div>'
    + statsBox() + previewBox(cfg.previewLabel || 'Saved entries')
    + outputBox(uid, cfg.outputLabel || 'Export (copy / download)', 8, cfg.filename)
    + copyDownloadRow()
    + areaIn(uid, 'import', 'Restore from JSON backup (paste, then press Restore)', '', 3)
    + btnRow(btn('exportJson', 'Export JSON backup') + btn('restore', 'Restore backup (replaces saved list)'))
    + HALACHIC_NOTICE;
  const save = () => store.set(cfg.key, items);
  const sorted = () => [...items].sort(cfg.sort || ((a, b) => String(b.date || '').localeCompare(String(a.date || ''))));
  function compute() {
    const visible = filterItems(sorted(), val(root, 'search'), val(root, 'filter') || 'all', cfg.filterKey);
    setStats(root, cfg.stats(items));
    const extra = cfg.extraHtml ? cfg.extraHtml(items) : '';
    setPreview(root, extra + (visible.length ? visible.map((item) =>
      `<div class="jewish-timer-card">${cfg.card(item)}`
      + btnRow(btn('editItem', '✏️ Edit', false, `data-id="${esc(item.id)}"`)
        + btn('removeItem', 'Remove', false, `data-id="${esc(item.id)}"`))
      + '</div>').join('')
      : `<p class="muted">${esc(cfg.emptyText || 'Nothing saved yet — add your first entry above.')}</p>`));
    setOutput(root, cfg.output(visible, items));
  }
  function collect() {
    const item = {};
    for (const f of cfg.fields) {
      if (f.type === 'checkbox') item[f.key] = checked(root, f.key);
      else if (f.type === 'number') item[f.key] = Number(val(root, f.key)) || 0;
      else item[f.key] = val(root, f.key).trim();
    }
    return item;
  }
  function clearForm() {
    editingId = null;
    for (const f of cfg.fields) {
      const el = q(root, `[data-field="${f.key}"]`);
      if (!el) continue;
      const d = typeof f.default === 'function' ? f.default() : (f.default ?? '');
      if (f.type === 'checkbox') el.checked = Boolean(d);
      else el.value = f.type === 'date' ? (d || todayIso()) : String(d);
    }
  }
  const update = wireLive(root, helpers, compute, {
    saveItem: () => {
      const item = collect();
      const required = cfg.fields.find((f) => f.required);
      if (required && !String(item[required.key] ?? '').trim()) {
        throw new Error(`Please fill in “${required.label}” first.`);
      }
      if (cfg.validate) cfg.validate(item);
      if (editingId) {
        items = items.map((x) => (x.id === editingId ? { ...x, ...item } : x));
        helpers.setStatus('Entry updated (local only).', 'ok');
      } else {
        items.push({ id: uidOf(cfg.kind), ...item });
        helpers.setStatus('Saved on this device only.', 'ok');
      }
      save(); clearForm(); update();
    },
    clearForm: () => { clearForm(); helpers.setStatus('Form cleared.', 'ok'); update(); },
    editItem: (b) => {
      const item = items.find((x) => x.id === b.dataset.id);
      if (!item) return;
      editingId = item.id;
      for (const f of cfg.fields) {
        const el = q(root, `[data-field="${f.key}"]`);
        if (!el) continue;
        if (f.type === 'checkbox') el.checked = Boolean(item[f.key]);
        else el.value = String(item[f.key] ?? '');
      }
      helpers.setStatus('Editing — change the fields above, then press Save.', 'ok');
      update();
    },
    removeItem: (b) => {
      items = items.filter((x) => x.id !== b.dataset.id);
      if (editingId === b.dataset.id) editingId = null;
      save(); helpers.setStatus('Entry removed.', 'ok'); update();
    },
    exportJson: () => {
      setOutput(root, JSON.stringify({ kind: cfg.kind, exportedAt: new Date().toISOString(), items }, null, 2));
      helpers.setStatus('Backup JSON is in the output box — copy or download it.', 'ok');
    },
    restore: () => {
      const text = val(root, 'import').trim();
      if (!text) throw new Error('Paste a JSON backup first.');
      items = validateListBackup(text, cfg.kind).map((x) => ({ id: x.id || uidOf(cfg.kind), ...x }));
      save(); clearForm(); helpers.setStatus('Backup restored on this device.', 'ok'); update();
    },
  });
  update();
  return { cleanup() {} };
}

const lines = (arr) => arr.filter((x) => x !== null && x !== undefined && x !== '').join('\n');

/* ---------------- 88 Learning Tracker ---------------- */
function mountLearning(root, helpers) {
  return mountCrud(root, helpers, {
    kind: 'learning', key: G_KEYS.learning, filename: 'learning-tracker.txt',
    intro: 'Log learning sessions — topic, minutes and source — and watch your streak grow. Saved only on this device; search, filter, edit, back up and restore below.',
    fields: [
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'subject', label: 'Subject', type: 'select', options: [['Chumash', 'Chumash'], ['Mishnah', 'Mishnah'], ['Gemara', 'Gemara'], ['Halacha', 'Halacha'], ['Mussar', 'Mussar'], ['Tehillim', 'Tehillim'], ['Hebrew', 'Hebrew language'], ['Other', 'Other']] },
      { key: 'topic', label: 'Topic / what you learned', required: true, placeholder: 'e.g. Berachot perek 1' },
      { key: 'minutes', label: 'Minutes', type: 'number', default: 20, extra: 'min="0" max="1440" step="5"' },
      { key: 'source', label: 'Source / chavruta / shiur', placeholder: 'e.g. with Dovid, or a named shiur' },
      { key: 'notes', label: 'One-line takeaway', type: 'textarea', rows: 2 },
    ],
    filterKey: 'subject',
    stats: (items) => {
      const s = streakCalc(items.map((x) => x.date), todayIso());
      const total = items.reduce((sum, x) => sum + (Number(x.minutes) || 0), 0);
      const weekAgo = isoOf(addDays(todayParts(), -6));
      const week = items.filter((x) => x.date >= weekAgo).reduce((sum, x) => sum + (Number(x.minutes) || 0), 0);
      return [['Sessions', String(items.length)], ['Total', `${Math.floor(total / 60)}h ${total % 60}m`],
        ['Last 7 days', `${week} min`], ['Streak', `${s.streak} day${s.streak === 1 ? '' : 's'}${s.learnedToday ? ' ✓ today' : ''}`]];
    },
    card: (x) => `<p><strong>${esc(x.topic)}</strong> — ${esc(x.subject)} · ${esc(x.minutes)} min · ${esc(x.date)}`
      + `${x.source ? `<br><span class="muted small">${esc(x.source)}</span>` : ''}`
      + `${x.notes ? `<br>${esc(x.notes)}` : ''}</p>`,
    output: (visible) => lines(['Learning tracker (local export)',
      ...visible.map((x) => `${x.date} · ${x.subject} · ${x.topic} · ${x.minutes} min${x.source ? ` · ${x.source}` : ''}${x.notes ? ` — ${x.notes}` : ''}`)]),
  });
}

/* ---------------- 89 Mishnah Tracker ---------------- */
function mountMishnah(root, helpers) {
  return mountCrud(root, helpers, {
    kind: 'mishnah', key: G_KEYS.mishnah, filename: 'mishnah-tracker.txt',
    intro: 'Track Mishnah progress by masechet: which perek you have reached, out of how many, and completed cycles. All 63 masechtot are in the list (names only). Saved locally with backup/restore.',
    fields: [
      { key: 'masechet', label: 'Masechet', type: 'select', options: MASECHET_NAMES.map((n) => [n, n]), required: true },
      { key: 'reached', label: 'Perek reached', type: 'number', default: 1, extra: 'min="0" max="100" step="1"' },
      { key: 'total', label: 'Perakim in masechet', type: 'number', default: 9, extra: 'min="1" max="100" step="1"', hint: 'Check your Mishnah for the exact count.' },
      { key: 'cycles', label: 'Completed cycles', type: 'number', default: 0, extra: 'min="0" max="100" step="1"' },
      { key: 'date', label: 'Last learned', type: 'date' },
      { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
    ],
    sort: (a, b) => String(a.masechet).localeCompare(String(b.masechet)),
    validate: (item) => {
      if (item.reached > item.total) throw new Error('Perek reached cannot be more than the total perakim.');
    },
    stats: (items) => {
      const done = items.reduce((s, x) => s + Math.min(Number(x.reached) || 0, Number(x.total) || 0), 0);
      const total = items.reduce((s, x) => s + (Number(x.total) || 0), 0);
      return [['Masechtot tracked', `${items.length} / 63`], ['Perakim', `${done} / ${total || 0}`],
        ['Progress', `${pctOf(done, total)}%`],
        ['Cycles completed', String(items.reduce((s, x) => s + (Number(x.cycles) || 0), 0))]];
    },
    extraHtml: (items) => {
      const done = items.reduce((s, x) => s + Math.min(Number(x.reached) || 0, Number(x.total) || 0), 0);
      const total = items.reduce((s, x) => s + (Number(x.total) || 0), 0);
      return total ? progressHtml(done / total, 'of tracked perakim') : '';
    },
    card: (x) => `<p><strong>${esc(x.masechet)}</strong> — perek ${esc(x.reached)} of ${esc(x.total)} (${pctOf(x.reached, x.total)}%)`
      + `${Number(x.cycles) ? ` · ${esc(x.cycles)} cycle(s) done` : ''}${x.date ? ` · last ${esc(x.date)}` : ''}`
      + `${x.notes ? `<br>${esc(x.notes)}` : ''}</p>` + progressHtml((Number(x.reached) || 0) / Math.max(1, Number(x.total) || 1)),
    output: (visible) => lines(['Mishnah tracker (local export)',
      ...visible.map((x) => `${x.masechet}: perek ${x.reached}/${x.total} (${pctOf(x.reached, x.total)}%)${Number(x.cycles) ? `, ${x.cycles} cycle(s)` : ''}`)]),
  });
}

/* ---------------- 90 Chumash Tracker ---------------- */
function mountChumash(root, helpers) {
  return mountCrud(root, helpers, {
    kind: 'chumash', key: G_KEYS.chumash, filename: 'chumash-tracker.txt',
    intro: 'Track Chumash and Rashi progress parasha by parasha (all 54 listed). Mark status, whether you did Rashi, and the date. Saved locally with backup/restore.',
    fields: [
      { key: 'parasha', label: 'Parasha', type: 'select', options: PARASHA_NAMES.map((n) => [n, `${n} (${bookOfParasha(n)})`]), required: true },
      { key: 'status', label: 'Status', type: 'select', options: [['not-started', 'Not started'], ['in-progress', 'In progress'], ['done', 'Done ✓']] },
      { key: 'rashi', label: 'With Rashi', type: 'checkbox' },
      { key: 'date', label: 'Date completed / updated', type: 'date' },
      { key: 'notes', label: 'Notes / a question to ask', type: 'textarea', rows: 2 },
    ],
    filterKey: 'status',
    sort: (a, b) => PARASHA_NAMES.indexOf(a.parasha) - PARASHA_NAMES.indexOf(b.parasha),
    stats: (items) => {
      const done = new Set(items.filter((x) => x.status === 'done').map((x) => x.parasha)).size;
      const rashi = new Set(items.filter((x) => x.rashi).map((x) => x.parasha)).size;
      return [['Parashiyot done', `${done} / 54`], ['Progress', `${pctOf(done, 54)}%`],
        ['With Rashi', String(rashi)], ['In progress', String(items.filter((x) => x.status === 'in-progress').length)]];
    },
    extraHtml: (items) => progressHtml(
      new Set(items.filter((x) => x.status === 'done').map((x) => x.parasha)).size / 54, 'of the Chumash'),
    card: (x) => `<p><strong>${esc(x.parasha)}</strong> (${esc(bookOfParasha(x.parasha))}) — ${esc(x.status)}`
      + `${x.rashi ? ' · with Rashi ✓' : ''}${x.date ? ` · ${esc(x.date)}` : ''}`
      + `${x.notes ? `<br>${esc(x.notes)}` : ''}</p>`,
    output: (visible, items) => lines(['Chumash tracker (local export)',
      `Done: ${new Set(items.filter((x) => x.status === 'done').map((x) => x.parasha)).size}/54`,
      ...visible.map((x) => `${x.parasha} (${bookOfParasha(x.parasha)}): ${x.status}${x.rashi ? ', with Rashi' : ''}${x.date ? `, ${x.date}` : ''}`)]),
  });
}

/* ---------------- 91 Halacha Daily ---------------- */
function mountHalachaDaily(root, helpers) {
  const uid = nextUid('jg');
  let learned = store.get(G_KEYS.halacha, []);
  if (!Array.isArray(learned)) learned = [];
  root.innerHTML = '<p class="muted small">One original halacha learning topic a day: a subject to learn and a question to take to a source or your rabbi. '
    + 'This is a learning prompt, <strong>not a psak</strong> — for practice, consult your rabbi. No text is copied from any sefer.</p>'
    + '<div class="jewish-grid-2">'
    + dateIn(uid, 'date', 'Date', todayIso())
    + selectIn(uid, 'category', 'Browse category', [['all', 'All categories']]
      .concat([...new Set(HALACHA_TOPICS.map((t) => t[0]))].map((c) => [c, c])), 'all')
    + '</div>'
    + areaIn(uid, 'note', 'Your note after learning (optional)', '', 2)
    + btnRow(btn('markLearned', '✓ Mark learned today', true) + btn('today', 'Back to today'))
    + statsBox() + previewBox('Today\'s topic & your learning log')
    + outputBox(uid, 'Halacha daily (copy / download)', 8, 'halacha-daily.txt')
    + copyDownloadRow()
    + areaIn(uid, 'import', 'Restore from JSON backup (paste, then press Restore)', '', 3)
    + btnRow(btn('exportJson', 'Export JSON backup') + btn('restore', 'Restore backup (replaces log)'))
    + HALACHIC_NOTICE;
  const save = () => store.set(G_KEYS.halacha, learned);
  function compute() {
    const date = val(root, 'date') || todayIso();
    const topic = halachaTopicForDate(date);
    const s = streakCalc(learned.map((x) => x.date), todayIso());
    const doneToday = learned.some((x) => x.date === date);
    setStats(root, [['Date', date], ['Category', topic.category],
      ['Days learned', String(s.activeDays)], ['Streak', `${s.streak} day(s)`]]);
    const cat = val(root, 'category') || 'all';
    const browse = HALACHA_TOPICS.filter((t) => cat === 'all' || t[0] === cat);
    setPreview(root, `<div class="jewish-timer-card"><p class="muted small">${esc(topic.category)} · topic ${topic.index + 1} of ${HALACHA_TOPICS.length}</p>`
      + `<h3 class="jewish-subhead">${esc(topic.topic)}</h3><p>${esc(topic.prompt)}</p>`
      + `<p class="muted small">${doneToday ? '✓ Marked learned for this date.' : 'Learn it with a source or ask your rabbi, then mark it learned.'}</p></div>`
      + '<h3 class="jewish-subhead">All topics' + (cat === 'all' ? '' : ` — ${esc(cat)}`) + '</h3>'
      + `<ul class="jewish-list">${browse.map((t) => `<li><strong>${esc(t[1])}</strong> <span class="muted small">(${esc(t[0])})</span></li>`).join('')}</ul>`
      + (learned.length ? '<h3 class="jewish-subhead">Your log</h3><ul class="jewish-list">'
        + [...learned].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 14)
          .map((x) => `<li>${esc(x.date)} — ${esc(x.topic)}${x.note ? `: ${esc(x.note)}` : ''}</li>`).join('') + '</ul>' : ''));
    setOutput(root, lines([`Halacha Daily — ${date}`, `Topic: ${topic.topic} (${topic.category})`,
      `Question to learn: ${topic.prompt}`,
      'Learning prompt only, not a psak — consult your rabbi for practice.',
      '', `Days learned: ${s.activeDays} · streak: ${s.streak}`,
      ...[...learned].sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .map((x) => `${x.date} — ${x.topic}${x.note ? `: ${x.note}` : ''}`)]));
  }
  const update = wireLive(root, helpers, compute, {
    markLearned: () => {
      const date = val(root, 'date') || todayIso();
      const topic = halachaTopicForDate(date);
      learned = learned.filter((x) => x.date !== date);
      learned.push({ id: uidOf('halacha'), date, topic: topic.topic, category: topic.category, note: val(root, 'note').trim() });
      save(); helpers.setStatus('Marked learned. Yasher koach!', 'ok'); update();
    },
    today: () => { q(root, '[data-field="date"]').value = todayIso(); update(); },
    exportJson: () => {
      setOutput(root, JSON.stringify({ kind: 'halacha', exportedAt: new Date().toISOString(), items: learned }, null, 2));
      helpers.setStatus('Backup JSON is in the output box — copy or download it.', 'ok');
    },
    restore: () => {
      const text = val(root, 'import').trim();
      if (!text) throw new Error('Paste a JSON backup first.');
      learned = validateListBackup(text, 'halacha');
      save(); helpers.setStatus('Backup restored on this device.', 'ok'); update();
    },
  });
  update();
  return { cleanup() {} };
}

/* ---------------- 92 Mussar Journal ---------------- */
function mountMussar(root, helpers) {
  return mountCrud(root, helpers, {
    kind: 'mussar', key: G_KEYS.mussar, filename: 'mussar-journal.txt',
    intro: 'A private mussar journal: pick a middah, write honestly, note one gratitude and tomorrow\'s focus. Stored only on this device — export or back up whenever you like.',
    fields: [
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'middah', label: 'Middah (trait)', type: 'select', options: MIDDOT.map((m) => [m, m]) },
      { key: 'entry', label: 'Journal entry', type: 'textarea', rows: 4, required: true },
      { key: 'gratitude', label: 'One gratitude today', placeholder: 'e.g. a kind word from a friend' },
      { key: 'focus', label: 'Tomorrow\'s focus', placeholder: 'One small, concrete step' },
    ],
    filterKey: 'middah',
    stats: (items) => {
      const s = streakCalc(items.map((x) => x.date), todayIso());
      return [['Entries', String(items.length)], ['Days journalled', String(s.activeDays)],
        ['Streak', `${s.streak} day(s)`],
        ['Top middah', items.length ? [...items.reduce((m, x) => m.set(x.middah, (m.get(x.middah) || 0) + 1), new Map())]
          .sort((a, b) => b[1] - a[1])[0][0] : '—']];
    },
    card: (x) => `<p><strong>${esc(x.date)}</strong> — ${esc(x.middah)}</p><p>${esc(x.entry)}</p>`
      + `${x.gratitude ? `<p class="muted small">Gratitude: ${esc(x.gratitude)}</p>` : ''}`
      + `${x.focus ? `<p class="muted small">Tomorrow: ${esc(x.focus)}</p>` : ''}`,
    output: (visible) => lines(['Mussar journal (private, local export)',
      ...visible.flatMap((x) => [`${x.date} — ${x.middah}`, x.entry,
        x.gratitude ? `Gratitude: ${x.gratitude}` : '', x.focus ? `Tomorrow: ${x.focus}` : '', ''])]),
  });
}

/* ---------------- 93 Community Directory (local) ---------------- */
function mountDirectory(root, helpers) {
  return mountCrud(root, helpers, {
    kind: 'directory', key: G_KEYS.directory, filename: 'community-directory.txt',
    intro: 'Your own community contacts — shul, chevra kadisha, gemachs, chavrutot, neighbours — kept only on this device. Nothing is uploaded or shared; export is plain text/vCard-style for your own use.',
    fields: [
      { key: 'name', label: 'Name', required: true, placeholder: 'e.g. Shul office' },
      { key: 'role', label: 'Role / category', type: 'select', options: [['Shul', 'Shul'], ['Rabbi', 'Rabbi'], ['Gemach', 'Gemach'], ['Chesed', 'Chesed'], ['Chavruta', 'Chavruta'], ['Neighbour', 'Neighbour'], ['Family', 'Family'], ['Other', 'Other']] },
      { key: 'phone', label: 'Phone', placeholder: 'e.g. 020 7946 0000' },
      { key: 'email', label: 'Email', placeholder: 'name@example.org' },
      { key: 'area', label: 'Address / area', placeholder: 'Street or neighbourhood' },
      { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
    ],
    filterKey: 'role',
    sort: (a, b) => String(a.name).localeCompare(String(b.name)),
    stats: (items) => [['Contacts', String(items.length)],
      ['Categories', String(new Set(items.map((x) => x.role)).size)],
      ['With phone', String(items.filter((x) => x.phone).length)],
      ['With email', String(items.filter((x) => x.email).length)]],
    card: (x) => `<p><strong>${esc(x.name)}</strong> — ${esc(x.role)}`
      + `${x.phone ? `<br>📞 ${esc(x.phone)}` : ''}${x.email ? `<br>✉️ ${esc(x.email)}` : ''}`
      + `${x.area ? `<br>📍 ${esc(x.area)}` : ''}${x.notes ? `<br><span class="muted small">${esc(x.notes)}</span>` : ''}</p>`,
    output: (visible) => lines(['Community directory (local export)',
      ...visible.flatMap((x) => ['BEGIN:VCARD', 'VERSION:3.0', `FN:${x.name}`, `ORG:${x.role}`,
        x.phone ? `TEL:${x.phone}` : '', x.email ? `EMAIL:${x.email}` : '',
        x.area ? `ADR:;;${x.area};;;;` : '', x.notes ? `NOTE:${String(x.notes).replace(/\n/g, ' ')}` : '',
        'END:VCARD', ''])]),
  });
}

/* ---------------- 94 Event Planner ---------------- */
function mountEvents(root, helpers) {
  return mountCrud(root, helpers, {
    kind: 'events', key: G_KEYS.events, filename: 'event-planner.txt',
    intro: 'Plan community events — shiurim, melaveh malkahs, fundraisers, simchas — with venue, expected numbers, budget, status and a task list. Saved locally; countdowns included.',
    fields: [
      { key: 'title', label: 'Event title', required: true, placeholder: 'e.g. Community melaveh malkah' },
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'time', label: 'Time', placeholder: 'e.g. 20:00' },
      { key: 'venue', label: 'Venue', placeholder: 'Hall / shul / home' },
      { key: 'expected', label: 'Expected people', type: 'number', default: 30, extra: 'min="0" max="10000" step="1"' },
      { key: 'budget', label: 'Budget (£)', type: 'number', default: 200, extra: 'min="0" step="10"' },
      { key: 'status', label: 'Status', type: 'select', options: [['idea', 'Idea'], ['planning', 'Planning'], ['booked', 'Booked'], ['done', 'Done ✓']] },
      { key: 'tasks', label: 'Tasks (one per line)', type: 'textarea', rows: 3, default: 'Book venue\nArrange speaker\nPublicise\nRefreshments' },
    ],
    filterKey: 'status',
    sort: (a, b) => String(a.date).localeCompare(String(b.date)),
    stats: (items) => {
      const upcoming = items.filter((x) => x.date >= todayIso() && x.status !== 'done');
      const next = upcoming[0];
      return [['Events', String(items.length)], ['Upcoming', String(upcoming.length)],
        ['Next', next ? `${next.title} (${next.date})` : '—'],
        ['Budget (upcoming)', money(upcoming.reduce((s, x) => s + (Number(x.budget) || 0), 0))]];
    },
    card: (x) => {
      const days = Math.round((Date.parse(x.date) - Date.parse(todayIso())) / 86400000);
      const when = Number.isFinite(days) ? (days > 0 ? `${days} day(s) to go` : days === 0 ? 'Today!' : `${Math.abs(days)} day(s) ago`) : '';
      const tasks = String(x.tasks || '').split('\n').filter(Boolean);
      return `<p><strong>${esc(x.title)}</strong> — ${esc(x.date)}${x.time ? ` ${esc(x.time)}` : ''} (${esc(when)}) · ${esc(x.status)}`
        + `${x.venue ? `<br>📍 ${esc(x.venue)}` : ''} · ${esc(x.expected)} people · budget ${money(x.budget)}</p>`
        + (tasks.length ? `<ul class="jewish-list">${tasks.map((t) => `<li>☐ ${esc(t)}</li>`).join('')}</ul>` : '');
    },
    output: (visible) => lines(['Event planner (local export)',
      ...visible.flatMap((x) => [`${x.title} — ${x.date}${x.time ? ` ${x.time}` : ''} (${x.status})`,
        `Venue: ${x.venue || '—'} · expected ${x.expected} · budget ${money(x.budget)}`,
        ...String(x.tasks || '').split('\n').filter(Boolean).map((t) => `☐ ${t}`), ''])]),
  });
}

/* ---------------- 95 Volunteer Rota ---------------- */
function mountVolunteers(root, helpers) {
  return mountCrud(root, helpers, {
    kind: 'volunteers', key: G_KEYS.volunteers, filename: 'volunteer-rota.txt',
    intro: 'Volunteer duty rota — kiddush, security, visiting, lifts, setup — with confirmed flags and a fairness count per volunteer. Local only, with backup/restore.',
    fields: [
      { key: 'role', label: 'Duty / role', required: true, placeholder: 'e.g. Kiddush setup' },
      { key: 'volunteer', label: 'Volunteer', required: true, placeholder: 'Name' },
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'shift', label: 'Shift / time', placeholder: 'e.g. 09:00-11:00' },
      { key: 'confirmed', label: 'Confirmed', type: 'checkbox' },
      { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
    ],
    sort: (a, b) => String(a.date).localeCompare(String(b.date)),
    stats: (items) => {
      const upcoming = items.filter((x) => x.date >= todayIso());
      const counts = items.reduce((m, x) => m.set(x.volunteer, (m.get(x.volunteer) || 0) + 1), new Map());
      const busiest = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      return [['Shifts', String(items.length)], ['Upcoming', String(upcoming.length)],
        ['Unconfirmed upcoming', String(upcoming.filter((x) => !x.confirmed).length)],
        ['Most shifts', busiest ? `${busiest[0]} (${busiest[1]})` : '—']];
    },
    extraHtml: (items) => {
      const counts = items.reduce((m, x) => m.set(x.volunteer, (m.get(x.volunteer) || 0) + 1), new Map());
      if (!counts.size) return '';
      return '<h3 class="jewish-subhead">Fairness count</h3><ul class="jewish-list">'
        + [...counts.entries()].sort((a, b) => b[1] - a[1])
          .map(([name, n]) => `<li>${esc(name)}: ${n} shift(s)</li>`).join('') + '</ul>';
    },
    card: (x) => `<p><strong>${esc(x.role)}</strong> — ${esc(x.volunteer)} · ${esc(x.date)}${x.shift ? ` · ${esc(x.shift)}` : ''}`
      + ` · ${x.confirmed ? '✓ confirmed' : '⏳ unconfirmed'}${x.notes ? `<br><span class="muted small">${esc(x.notes)}</span>` : ''}</p>`,
    output: (visible) => lines(['Volunteer rota (local export)',
      ...visible.map((x) => `${x.date}${x.shift ? ` ${x.shift}` : ''} · ${x.role} · ${x.volunteer} · ${x.confirmed ? 'confirmed' : 'UNCONFIRMED'}${x.notes ? ` — ${x.notes}` : ''}`)]),
  });
}

/* ---------------- 96 Donation Tracker ---------------- */
function mountDonations(root, helpers) {
  return mountCrud(root, helpers, {
    kind: 'donations', key: G_KEYS.donations, filename: 'donation-tracker.txt',
    intro: 'Track donations and pledges locally — charity, amount, paid or pledged, recurring or one-off. Totals for paid vs outstanding. Nothing leaves this device.',
    fields: [
      { key: 'charity', label: 'Charity / cause', required: true, placeholder: 'e.g. Local gemach' },
      { key: 'amount', label: 'Amount (£)', type: 'number', default: 18, extra: 'min="0" step="0.01"' },
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'status', label: 'Status', type: 'select', options: [['pledged', 'Pledged'], ['paid', 'Paid ✓']] },
      { key: 'recurring', label: 'Recurring', type: 'select', options: [['one-off', 'One-off'], ['monthly', 'Monthly'], ['weekly', 'Weekly'], ['yearly', 'Yearly']] },
      { key: 'method', label: 'Method', placeholder: 'e.g. bank transfer, cash, card' },
      { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
    ],
    filterKey: 'status',
    stats: (items) => {
      const paid = items.filter((x) => x.status === 'paid').reduce((s, x) => s + (Number(x.amount) || 0), 0);
      const pledged = items.filter((x) => x.status !== 'paid').reduce((s, x) => s + (Number(x.amount) || 0), 0);
      return [['Donations', String(items.length)], ['Paid', money(paid)],
        ['Outstanding pledges', money(pledged)],
        ['Recurring', String(items.filter((x) => x.recurring && x.recurring !== 'one-off').length)]];
    },
    card: (x) => `<p><strong>${esc(x.charity)}</strong> — ${money(x.amount)} · ${esc(x.status)} · ${esc(x.date)}`
      + `${x.recurring && x.recurring !== 'one-off' ? ` · ${esc(x.recurring)}` : ''}${x.method ? ` · ${esc(x.method)}` : ''}`
      + `${x.notes ? `<br><span class="muted small">${esc(x.notes)}</span>` : ''}</p>`,
    output: (visible, items) => lines(['Donation tracker (local export)',
      `Paid total: ${money(items.filter((x) => x.status === 'paid').reduce((s, x) => s + (Number(x.amount) || 0), 0))}`,
      `Outstanding pledges: ${money(items.filter((x) => x.status !== 'paid').reduce((s, x) => s + (Number(x.amount) || 0), 0))}`,
      ...visible.map((x) => `${x.date} · ${x.charity} · ${money(x.amount)} · ${x.status}${x.recurring !== 'one-off' ? ` · ${x.recurring}` : ''}`)]),
  });
}

/* ---------------- 97 Shiur Notes ---------------- */
function mountShiurNotes(root, helpers) {
  return mountCrud(root, helpers, {
    kind: 'shiur', key: G_KEYS.shiur, filename: 'shiur-notes.txt',
    intro: 'Shiur notes with date, speaker, topic and sources, plus the one takeaway you want to keep. Searchable, editable, backed up locally.',
    fields: [
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'topic', label: 'Topic', required: true, placeholder: 'e.g. Hilchot Shabbat — muktzeh' },
      { key: 'speaker', label: 'Speaker / maggid shiur', placeholder: 'Name' },
      { key: 'source', label: 'Sources (mekorot)', placeholder: 'e.g. Shulchan Aruch OC 308' },
      { key: 'notes', label: 'Notes', type: 'textarea', rows: 5 },
      { key: 'takeaway', label: 'One takeaway', placeholder: 'The line you want to remember' },
    ],
    stats: (items) => [['Shiurim noted', String(items.length)],
      ['Speakers', String(new Set(items.map((x) => x.speaker).filter(Boolean)).size)],
      ['Latest', items.length ? [...items].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0].date : '—'],
      ['With takeaway', String(items.filter((x) => x.takeaway).length)]],
    card: (x) => `<p><strong>${esc(x.topic)}</strong> — ${esc(x.date)}${x.speaker ? ` · ${esc(x.speaker)}` : ''}`
      + `${x.source ? `<br><span class="muted small">Sources: ${esc(x.source)}</span>` : ''}</p>`
      + `${x.notes ? `<p>${esc(x.notes)}</p>` : ''}`
      + `${x.takeaway ? `<p>💡 ${esc(x.takeaway)}</p>` : ''}`,
    output: (visible) => lines(['Shiur notes (local export)',
      ...visible.flatMap((x) => [`${x.date} — ${x.topic}${x.speaker ? ` (${x.speaker})` : ''}`,
        x.source ? `Sources: ${x.source}` : '', x.notes || '',
        x.takeaway ? `Takeaway: ${x.takeaway}` : '', ''])]),
  });
}

/* ---------------- 98 Hebrew Vocabulary Flashcards ---------------- */
function mountFlashcards(root, helpers) {
  const uid = nextUid('jg');
  let state = store.get(G_KEYS.flashcards, { progress: {}, custom: [] });
  if (!state || typeof state !== 'object') state = { progress: {}, custom: [] };
  state.progress = state.progress || {}; state.custom = Array.isArray(state.custom) ? state.custom : [];
  let flipped = false;
  let currentId = null;
  root.innerHTML = '<p class="muted small">Original basic Hebrew vocabulary deck with simple spaced repetition (boxes 1-5; '
    + 'known cards come back after 1, 3, 7 then 14 days). Add your own cards too. Progress is local only.</p>'
    + '<div class="jewish-grid-2">'
    + selectIn(uid, 'category', 'Category', [['all', 'All categories']], 'all')
    + selectIn(uid, 'mode', 'Queue', [['due', 'Due today first'], ['all', 'All cards'], ['new', 'New cards only']], 'due')
    + '</div>'
    + statsBox() + previewBox('Flashcard')
    + btnRow(btn('flip', '🔄 Flip card', true) + btn('knew', '✓ I knew it') + btn('didnt', '✗ Not yet') + btn('next', 'Next card →'))
    + '<h3 class="jewish-subhead">Add your own card</h3><div class="jewish-grid-3">'
    + textIn(uid, 'newHe', 'Hebrew', '', 'placeholder="e.g. סליחה"')
    + textIn(uid, 'newTranslit', 'Transliteration', '', 'placeholder="e.g. slicha"')
    + textIn(uid, 'newEn', 'English', '', 'placeholder="e.g. excuse me / sorry"')
    + '</div>'
    + btnRow(btn('addCard', '➕ Add card'))
    + outputBox(uid, 'Vocabulary progress (copy / download)', 8, 'hebrew-flashcards.txt')
    + copyDownloadRow()
    + areaIn(uid, 'import', 'Restore from JSON backup (paste, then press Restore)', '', 3)
    + btnRow(btn('exportJson', 'Export JSON backup') + btn('restore', 'Restore backup (replaces progress)'))
    + HALACHIC_NOTICE;
  const save = () => store.set(G_KEYS.flashcards, state);
  const deck = () => VOCAB_DECK.concat(state.custom);
  function queue() {
    const cat = val(root, 'category') || 'all';
    const mode = val(root, 'mode') || 'due';
    const today = todayIso();
    let cards = deck().filter((c) => cat === 'all' || c.category === cat);
    if (mode === 'due') {
      const due = cards.filter((c) => !state.progress[c.id] || (state.progress[c.id].due || '') <= today);
      if (due.length) cards = due;
    } else if (mode === 'new') {
      const fresh = cards.filter((c) => !state.progress[c.id]);
      if (fresh.length) cards = fresh;
    }
    return cards.sort((a, b) => String(state.progress[a.id]?.due || '').localeCompare(String(state.progress[b.id]?.due || '')));
  }
  function current() {
    const cards = queue();
    if (!cards.length) return null;
    return cards.find((c) => c.id === currentId) || cards[0];
  }
  function compute() {
    const catSel = q(root, '[data-field="category"]');
    const cats = [...new Set(deck().map((c) => c.category))];
    if (catSel && catSel.options.length !== cats.length + 1) {
      const keep = catSel.value;
      catSel.innerHTML = [['all', 'All categories']].concat(cats.map((c) => [c, c]))
        .map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
      catSel.value = cats.includes(keep) ? keep : 'all';
    }
    const card = current();
    currentId = card ? card.id : null;
    const prog = Object.values(state.progress);
    const today = todayIso();
    const dueCount = deck().filter((c) => !state.progress[c.id] || (state.progress[c.id].due || '') <= today).length;
    setStats(root, [['Deck', `${deck().length} cards`], ['Due today', String(dueCount)],
      ['Seen', String(prog.filter((p) => p.seen > 0).length)],
      ['Known (box 4-5)', String(prog.filter((p) => p.box >= 4).length)]]);
    if (!card) {
      setPreview(root, '<p class="muted">No cards in this queue — change the category or queue above.</p>');
      setOutput(root, 'No flashcards in the current queue.');
      return;
    }
    const p = state.progress[card.id];
    setPreview(root, `<div class="jewish-flashcard"><p class="muted small">${esc(card.category)} · box ${p ? p.box : 1} of 5`
      + `${p ? ` · seen ${p.seen}× · due ${esc(p.due)}` : ' · new card'}</p>`
      + `<p class="jewish-flash-he" dir="rtl" lang="he">${esc(card.he)}</p>`
      + (flipped
        ? `<p class="jewish-flash-en"><strong>${esc(card.en)}</strong><br><span class="muted">${esc(card.translit)}</span></p>`
        : '<p class="muted">Say the meaning, then press Flip card.</p>')
      + '</div>' + progressHtml(prog.filter((x) => x.box >= 4).length / Math.max(1, deck().length), 'of deck known (box 4-5)'));
    setOutput(root, lines([`Hebrew vocabulary flashcards — ${deck().length} cards, ${dueCount} due today`,
      ...deck().map((c) => {
        const cp = state.progress[c.id];
        return `${c.he} (${c.translit}) — ${c.en} [${c.category}]${cp ? ` · box ${cp.box}, due ${cp.due}, seen ${cp.seen}×` : ' · new'}`;
      })]));
  }
  function grade(knew) {
    const card = current();
    if (!card) throw new Error('No card to grade.');
    state.progress[card.id] = srsNext(state.progress[card.id], knew, todayIso());
    save(); flipped = false;
    const cards = queue();
    const idx = cards.findIndex((c) => c.id === card.id);
    currentId = (cards[idx + 1] || cards[0] || {}).id || null;
    helpers.setStatus(knew ? `Known ✓ — back in box ${state.progress[card.id].box}.` : 'Back to box 1 — you will see it again soon.', 'ok');
    update();
  }
  const update = wireLive(root, helpers, compute, {
    flip: () => { flipped = !flipped; update(); },
    knew: () => grade(true),
    didnt: () => grade(false),
    next: () => {
      const cards = queue();
      const idx = cards.findIndex((c) => c.id === currentId);
      currentId = (cards[idx + 1] || cards[0] || {}).id || null;
      flipped = false; update();
    },
    addCard: () => {
      const he = val(root, 'newHe').trim(); const en = val(root, 'newEn').trim();
      if (!he || !en) throw new Error('A card needs Hebrew and English.');
      state.custom.push({ id: uidOf('card'), he, translit: val(root, 'newTranslit').trim(), en, category: 'My cards' });
      save(); helpers.setStatus('Card added to your deck (local only).', 'ok'); update();
    },
    exportJson: () => {
      setOutput(root, JSON.stringify({ kind: 'flashcards', exportedAt: new Date().toISOString(), items: [state] }, null, 2));
      helpers.setStatus('Backup JSON is in the output box — copy or download it.', 'ok');
    },
    restore: () => {
      const text = val(root, 'import').trim();
      if (!text) throw new Error('Paste a JSON backup first.');
      const data = JSON.parse(text);
      const restored = Array.isArray(data.items) ? data.items[0] : data;
      if (!restored || typeof restored !== 'object' || !restored.progress) {
        throw new Error('That backup does not look like flashcard progress.');
      }
      state = { progress: restored.progress || {}, custom: Array.isArray(restored.custom) ? restored.custom : [] };
      save(); helpers.setStatus('Backup restored on this device.', 'ok'); update();
    },
  });
  update();
  return { cleanup() {} };
}

/* ---------------- 99 Parasha Quiz ---------------- */
function mountQuiz(root, helpers) {
  const uid = nextUid('jg');
  let record = store.get(G_KEYS.quiz, { best: 0, attempts: 0, history: [] });
  if (!record || typeof record !== 'object') record = { best: 0, attempts: 0, history: [] };
  let questions = [];
  let answers = [];
  let index = 0;
  let finished = false;
  root.innerHTML = '<p class="muted small">Original parasha questions written for this site — pick a sefer or play the whole bank, '
    + 'ten questions at a time. English quotes here are paraphrases for learning — read the Hebrew text itself in a chumash. Best score and attempts are kept locally.</p>'
    + '<div class="jewish-grid-2">'
    + selectIn(uid, 'book', 'Sefer / parasha', [['all', 'All parashiyot']]
      .concat(PARASHIYOT_BY_BOOK.map(([book]) => [book, `Sefer ${book}`])), 'all')
    + numIn(uid, 'count', 'Questions per round', 10, 'min="1" max="20" step="1"')
    + '</div>'
    + btnRow(btn('start', '▶ Start round', true) + btn('shuffle', '🔀 Shuffle & start'))
    + statsBox() + previewBox('Quiz')
    + outputBox(uid, 'Quiz result (copy / download)', 8, 'parasha-quiz.txt')
    + copyDownloadRow()
    + HALACHIC_NOTICE;
  function bank() {
    const book = val(root, 'book') || 'all';
    if (book === 'all') return QUIZ_BANK;
    const names = (PARASHIYOT_BY_BOOK.find(([b]) => b === book) || [[], []])[1];
    const subset = QUIZ_BANK.filter((qq) => names.includes(qq.parasha));
    return subset.length ? subset : QUIZ_BANK;
  }
  function start(shuffle) {
    const pool = [...bank()];
    if (shuffle) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    } else {
      // Deterministic daily rotation so the round is stable for the day.
      const day = Math.floor(Date.parse(`${todayIso()}T00:00:00Z`) / 86400000);
      const offset = ((day % pool.length) + pool.length) % pool.length;
      pool.push(...pool.splice(0, offset));
    }
    const count = clamp(Number(val(root, 'count')) || 10, 1, 20);
    questions = pool.slice(0, Math.min(count, pool.length));
    answers = []; index = 0; finished = false;
    helpers.setStatus(`Round started: ${questions.length} questions.`, 'ok');
    update();
  }
  function compute() {
    const score = quizScore(answers, questions);
    setStats(root, [['Question', questions.length ? `${Math.min(index + 1, questions.length)} / ${questions.length}` : '—'],
      ['Score so far', questions.length ? `${score.correct}` : '—'],
      ['Best round', `${record.best || 0}%`], ['Rounds played', String(record.attempts || 0)]]);
    if (!questions.length) {
      setPreview(root, `<p>Question bank: ${QUIZ_BANK.length} original questions across ${new Set(QUIZ_BANK.map((x) => x.parasha)).size} parashiyot. Press Start round.</p>`);
      setOutput(root, `Parasha Quiz — ${QUIZ_BANK.length} questions in the bank. Best: ${record.best || 0}% over ${record.attempts || 0} round(s).`);
      return;
    }
    if (finished) {
      setPreview(root, `<p class="jewish-countdown">🏆 ${score.correct} / ${score.total} (${score.pct}%)</p>`
        + '<ul class="jewish-list">' + questions.map((qq, i) =>
          `<li>${answers[i] === qq.answer ? '✓' : '✗'} <strong>${esc(qq.parasha)}:</strong> ${esc(qq.question)}`
          + `<br><span class="muted small">Answer: ${esc(qq.options[qq.answer])} — ${esc(qq.note)}</span></li>`).join('') + '</ul>');
      setOutput(root, lines([`Parasha Quiz result: ${score.correct}/${score.total} (${score.pct}%)`,
        ...questions.map((qq, i) => `${answers[i] === qq.answer ? '✓' : '✗'} ${qq.parasha}: ${qq.question} Answer: ${qq.options[qq.answer]}. ${qq.note}`)]));
      return;
    }
    const qq = questions[index];
    setPreview(root, `<p class="muted small">Parasha ${esc(qq.parasha)} · question ${index + 1} of ${questions.length}</p>`
      + `<h3 class="jewish-subhead">${esc(qq.question)}</h3>`
      + '<div class="jewish-quiz-options">'
      + qq.options.map((opt, i) => btn('answer', `${'ABCD'[i]}. ${opt}`, false, `data-idx="${i}"`)).join('')
      + '</div>');
    setOutput(root, `Parasha Quiz in progress: question ${index + 1}/${questions.length}, score so far ${score.correct}.`);
  }
  const update = wireLive(root, helpers, compute, {
    start: () => start(false),
    shuffle: () => start(true),
    answer: (b) => {
      if (finished || !questions.length) return;
      answers[index] = Number(b.dataset.idx);
      const qq = questions[index];
      helpers.setStatus(answers[index] === qq.answer ? '✓ Correct!' : `✗ Not quite — ${qq.options[qq.answer]}. ${qq.note}`,
        answers[index] === qq.answer ? 'ok' : 'error');
      index++;
      if (index >= questions.length) {
        finished = true;
        const score = quizScore(answers, questions);
        record.attempts = (record.attempts || 0) + 1;
        record.best = Math.max(record.best || 0, score.pct);
        record.history = (record.history || []).concat([{ date: todayIso(), correct: score.correct, total: score.total, pct: score.pct }]).slice(-30);
        store.set(G_KEYS.quiz, record);
      }
      update();
    },
  });
  update();
  return { cleanup() {} };
}

/* ---------------- 100 Jewish Year in Review ---------------- */
function mountYearReview(root, helpers) {
  const uid = nextUid('jg');
  let engine = null;
  let hebrewYear = null;
  root.innerHTML = '<p class="muted small">Your Jewish year at a glance, aggregated only from data saved on this device '
    + '(Category G trackers: learning, Mishnah, Chumash, halacha days, mussar, community, events, volunteering, donations, shiurim, flashcards, quiz). '
    + 'Pick a Hebrew year to filter by its date range, then copy or download the summary.</p>'
    + '<div class="jewish-grid-2">'
    + numIn(uid, 'year', 'Hebrew year', '', 'min="5700" max="6000" step="1" placeholder="e.g. 5787"')
    + selectIn(uid, 'scope', 'Scope', [['hebrew-year', 'That Hebrew year'], ['all', 'All time']], 'hebrew-year')
    + '</div>'
    + btnRow(btn('refresh', '↻ Refresh from local data', true) + btn('exportAll', 'Export all Category G data (JSON)'))
    + statsBox() + previewBox('Year in review')
    + outputBox(uid, 'Year in review summary (copy / download)', 12, 'jewish-year-in-review.txt')
    + copyDownloadRow()
    + areaIn(uid, 'import', 'Restore all Category G data from JSON backup (paste, then press Restore)', '', 3)
    + btnRow(btn('restoreAll', 'Restore all (replaces Category G data)'))
    + HALACHIC_NOTICE;
  function rangeForYear(year) {
    if (!engine || !year) return null;
    try {
      const from = engine.hebrewToGregorian({ year, month: 7, day: 1 }); // 1 Tishrei
      const to = engine.hebrewToGregorian({ year: year + 1, month: 7, day: 1 });
      const iso = (g) => `${g.year}-${String(g.month).padStart(2, '0')}-${String(g.day).padStart(2, '0')}`;
      return { from: iso(from), to: iso(to) };
    } catch { return null; }
  }
  function compute() {
    const data = loadGData();
    const yearInput = Number(val(root, 'year')) || hebrewYear;
    const scope = val(root, 'scope') || 'hebrew-year';
    const range = scope === 'all' ? null : rangeForYear(yearInput);
    const r = aggregateReview(data, range);
    const yearLabel = scope === 'all' ? 'All time' : (yearInput ? `Hebrew year ${yearInput}` : 'Current Hebrew year');
    const hebrewToday = engine ? engine.hebrewDateString(engine.gregorianToHebrew(
      todayParts().y, todayParts().m, todayParts().d)) : '';
    setStats(root, [['Scope', yearLabel], ['Today', hebrewToday || prettyDate(todayParts())],
      ['Learning', `${r.learningSessions} sessions · ${r.learningMinutes} min`],
      ['Donations paid', money(r.donationsPaid)]]);
    const rows = [
      ['📈 Learning', `${r.learningSessions} sessions, ${r.learningMinutes} minutes over ${r.learningDays} day(s)`],
      ['📗 Mishnah', `${r.mishnahEntries} masechet entries, ${r.mishnahPerakim} perakim reached`],
      ['📘 Chumash', `${r.chumashDone} / 54 parashiyot done (${pctOf(r.chumashDone, 54)}%)`],
      ['⚖️ Halacha Daily', `${r.halachaDays} day(s) learned`],
      ['📓 Mussar journal', `${r.mussarEntries} entries`],
      ['📇 Community directory', `${r.contacts} contacts`],
      ['🎪 Events planned', String(r.events)],
      ['🙋 Volunteer shifts', String(r.volunteerShifts)],
      ['💝 Donations', `${r.donationsCount} recorded · ${money(r.donationsPaid)} paid · ${money(r.donationsPledged)} pledged`],
      ['📝 Shiur notes', String(r.shiurNotes)],
      ['🃏 Flashcards', `${r.flashcardsSeen} seen · ${r.flashcardsKnown} known (box 4-5)`],
      ['❓ Parasha quiz', `best ${r.quizBest}% over ${r.quizAttempts} round(s)`],
    ];
    setPreview(root, `<h3 class="jewish-subhead">🏆 ${esc(yearLabel)}${range ? ` <span class="muted small">(${esc(range.from)} to ${esc(range.to)})</span>` : ''}</h3>`
      + '<ul class="jewish-list">' + rows.map(([k, v]) => `<li><strong>${esc(k)}:</strong> ${esc(v)}</li>`).join('') + '</ul>'
      + progressHtml(r.chumashDone / 54, 'of the Chumash done')
      + '<p class="muted small">Only data saved in this browser is counted — other devices and paper records are not included. '
      + 'Undated entries (contacts, flashcards, quiz best) always count.</p>');
    setOutput(root, lines([`Jewish Year in Review — ${yearLabel}${range ? ` (${range.from} to ${range.to})` : ''}`,
      hebrewToday ? `Today: ${hebrewToday}` : '',
      ...rows.map(([k, v]) => `${k}: ${v}`),
      '', 'Generated locally from this device\'s Category G trackers.']));
  }
  const update = wireLive(root, helpers, compute, {
    refresh: () => { helpers.setStatus('Refreshed from local data.', 'ok'); update(); },
    exportAll: () => {
      setOutput(root, JSON.stringify({ kind: 'jewish-g-all', exportedAt: new Date().toISOString(), data: loadGData() }, null, 2));
      helpers.setStatus('Full Category G backup JSON is in the output box — copy or download it.', 'ok');
    },
    restoreAll: () => {
      const text = val(root, 'import').trim();
      if (!text) throw new Error('Paste a Category G JSON backup first.');
      const parsed = JSON.parse(text);
      const data = parsed.data || parsed;
      if (!data || typeof data !== 'object') throw new Error('That backup has no Category G data object.');
      for (const [name, key] of Object.entries(G_KEYS)) {
        if (data[name] !== undefined) store.set(key, data[name]);
      }
      helpers.setStatus('Category G data restored on this device.', 'ok'); update();
    },
  });
  update();
  loadEngine().then((eng) => {
    engine = eng;
    try {
      const t = todayParts();
      hebrewYear = eng.gregorianToHebrew(t.y, t.m, t.d).year;
      const yearEl = q(root, '[data-field="year"]');
      if (yearEl && !yearEl.value) yearEl.value = String(hebrewYear);
    } catch { /* keep manual year */ }
    update();
  }).catch(() => { /* summary still works without the engine */ });
  return { cleanup() {} };
}

export async function mountJewishG(id, root, helpers) {
  switch (id) {
    case 'learning-tracker': return mountLearning(root, helpers);
    case 'mishnah-tracker': return mountMishnah(root, helpers);
    case 'chumash-tracker': return mountChumash(root, helpers);
    case 'halacha-daily': return mountHalachaDaily(root, helpers);
    case 'mussar-journal': return mountMussar(root, helpers);
    case 'community-directory-local': return mountDirectory(root, helpers);
    case 'event-planner': return mountEvents(root, helpers);
    case 'volunteer-rota': return mountVolunteers(root, helpers);
    case 'donation-tracker': return mountDonations(root, helpers);
    case 'shiur-notes': return mountShiurNotes(root, helpers);
    case 'hebrew-vocabulary-flashcards': return mountFlashcards(root, helpers);
    case 'parasha-quiz': return mountQuiz(root, helpers);
    case 'jewish-year-in-review': return mountYearReview(root, helpers);
    default:
      root.innerHTML = '<p class="error">Unknown Category G tool.</p>';
      return { cleanup() {} };
  }
}
export default mountJewishG;
