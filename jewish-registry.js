/* LAZER Jewish hub registry — v1.73.0. All 100 Jewish tools (Categories
 * A-G) are live. v1.73.0 categorisation audit: tools keep their stable
 * numbers, but 10 tools moved to the category a user would look in
 * (prayer windows -> Zmanim, Tehillim by name + food bracha -> Liturgy,
 * Daf Yomi/maaser/chesed/simcha -> Learning & Community, Hebrew vocab
 * flashcards -> Hebrew Language, year in review -> Calendar). Category
 * is for browsing; `module` (where present) is the lazy code module
 * that implements the tool, so moves never break mounting. Counts:
 * A17 B17 C10 D18 E15 F8 G15 = 100. Search is fuzzy across English,
 * Hebrew, transliteration synonyms and common typos. */
(function () {
  'use strict';
  var CATEGORIES = [
    { id: 'A', name: 'Liturgy & Brachot', count: 17 },
    { id: 'B', name: 'Zmanim', count: 17 },
    { id: 'C', name: 'Minyan & Shul', count: 10 },
    { id: 'D', name: 'Calendar & Dates', count: 18 },
    { id: 'E', name: 'Hebrew Language', count: 15 },
    { id: 'F', name: 'Home, Kitchen & Shabbat', count: 8 },
    { id: 'G', name: 'Learning & Community', count: 15 }
  ];
  var REGISTRY = [
 {
  "id": "siddur-reader",
  "n": 1,
  "name": "Siddur Reader",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "📖",
  "desc": "Choose Ashkenaz, Nusach Sefard or Edot HaMizrach and read its siddur sections in Hebrew first, English underneath, with nikud and text-size controls.",
  "keywords": [
   "siddur",
   "reader",
   "liturgy & brachot",
   "סידור"
  ],
  "synonyms": [
   "prayer book",
   "siddur ashkenaz",
   "daven"
  ],
  "typos": [
   "sidur",
   "siddor"
  ],
  "hebrew": "סידור",
  "available": true
 },
 {
  "id": "shacharit-guide",
  "n": 2,
  "name": "Shacharit Guide",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🌅",
  "desc": "Step through the morning service in your nusach, Hebrew first, with sourced sections and gaps labelled.",
  "keywords": [
   "shacharit",
   "guide",
   "liturgy & brachot",
   "שחרית"
  ],
  "synonyms": [
   "shacharis",
   "morning prayers",
   "shakharit"
  ],
  "typos": [
   "shachris",
   "shacharit guide"
  ],
  "hebrew": "שחרית",
  "available": true
 },
 {
  "id": "mincha-guide",
  "n": 3,
  "name": "Mincha Guide",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🌤️",
  "desc": "Afternoon service guide in your nusach: Ashrei, Amidah and Tachanun, Hebrew first, honestly labelled.",
  "keywords": [
   "mincha",
   "guide",
   "liturgy & brachot",
   "מנחה"
  ],
  "synonyms": [
   "minchah",
   "afternoon prayers"
  ],
  "typos": [
   "minha",
   "mincha guide"
  ],
  "hebrew": "מנחה",
  "available": true
 },
 {
  "id": "maariv-guide",
  "n": 4,
  "name": "Maariv Guide",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🌙",
  "desc": "Evening service guide in your nusach with Maariv brachot of Shema, Shema and Amidah, Hebrew first.",
  "keywords": [
   "maariv",
   "guide",
   "liturgy & brachot",
   "מעריב"
  ],
  "synonyms": [
   "arvit",
   "maiv",
   "evening prayers",
   "maariv"
  ],
  "typos": [
   "mariv",
   "maarev"
  ],
  "hebrew": "מעריב",
  "available": true
 },
 {
  "id": "brachot-finder",
  "n": 5,
  "name": "Brachot Finder",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🙏",
  "desc": "Find a bracha by situation — food, Kiddush, Havdalah, Chanukah, travel and more — in Hebrew first by nusach.",
  "keywords": [
   "brachot",
   "finder",
   "liturgy & brachot",
   "ברכות"
  ],
  "synonyms": [
   "berachot",
   "blessings",
   "bracha"
  ],
  "typos": [
   "brochos",
   "brachot finder"
  ],
  "hebrew": "ברכות",
  "available": true
 },
 {
  "id": "birkat-hamazon",
  "n": 6,
  "name": "Birkat HaMazon",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🥖",
  "desc": "Bentching after bread in Hebrew first by nusach: zimun, the four brachot, HaRachaman, al hamichyah and borei nefashot.",
  "keywords": [
   "birkat",
   "hamazon",
   "liturgy & brachot",
   "ברכת המזון"
  ],
  "synonyms": [
   "bentching",
   "grace after meals",
   "bircas hamazon"
  ],
  "typos": [
   "birkat hamazon",
   "bentchen"
  ],
  "hebrew": "ברכת המזון",
  "available": true
 },
 {
  "id": "shema-al-hamitah",
  "n": 7,
  "name": "Shema al HaMitah",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🛏️",
  "desc": "Bedtime Shema in Hebrew first by nusach, English underneath.",
  "keywords": [
   "shema",
   "hamitah",
   "liturgy & brachot",
   "קריאת שמע על המיטה"
  ],
  "synonyms": [
   "bedtime shema",
   "krias shema al hamitah"
  ],
  "typos": [
   "shema al hamita"
  ],
  "hebrew": "קריאת שמע על המיטה",
  "available": true
 },
 {
  "id": "tehillim-reader-and-tracker",
  "n": 8,
  "name": "Tehillim Reader & Tracker",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🎵",
  "desc": "Read selected Tehillim chapters in Hebrew first (1, 13, 20, 23, 27, 67, 91, 121, 130, 145) and track all 150.",
  "keywords": [
   "tehillim",
   "reader",
   "tracker",
   "liturgy & brachot",
   "תהילים"
  ],
  "synonyms": [
   "psalms",
   "tehillim tracker",
   "psalter"
  ],
  "typos": [
   "tehilim",
   "tehillim reader"
  ],
  "hebrew": "תהילים",
  "available": true
 },
 {
  "id": "shabbat-prayers",
  "n": 9,
  "name": "Shabbat Prayers",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🕯️",
  "desc": "Shabbat prayer guide with Lekha Dodi from the chunk and the rest of the service order labelled as gaps.",
  "keywords": [
   "shabbat",
   "prayers",
   "liturgy & brachot",
   "תפילות שבת"
  ],
  "synonyms": [
   "shabbos prayers",
   "kabbalat shabbat",
   "lekha dodi"
  ],
  "typos": [
   "shabbat prayers",
   "shabbos"
  ],
  "hebrew": "תפילות שבת",
  "available": true
 },
 {
  "id": "yom-tov-prayers",
  "n": 10,
  "name": "Yom Tov Prayers",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🎉",
  "desc": "Yom Tov prayer order guide; festival texts are not in the chunk yet, so every gap is labelled, nothing faked.",
  "keywords": [
   "yom",
   "tov",
   "prayers",
   "liturgy & brachot",
   "תפילות יום טוב"
  ],
  "synonyms": [
   "yom tov davening",
   "festival prayers"
  ],
  "typos": [
   "yomtov prayers"
  ],
  "hebrew": "תפילות יום טוב",
  "available": true
 },
 {
  "id": "tachanun-guide",
  "n": 11,
  "name": "Tachanun Guide",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🙇",
  "desc": "When Tachanun is said or omitted, with the Nefilat Apayim opening text from the chunk.",
  "keywords": [
   "tachanun",
   "guide",
   "liturgy & brachot",
   "תחנון"
  ],
  "synonyms": [
   "tachnun",
   "nefilat apayim",
   "supplication"
  ],
  "typos": [
   "tachanun guide"
  ],
  "hebrew": "תחנון",
  "available": true
 },
 {
  "id": "kaddish-guide",
  "n": 12,
  "name": "Kaddish Guide",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🕊️",
  "desc": "The types of Kaddish, when each is said and who says it; Kaddish text is not in the chunk and is labelled as a gap.",
  "keywords": [
   "kaddish",
   "guide",
   "liturgy & brachot",
   "קדיש"
  ],
  "synonyms": [
   "kaddish types",
   "mourners kaddish"
  ],
  "typos": [
   "kadish"
  ],
  "hebrew": "קדיש",
  "available": true
 },
 {
  "id": "amidah-practice",
  "n": 13,
  "name": "Amidah Practice",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🧍",
  "desc": "Practise the weekday Amidah brachah by brachah (19 sections) with progress tracking.",
  "keywords": [
   "amidah",
   "practice",
   "liturgy & brachot",
   "עמידה"
  ],
  "synonyms": [
   "shemoneh esrei",
   "shmone esrei",
   "amidah"
  ],
  "typos": [
   "amida practice"
  ],
  "hebrew": "עמידה",
  "available": true
 },
 {
  "id": "shema-practice",
  "n": 14,
  "name": "Shema Practice",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "👂",
  "desc": "Practise Shema and its brachot paragraph by paragraph, morning and evening forms.",
  "keywords": [
   "shema",
   "practice",
   "liturgy & brachot",
   "שמע"
  ],
  "synonyms": [
   "krias shema",
   "shema yisrael"
  ],
  "typos": [
   "shema practise"
  ],
  "hebrew": "שמע",
  "available": true
 },
 {
  "id": "tefillat-haderech-and-brachot",
  "n": 15,
  "name": "Tefillat HaDerech & Brachot",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "icon": "🧳",
  "desc": "Travel prayer guide plus everyday brachot in the chunk; Tefillat HaDerech text gap labelled.",
  "keywords": [
   "tefillat",
   "haderech",
   "brachot",
   "liturgy & brachot",
   "תפילת הדרך"
  ],
  "synonyms": [
   "tefilas haderech",
   "travelers prayer",
   "travellers prayer"
  ],
  "typos": [
   "tefillat haderech"
  ],
  "hebrew": "תפילת הדרך",
  "available": true
 },
 {
  "id": "zmanim-calculator",
  "n": 16,
  "name": "Zmanim Calculator",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "⏰",
  "desc": "All halachic times of day for any date and place, each labelled with its opinion.",
  "keywords": [
   "zmanim",
   "calculator",
   "זמנים"
  ],
  "synonyms": [
   "zmanim today",
   "halachic times"
  ],
  "typos": [
   "zmanim calculator",
   "zmanin"
  ],
  "hebrew": "זמנים",
  "available": true
 },
 {
  "id": "sunrise-and-sunset",
  "n": 17,
  "name": "Sunrise & Sunset",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "🌇",
  "desc": "Sunrise (netz), sunset (shkiah), solar noon and day length for any date and place.",
  "keywords": [
   "sunrise",
   "sunset",
   "zmanim",
   "הנץ החמה שקיעה"
  ],
  "synonyms": [
   "netz",
   "shkiah",
   "sun times"
  ],
  "typos": [
   "sunrise sunset"
  ],
  "hebrew": "הנץ החמה שקיעה",
  "available": true
 },
 {
  "id": "sof-zman-shema",
  "n": 18,
  "name": "Sof Zman Shema",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "📜",
  "desc": "Latest time for Shema by Magen Avraham and GRA, with a live countdown.",
  "keywords": [
   "sof",
   "zman",
   "shema",
   "zmanim",
   "סוף זמן קריאת שמע"
  ],
  "synonyms": [
   "latest shema",
   "sof zman krias shema"
  ],
  "typos": [
   "sof zman shema"
  ],
  "hebrew": "סוף זמן קריאת שמע",
  "available": true
 },
 {
  "id": "sof-zman-tefillah",
  "n": 19,
  "name": "Sof Zman Tefillah",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "🕘",
  "desc": "Latest time for the Shacharit Amidah by Magen Avraham and GRA.",
  "keywords": [
   "sof",
   "zman",
   "tefillah",
   "zmanim",
   "סוף זמן תפילה"
  ],
  "synonyms": [
   "latest shacharit",
   "sof zman tefila"
  ],
  "typos": [
   "sof zman tefillah"
  ],
  "hebrew": "סוף זמן תפילה",
  "available": true
 },
 {
  "id": "chatzot",
  "n": 20,
  "name": "Chatzot",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "☀️",
  "desc": "Halachic midday (chatzot hayom) and midnight (chatzot halailah) from solar noon.",
  "keywords": [
   "chatzot",
   "zmanim",
   "חצות"
  ],
  "synonyms": [
   "midday",
   "halachic noon",
   "chatzos"
  ],
  "typos": [
   "chatzot",
   "chatsot"
  ],
  "hebrew": "חצות",
  "available": true
 },
 {
  "id": "mincha-gedolah-ketanah-and-plag",
  "n": 21,
  "name": "Mincha Gedolah/Ketanah & Plag",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "🕓",
  "desc": "Earliest and preferred Mincha times and plag hamincha, with countdowns.",
  "keywords": [
   "mincha",
   "gedolah",
   "ketanah",
   "plag",
   "zmanim",
   "מנחה גדולה קטנה פלג"
  ],
  "synonyms": [
   "plag hamincha",
   "mincha gedola"
  ],
  "typos": [
   "mincha gedolah"
  ],
  "hebrew": "מנחה גדולה קטנה פלג",
  "available": true
 },
 {
  "id": "shkiah-and-tzait",
  "n": 22,
  "name": "Shkiah & Tzait",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "🌆",
  "desc": "Sunset and nightfall opinions: 8.5 degrees, 42, 50 and 72 minutes.",
  "keywords": [
   "shkiah",
   "tzait",
   "zmanim",
   "שקיעה צאת הכוכבים"
  ],
  "synonyms": [
   "tzeit",
   "tzeis",
   "nightfall",
   "shkia"
  ],
  "typos": [
   "shkiah tzait"
  ],
  "hebrew": "שקיעה צאת הכוכבים",
  "available": true
 },
 {
  "id": "alot-and-misheyakir",
  "n": 23,
  "name": "Alot & Misheyakir",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "🌄",
  "desc": "Dawn (alot hashachar) and earliest tallit/tefillin (misheyakir) times.",
  "keywords": [
   "alot",
   "misheyakir",
   "zmanim",
   "עלות השחר משיכיר"
  ],
  "synonyms": [
   "alot hashachar",
   "dawn",
   "misheyakir"
  ],
  "typos": [
   "alot misheyakir"
  ],
  "hebrew": "עלות השחר משיכיר",
  "available": true
 },
 {
  "id": "candle-lighting",
  "n": 24,
  "name": "Candle Lighting",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "🕎",
  "desc": "Shabbat candle-lighting times for the coming weeks, with your minutes-before-sunset custom.",
  "keywords": [
   "candle",
   "lighting",
   "zmanim",
   "הדלקת נרות"
  ],
  "synonyms": [
   "licht benching",
   "candles shabbat"
  ],
  "typos": [
   "candle lighting",
   "hadlakat nerot"
  ],
  "hebrew": "הדלקת נרות",
  "available": true
 },
 {
  "id": "havdalah",
  "n": 25,
  "name": "Havdalah",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "✨",
  "desc": "Havdalah times for the coming weeks by your nightfall opinion, with parasha.",
  "keywords": [
   "havdalah",
   "zmanim",
   "הבדלה"
  ],
  "synonyms": [
   "havdala",
   "motzei shabbat"
  ],
  "typos": [
   "havdalah"
  ],
  "hebrew": "הבדלה",
  "available": true
 },
 {
  "id": "fast-start-and-end",
  "n": 26,
  "name": "Fast Start & End",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "🍽️",
  "desc": "Fast-day start (alot) and end (tzeit) times for the next fasts, Yom Kippur and Tisha BAv labelled.",
  "keywords": [
   "fast",
   "start",
   "end",
   "zmanim",
   "צום"
  ],
  "synonyms": [
   "taanit",
   "fast times",
   "tzom"
  ],
  "typos": [
   "fast start end"
  ],
  "hebrew": "צום",
  "available": true
 },
 {
  "id": "shabbat-countdown",
  "n": 27,
  "name": "Shabbat Countdown",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "⌛",
  "desc": "Live countdown to candle lighting and to havdalah for this Shabbat.",
  "keywords": [
   "shabbat",
   "countdown",
   "zmanim",
   "שבת"
  ],
  "synonyms": [
   "shabbos countdown",
   "shabbat begins"
  ],
  "typos": [
   "shabbat countdown"
  ],
  "hebrew": "שבת",
  "available": true
 },
 {
  "id": "yom-tov-times",
  "n": 28,
  "name": "Yom Tov Times",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "📅",
  "desc": "Upcoming Yom Tov dates with candle-lighting and havdalah-style times, Israel/Diaspora aware.",
  "keywords": [
   "yom",
   "tov",
   "times",
   "zmanim",
   "יום טוב"
  ],
  "synonyms": [
   "yom tov candle lighting",
   "festival times"
  ],
  "typos": [
   "yom tov times"
  ],
  "hebrew": "יום טוב",
  "available": true
 },
 {
  "id": "monthly-zmanim-table",
  "n": 29,
  "name": "Monthly Zmanim Table",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "🗓️",
  "desc": "A whole month of zmanim in one table — copy or download as text or CSV.",
  "keywords": [
   "monthly",
   "zmanim",
   "table",
   "זמנים חודשי"
  ],
  "synonyms": [
   "zmanim calendar",
   "monthly times"
  ],
  "typos": [
   "monthly zmanim"
  ],
  "hebrew": "זמנים חודשי",
  "available": true
 },
 {
  "id": "zmanim-alerts-and-location",
  "n": 30,
  "name": "Zmanim Alerts & Location",
  "cat": "B",
  "catName": "Zmanim",
  "icon": "🔔",
  "desc": "Save your location and set local alerts for chosen zmanim while the app stays open.",
  "keywords": [
   "zmanim",
   "alerts",
   "location",
   "התראות זמנים"
  ],
  "synonyms": [
   "zmanim notifications",
   "my location"
  ],
  "typos": [
   "zmanim alerts"
  ],
  "hebrew": "התראות זמנים",
  "available": true
 },
 {
  "id": "minyan-helper",
  "n": 31,
  "name": "Minyan Helper",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "🕍",
  "desc": "Prayer windows plus your saved minyan schedule with next-minyan countdown.",
  "keywords": [
   "minyan",
   "helper",
   "minyan & shul",
   "מניין"
  ],
  "synonyms": [
   "minyan times",
   "shul times"
  ],
  "typos": [
   "minyan helper"
  ],
  "hebrew": "מניין",
  "available": true
 },
 {
  "id": "saved-shuls",
  "n": 32,
  "name": "Saved Shuls",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "🏛️",
  "desc": "Keep your shuls saved locally with nusach, address notes and times.",
  "keywords": [
   "saved",
   "shuls",
   "minyan & shul",
   "בתי כנסת"
  ],
  "synonyms": [
   "my shuls",
   "synagogues"
  ],
  "typos": [
   "saved shuls"
  ],
  "hebrew": "בתי כנסת",
  "available": true
 },
 {
  "id": "next-minyan",
  "n": 33,
  "name": "Next Minyan",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "⏭️",
  "desc": "The next minyan from your saved schedules, with a live countdown.",
  "keywords": [
   "next",
   "minyan",
   "minyan & shul",
   "מניין הבא"
  ],
  "synonyms": [
   "next davening"
  ],
  "typos": [
   "next minyan"
  ],
  "hebrew": "מניין הבא",
  "available": true
 },
 {
  "id": "shacharit-window",
  "n": 34,
  "name": "Shacharit Window",
  "cat": "B",
  "catName": "Zmanim",
  "module": "C",
  "icon": "🌞",
  "desc": "Todays Shacharit window: alot, sunrise, latest Shema and tefillah.",
  "keywords": [
   "shacharit",
   "window",
   "zmanim",
   "שחרית"
  ],
  "synonyms": [
   "morning window"
  ],
  "typos": [
   "shacharit window"
  ],
  "hebrew": "שחרית",
  "available": true
 },
 {
  "id": "mincha-maariv-window",
  "n": 35,
  "name": "Mincha/Maariv Window",
  "cat": "B",
  "catName": "Zmanim",
  "module": "C",
  "icon": "🌃",
  "desc": "Todays Mincha and Maariv window: gedolah, plag, shkiah and tzeit.",
  "keywords": [
   "mincha",
   "maariv",
   "window",
   "zmanim",
   "מנחה מעריב"
  ],
  "synonyms": [
   "afternoon evening window"
  ],
  "typos": [
   "mincha maariv window"
  ],
  "hebrew": "מנחה מעריב",
  "available": true
 },
 {
  "id": "minyan-counter",
  "n": 36,
  "name": "Minyan Counter",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "🔢",
  "desc": "Count to ten (and beyond) with names, present/absent and kaddish needs.",
  "keywords": [
   "minyan",
   "counter",
   "minyan & shul",
   "מניין"
  ],
  "synonyms": [
   "count minyan",
   "ten men"
  ],
  "typos": [
   "minyan counter"
  ],
  "hebrew": "מניין",
  "available": true
 },
 {
  "id": "kaddish-tracker",
  "n": 37,
  "name": "Kaddish Tracker",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "📿",
  "desc": "Track kaddish obligations and dates locally.",
  "keywords": [
   "kaddish",
   "tracker",
   "minyan & shul",
   "קדיש"
  ],
  "synonyms": [
   "kaddish dates"
  ],
  "typos": [
   "kaddish tracker"
  ],
  "hebrew": "קדיש",
  "available": true
 },
 {
  "id": "aliyah-tracker",
  "n": 38,
  "name": "Aliyah Tracker",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "🎖️",
  "desc": "Track aliyot, honours and who received what, locally.",
  "keywords": [
   "aliyah",
   "tracker",
   "minyan & shul",
   "עליות"
  ],
  "synonyms": [
   "aliyos",
   "honours"
  ],
  "typos": [
   "aliyah tracker"
  ],
  "hebrew": "עליות",
  "available": true
 },
 {
  "id": "gabbai-rota",
  "n": 39,
  "name": "Gabbai Rota",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "🧑‍🤝‍🧑",
  "desc": "Plan gabbai duty rotas locally.",
  "keywords": [
   "gabbai",
   "rota",
   "minyan & shul",
   "גבאי"
  ],
  "synonyms": [
   "gabbai schedule"
  ],
  "typos": [
   "gabbai rota"
  ],
  "hebrew": "גבאי",
  "available": true
 },
 {
  "id": "shul-notice-generator",
  "n": 40,
  "name": "Shul Notice Generator",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "📣",
  "desc": "Generate shul notices and announcements to copy or print.",
  "keywords": [
   "shul",
   "notice",
   "generator",
   "minyan & shul",
   "הודעות"
  ],
  "synonyms": [
   "announcements",
   "notice"
  ],
  "typos": [
   "shul notice"
  ],
  "hebrew": "הודעות",
  "available": true
 },
 {
  "id": "minyan-message-composer",
  "n": 41,
  "name": "Minyan Message Composer",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "💬",
  "desc": "Compose a minyan-needed message with time and place.",
  "keywords": [
   "minyan",
   "message",
   "composer",
   "minyan & shul",
   "הודעת מניין"
  ],
  "synonyms": [
   "minyan whatsapp message"
  ],
  "typos": [
   "minyan message"
  ],
  "hebrew": "הודעת מניין",
  "available": true
 },
 {
  "id": "kiddush-rota",
  "n": 42,
  "name": "Kiddush Rota",
  "cat": "C",
  "catName": "Minyan & Shul",
  "icon": "🍷",
  "desc": "Plan who sponsors and sets up kiddush, week by week.",
  "keywords": [
   "kiddush",
   "rota",
   "minyan & shul",
   "קידוש"
  ],
  "synonyms": [
   "kiddush sponsors"
  ],
  "typos": [
   "kiddush rota"
  ],
  "hebrew": "קידוש",
  "available": true
 },
 {
  "id": "hebrew-date-converter",
  "n": 43,
  "name": "Hebrew Date Converter",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🔄",
  "desc": "Convert Gregorian and Hebrew dates both ways.",
  "keywords": [
   "hebrew",
   "date",
   "converter",
   "calendar & dates",
   "תאריך עברי"
  ],
  "synonyms": [
   "hebrew calendar converter"
  ],
  "typos": [
   "hebrew date converter"
  ],
  "hebrew": "תאריך עברי",
  "available": true
 },
 {
  "id": "today-in-hebrew",
  "n": 44,
  "name": "Today in Hebrew",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "📆",
  "desc": "Todays Hebrew date, parasha, daf and upcoming days at a glance.",
  "keywords": [
   "today",
   "hebrew",
   "calendar & dates",
   "היום"
  ],
  "synonyms": [
   "hebrew date today"
  ],
  "typos": [
   "today in hebrew"
  ],
  "hebrew": "היום",
  "available": true
 },
 {
  "id": "parashat-hashavua",
  "n": 45,
  "name": "Parashat HaShavua",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "📚",
  "desc": "This weeks parasha and the coming weeks, Israel/Diaspora aware.",
  "keywords": [
   "parashat",
   "hashavua",
   "calendar & dates",
   "פרשת השבוע"
  ],
  "synonyms": [
   "parsha",
   "sedra"
  ],
  "typos": [
   "parashat hashavua"
  ],
  "hebrew": "פרשת השבוע",
  "available": true
 },
 {
  "id": "daf-yomi",
  "n": 46,
  "name": "Daf Yomi",
  "cat": "G",
  "catName": "Learning & Community",
  "module": "D",
  "icon": "📕",
  "desc": "Todays daf, cycle day and coming dapim.",
  "keywords": [
   "daf",
   "yomi",
   "learning & community",
   "דף יומי"
  ],
  "synonyms": [
   "daf today"
  ],
  "typos": [
   "daf yomi"
  ],
  "hebrew": "דף יומי",
  "available": true
 },
 {
  "id": "sefirat-haomer",
  "n": 47,
  "name": "Sefirat HaOmer",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🌾",
  "desc": "Omer count in Hebrew and English for any date.",
  "keywords": [
   "sefirat",
   "haomer",
   "calendar & dates",
   "ספירת העומר"
  ],
  "synonyms": [
   "omer count"
  ],
  "typos": [
   "sefirat haomer"
  ],
  "hebrew": "ספירת העומר",
  "available": true
 },
 {
  "id": "holidays-countdown",
  "n": 48,
  "name": "Holidays Countdown",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🎊",
  "desc": "Countdown to upcoming holidays and fasts.",
  "keywords": [
   "holidays",
   "countdown",
   "calendar & dates",
   "חגים"
  ],
  "synonyms": [
   "chagim countdown"
  ],
  "typos": [
   "holidays countdown"
  ],
  "hebrew": "חגים",
  "available": true
 },
 {
  "id": "rosh-chodesh",
  "n": 49,
  "name": "Rosh Chodesh",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🌑",
  "desc": "Upcoming Rosh Chodesh dates and molad.",
  "keywords": [
   "rosh",
   "chodesh",
   "calendar & dates",
   "ראש חודש"
  ],
  "synonyms": [
   "rosh hodesh"
  ],
  "typos": [
   "rosh chodesh"
  ],
  "hebrew": "ראש חודש",
  "available": true
 },
 {
  "id": "fast-days",
  "n": 50,
  "name": "Fast Days",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🚱",
  "desc": "All fast days in the year with dates and postponements.",
  "keywords": [
   "fast",
   "days",
   "calendar & dates",
   "צומות"
  ],
  "synonyms": [
   "taaniyot",
   "fasts"
  ],
  "typos": [
   "fast days"
  ],
  "hebrew": "צומות",
  "available": true
 },
 {
  "id": "yahrzeit-calculator",
  "n": 51,
  "name": "Yahrzeit Calculator",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🪔",
  "desc": "Yahrzeit dates for coming years from a Hebrew date of passing.",
  "keywords": [
   "yahrzeit",
   "calculator",
   "calendar & dates",
   "יארצייט"
  ],
  "synonyms": [
   "yartzeit",
   "anniversary of death"
  ],
  "typos": [
   "yahrzeit calculator"
  ],
  "hebrew": "יארצייט",
  "available": true
 },
 {
  "id": "bar-bat-mitzvah-date",
  "n": 52,
  "name": "Bar/Bat Mitzvah Date",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🎂",
  "desc": "Bar/bat mitzvah Hebrew and Gregorian dates and parasha.",
  "keywords": [
   "bar",
   "bat",
   "mitzvah",
   "date",
   "calendar & dates",
   "בר מצווה בת מצווה"
  ],
  "synonyms": [
   "barmitzvah date"
  ],
  "typos": [
   "bar bat mitzvah"
  ],
  "hebrew": "בר מצווה בת מצווה",
  "available": true
 },
 {
  "id": "hebrew-birthday",
  "n": 53,
  "name": "Hebrew Birthday",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🎈",
  "desc": "Hebrew birthday dates for coming years.",
  "keywords": [
   "hebrew",
   "birthday",
   "calendar & dates",
   "יום הולדת"
  ],
  "synonyms": [
   "jewish birthday"
  ],
  "typos": [
   "hebrew birthday"
  ],
  "hebrew": "יום הולדת",
  "available": true
 },
 {
  "id": "molad-and-kiddush-levana",
  "n": 54,
  "name": "Molad & Kiddush Levana",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🌔",
  "desc": "Molad times and Kiddush Levana window.",
  "keywords": [
   "molad",
   "kiddush",
   "levana",
   "calendar & dates",
   "מולד קידוש לבנה"
  ],
  "synonyms": [
   "kiddush levana",
   "molad"
  ],
  "typos": [
   "molad kiddush levana"
  ],
  "hebrew": "מולד קידוש לבנה",
  "available": true
 },
 {
  "id": "birkat-hachamah",
  "n": 55,
  "name": "Birkat HaChamah",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🔆",
  "desc": "Next Birkat HaChamah date and countdown.",
  "keywords": [
   "birkat",
   "hachamah",
   "calendar & dates",
   "ברכת החמה"
  ],
  "synonyms": [
   "birchas hachama"
  ],
  "typos": [
   "birkat hachamah"
  ],
  "hebrew": "ברכת החמה",
  "available": true
 },
 {
  "id": "hebrew-leap-year",
  "n": 56,
  "name": "Hebrew Leap Year",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🐸",
  "desc": "Is it a leap year? Year length, type and Adar explanation.",
  "keywords": [
   "hebrew",
   "leap",
   "year",
   "calendar & dates",
   "שנה מעוברת"
  ],
  "synonyms": [
   "leap year",
   "adar"
  ],
  "typos": [
   "hebrew leap year"
  ],
  "hebrew": "שנה מעוברת",
  "available": true
 },
 {
  "id": "hebrew-month-calendar",
  "n": 57,
  "name": "Hebrew Month Calendar",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🗒️",
  "desc": "A Hebrew month calendar with Gregorian dates and events.",
  "keywords": [
   "hebrew",
   "month",
   "calendar & dates",
   "לוח חודשי"
  ],
  "synonyms": [
   "hebrew calendar month"
  ],
  "typos": [
   "hebrew month calendar"
  ],
  "hebrew": "לוח חודשי",
  "available": true
 },
 {
  "id": "year-holidays-list",
  "n": 58,
  "name": "Year Holidays List",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "📋",
  "desc": "Every holiday and fast in a Hebrew year, listed.",
  "keywords": [
   "year",
   "holidays",
   "list",
   "calendar & dates",
   "חגי השנה"
  ],
  "synonyms": [
   "holidays list"
  ],
  "typos": [
   "year holidays"
  ],
  "hebrew": "חגי השנה",
  "available": true
 },
 {
  "id": "shmita-and-yovel",
  "n": 59,
  "name": "Shmita & Yovel",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🌱",
  "desc": "Shmita and Yovel cycle years explained and calculated.",
  "keywords": [
   "shmita",
   "yovel",
   "calendar & dates",
   "שמיטה יובל"
  ],
  "synonyms": [
   "shemita",
   "jubilee"
  ],
  "typos": [
   "shmita yovel"
  ],
  "hebrew": "שמיטה יובל",
  "available": true
 },
 {
  "id": "tekufot",
  "n": 60,
  "name": "Tekufot",
  "cat": "D",
  "catName": "Calendar & Dates",
  "icon": "🍂",
  "desc": "Tekufot (season turning points) dates and times.",
  "keywords": [
   "tekufot",
   "calendar & dates",
   "תקופות"
  ],
  "synonyms": [
   "tekufos",
   "seasons"
  ],
  "typos": [
   "tekufot"
  ],
  "hebrew": "תקופות",
  "available": true
 },
 {
  "id": "gematria-calculator",
  "n": 61,
  "name": "Gematria Calculator",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🔡",
  "desc": "Gematria values with letter-by-letter breakdown.",
  "keywords": [
   "gematria",
   "calculator",
   "hebrew language",
   "גימטריה"
  ],
  "synonyms": [
   "gematria values"
  ],
  "typos": [
   "gematria calculator"
  ],
  "hebrew": "גימטריה",
  "available": true
 },
 {
  "id": "nikud-stripper",
  "n": 62,
  "name": "Nikud Stripper",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "✂️",
  "desc": "Strip nikud and teamim from Hebrew text.",
  "keywords": [
   "nikud",
   "stripper",
   "hebrew language",
   "ניקוד"
  ],
  "synonyms": [
   "remove vowels",
   "nikud remover"
  ],
  "typos": [
   "nikud stripper"
  ],
  "hebrew": "ניקוד",
  "available": true
 },
 {
  "id": "hebrew-keyboard",
  "n": 63,
  "name": "Hebrew Keyboard",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "⌨️",
  "desc": "Type Hebrew with nikud and teamim on any device.",
  "keywords": [
   "hebrew",
   "keyboard",
   "hebrew language",
   "מקלדת עברית"
  ],
  "synonyms": [
   "hebrew typer",
   "virtual keyboard"
  ],
  "typos": [
   "hebrew keyboard"
  ],
  "hebrew": "מקלדת עברית",
  "available": true
 },
 {
  "id": "transliteration-helper",
  "n": 64,
  "name": "Transliteration Helper",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🔤",
  "desc": "Rough letter-by-letter transliteration aid, clearly not a siddur transliteration.",
  "keywords": [
   "transliteration",
   "helper",
   "hebrew language",
   "תעתיק"
  ],
  "synonyms": [
   "transliterate hebrew"
  ],
  "typos": [
   "transliteration helper"
  ],
  "hebrew": "תעתיק",
  "available": true
 },
 {
  "id": "hebrew-numerals",
  "n": 65,
  "name": "Hebrew Numerals",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "💯",
  "desc": "Numbers as Hebrew numerals and back.",
  "keywords": [
   "hebrew",
   "numerals",
   "hebrew language",
   "מספרים בעברית"
  ],
  "synonyms": [
   "hebrew numbers"
  ],
  "typos": [
   "hebrew numerals"
  ],
  "hebrew": "מספרים בעברית",
  "available": true
 },
 {
  "id": "hebrew-name-spelling",
  "n": 66,
  "name": "Hebrew Name Spelling",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "✍️",
  "desc": "Spell Hebrew names and dates in words.",
  "keywords": [
   "hebrew",
   "name",
   "spelling",
   "hebrew language",
   "שמות"
  ],
  "synonyms": [
   "name spelling"
  ],
  "typos": [
   "hebrew name spelling"
  ],
  "hebrew": "שמות",
  "available": true
 },
 {
  "id": "shoresh-inspector",
  "n": 67,
  "name": "Shoresh Inspector",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🌳",
  "desc": "Inspect a Hebrew word for likely root patterns, labelled as a guess.",
  "keywords": [
   "shoresh",
   "inspector",
   "hebrew language",
   "שורש"
  ],
  "synonyms": [
   "root finder",
   "shoresh"
  ],
  "typos": [
   "shoresh inspector"
  ],
  "hebrew": "שורש",
  "available": true
 },
 {
  "id": "atbash-and-albam",
  "n": 68,
  "name": "Atbash & Albam",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🔁",
  "desc": "Atbash and Albam cipher conversion for Hebrew text.",
  "keywords": [
   "atbash",
   "albam",
   "hebrew language",
   "אתבש אלבם"
  ],
  "synonyms": [
   "atbash cipher"
  ],
  "typos": [
   "atbash albam"
  ],
  "hebrew": "אתבש אלבם",
  "available": true
 },
 {
  "id": "hebrew-word-counter",
  "n": 69,
  "name": "Hebrew Word Counter",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🧮",
  "desc": "Count Hebrew words, letters and values in a text.",
  "keywords": [
   "hebrew",
   "word",
   "counter",
   "hebrew language",
   "ספירת מילים"
  ],
  "synonyms": [
   "word count hebrew"
  ],
  "typos": [
   "hebrew word counter"
  ],
  "hebrew": "ספירת מילים",
  "available": true
 },
 {
  "id": "teamim-inspector",
  "n": 70,
  "name": "Teamim Inspector",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🎼",
  "desc": "Identify teamim (cantillation marks) in pasted Hebrew.",
  "keywords": [
   "teamim",
   "inspector",
   "hebrew language",
   "טעמים"
  ],
  "synonyms": [
   "cantillation",
   "trope"
  ],
  "typos": [
   "teamim inspector"
  ],
  "hebrew": "טעמים",
  "available": true
 },
 {
  "id": "final-letters-fixer",
  "n": 71,
  "name": "Final Letters Fixer",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🔚",
  "desc": "Fix final-letter forms at word ends.",
  "keywords": [
   "final",
   "letters",
   "fixer",
   "hebrew language",
   "אותיות סופיות"
  ],
  "synonyms": [
   "sofit fixer"
  ],
  "typos": [
   "final letters"
  ],
  "hebrew": "אותיות סופיות",
  "available": true
 },
 {
  "id": "hebrew-date-writer",
  "n": 72,
  "name": "Hebrew Date Writer",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🖋️",
  "desc": "Write a Hebrew date in full words for documents.",
  "keywords": [
   "hebrew",
   "date",
   "writer",
   "hebrew language",
   "כתיבת תאריך"
  ],
  "synonyms": [
   "date in words"
  ],
  "typos": [
   "hebrew date writer"
  ],
  "hebrew": "כתיבת תאריך",
  "available": true
 },
 {
  "id": "tehillim-by-name-age",
  "n": 73,
  "name": "Tehillim by Name/Age",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "module": "E",
  "icon": "💌",
  "desc": "Tehillim chapters by name letters and by age, as references.",
  "keywords": [
   "tehillim",
   "name",
   "age",
   "liturgy & brachot",
   "תהילים לפי שם"
  ],
  "synonyms": [
   "tehillim for name"
  ],
  "typos": [
   "tehillim by name"
  ],
  "hebrew": "תהילים לפי שם",
  "available": true
 },
 {
  "id": "hebrew-typing-practice",
  "n": 74,
  "name": "Hebrew Typing Practice",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🏋️",
  "desc": "Practise Hebrew typing with timed drills.",
  "keywords": [
   "hebrew",
   "typing",
   "practice",
   "hebrew language",
   "תרגול הקלדה"
  ],
  "synonyms": [
   "typing practice"
  ],
  "typos": [
   "hebrew typing"
  ],
  "hebrew": "תרגול הקלדה",
  "available": true
 },
 {
  "id": "hebrew-letter-chart",
  "n": 75,
  "name": "Hebrew Letter Chart",
  "cat": "E",
  "catName": "Hebrew Language",
  "icon": "🔠",
  "desc": "Alef-bet chart with names, values and final forms.",
  "keywords": [
   "hebrew",
   "letter",
   "chart",
   "hebrew language",
   "אותיות"
  ],
  "synonyms": [
   "alef bet chart"
  ],
  "typos": [
   "hebrew letter chart"
  ],
  "hebrew": "אותיות",
  "available": true
 },
 {
  "id": "kosher-waiting-timers",
  "n": 76,
  "name": "Kosher Waiting Timers",
  "cat": "F",
  "catName": "Home, Kitchen & Shabbat",
  "icon": "⏲️",
  "desc": "Meat-to-milk waiting timers by custom.",
  "keywords": [
   "kosher",
   "waiting",
   "timers",
   "home, kitchen & shabbat",
   "המתנה בשר חלב"
  ],
  "synonyms": [
   "waiting times",
   "kashrut timers"
  ],
  "typos": [
   "kosher waiting"
  ],
  "hebrew": "המתנה בשר חלב",
  "available": true
 },
 {
  "id": "challah-hafrasha",
  "n": 77,
  "name": "Challah Hafrasha",
  "cat": "F",
  "catName": "Home, Kitchen & Shabbat",
  "icon": "🍞",
  "desc": "Flour amounts, bracha thresholds and hafrasha guidance.",
  "keywords": [
   "challah",
   "hafrasha",
   "home, kitchen & shabbat",
   "הפרשת חלה"
  ],
  "synonyms": [
   "hafrashat challah"
  ],
  "typos": [
   "challah hafrasha"
  ],
  "hebrew": "הפרשת חלה",
  "available": true
 },
 {
  "id": "mezuzah-and-tefillin-tracker",
  "n": 78,
  "name": "Mezuzah & Tefillin Tracker",
  "cat": "F",
  "catName": "Home, Kitchen & Shabbat",
  "icon": "🚪",
  "desc": "Track mezuzah and tefillin checking dates.",
  "keywords": [
   "mezuzah",
   "tefillin",
   "tracker",
   "home, kitchen & shabbat",
   "מזוזה תפילין"
  ],
  "synonyms": [
   "checking tracker"
  ],
  "typos": [
   "mezuzah tefillin"
  ],
  "hebrew": "מזוזה תפילין",
  "available": true
 },
 {
  "id": "pre-shabbat-checklist",
  "n": 79,
  "name": "Pre-Shabbat Checklist",
  "cat": "F",
  "catName": "Home, Kitchen & Shabbat",
  "icon": "✅",
  "desc": "A pre-Shabbat checklist you can tick off and customise.",
  "keywords": [
   "pre",
   "shabbat",
   "checklist",
   "home, kitchen & shabbat",
   "ערב שבת"
  ],
  "synonyms": [
   "erev shabbat checklist"
  ],
  "typos": [
   "pre shabbat checklist"
  ],
  "hebrew": "ערב שבת",
  "available": true
 },
 {
  "id": "candle-lighting-checklist",
  "n": 80,
  "name": "Candle Lighting Checklist",
  "cat": "F",
  "catName": "Home, Kitchen & Shabbat",
  "icon": "💡",
  "desc": "Candle-lighting preparation checklist with times.",
  "keywords": [
   "candle",
   "lighting",
   "checklist",
   "home, kitchen & shabbat",
   "הדלקת נרות"
  ],
  "synonyms": [
   "candles checklist"
  ],
  "typos": [
   "candle checklist"
  ],
  "hebrew": "הדלקת נרות",
  "available": true
 },
 {
  "id": "kitchen-timers",
  "n": 81,
  "name": "Kitchen Timers",
  "cat": "F",
  "catName": "Home, Kitchen & Shabbat",
  "icon": "🍳",
  "desc": "Multiple named kitchen timers, local only.",
  "keywords": [
   "kitchen",
   "timers",
   "home, kitchen & shabbat",
   "מטבח"
  ],
  "synonyms": [
   "cooking timers"
  ],
  "typos": [
   "kitchen timers"
  ],
  "hebrew": "מטבח",
  "available": true
 },
 {
  "id": "food-bracha-helper",
  "n": 82,
  "name": "Food Bracha Helper",
  "cat": "A",
  "catName": "Liturgy & Brachot",
  "module": "F",
  "icon": "🍎",
  "desc": "Which bracha for this food? A labelled helper, not a psak.",
  "keywords": [
   "food",
   "bracha",
   "helper",
   "liturgy & brachot",
   "ברכות הנהנין"
  ],
  "synonyms": [
   "bracha on food"
  ],
  "typos": [
   "food bracha"
  ],
  "hebrew": "ברכות הנהנין",
  "available": true
 },
 {
  "id": "maaser-tzedakah-calculator",
  "n": 83,
  "name": "Maaser/Tzedakah Calculator",
  "cat": "G",
  "catName": "Learning & Community",
  "module": "F",
  "icon": "💰",
  "desc": "Maaser kesafim and tzedakah calculations.",
  "keywords": [
   "maaser",
   "tzedakah",
   "calculator",
   "learning & community",
   "מעשר צדקה"
  ],
  "synonyms": [
   "maaser calculator",
   "charity"
  ],
  "typos": [
   "maaser tzedakah"
  ],
  "hebrew": "מעשר צדקה",
  "available": true
 },
 {
  "id": "chesed-tracker",
  "n": 84,
  "name": "Chesed Tracker",
  "cat": "G",
  "catName": "Learning & Community",
  "module": "F",
  "icon": "🤝",
  "desc": "Track chesed acts and visits locally.",
  "keywords": [
   "chesed",
   "tracker",
   "learning & community",
   "חסד"
  ],
  "synonyms": [
   "kindness tracker"
  ],
  "typos": [
   "chesed tracker"
  ],
  "hebrew": "חסד",
  "available": true
 },
 {
  "id": "hospitality-planner",
  "n": 85,
  "name": "Hospitality Planner",
  "cat": "F",
  "catName": "Home, Kitchen & Shabbat",
  "icon": "🏠",
  "desc": "Plan guests, meals and beds for Shabbat and Yom Tov.",
  "keywords": [
   "hospitality",
   "planner",
   "home, kitchen & shabbat",
   "הכנסת אורחים"
  ],
  "synonyms": [
   "guests planner"
  ],
  "typos": [
   "hospitality planner"
  ],
  "hebrew": "הכנסת אורחים",
  "available": true
 },
 {
  "id": "simcha-planner",
  "n": 86,
  "name": "Simcha Planner",
  "cat": "G",
  "catName": "Learning & Community",
  "module": "F",
  "icon": "🥳",
  "desc": "Plan a simcha: dates, lists and countdown.",
  "keywords": [
   "simcha",
   "planner",
   "learning & community",
   "שמחה"
  ],
  "synonyms": [
   "simcha planning"
  ],
  "typos": [
   "simcha planner"
  ],
  "hebrew": "שמחה",
  "available": true
 },
 {
  "id": "jewish-home-checklist",
  "n": 87,
  "name": "Jewish Home Checklist",
  "cat": "F",
  "catName": "Home, Kitchen & Shabbat",
  "icon": "🏡",
  "desc": "Jewish home essentials checklist.",
  "keywords": [
   "jewish",
   "home",
   "checklist",
   "home, kitchen & shabbat",
   "בית יהודי"
  ],
  "synonyms": [
   "home checklist"
  ],
  "typos": [
   "jewish home checklist"
  ],
  "hebrew": "בית יהודי",
  "available": true
 },
 {
  "id": "learning-tracker",
  "n": 88,
  "name": "Learning Tracker",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "📈",
  "desc": "Log learning sessions with minutes, subject and source; streaks, search/filter, edit and JSON backup — all local.",
  "keywords": [
   "learning",
   "tracker",
   "learning & community",
   "לימוד"
  ],
  "synonyms": [
   "learning streak"
  ],
  "typos": [
   "learning tracker"
  ],
  "hebrew": "לימוד",
  "available": true
 },
 {
  "id": "mishnah-tracker",
  "n": 89,
  "name": "Mishnah Tracker",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "📗",
  "desc": "Track all 63 masechtot by perek reached, total perakim and completed cycles, with progress bars and backup.",
  "keywords": [
   "mishnah",
   "tracker",
   "learning & community",
   "משנה"
  ],
  "synonyms": [
   "mishna tracker"
  ],
  "typos": [
   "mishnah tracker"
  ],
  "hebrew": "משנה",
  "available": true
 },
 {
  "id": "chumash-tracker",
  "n": 90,
  "name": "Chumash Tracker",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "📘",
  "desc": "Track Chumash and Rashi progress across all 54 parashiyot, with status, dates and progress.",
  "keywords": [
   "chumash",
   "tracker",
   "learning & community",
   "חומש"
  ],
  "synonyms": [
   "chumash progress"
  ],
  "typos": [
   "chumash tracker"
  ],
  "hebrew": "חומש",
  "available": true
 },
 {
  "id": "halacha-daily",
  "n": 91,
  "name": "Halacha Daily",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "⚖️",
  "desc": "One original halacha learning topic and question a day, with a learning log and streak. Not a psak — consult your rabbi.",
  "keywords": [
   "halacha",
   "daily",
   "learning & community",
   "הלכה יומית"
  ],
  "synonyms": [
   "daily halacha"
  ],
  "typos": [
   "halacha daily"
  ],
  "hebrew": "הלכה יומית",
  "available": true
 },
 {
  "id": "mussar-journal",
  "n": 92,
  "name": "Mussar Journal",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "📓",
  "desc": "Private mussar journal by middah, with gratitude, tomorrow's focus, streaks and search. Local only.",
  "keywords": [
   "mussar",
   "journal",
   "learning & community",
   "מוסר"
  ],
  "synonyms": [
   "mussar diary"
  ],
  "typos": [
   "mussar journal"
  ],
  "hebrew": "מוסר",
  "available": true
 },
 {
  "id": "community-directory-local",
  "n": 93,
  "name": "Community Directory (local)",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "📇",
  "desc": "Your own local community contacts (shul, gemach, chesed, chavruta) with search/filter and vCard-style export. Nothing uploaded.",
  "keywords": [
   "community",
   "directory",
   "local",
   "learning & community",
   "קהילה"
  ],
  "synonyms": [
   "contacts directory"
  ],
  "typos": [
   "community directory"
  ],
  "hebrew": "קהילה",
  "available": true
 },
 {
  "id": "event-planner",
  "n": 94,
  "name": "Event Planner",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "🎪",
  "desc": "Plan community events with date, venue, expected numbers, budget, status, tasks and countdowns.",
  "keywords": [
   "event",
   "planner",
   "learning & community",
   "אירועים"
  ],
  "synonyms": [
   "event planning"
  ],
  "typos": [
   "event planner"
  ],
  "hebrew": "אירועים",
  "available": true
 },
 {
  "id": "volunteer-rota",
  "n": 95,
  "name": "Volunteer Rota",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "🙋",
  "desc": "Volunteer duty rota with confirmed flags, upcoming shifts and a fairness count per volunteer.",
  "keywords": [
   "volunteer",
   "rota",
   "learning & community",
   "מתנדבים"
  ],
  "synonyms": [
   "volunteer schedule"
  ],
  "typos": [
   "volunteer rota"
  ],
  "hebrew": "מתנדבים",
  "available": true
 },
 {
  "id": "donation-tracker",
  "n": 96,
  "name": "Donation Tracker",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "💝",
  "desc": "Track donations and pledges with paid vs outstanding totals and recurring flags. Local only.",
  "keywords": [
   "donation",
   "tracker",
   "learning & community",
   "תרומות"
  ],
  "synonyms": [
   "donations",
   "pledges"
  ],
  "typos": [
   "donation tracker"
  ],
  "hebrew": "תרומות",
  "available": true
 },
 {
  "id": "shiur-notes",
  "n": 97,
  "name": "Shiur Notes",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "📝",
  "desc": "Shiur notes with date, speaker, topic, sources and one takeaway; searchable with backup.",
  "keywords": [
   "shiur",
   "notes",
   "learning & community",
   "שיעור"
  ],
  "synonyms": [
   "shiur notebook"
  ],
  "typos": [
   "shiur notes"
  ],
  "hebrew": "שיעור",
  "available": true
 },
 {
  "id": "hebrew-vocabulary-flashcards",
  "n": 98,
  "name": "Hebrew Vocabulary Flashcards",
  "cat": "E",
  "catName": "Hebrew Language",
  "module": "G",
  "icon": "🃏",
  "desc": "Original basic Hebrew vocabulary deck with simple spaced repetition (boxes 1-5) plus your own cards.",
  "keywords": [
   "hebrew",
   "vocabulary",
   "flashcards",
   "hebrew language",
   "אוצר מילים"
  ],
  "synonyms": [
   "flashcards",
   "vocab"
  ],
  "typos": [
   "vocabulary flashcards"
  ],
  "hebrew": "אוצר מילים",
  "available": true
 },
 {
  "id": "parasha-quiz",
  "n": 99,
  "name": "Parasha Quiz",
  "cat": "G",
  "catName": "Learning & Community",
  "icon": "❓",
  "desc": "Original parasha quiz questions across the Chumash, ten at a time, with best-score tracking.",
  "keywords": [
   "parasha",
   "quiz",
   "learning & community",
   "חידון פרשה"
  ],
  "synonyms": [
   "parsha quiz"
  ],
  "typos": [
   "parasha quiz"
  ],
  "hebrew": "חידון פרשה",
  "available": true
 },
 {
  "id": "jewish-year-in-review",
  "n": 100,
  "name": "Jewish Year in Review",
  "cat": "D",
  "catName": "Calendar & Dates",
  "module": "G",
  "icon": "🏆",
  "desc": "Your Jewish year in review aggregated from local Category G trackers, filtered by Hebrew year, exportable.",
  "keywords": [
   "jewish",
   "year",
   "review",
   "calendar & dates",
   "סיכום שנה"
  ],
  "synonyms": [
   "year review"
  ],
  "typos": [
   "jewish year review"
  ],
  "hebrew": "סיכום שנה",
  "available": true
 }
];
  function normalize(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g, '')
      .replace(/['’`]/g, '')
      .replace(/[^a-z0-9\u05D0-\u05EA]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function editDistance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    var prev = []; var cur = [];
    for (var j = 0; j <= b.length; j++) prev[j] = j;
    for (var i = 1; i <= a.length; i++) {
      cur[0] = i;
      for (var k = 1; k <= b.length; k++) {
        cur[k] = Math.min(prev[k] + 1, cur[k - 1] + 1, prev[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
      }
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[b.length];
  }
  function isSubsequence(q, text) {
    var i = 0;
    for (var j = 0; j < text.length && i < q.length; j++) if (text[j] === q[i]) i++;
    return i === q.length;
  }
  function haystack(tool) {
    return normalize([tool.name, tool.catName, tool.desc, tool.hebrew]
      .concat(tool.keywords || [], tool.synonyms || [], tool.typos || []).join(' '));
  }
  function scoreTool(tool, query) {
    var q = normalize(query);
    if (!q) return 1;
    var name = normalize(tool.name);
    var syn = (tool.synonyms || []).map(normalize);
    var typos = (tool.typos || []).map(normalize);
    var hay = haystack(tool);
    var score = 0;
    if (name === q) score += 100;
    if (name.indexOf(q) === 0) score += 60;
    if (name.indexOf(q) >= 0) score += 45;
    if (syn.indexOf(q) >= 0) score += 55;
    if (typos.indexOf(q) >= 0) score += 50;
    if (tool.hebrew && normalize(tool.hebrew).indexOf(q) >= 0) score += 55;
    if (hay.indexOf(q) >= 0) score += 25;
    var tokens = q.split(' ').filter(Boolean);
    var words = hay.split(' ').filter(Boolean);
    var matched = 0;
    tokens.forEach(function (tok) {
      if (words.indexOf(tok) >= 0) { matched++; score += 12; return; }
      if (words.some(function (w) { return w.indexOf(tok) === 0; })) { matched++; score += 8; return; }
      var limit = tok.length >= 7 ? 2 : 1;
      if (tok.length >= 4 && words.some(function (w) { return editDistance(tok, w) <= limit; })) { matched++; score += 6; return; }
      if (tok.length >= 3 && isSubsequence(tok, hay.replace(/ /g, ''))) { matched++; score += 2; }
    });
    if (tokens.length && matched === 0) return 0;
    if (tokens.length > 1 && matched < tokens.length) score -= (tokens.length - matched) * 15;
    return score;
  }
  function searchJewishTools(query, registry) {
    var list = registry || REGISTRY;
    if (!normalize(query)) return list.slice();
    return list.map(function (tool) { return { tool: tool, score: scoreTool(tool, query) }; })
      .filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score || a.tool.n - b.tool.n; })
      .map(function (r) { return r.tool; });
  }
  var api = { registry: REGISTRY, categories: CATEGORIES, search: searchJewishTools, scoreTool: scoreTool, normalize: normalize,
    liveCount: REGISTRY.filter(function (t) { return t.available; }).length, totalCount: REGISTRY.length };
  if (typeof window !== 'undefined') window.LazerJewishRegistry = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
