// theatre-bd — app logic (offline, localStorage only, zero network requests)
(function () {
  'use strict';
  var KEY = 'theatre-bd-v1';
  var BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  var $ = function (id) { return document.getElementById(id); };

  function defaultState() {
    return { lang: 'en', favs: {}, seen: {}, visit: {}, log: [], quizBest: 0 };
  }
  var state = defaultState();
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var p = JSON.parse(raw); if (p && typeof p === 'object') state = Object.assign(defaultState(), p); }
  } catch (e) { /* corrupted storage -> fresh state */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  function t() { return I18N[state.lang]; }
  function bnDigits(s) {
    if (state.lang !== 'bn') return String(s);
    return String(s).replace(/[0-9]/g, function (d) { return BN_DIGITS[+d]; });
  }
  function nameOf(o) { return state.lang === 'bn' ? o.bn : o.en; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function validDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
    var parts = s.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.getFullYear() === parts[0] && d.getMonth() === parts[1] - 1 && d.getDate() === parts[2];
  }

  function renderText() {
    var L = t();
    $('tagline').textContent = L.tagline;
    $('lang-btn').textContent = L.langBtn;
    $('intro-title').textContent = L.introTitle;
    $('intro-sub').textContent = L.introSub;
    $('troupes-title').textContent = L.troupesTitle;
    $('troupes-sub').textContent = L.troupesSub;
    $('troupe-search').placeholder = L.searchPh;
    $('fav-only-btn').textContent = L.favOnly;
    $('plays-title').textContent = L.playsTitle;
    $('plays-sub').textContent = L.playsSub;
    $('plays-search').placeholder = L.searchPh;
    $('venues-title').textContent = L.venuesTitle;
    $('venues-sub').textContent = L.venuesSub;
    $('timeline-title').textContent = L.timelineTitle;
    $('visit-title').textContent = L.visitTitle;
    $('visit-sub').textContent = L.visitSub;
    $('visit-h').textContent = L.visitSteps;
    $('log-h').textContent = L.logTitle;
    $('log-date-label').textContent = L.logDate;
    $('log-note').placeholder = L.logNote;
    $('log-add').textContent = L.logAdd;
    $('quiz-title').textContent = L.quizTitle;
    $('quiz-best-label').textContent = L.quizBest;
    $('gloss-title').textContent = L.glossTitle;
    $('gloss-search').placeholder = L.glossPh;
    $('data-title').textContent = L.dataTitle;
    $('export-btn').textContent = L.exportBtn;
    $('import-btn').textContent = L.importBtn;
    $('erase-btn').textContent = L.eraseBtn;
    $('sources-title').textContent = L.sourcesTitle;
    $('sources-text').textContent = L.sourcesText;
    $('footer-text').textContent = L.footer;
    $('quiz-best').textContent = bnDigits(state.quizBest) + ' / ' + bnDigits(10);
    document.documentElement.lang = state.lang === 'bn' ? 'bn' : 'en';
  }

  function renderStats() {
    var L = t();
    var vals = [TROUPES.length, PLAYS.length, VENUES.length, QUIZ.length];
    $('stats-grid').innerHTML = vals.map(function (v, i) {
      return '<div class="stat"><div class="stat-n">' + bnDigits(v) + '</div><div class="stat-l">' + esc(L.stats[i]) + '</div></div>';
    }).join('');
  }

  // ---------- troupes explorer ----------
  var troupeEra = 'all', favOnly = false;
  function eraLabel(e) {
    var L = t();
    return e === 'pre71' ? L.eraPre : e === 'post71' ? L.eraPost : e === 'modern' ? L.eraModern : L.eraAll;
  }
  function renderEraChips() {
    var L = t();
    var eras = ['all', 'pre71', 'post71', 'modern'];
    $('era-chips').innerHTML = eras.map(function (e) {
      return '<button type="button" class="chip' + (troupeEra === e ? ' on' : '') + '" data-era="' + e + '">' + esc(eraLabel(e)) + '</button>';
    }).join('');
    document.querySelectorAll('#era-chips .chip').forEach(function (c) {
      c.addEventListener('click', function () { troupeEra = c.getAttribute('data-era'); renderEraChips(); renderTroupes(); });
    });
    $('fav-only-btn').classList.toggle('on', favOnly);
  }
  function renderTroupes() {
    var L = t();
    var q = ($('troupe-search').value || '').trim().toLowerCase();
    var list = TROUPES.filter(function (tr) {
      if (troupeEra !== 'all' && tr.era !== troupeEra) return false;
      if (favOnly && !state.favs[tr.id]) return false;
      if (!q) return true;
      return (tr.en + ' ' + tr.bn + ' ' + tr.founderEn + ' ' + tr.founderBn + ' ' + tr.playsEn + ' ' + tr.playsBn + ' ' + tr.noteEn + ' ' + tr.noteBn).toLowerCase().indexOf(q) !== -1;
    });
    $('troupes-list').innerHTML = list.length ? list.map(function (tr) {
      var fav = !!state.favs[tr.id];
      return '<article class="work-card" data-troupe="' + tr.id + '">' +
        '<div class="site-head"><span class="site-year">' + bnDigits(tr.year) + '</span>' +
        '<span class="site-type">' + esc(eraLabel(tr.era)) + '</span></div>' +
        '<h3>' + esc(nameOf(tr)) + '</h3>' +
        '<p class="site-meta">' + esc(L.founder) + ': ' + esc(state.lang === 'bn' ? tr.founderBn : tr.founderEn) + ' · ' + esc(L.base) + ': ' + esc(state.lang === 'bn' ? tr.cityBn : tr.cityEn) + '</p>' +
        '<p>' + esc(state.lang === 'bn' ? tr.noteBn : tr.noteEn) + '</p>' +
        '<p><strong>' + esc(state.lang === 'bn' ? tr.playsBn : tr.playsEn) + '</strong></p>' +
        '<div class="visit-row">' +
        '<button type="button" class="btn small' + (fav ? ' on' : '') + '" data-fav="' + tr.id + '">' + esc(fav ? L.favRemove : L.favAdd) + '</button>' +
        '</div></article>';
    }).join('') : '<p class="empty">' + esc(L.empty) + '</p>';
    document.querySelectorAll('[data-fav]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-fav');
        if (state.favs[id]) delete state.favs[id]; else state.favs[id] = true;
        save(); renderTroupes();
      });
    });
  }

  // ---------- plays explorer ----------
  var playTheme = 'all';
  function themeLabel(th) {
    var L = t();
    return th === 'language' ? L.themeLanguage : th === 'liberation' ? L.themeLiberation : th === 'folk' ? L.themeFolk : th === 'social' ? L.themeSocial : th === 'classic' ? L.themeClassic : L.themeAll;
  }
  function renderThemeChips() {
    var themes = ['all', 'language', 'liberation', 'folk', 'social', 'classic'];
    $('theme-chips').innerHTML = themes.map(function (th) {
      return '<button type="button" class="chip' + (playTheme === th ? ' on' : '') + '" data-theme="' + th + '">' + esc(themeLabel(th)) + '</button>';
    }).join('');
    document.querySelectorAll('#theme-chips .chip').forEach(function (c) {
      c.addEventListener('click', function () { playTheme = c.getAttribute('data-theme'); renderThemeChips(); renderPlays(); });
    });
  }
  function renderPlays() {
    var L = t();
    var q = ($('plays-search').value || '').trim().toLowerCase();
    var list = PLAYS.filter(function (pl) {
      if (playTheme !== 'all' && pl.theme !== playTheme) return false;
      if (!q) return true;
      return (pl.en + ' ' + pl.bn + ' ' + pl.playwrightEn + ' ' + pl.playwrightBn + ' ' + pl.descEn + ' ' + pl.descBn).toLowerCase().indexOf(q) !== -1;
    });
    $('plays-list').innerHTML = list.length ? list.map(function (pl) {
      var seen = !!state.seen[pl.id];
      return '<article class="work-card' + (seen ? ' seen' : '') + '" data-play="' + pl.id + '">' +
        '<div class="site-head"><span class="site-year">' + (pl.year ? bnDigits(pl.year) : esc(L.yearUnknown)) + '</span>' +
        '<span class="site-type">' + esc(themeLabel(pl.theme)) + '</span></div>' +
        '<h3>' + esc(nameOf(pl)) + '</h3>' +
        '<p class="site-meta">' + esc(L.playwright) + ': ' + esc(state.lang === 'bn' ? pl.playwrightBn : pl.playwrightEn) + ' · ' + esc(L.firstStaged) + ': ' + esc(state.lang === 'bn' ? pl.firstBn : pl.firstEn) + '</p>' +
        '<p>' + esc(state.lang === 'bn' ? pl.descBn : pl.descEn) + '</p>' +
        '<div class="visit-row">' +
        '<button type="button" class="btn small' + (seen ? ' on' : '') + '" data-seen="' + pl.id + '">' + esc(seen ? '✓ ' + L.seenDone : L.seenLabel) + '</button>' +
        '</div></article>';
    }).join('') : '<p class="empty">' + esc(L.empty) + '</p>';
    document.querySelectorAll('[data-seen]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-seen');
        if (state.seen[id]) delete state.seen[id]; else state.seen[id] = true;
        save(); renderPlays(); renderVisit();
      });
    });
  }

  // ---------- venues ----------
  function renderVenues() {
    var L = t();
    $('venues-list').innerHTML = VENUES.map(function (v) {
      return '<article class="work-card" data-venue="' + v.id + '">' +
        '<div class="site-head"><span class="site-year">' + (v.seats ? bnDigits(v.seats) + ' ' + esc(L.seats) : esc(L.seatsUnknown)) + '</span>' +
        '<span class="site-type">' + (v.opened ? bnDigits(v.opened) : esc(L.yearUnknown)) + '</span></div>' +
        '<h3>' + esc(nameOf(v)) + '</h3>' +
        '<p class="site-meta">' + esc(state.lang === 'bn' ? v.areaBn : v.areaEn) + '</p>' +
        '<p>' + esc(state.lang === 'bn' ? v.noteBn : v.noteEn) + '</p></article>';
    }).join('');
  }

  function renderTimeline() {
    $('timeline-list').innerHTML = TIMELINE.map(function (e) {
      return '<li><span class="tl-year">' + bnDigits(e.year) + (e.year === 1980 ? 's' : '') + '</span><span>' +
        esc(state.lang === 'bn' ? e.bn : e.en) + '</span></li>';
    }).join('');
  }

  // ---------- visit planner + show log ----------
  function renderVisit() {
    var L = t();
    var doneVisit = VISIT_ITEMS.filter(function (p) { return state.visit[p.id]; }).length;
    var doneSeen = PLAYS.filter(function (pl) { return state.seen[pl.id]; }).length;
    var total = VISIT_ITEMS.length + PLAYS.length;
    var done = doneVisit + doneSeen;
    $('visit-fill').style.width = Math.round(done / total * 100) + '%';
    $('visit-status').textContent = bnDigits(doneSeen) + ' / ' + bnDigits(PLAYS.length) + ' ' +
      (state.lang === 'bn' ? 'নাটক দেখা হয়েছে' : 'plays seen') + ' · ' +
      bnDigits(doneVisit) + ' / ' + bnDigits(VISIT_ITEMS.length) + ' ' +
      (state.lang === 'bn' ? 'প্রস্তুতির ধাপ শেষ' : 'prep steps done');
    $('visit-list').innerHTML = VISIT_ITEMS.map(function (p) {
      return '<li><label><input type="checkbox" data-visit="' + p.id + '"' + (state.visit[p.id] ? ' checked' : '') + '> ' +
        esc(state.lang === 'bn' ? p.bn : p.en) + '</label></li>';
    }).join('');
    document.querySelectorAll('[data-visit]').forEach(function (c) {
      c.addEventListener('change', function () {
        state.visit[c.getAttribute('data-visit')] = c.checked; save(); renderVisit();
      });
    });
    var sel = $('log-play');
    sel.innerHTML = PLAYS.map(function (pl) {
      return '<option value="' + pl.id + '">' + esc(nameOf(pl)) + (pl.year ? ' (' + bnDigits(pl.year) + ')' : '') + '</option>';
    }).join('');
    $('log-list').innerHTML = state.log.length ? state.log.map(function (e, i) {
      var pl = PLAYS.filter(function (x) { return x.id === e.play; })[0];
      return '<li><strong>' + esc(pl ? nameOf(pl) : e.play) + '</strong> · ' + esc(e.date) +
        (e.note ? ' — ' + esc(e.note) : '') +
        ' <button type="button" class="btn small danger" data-log-del="' + i + '">×</button></li>';
    }).join('') : '<li class="empty">' + esc(L.logEmpty) + '</li>';
    document.querySelectorAll('[data-log-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.log.splice(+b.getAttribute('data-log-del'), 1); save(); renderVisit();
      });
    });
  }

  // ---------- quiz ----------
  var quizOrder = [], quizIdx = 0, quizScore = 0, quizActive = false;
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; } return a; }
  function renderQuiz() {
    var L = t();
    var box = $('quiz-box');
    if (!quizActive) {
      box.innerHTML = '<p>' + (state.lang === 'bn' ? 'বাংলাদেশের নাটক নিয়ে ১০টি প্রশ্ন। প্রতিটি উত্তরের পর একটি তথ্য দেখাবে।' : '10 questions on Bangladeshi theatre. Every answer comes with a fact.') + '</p>' +
        '<button type="button" class="btn" id="quiz-start">' + esc(L.quizStart) + '</button>';
      $('quiz-start').addEventListener('click', function () {
        quizOrder = shuffle(QUIZ.map(function (_, i) { return i; })); quizIdx = 0; quizScore = 0; quizActive = true; renderQuiz();
      });
      return;
    }
    if (quizIdx >= quizOrder.length) {
      if (quizScore > state.quizBest) { state.quizBest = quizScore; save(); }
      $('quiz-best').textContent = bnDigits(state.quizBest) + ' / ' + bnDigits(10);
      box.innerHTML = '<p class="quiz-score">' + (state.lang === 'bn' ? 'আপনার স্কোর: ' : 'Your score: ') +
        bnDigits(quizScore) + ' / ' + bnDigits(10) + '</p>' +
        '<button type="button" class="btn" id="quiz-restart">' + esc(L.quizRestart) + '</button>';
      $('quiz-restart').addEventListener('click', function () { quizActive = false; renderQuiz(); });
      return;
    }
    var q = QUIZ[quizOrder[quizIdx]];
    var opts = state.lang === 'bn' ? q.optsBn : q.optsEn;
    box.innerHTML = '<p class="quiz-q">' + bnDigits(quizIdx + 1) + ' / ' + bnDigits(10) + ' — ' + esc(state.lang === 'bn' ? q.qBn : q.qEn) + '</p>' +
      '<div class="opts">' + opts.map(function (o, i) { return '<button type="button" class="opt" data-opt="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>' +
      '<p class="quiz-fact" id="quiz-fact"></p>' +
      '<button type="button" class="btn" id="quiz-next" hidden>' + esc(L.quizNext) + '</button>';
    document.querySelectorAll('#quiz-box .opt').forEach(function (b) {
      b.addEventListener('click', function () {
        var picked = +b.getAttribute('data-opt');
        var okPick = picked === q.answer;
        if (okPick) quizScore++;
        document.querySelectorAll('#quiz-box .opt').forEach(function (o, i) {
          o.disabled = true;
          if (i === q.answer) o.classList.add('right');
          else if (i === picked) o.classList.add('wrong');
        });
        $('quiz-fact').textContent = (okPick ? L.quizCorrect : L.quizWrong) + (state.lang === 'bn' ? q.factBn : q.factEn);
        var nx = $('quiz-next');
        nx.hidden = false;
        nx.textContent = quizIdx === quizOrder.length - 1 ? (state.lang === 'bn' ? 'ফলাফল দেখুন' : 'See result') : L.quizNext;
        nx.addEventListener('click', function () { quizIdx++; renderQuiz(); });
      });
    });
  }

  // ---------- glossary ----------
  function renderGlossary() {
    var q = ($('gloss-search').value || '').trim().toLowerCase();
    var list = GLOSSARY.filter(function (g) {
      return !q || (g.termEn + ' ' + g.termBn + ' ' + g.defEn + ' ' + g.defBn).toLowerCase().indexOf(q) !== -1;
    });
    $('glossary-list').innerHTML = list.length ? list.map(function (g) {
      return '<details><summary>' + esc(state.lang === 'bn' ? g.termBn : g.termEn) + '</summary><p>' +
        esc(state.lang === 'bn' ? g.defBn : g.defEn) + '</p></details>';
    }).join('') : '<p class="empty">' + (state.lang === 'bn' ? 'কিছু পাওয়া যায়নি।' : 'No matching term.') + '</p>';
  }

  function renderAll() {
    renderText(); renderStats(); renderEraChips(); renderTroupes();
    renderThemeChips(); renderPlays(); renderVenues(); renderTimeline();
    renderVisit(); renderQuiz(); renderGlossary();
  }

  $('lang-btn').addEventListener('click', function () {
    state.lang = state.lang === 'en' ? 'bn' : 'en'; save(); renderAll();
  });
  $('troupe-search').addEventListener('input', renderTroupes);
  $('plays-search').addEventListener('input', renderPlays);
  $('fav-only-btn').addEventListener('click', function () { favOnly = !favOnly; renderEraChips(); renderTroupes(); });
  $('gloss-search').addEventListener('input', renderGlossary);
  $('log-add').addEventListener('click', function () {
    var play = $('log-play').value, date = $('log-date').value.trim(), note = $('log-note').value.trim();
    if (!play || !validDate(date)) { $('log-msg').textContent = t().logBad; return; }
    state.log.unshift({ play: play, date: date, note: note });
    if (!state.seen[play]) state.seen[play] = true;
    save(); $('log-note').value = ''; $('log-msg').textContent = t().logSaved;
    renderPlays(); renderVisit();
  });

  $('export-btn').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify({ app: 'theatre-bd', v: 1, exportedAt: new Date().toISOString(), state: state }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'theatre-bd-backup.json'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    $('data-msg').textContent = t().exportDone;
  });
  $('import-btn').addEventListener('click', function () { $('import-file').click(); });
  $('import-file').addEventListener('change', function (ev) {
    var f = ev.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var p = JSON.parse(r.result);
        if (!p || p.app !== 'theatre-bd' || !p.state || typeof p.state !== 'object') throw new Error('bad backup');
        state = Object.assign(defaultState(), p.state); save(); renderAll();
        $('data-msg').textContent = t().importDone;
      } catch (e) { $('data-msg').textContent = t().importBad; }
    };
    r.readAsText(f); ev.target.value = '';
  });
  var eraseArmed = false;
  $('erase-btn').addEventListener('click', function () {
    var L = t();
    if (!eraseArmed) {
      eraseArmed = true;
      $('data-msg').innerHTML = '';
      var span = document.createElement('span'); span.textContent = L.eraseAsk + ' ';
      var inp = document.createElement('input'); inp.type = 'text'; inp.id = 'erase-confirm'; inp.placeholder = 'DELETE'; inp.maxLength = 10;
      var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'btn danger small'; ok.id = 'erase-ok'; ok.textContent = L.eraseBtn;
      $('data-msg').append(span, inp, ok);
      inp.focus();
      ok.addEventListener('click', function () {
        if (inp.value.trim() === 'DELETE') {
          state = defaultState(); try { localStorage.removeItem(KEY); } catch (e) {}
          eraseArmed = false; quizActive = false; renderAll();
          $('data-msg').textContent = L.eraseDone;
        } else { $('data-msg').textContent = L.eraseCancel; eraseArmed = false; }
      });
    }
  });

  renderAll();
})();
