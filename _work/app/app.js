/*
 * Gebruikersinterface voor spec 001 (quiz-kern). Alles gebeurt in het geheugen:
 * er wordt niets opgeslagen (NFR-003) en herladen begint opnieuw (EC-5).
 */
(function () {
  'use strict';

  var QUESTIONS_URL = '../questions/claude-questions.json';
  var appEl = document.getElementById('app');

  var data = null;   // { topics, skipped }
  var round = null;  // lopende QuizRound
  var results = {};  // laatst afgeronde resultaat per onderwerp, alleen in deze sessie (spec 002)

  // Alleen sier: pictogrammen per onderwerp. Ze staan niet in het vragenbestand en zijn voor
  // schermlezers verborgen; de naam van het onderwerp staat altijd ook als tekst.
  var TOPIC_ICONS = { prompting: '✍️', context: '🧠', reliability: '🎯', tools: '🛠️', responsible: '🛡️' };
  var DEFAULT_ICON = '📘';
  var LETTERS = ['A', 'B', 'C', 'D'];

  function decor(className, text) {
    return el('span', { class: className, 'aria-hidden': 'true', text: text });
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

  // --- Scherm: onderwerpkeuze (FR-001) ---------------------------------------
  function showTopics() {
    round = null;
    var nodes = [el('h2', { text: 'Kies een onderwerp', tabindex: '-1', 'data-autofocus': '' })];

    if (data.skipped.length > 0) { // EC-2: ongeldige vragen worden gemeld
      nodes.push(el('p', {
        class: 'notice',
        role: 'status',
        text: data.skipped.length + (data.skipped.length === 1 ? ' vraag is' : ' vragen zijn') +
          ' overgeslagen omdat ze niet geldig zijn: ' + data.skipped.join(', ') + '.'
      }));
    }

    var progressById = {};
    Quiz.buildProgress(data.topics, results).forEach(function (p) { progressById[p.topicId] = p; });

    var list = el('ul', { class: 'list topics' });
    data.topics.forEach(function (topic) {
      var count = topic.questions.length;
      var empty = count === 0; // EC-3
      var p = progressById[topic.id];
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
        onclick: function () { startTopic(topic.id); }
      }, [
        decor('icon', TOPIC_ICONS[topic.id] || DEFAULT_ICON),
        el('span', { class: 'topic-body' }, [
          el('span', { class: 'topic-name', text: empty ? topic.name + ' (geen vragen beschikbaar)' : topic.name + ' (' + count + ' vragen)' }),
          el('span', { class: pillClass, text: status })
        ])
      ]);
      if (empty) button.disabled = true;
      list.appendChild(el('li', {}, [button]));
    });
    nodes.push(list);
    render(nodes);
  }

  // --- Quiz starten (FR-002) -------------------------------------------------
  function startTopic(topicId) {
    var topic = topicById(topicId);
    round = Quiz.createRound(topic);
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
      el('p', { class: 'progress', text: topic.name + ' · Vraag ' + p.current + ' van ' + p.total }),
      bar,
      el('h2', questionProps)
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
    if (result) results[round.topicId] = result;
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
    var level = result.percentage >= 70 ? 'high' : (result.percentage >= 50 ? 'mid' : 'low');
    var ring = el('div', {
      class: 'ring ring-' + level,
      'aria-hidden': 'true',
      style: '--pct:' + result.percentage
    }, [el('span', { text: result.percentage + '%' })]);

    var nodes = [
      el('h2', { text: 'Quiz afgerond', tabindex: '-1', 'data-autofocus': '' }),
      el('p', { text: 'Je hebt alle ' + result.totalCount + ' vragen over “' + topic.name + '” beantwoord.' }),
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
        onclick: showTopics
      })
    ]));
    render(nodes);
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
        showTopics();
      })
      .catch(function (err) {
        showError('Het vragenbestand kon niet worden geladen: ' + err.message);
      });
  }

  init();
})();
