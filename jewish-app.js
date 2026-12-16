/* LAZER Jewish hub: registry, fuzzy search (English/Hebrew/
   transliteration/typos), category filters A-G, favourites/recent,
   lazy category modules, workspace copy/download/reset.
   Everything local: localStorage only, no tracking. */
(function () {
  'use strict';
  var VERSION = '1.73.0';
  var api = window.LazerJewishRegistry || { registry: [], categories: [], search: function () { return []; }, liveCount: 0, totalCount: 0 };
  var REG = api.registry;
  var CATS = api.categories;
  var $ = function (s) { return document.querySelector(s); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('vorhand-jewish:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('vorhand-jewish:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  // Favourites replaced pins: merge legacy pins into favourites once.
  var favourites = [];
  store.get('favourites', []).concat(store.get('pins', [])).forEach(function (id) {
    if (favourites.indexOf(id) < 0) favourites.push(id);
  });
  store.set('favourites', favourites);
  var recent = store.get('recent', []);
  var filter = 'All', favOnly = false, query = '';
  var loaded = {}, current = null, currentMount = null, mountToken = 0, pushedToolState = false, returnFocus = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function card(tool) {
    var c = el('article', 'card');
    c.appendChild(el('div', 'card-icon', tool.icon));
    c.appendChild(el('h3', null, tool.n + '. ' + tool.name));
    var meta = el('p', 'card-meta', tool.cat + ' · ' + tool.catName + (tool.hebrew ? ' · ' : ''));
    if (tool.hebrew) {
      var he = el('span', 'jewish-he', tool.hebrew);
      he.setAttribute('dir', 'rtl'); he.setAttribute('lang', 'he');
      meta.appendChild(he);
    }
    c.appendChild(meta);
    c.appendChild(el('p', null, tool.desc));
    var row = el('div', 'card-actions btn-group');
    var open = el('button', 'btn btn-primary', '▶ Open');
    open.type = 'button';
    open.addEventListener('click', function () { openTool(tool); });
    row.appendChild(open);
    var fav = favourites.indexOf(tool.id) >= 0;
    var pin = el('button', 'btn heart-btn', fav ? '❤️' : '🤍');
    pin.type = 'button';
    pin.setAttribute('data-heart', '');
    pin.setAttribute('data-fav-id', tool.id);
    pin.setAttribute('aria-pressed', fav);
    pin.setAttribute('aria-label', (fav ? 'Remove ' : 'Add ') + tool.name + (fav ? ' from favourites' : ' to favourites'));
    pin.addEventListener('click', function () { toggleFavourite(tool); });
    row.appendChild(pin);
    c.appendChild(row);
    return c;
  }

  function saveFavMeta(tool) {
    try {
      var meta = JSON.parse(localStorage.getItem('vorhand-favourites:meta') || '{}');
      meta['./#tool=' + tool.id] = { title: tool.name, icon: tool.icon, line: 'Jewish · ' + tool.catName };
      localStorage.setItem('vorhand-favourites:meta', JSON.stringify(meta));
    } catch (e) { /* ignore */ }
  }
  function toggleFavourite(tool) {
    var i = favourites.indexOf(tool.id);
    if (i >= 0) favourites.splice(i, 1);
    else { favourites.unshift(tool.id); saveFavMeta(tool); }
    store.set('favourites', favourites);
    syncStageHeart(); render();
    var btn = document.querySelector('[data-fav-id="' + tool.id + '"]');
    if (btn && document.activeElement === document.body) btn.focus({ preventScroll: true });
  }
  function syncStageHeart() {
    var b = $('#stage-heart'); if (!b || !current) return;
    var fav = favourites.indexOf(current.id) >= 0;
    b.textContent = fav ? '❤️ Favourited' : '🤍 Favourite';
    b.setAttribute('aria-pressed', fav);
  }

  function visibleTools() {
    var list = api.search(query, REG);
    if (favOnly) list = list.filter(function (t) { return favourites.indexOf(t.id) >= 0; });
    if (filter !== 'All') list = list.filter(function (t) { return t.cat === filter; });
    return list;
  }

  var CAT_DESC = {
    A: 'Siddur, brachot and prayer guides — Hebrew first, by nusach.',
    B: 'Halachic times of day for any date and place, opinions labelled.',
    C: 'Minyan times, shul rotas and community tools.',
    D: 'Hebrew calendar, parasha, Omer, holidays and dates.',
    E: 'Hebrew language learning, keyboard and transliteration help.',
    F: 'Home, kitchen, Shabbat preparation and food brachot.',
    G: 'Learning, mussar, quizzes and community life.'
  };
  function renderCatHead(list) {
    var head = $('#cat-head'); if (!head) return;
    var title = $('#all-title');
    if (filter === 'All' && !favOnly) {
      head.hidden = false;
      head.innerHTML = '';
      head.appendChild(el('h2', null, 'Explore all Jewish tools'));
      head.appendChild(el('p', null, REG.length + ' tools in ' + CATS.length + ' categories. Pick a category above to browse it on its own, or search — search works inside the chosen category too.'));
      if (title) title.textContent = 'All Jewish tools';
      return;
    }
    var cat = CATS.filter(function (c) { return c.id === filter; })[0];
    var name = favOnly ? '❤️ Your favourites' : (cat ? cat.id + ' · ' + cat.name : filter);
    var total = favOnly ? favourites.length : REG.filter(function (x) { return x.cat === filter; }).length;
    head.hidden = false; head.innerHTML = '';
    head.appendChild(el('h2', null, name));
    head.appendChild(el('p', null, (favOnly ? 'Your favourited tools, saved on this device.' : (CAT_DESC[filter] || ''))
      + ' Showing ' + list.length + ' of ' + total + (query ? ' matching your search in this category' : '') + '.'));
    var back = el('button', 'btn btn-ghost', '← Explore all categories');
    back.type = 'button';
    back.addEventListener('click', function () {
      filter = 'All'; favOnly = false;
      document.querySelectorAll('#filters .chip').forEach(function (x) {
        x.setAttribute('aria-pressed', x.dataset.fav ? 'false' : x.dataset.cat === 'All');
      });
      try { var u = new URL(location.href); u.searchParams.delete('cat'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
      render();
      var at = $('#all-title'); if (at) at.scrollIntoView();
    });
    head.appendChild(back);
    if (title) title.textContent = name;
  }
  function render() {
    var grid = $('#grid'); grid.innerHTML = '';
    var list = visibleTools();
    list.forEach(function (t) { grid.appendChild(card(t)); });
    $('#empty').hidden = list.length > 0;
    var liveShown = list.filter(function (t) { return t.available; }).length;
    $('#count').textContent = list.length + ' of ' + REG.length + ' Jewish tools'
      + ' (' + liveShown + ' live' + (filter !== 'All' ? ' · Category ' + filter : '') + ')';
    var seen = {}, pr = [];
    favourites.concat(recent).forEach(function (id) {
      if (!seen[id]) {
        seen[id] = 1;
        var t = REG.filter(function (x) { return x.id === id; })[0];
        if (t) pr.push(t);
      }
    });
    var pg = $('#pinned-grid'); pg.innerHTML = '';
    pr.slice(0, 8).forEach(function (t) { pg.appendChild(card(t)); });
    $('#pinned-title').textContent = '❤️ Your favourites (' + favourites.length + ') & recent';
    var pe = $('#pinned-empty'); if (pe) pe.hidden = pr.length > 0;
    $('#pinned-section').hidden = !!query || filter !== 'All' || favOnly;
    renderCatHead(list);
  }

  function filters() {
    var box = $('#filters');
    var all = [{ id: 'All', name: 'All' }].concat(CATS.map(function (c) {
      return { id: c.id, name: c.id + ' ' + c.name + ' (' + REG.filter(function (t) { return t.cat === c.id; }).length + ')' };
    }));
    function syncChips() {
      box.querySelectorAll('.chip').forEach(function (x) {
        x.setAttribute('aria-pressed', x.dataset.fav ? favOnly : x.dataset.cat === filter);
      });
    }
    all.forEach(function (cat) {
      var b = el('button', 'chip', cat.name);
      b.type = 'button';
      b.dataset.cat = cat.id;
      b.setAttribute('aria-pressed', cat.id === filter);
      b.addEventListener('click', function () {
        filter = cat.id; syncChips();
        try {
          var u = new URL(location.href);
          if (cat.id === 'All') u.searchParams.delete('cat'); else u.searchParams.set('cat', cat.id);
          history.replaceState(history.state, '', u.pathname + u.search + u.hash);
        } catch (e) { /* ignore */ }
        render();
      });
      box.appendChild(b);
    });
    var favChip = el('button', 'chip', '❤️ Favourites');
    favChip.type = 'button'; favChip.dataset.fav = '1';
    favChip.setAttribute('aria-pressed', 'false');
    favChip.addEventListener('click', function () { favOnly = !favOnly; syncChips(); render(); });
    box.appendChild(favChip);
  }

  function setStatus(msg, kind) {
    var s = $('#stage-status');
    s.textContent = msg || '';
    s.style.color = kind === 'error' ? 'var(--red,#ff9d9d)' : '';
  }

  function outputEl() { return document.querySelector('#stage-root [data-output]'); }

  var helpers = {
    setStatus: setStatus,
    copy: async function () {
      var out = outputEl();
      var text = out ? out.value : '';
      if (!text) { setStatus('Nothing to copy yet.', 'error'); return; }
      try {
        await navigator.clipboard.writeText(text);
        setStatus('Copied.', 'ok');
      } catch (e) {
        if (out) { out.focus(); out.select(); }
        setStatus('Copy blocked by the browser — the output is selected, press Ctrl/Cmd+C.', 'error');
      }
    },
    download: function () {
      var out = outputEl();
      var text = out ? out.value : '';
      if (!text) { setStatus('Nothing to download yet.', 'error'); return; }
      var name = (out && out.dataset.filename) || ((current ? current.id : 'jewish-tool') + '.txt');
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      setStatus('Downloaded ' + name + '.', 'ok');
    },
    scheduleAlert: function (opts) {
      var delay = Math.max(0, opts.at - Date.now());
      var timer = setTimeout(function () {
        setStatus('🔔 ' + opts.title + ' — ' + (opts.body || ''), 'ok');
        try {
          if (window.Notification && Notification.permission === 'granted') {
            new Notification(opts.title, { body: opts.body || '', tag: opts.tag || 'lazer-jewish' });
          }
        } catch (e) { /* in-page status already shown */ }
        if (opts.onFire) opts.onFire();
      }, delay);
      try {
        if (window.Notification && Notification.permission === 'default') Notification.requestPermission();
      } catch (e) { /* ignore */ }
      return function () { clearTimeout(timer); };
    },
    alarm: function (opts) { setStatus('🔔 ' + opts.title + ' — ' + (opts.body || ''), 'ok'); }
  };

  function loadCategory(cat) {
    var file = './jewish-' + cat.toLowerCase() + '.js?v=' + VERSION;
    if (!loaded[cat]) {
      loaded[cat] = import(file).catch(function (e) {
        delete loaded[cat];
        throw new Error('Could not load Category ' + cat + ' module (' + e.message + ')');
      });
    }
    return loaded[cat];
  }

  function openTool(tool, opts) {
    opts = opts || {};
    if (!tool.available) { setStatus(tool.name + ' is unavailable.', 'error'); return; }
    if (!current && document.activeElement && document.activeElement !== document.body) returnFocus = document.activeElement;
    current = tool;
    recent = [tool.id].concat(recent.filter(function (id) { return id !== tool.id; })).slice(0, 12);
    store.set('recent', recent);
    var stage = $('#stage');
    stage.hidden = false;
    document.body.classList.add('stage-open');
    $('#stage-title').textContent = tool.icon + ' ' + tool.n + '. ' + tool.name;
    syncStageHeart();
    $('#stage-desc').textContent = tool.desc;
    setStatus('Loading…');
    try { if (opts.push !== false && location.hash !== '#tool=' + tool.id) { history.pushState({ lazerJewishTool: tool.id }, '', '#tool=' + tool.id); pushedToolState = true; } } catch (e) { /* ignore */ }
    stage.scrollIntoView({ behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    mountCurrent();
  }

  function mountCurrent() {
    var token = ++mountToken;
    if (currentMount && currentMount.cleanup) try { currentMount.cleanup(); } catch (e) { /* ignore */ }
    currentMount = null;
    var stageRoot = $('#stage-root');
    stageRoot.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'stage-tool-root';
    root.dataset.toolId = tool.id;
    stageRoot.appendChild(root);
    var tool = current;
    loadCategory(tool.module || tool.cat).then(function (mod) {
      if (token !== mountToken || current !== tool) return;
      var mount = mod.mountJewishA || mod.mountJewishB || mod.mountJewishC || mod.mountJewishD || mod.mountJewishE || mod.mountJewishF || mod.mountJewishG || mod.default;
      if (!mount) { setStatus('This tool failed to load — press Reset to retry.', 'error'); return; }
      var scoped = Object.assign({}, helpers, {
        setStatus: function (msg, kind) { if (token === mountToken && current === tool) setStatus(msg, kind); },
        copy: function () { if (token === mountToken && current === tool) return helpers.copy(); },
        download: function () { if (token === mountToken && current === tool) return helpers.download(); }
      });
      return Promise.resolve(mount(tool.id, root, scoped)).then(function (m) {
        if (token !== mountToken || current !== tool) { if (m && m.cleanup) try { m.cleanup(); } catch (e) { /* ignore */ } return; }
        currentMount = m || {};
        if (!$('#stage-status').textContent || $('#stage-status').textContent === 'Loading…') setStatus('');
        // Focus the title, not the first field: no surprise mobile keyboard.
        var title = $('#stage-title');
        if (title) try { title.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      });
    }).catch(function (e) { if (token === mountToken && current === tool) setStatus(e.message, 'error'); });
  }

  function closeTool(opts) {
    opts = opts || {};
    mountToken++;
    if (currentMount && currentMount.cleanup) try { currentMount.cleanup(); } catch (e) { /* ignore */ }
    currentMount = null; current = null;
    $('#stage').hidden = true;
    document.body.classList.remove('stage-open');
    $('#stage-root').innerHTML = '';
    setStatus('');
    if (!opts.fromPop) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } }
    pushedToolState = false;
    render();
    var target = returnFocus && returnFocus.isConnected ? returnFocus : $('#all-title');
    returnFocus = null;
    if (target) { target.scrollIntoView({ block: 'start' }); if (target.focus) try { target.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  function backFromTool() {
    if (pushedToolState) { pushedToolState = false; history.back(); }
    else closeTool();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var live = api.liveCount, total = api.totalCount;
    var lc = $('#live-count'); if (lc) lc.textContent = live + ' LIVE';
    var ll = $('#live-line'); if (ll) ll.textContent = live + ' tools live now';
    var fc = $('#foot-count'); if (fc) fc.textContent = live + ' of ' + total + ' Jewish tools live';
    try { var catParam = new URLSearchParams(location.search).get('cat'); if (catParam && CATS.some(function (c) { return c.id === catParam; })) filter = catParam; } catch (e) { /* ignore */ }
    filters(); render();
    if (filter !== 'All') { var at = $('#all-title'); if (at) at.scrollIntoView(); }
    var search = $('#jewish-search');
    search.addEventListener('input', function () {
      query = search.value;
      $('#search-clear').hidden = !query;
      document.body.classList.toggle('searching', !!query);
      render();
    });
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var first = visibleTools()[0]; if (first) openTool(first); }
    });
    $('#search-clear').addEventListener('click', function () {
      query = ''; search.value = ''; $('#search-clear').hidden = true; document.body.classList.remove('searching'); render(); search.focus();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== search
        && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
        e.preventDefault(); search.focus();
      }
      if (e.key === 'Escape' && current && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) backFromTool();
    });
    $('#stage-close').addEventListener('click', backFromTool);
    var heartBtn = $('#stage-heart'); if (heartBtn) heartBtn.addEventListener('click', function () { if (current) toggleFavourite(current); });
    window.addEventListener('popstate', function () {
      var m = location.hash.match(/tool=([\w-]+)/);
      if (m) { var t = REG.filter(function (x) { return x.id === m[1] && x.available; })[0]; if (t && (!current || current.id !== t.id)) openTool(t, { push: false }); }
      else if (current) closeTool({ fromPop: true });
    });
    window.addEventListener('hashchange', function () {
      var m = location.hash.match(/tool=([\w-]+)/);
      if (m) { var t = REG.filter(function (x) { return x.id === m[1] && x.available; })[0]; if (t && (!current || current.id !== t.id)) openTool(t, { push: false }); }
    });
    $('#stage-reset').addEventListener('click', function () { if (current) { setStatus('Reset.'); mountCurrent(); } });
    $('#stage-copy').addEventListener('click', function () { helpers.copy(); });
    $('#stage-download').addEventListener('click', function () { helpers.download(); });
    var themeBtn = $('#theme-toggle');
    function themeLabel() {
      var light = document.documentElement.dataset.theme === 'light';
      $('#theme-toggle-icon').textContent = light ? '🌙' : '☀';
      $('#theme-toggle-label').textContent = light ? 'Dark' : 'Light';
      themeBtn.setAttribute('aria-pressed', light);
      themeBtn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', light ? '#eef5f0' : '#050a07');
    }
    themeLabel();
    themeBtn.addEventListener('click', function () {
      var next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('vorhand-tools:theme', next); } catch (e) { /* ignore */ }
      themeLabel();
    });
    var m = location.hash.match(/tool=([\w-]+)/);
    if (m) {
      var t = REG.filter(function (x) { return x.id === m[1] && x.available; })[0];
      if (t) openTool(t, { push: false });
      else {
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
        setStatus('That Jewish tool link was not found — browse or search below.', 'error');
        var st = $('#stage'); if (st) st.hidden = false;
      }
    }
  });

  window.LazerJewishHub = { registry: REG, version: VERSION, liveCount: api.liveCount };
})();
