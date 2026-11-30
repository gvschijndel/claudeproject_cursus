/*
 * Quiz-logica voor spec 001 (quiz-kern). Geen DOM, geen opslag (NFR-003).
 * Werkt in de browser (window.Quiz) en in Node (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Quiz = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var OPTION_COUNT = 4;

  function isNonEmptyString(v) {
    return typeof v === 'string' && v.trim().length > 0;
  }

  // Domeinregels uit spec 001, sectie 5.4: precies 4 opties, precies 1 juist,
  // niet-lege uitleg, vraag hoort bij een bekend onderwerp.
  function isValidQuestion(q, topicIds) {
    if (!q || typeof q !== 'object') return false;
    if (!isNonEmptyString(q.id) || !isNonEmptyString(q.question)) return false;
    if (!isNonEmptyString(q.topic) || topicIds.indexOf(q.topic) === -1) return false;
    if (!Array.isArray(q.options) || q.options.length !== OPTION_COUNT) return false;
    if (!q.options.every(isNonEmptyString)) return false;
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= OPTION_COUNT) return false;
    if (!isNonEmptyString(q.explanation)) return false;
    return true;
  }

  // Zet het vragenbestand om naar onderwerpen met geldige vragen.
  // Ongeldige of dubbele vragen worden overgeslagen en gemeld (EC-2, NFR-002).
  function loadData(raw) {
    if (!raw || !Array.isArray(raw.topics) || !Array.isArray(raw.questions)) {
      throw new Error('Het vragenbestand heeft niet de verwachte structuur.');
    }
    var topicIds = raw.topics.map(function (t) { return t.id; });
    var topics = raw.topics.map(function (t) {
      return { id: t.id, name: t.name, questions: [] };
    });
    var byId = {};
    topics.forEach(function (t) { byId[t.id] = t; });

    var skipped = [];
    var seen = {};
    raw.questions.forEach(function (q) {
      var id = q && q.id;
      if (!isValidQuestion(q, topicIds) || seen[id]) {
        skipped.push(id || '(zonder id)');
        return;
      }
      seen[id] = true;
      byId[q.topic].questions.push({
        id: q.id,
        topicId: q.topic,
        text: q.question,
        explanation: q.explanation,
        options: q.options.map(function (text, i) {
          return { text: text, isCorrect: i === q.answer };
        })
      });
    });
    return { topics: topics, skipped: skipped };
  }

  // Fisher-Yates, geeft een nieuwe lijst terug (FR-012).
  function shuffle(list, rng) {
    var random = rng || Math.random;
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  // Start een ronde met alle geldige vragen van het onderwerp (FR-002).
  // Vragen en opties staan in willekeurige volgorde; isCorrect blijft bij de optie.
  function createRound(topic, rng) {
    if (!topic || topic.questions.length === 0) return null; // EC-3
    var questions = shuffle(topic.questions, rng).map(function (q) {
      return {
        id: q.id,
        topicId: q.topicId,
        text: q.text,
        explanation: q.explanation,
        options: shuffle(q.options, rng)
      };
    });
    return {
      topicId: topic.id,
      questions: questions,
      index: 0,
      answers: [],
      status: 'in_progress'
    };
  }

  function currentQuestion(round) {
    return round.questions[round.index] || null;
  }

  function isAnswered(round) {
    return round.answers.length > round.index;
  }

  // Dienen van een antwoord: alleen de eerste keuze telt (FR-004, FR-005, EC-4).
  // Een ronde is afgerond zodra alle vragen een antwoord hebben (spec 001, 5.4; spec 002, EC-2).
  function submitAnswer(round, optionIndex) {
    if (round.status !== 'in_progress') return null;
    if (isAnswered(round)) return null;
    var q = currentQuestion(round);
    if (!q || !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= q.options.length) {
      return null;
    }
    var correctIndex = q.options.findIndex(function (o) { return o.isCorrect; });
    var answer = {
      questionId: q.id,
      chosenOption: optionIndex,
      isCorrect: q.options[optionIndex].isCorrect
    };
    round.answers.push(answer);
    if (round.answers.length === round.questions.length) round.status = 'completed';
    return {
      answer: answer,
      correctIndex: correctIndex,
      explanation: q.explanation
    };
  }

  // Doorgaan kan pas na een antwoord (FR-011). Na de laatste vraag staat de index achter
  // de laatste vraag en volgt de afrondmelding (FR-007).
  function next(round) {
    if (round.status === 'aborted' || !isAnswered(round)) return false;
    round.index += 1;
    return true;
  }

  function isFinished(round) {
    return round.status === 'completed' && round.index >= round.questions.length;
  }

  // Midden in een quiz terug naar de onderwerpkeuze (FR-013).
  function abort(round) {
    if (round.status === 'in_progress') round.status = 'aborted';
  }

  function progress(round) {
    return { current: Math.min(round.index + 1, round.questions.length), total: round.questions.length };
  }

  // --- Spec 002: eindscore en voortgang (alles afgeleid, niets opgeslagen) -----------

  // Beoordeling uit het exacte percentage (spec 002, FR-003 en 5.4).
  function ratingFor(percentage) {
    if (percentage >= 90) return 'Uitstekend';
    if (percentage >= 70) return 'Goed bezig';
    if (percentage >= 50) return 'Voldoende, er valt nog winst te halen';
    return 'Herhaal dit onderwerp';
  }

  // Resultaat van een afgeronde ronde (FR-001 t/m FR-005). Een lopende of afgebroken
  // ronde heeft geen resultaat (FR-006).
  function getResult(round) {
    if (!round || round.status !== 'completed') return null;
    var items = round.questions.map(function (q) {
      var a = round.answers.filter(function (x) { return x.questionId === q.id; })[0];
      var correctOption = q.options.filter(function (o) { return o.isCorrect; })[0];
      return {
        questionId: q.id,
        text: q.text,
        chosenText: q.options[a.chosenOption].text,
        correctText: correctOption.text,
        explanation: q.explanation,
        isCorrect: a.isCorrect
      };
    });
    var correctCount = items.filter(function (i) { return i.isCorrect; }).length;
    var totalCount = items.length;
    var exact = (correctCount / totalCount) * 100;
    return {
      topicId: round.topicId,
      correctCount: correctCount,
      totalCount: totalCount,
      percentage: Math.round(exact),
      rating: ratingFor(exact),
      wrong: items.filter(function (i) { return !i.isCorrect; }),
      correct: items.filter(function (i) { return i.isCorrect; })
    };
  }

  // Voortgang per onderwerp uit de laatst afgeronde ronde per onderwerp (FR-007 t/m FR-010).
  // results: { topicId: resultaat van de laatst afgeronde ronde }.
  // Zwakste onderwerp: alleen bij minstens twee afgeronde onderwerpen en niet-gelijke scores;
  // bij een gelijke laagste score worden alle betrokken onderwerpen gemarkeerd.
  function buildProgress(topics, results) {
    var done = topics.filter(function (t) { return results[t.id]; });
    var ratios = done.map(function (t) { return results[t.id].correctCount / results[t.id].totalCount; });
    var min = Math.min.apply(null, ratios);
    var max = Math.max.apply(null, ratios);
    var markWeakest = done.length >= 2 && min < max;
    return topics.map(function (t) {
      var r = results[t.id];
      if (!r) return { topicId: t.id, status: 'not_done', isWeakest: false };
      return {
        topicId: t.id,
        status: 'done',
        correctCount: r.correctCount,
        totalCount: r.totalCount,
        percentage: r.percentage,
        isWeakest: markWeakest && (r.correctCount / r.totalCount) === min
      };
    });
  }

  return {
    OPTION_COUNT: OPTION_COUNT,
    isValidQuestion: isValidQuestion,
    loadData: loadData,
    shuffle: shuffle,
    createRound: createRound,
    currentQuestion: currentQuestion,
    isAnswered: isAnswered,
    submitAnswer: submitAnswer,
    next: next,
    isFinished: isFinished,
    abort: abort,
    progress: progress,
    ratingFor: ratingFor,
    getResult: getResult,
    buildProgress: buildProgress
  };
});
