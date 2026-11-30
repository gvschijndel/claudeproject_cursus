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

    var list = el('ul', { class: 'list' });
    data.topics.forEach(function (topic) {
      var count = topic.questions.length;
      var empty = count === 0; // EC-3
      var button = el('button', {
        type: 'button',
        text: empty ? topic.name + ' (geen vragen beschikbaar)' : topic.name + ' (' + count + ' vragen)',
        onclick: function () { startTopic(topic.id); }
      });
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
    var nodes = [
      el('p', { class: 'progress', text: topic.name + ' · Vraag ' + p.current + ' van ' + p.total }),
      el('h2', questionProps)
    ];

    var list = el('ul', { class: 'list' });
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
        el('span', { text: option.text }),
        tag ? el('span', { class: 'tag', text: tag }) : null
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
    if (round.status === 'completed') showFinished();
    else showQuestion(null);
  }

  // FR-013: terug naar de onderwerpkeuze, de ronde wordt afgebroken en niet bewaard
  function abortRound() {
    Quiz.abort(round);
    showTopics();
  }

  // --- Scherm: quiz afgerond (FR-007) -----------------------------------------
  function showFinished() {
    var topic = topicById(round.topicId);
    render([
      el('h2', { text: 'Quiz afgerond', tabindex: '-1', 'data-autofocus': '' }),
      el('p', { text: 'Je hebt alle ' + round.questions.length + ' vragen over “' + topic.name + '” beantwoord.' }),
      el('div', { class: 'actions' }, [
        el('button', {
          type: 'button',
          class: 'primary',
          text: 'Kies een nieuw onderwerp',
          onclick: showTopics
        })
      ])
    ]);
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
