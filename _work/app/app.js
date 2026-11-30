/*
 * Gebruikersinterface (specs 001-004). De quiz zelf draait in het geheugen; alleen de scores per
 * onderwerp en niveau en het gekozen niveau worden in deze browser bewaard (localStorage, spec 004).
 */
(function () {
  'use strict';

  var QUESTIONS_URL = '../questions/claude-questions.json';
  var appEl = document.getElementById('app');

  var data = null;   // { topics, skipped }
  var round = null;  // lopende QuizRound
  var results = {};  // laatst afgeronde resultaat per onderwerp en niveau; wordt in de browser bewaard (spec 004)
  var level = 'easy'; // gekozen niveau: 'easy' (makkelijk), 'hard' (moeilijk) of 'mix'

  var LEVEL_LABELS = { easy: 'Makkelijk', hard: 'Moeilijk', mix: 'Mix' };
  var LEVEL_HINTS = {
    easy: 'Tien makkelijke vragen: basisbegrippen en duidelijke situaties.',
    hard: 'Tien moeilijke vragen: scenario\'s, afwegingen en nuances.',
    mix: 'Tien vragen: vijf makkelijke en vijf moeilijke door elkaar.'
  };
  var LEVEL_ICONS = { easy: '🌱', hard: '🔥', mix: '🎲' };

  // Bewaren in deze browser (spec 004). Mislukt het (privémodus, uitgeschakeld), dan werkt de quiz
  // gewoon door en wordt dat gemeld.
  var STORAGE_KEY = 'claude-quiz-state-v1';
  var storageOk = true;      // false zodra lezen of schrijven mislukt
  var restoredNotice = 0;    // aantal teruggezette resultaten, eenmalig gemeld
  var confirmClear = false;  // wachten op bevestiging voor "Resultaten wissen"
  var touched = {};          // eenheden die in deze sessie zijn afgerond: alleen die worden bij het opslaan vervangen
  var storageBlocked = false; // er staat al iets bewaard van een andere versie: dat blijft onaangeraakt
  var clearFailed = false;   // wissen is mislukt: eenmalig melden

  function readStorage() {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { storageOk = false; return null; }
  }
  // Voegt samen met wat er al bewaard is (ander tabblad, genegeerde onderdelen) in plaats van alles te overschrijven.
  function saveState() {
    try {
      var merged = Quiz.mergeState(window.localStorage.getItem(STORAGE_KEY), { level: level, results: results }, touched);
      if (merged.blocked) { storageBlocked = true; return; }
      window.localStorage.setItem(STORAGE_KEY, merged.text);
    } catch (e) { storageOk = false; }
  }
  // Geeft true als het wissen gelukt is (review-punt 2).
  function clearState() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (e) {
      storageOk = false;
      return false;
    }
  }

  // Alleen sier: pictogrammen per onderwerp. Ze staan niet in het vragenbestand en zijn voor
  // schermlezers verborgen; de naam van het onderwerp staat altijd ook als tekst.
  var TOPIC_ICONS = { prompting: '✍️', context: '🧠', reliability: '🎯', tools: '🛠️', responsible: '🛡️' };
  var DEFAULT_ICON = '📘';
  var LETTERS = ['A', 'B', 'C', 'D'];

  function decor(className, text) {
    return el('span', { class: className, 'aria-hidden': 'true', text: text });
  }

  // Alleen sier: een korte regen van confetti bij een hoge score. Het staat uit voor wie
  // verminderde beweging heeft ingesteld, is voor schermlezers verborgen en vangt geen klikken op.
  function confetti() {
    if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    var colors = ['#4f46e5', '#7c3aed', '#db2777', '#f59e0b', '#10b981', '#06b6d4'];
    var box = el('div', { class: 'confetti', 'aria-hidden': 'true' });
    for (var i = 0; i < 40; i++) {
      box.appendChild(el('i', {
        style: 'left:' + Math.round(Math.random() * 100) + '%;' +
          'background:' + colors[i % colors.length] + ';' +
          'animation-duration:' + (2 + Math.random() * 2).toFixed(2) + 's;' +
          'animation-delay:' + (Math.random() * 0.8).toFixed(2) + 's'
      }));
    }
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 5000);
  }

  // Kleine helper om elementen te bouwen. Tekst gaat via textContent, nooit via innerHTML.
  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (key) {
      var value = props[key];
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key.indexOf('on') === 0) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    });
    (children || []).forEach(function (child) {
      if (child) node.appendChild(child);
    });
    return node;
  }

  function render(nodes) {
    appEl.replaceChildren.apply(appEl, nodes);
    var focusTarget = appEl.querySelector('[data-autofocus]') || appEl;
    focusTarget.focus();
  }

  function topicById(id) {
    return data.topics.filter(function (t) { return t.id === id; })[0];
  }

  // --- Scherm: niveau- en onderwerpkeuze (FR-001) -----------------------------
  // focusLevel: na het wisselen van niveau blijft de focus op de niveauknop staan.
  function showTopics(focusLevel) {
    round = null;
    var nodes = [el('h2', { text: 'Kies een niveau en een onderwerp', tabindex: '-1', 'data-autofocus': '' })];
    // De focus blijft op de niveauknop na het wisselen, en gaat naar de bevestiging bij "Resultaten wissen".
    if (focusLevel || confirmClear) nodes[0].removeAttribute('data-autofocus');

    // Keuze tussen makkelijk en moeilijk
    var switcher = el('div', { class: 'level-switch', role: 'group', 'aria-label': 'Kies het niveau' },
      Quiz.LEVELS.map(function (l) {
        var active = l === level;
        var props = {
          type: 'button',
          class: 'level-btn level-' + l + (active ? ' is-active' : ''),
          'aria-pressed': active ? 'true' : 'false',
          onclick: function () { level = l; saveState(); showTopics(true); }
        };
        if (focusLevel && active) props['data-autofocus'] = '';
        return el('button', props, [
          decor('icon', LEVEL_ICONS[l]),
          el('span', { class: 'level-name', text: LEVEL_LABELS[l] })
        ]);
      })
    );
    nodes.push(switcher);
    nodes.push(el('p', { class: 'hint level-hint', text: LEVEL_HINTS[level] }));

    if (data.skipped.length > 0) { // EC-2: ongeldige vragen worden gemeld
      nodes.push(el('p', {
        class: 'notice',
        role: 'status',
        text: data.skipped.length + (data.skipped.length === 1 ? ' vraag is' : ' vragen zijn') +
          ' overgeslagen omdat ze niet geldig zijn: ' + data.skipped.join(', ') + '.'
      }));
    }

    // Voortgang per onderwerp op dit niveau; het zwakste onderwerp wordt binnen het niveau bepaald.
    var units = Quiz.unitsFor(data.topics, level);
    if (restoredNotice > 0) { // eenmalige melding na het terugzetten
      nodes.push(el('p', {
        class: 'notice saved',
        role: 'status',
        text: 'Je resultaten van eerdere sessies zijn teruggezet (' + restoredNotice + ').'
      }));
      restoredNotice = 0;
    }
    if (clearFailed) {
      nodes.push(el('p', {
        class: 'notice',
        role: 'status',
        text: 'Het wissen is niet gelukt: de bewaarde resultaten staan nog in je browser en komen bij de volgende sessie terug.'
      }));
      clearFailed = false;
    } else if (!storageOk) {
      nodes.push(el('p', {
        class: 'notice',
        role: 'status',
        text: 'Je resultaten kunnen in deze browser niet worden bewaard; ze zijn weg zodra je de pagina sluit.'
      }));
    }
    if (storageBlocked) {
      nodes.push(el('p', {
        class: 'notice',
        role: 'status',
        text: 'Er staan bewaarde resultaten van een andere versie van deze quiz. Die blijven ongemoeid; je nieuwe resultaten worden niet bewaard.'
      }));
    }

    var progressById = {};
    Quiz.buildProgress(units, results).forEach(function (p) { progressById[p.topicId] = p; });

    var list = el('ul', { class: 'list topics' });
    units.forEach(function (unit) {
      var count = unit.count;
      var empty = count === 0; // EC-3
      var p = progressById[unit.id];
      var status;
      var pillClass = 'tag pill todo';
      // Voortgang per onderwerp (spec 002, FR-007 t/m FR-009); goed/fout/zwakste ook als tekst (NFR-004).
      if (p.status === 'done') {
        status = p.correctCount + ' van ' + p.totalCount + ' goed';
        pillClass = 'tag pill done';
        if (p.isWeakest) { status += ' · zwakste onderwerp'; pillClass = 'tag pill weakest'; }
      } else {
        status = 'nog niet gedaan';
      }
      var classes = p.isWeakest ? 'topic is-weakest' : 'topic';
      var button = el('button', {
        type: 'button',
        class: classes,
        onclick: function () { startTopic(unit.topicId); }
      }, [
        decor('icon', TOPIC_ICONS[unit.topicId] || DEFAULT_ICON),
        el('span', { class: 'topic-body' }, [
          el('span', { class: 'topic-name', text: empty ? unit.name + ' (geen vragen beschikbaar)' : unit.name + ' (' + count + ' vragen)' }),
          el('span', { class: pillClass, text: status })
        ])
      ]);
      if (empty) button.disabled = true;
      list.appendChild(el('li', {}, [button]));
    });
    nodes.push(list);

    // Bewaarde resultaten kunnen worden gewist; eerst vragen we om bevestiging.
    if (Object.keys(results).length > 0 || storageBlocked) {
      if (confirmClear) {
        nodes.push(el('div', { class: 'clear-box', role: 'group', 'aria-label': 'Resultaten wissen' }, [
          el('p', { text: 'Alle bewaarde resultaten wissen? Dit kan niet ongedaan worden gemaakt.' + (storageBlocked ? ' Hiermee verdwijnen ook de bewaarde gegevens van de andere versie.' : '') }),
          el('div', { class: 'actions' }, [
            el('button', { type: 'button', class: 'danger', 'data-autofocus': '', text: 'Ja, wis alles', onclick: clearAll }),
            el('button', { type: 'button', class: 'secondary', text: 'Annuleren', onclick: function () { confirmClear = false; showTopics(); } })
          ])
        ]));
      } else {
        nodes.push(el('div', { class: 'actions' }, [
          el('button', { type: 'button', class: 'secondary', text: 'Resultaten wissen', onclick: function () { confirmClear = true; showTopics(); } })
        ]));
      }
    }
    if (storageOk && !storageBlocked) {
      nodes.push(el('p', { class: 'hint small', text: 'Je resultaten worden bewaard in deze browser, op dit apparaat.' }));
    }
    render(nodes);
  }

  // Het geheugen wordt alleen leeggemaakt als het wissen in de opslag gelukt is; anders blijven de
  // resultaten zichtbaar en melden we dat het niet gelukt is (ze zouden anders bij de volgende sessie terugkomen).
  function clearAll() {
    confirmClear = false;
    if (clearState()) {
      results = {};
      touched = {};
      storageBlocked = false;
    } else {
      clearFailed = true;
    }
    showTopics();
  }

  // --- Quiz starten (FR-002) -------------------------------------------------
  function startTopic(topicId) {
    var topic = topicById(topicId);
    round = Quiz.createRound(topic, level);
    if (!round) { showTopics(); return; }
    showQuestion(null);
  }

  // --- Scherm: één vraag (FR-003 t/m FR-006, FR-008 t/m FR-011) ---------------
  // result is null zolang er nog niet is geantwoord.
  function showQuestion(result) {
    var q = Quiz.currentQuestion(round);
    var p = Quiz.progress(round);
    var topic = topicById(round.topicId);

    // Na het antwoord gaat de focus naar "Volgende vraag"; bij een nieuwe vraag naar de vraag zelf.
    var questionProps = { class: 'question', text: q.text, tabindex: '-1' };
    if (!result) questionProps['data-autofocus'] = '';
    // Voortgangsbalk: het aantal beantwoorde vragen (de huidige telt mee zodra hij is beantwoord).
    var answeredCount = p.current - 1 + (result ? 1 : 0);
    var bar = el('div', {
      class: 'bar',
      role: 'progressbar',
      'aria-label': 'Voortgang in de quiz',
      'aria-valuemin': '0',
      'aria-valuemax': String(p.total),
      'aria-valuenow': String(answeredCount)
    }, [
      el('div', { class: 'bar-fill', style: 'width:' + Math.round(answeredCount / p.total * 100) + '%' })
    ]);
    var nodes = [
      el('p', { class: 'progress', text: topic.name + ' · ' + LEVEL_LABELS[round.level] + ' · Vraag ' + p.current + ' van ' + p.total }),
      bar,
      el('div', { class: 'question-card' }, [
        decor('q-badge', '?'),
        el('h2', questionProps)
      ])
    ];

    var list = el('ul', { class: 'list options' });
    q.options.forEach(function (option, i) {
      var classes = 'option';
      var tag = null;
      if (result) {
        var chosen = result.answer.chosenOption === i;
        var correct = result.correctIndex === i;
        if (correct) { classes += ' is-correct'; tag = chosen ? 'Jouw antwoord: goed' : 'Het juiste antwoord'; }
        else if (chosen) { classes += ' is-wrong'; tag = 'Jouw antwoord: fout'; }
      }
      var button = el('button', {
        type: 'button',
        class: classes,
        onclick: function () { answer(i); }
      }, [
        decor('letter', LETTERS[i] || String(i + 1)),
        el('span', { class: 'option-body' }, [
          el('span', { text: option.text }),
          tag ? el('span', { class: 'tag', text: tag }) : null
        ])
      ]);
      if (result) button.disabled = true;
      list.appendChild(el('li', {}, [button]));
    });
    nodes.push(list);

    if (result) {
      var isGood = result.answer.isCorrect;
      var feedbackChildren = [
        el('p', { class: 'verdict', text: isGood ? 'Goed!' : 'Fout.' })
      ];
      if (!isGood) {
        var correctText = q.options[result.correctIndex].text;
        feedbackChildren.push(el('p', { text: 'Het juiste antwoord is: ' + correctText }));
      }
      feedbackChildren.push(el('p', { text: result.explanation }));
      nodes.push(el('div', {
        class: 'feedback ' + (isGood ? 'good' : 'bad'),
        role: 'status'
      }, feedbackChildren));

      var isLast = round.index === round.questions.length - 1;
      nodes.push(el('div', { class: 'actions' }, [
        el('button', {
          type: 'button',
          class: 'primary',
          'data-autofocus': '',
          text: isLast ? 'Afronden' : 'Volgende vraag',
          onclick: goNext
        }),
        backButton()
      ]));
    } else {
      nodes.push(el('div', { class: 'actions' }, [backButton()]));
    }
    render(nodes);
  }

  function backButton() {
    return el('button', {
      type: 'button',
      class: 'secondary',
      text: 'Stoppen en terug naar onderwerpen',
      onclick: abortRound
    });
  }

  function answer(optionIndex) {
    var result = Quiz.submitAnswer(round, optionIndex);
    if (!result) return; // al beantwoord: latere klikken doen niets (EC-4)
    showQuestion(result);
  }

  function goNext() {
    if (!Quiz.next(round)) return;
    if (Quiz.isFinished(round)) {
      recordResult();
      showFinished();
    } else {
      showQuestion(null);
    }
  }

  // Een afgeronde ronde telt mee voor de voortgang; per onderwerp telt de laatst afgeronde (FR-010).
  // Een afgebroken ronde telt nergens mee (FR-006, EC-8).
  function recordResult() {
    var result = Quiz.getResult(round);
    if (result) {
      var id = Quiz.unitId(round.topicId, round.level);
      results[id] = result;
      touched[id] = true;
      saveState();
    }
  }

  // FR-013 (spec 001): terug naar de onderwerpkeuze, een onvoltooide ronde wordt afgebroken.
  // Spec 002, EC-2: is de laatste vraag al beantwoord, dan is de ronde afgerond en telt hij mee.
  function abortRound() {
    Quiz.abort(round);
    recordResult();
    showTopics();
  }

  // --- Scherm: quiz afgerond met eindscore (spec 001 FR-007, spec 002 FR-001 t/m FR-005) ----
  function answerDetails(item, showCorrect) {
    var children = [
      el('p', { class: 'review-question', text: item.text }),
      el('p', { text: 'Jouw antwoord: ' + item.chosenText })
    ];
    if (showCorrect) children.push(el('p', { text: 'Juiste antwoord: ' + item.correctText }));
    children.push(el('p', { class: 'hint', text: item.explanation }));
    return el('li', { class: 'review-item' }, children);
  }

  function showFinished() {
    var topic = topicById(round.topicId);
    var result = Quiz.getResult(round);

    // Sier: een ring met het percentage. De score staat altijd ook als tekst ernaast.
    var ringLevel = result.percentage >= 70 ? 'high' : (result.percentage >= 50 ? 'mid' : 'low');
    var ring = el('div', {
      class: 'ring ring-' + ringLevel,
      'aria-hidden': 'true',
      style: '--pct:' + result.percentage
    }, [el('span', { text: result.percentage + '%' })]);

    var nodes = [
      el('h2', { text: 'Quiz afgerond', tabindex: '-1', 'data-autofocus': '' }),
      el('p', { text: 'Je hebt alle ' + result.totalCount + ' vragen over “' + topic.name + '” (' + LEVEL_LABELS[result.level].toLowerCase() + ') beantwoord.' }),
      el('div', { class: 'score', role: 'status' }, [
        ring,
        el('div', { class: 'score-text' }, [
          el('p', { class: 'score-main', text: result.correctCount + ' van ' + result.totalCount + ' goed' }),
          el('p', { text: result.percentage + '% · ' + result.rating })
        ])
      ])
    ];

    // Foute vragen (FR-004); alles goed meldt dat (SC-005)
    if (result.wrong.length === 0) {
      nodes.push(el('p', { class: 'feedback good', text: 'Alle vragen waren goed!' }));
    } else {
      nodes.push(el('h3', { text: 'Foute vragen (' + result.wrong.length + ')' }));
      nodes.push(el('ul', { class: 'review' }, result.wrong.map(function (item) { return answerDetails(item, true); })));
    }

    // Goed beantwoorde vragen terugkijken (FR-005); geen goede vragen meldt dat (EC-3)
    if (result.correct.length === 0) {
      nodes.push(el('p', { class: 'hint', text: 'Er waren geen goed beantwoorde vragen.' }));
    } else {
      nodes.push(el('details', {}, [
        el('summary', { text: 'Goed beantwoorde vragen (' + result.correct.length + ')' }),
        el('ul', { class: 'review' }, result.correct.map(function (item) { return answerDetails(item, false); }))
      ]));
    }

    nodes.push(el('div', { class: 'actions' }, [
      el('button', {
        type: 'button',
        class: 'primary',
        text: 'Kies een nieuw onderwerp',
        onclick: function () { showTopics(); }
      })
    ]));
    render(nodes);
    if (result.percentage >= 80) confetti();
  }

  // --- Fout bij laden (EC-1) --------------------------------------------------
  function showError(message) {
    render([
      el('h2', { text: 'De quiz kan niet worden gestart', tabindex: '-1', 'data-autofocus': '' }),
      el('p', { class: 'error', role: 'alert', text: message }),
      el('p', { class: 'hint', text: 'Start de app via een webserver vanuit de map _work, bijvoorbeeld: python -m http.server 8000 en open daarna http://localhost:8000/app/' })
    ]);
  }

  function init() {
    fetch(QUESTIONS_URL)
      .then(function (response) {
        if (!response.ok) throw new Error('Het vragenbestand is niet gevonden (status ' + response.status + ').');
        return response.json();
      })
      .then(function (raw) {
        data = Quiz.loadData(raw);
        var storedText = readStorage();
        storageBlocked = Quiz.hasOtherVersion(storedText);
        var saved = Quiz.restoreState(storedText, data.topics);
        results = saved.results;
        restoredNotice = saved.restoredCount;
        if (saved.level) level = saved.level;
        showTopics();
      })
      .catch(function (err) {
        showError('Het vragenbestand kon niet worden geladen: ' + err.message);
      });
  }

  init();
})();
