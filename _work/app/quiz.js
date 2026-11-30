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
    return {
      answer: answer,
      correctIndex: correctIndex,
      explanation: q.explanation
    };
  }

  // Doorgaan kan pas na een antwoord (FR-011). Na de laatste vraag is de ronde afgerond (FR-007).
  function next(round) {
    if (round.status !== 'in_progress' || !isAnswered(round)) return false;
    round.index += 1;
    if (round.index >= round.questions.length) round.status = 'completed';
    return true;
  }

  // Midden in een quiz terug naar de onderwerpkeuze (FR-013).
  function abort(round) {
    if (round.status === 'in_progress') round.status = 'aborted';
  }

  function progress(round) {
    return { current: Math.min(round.index + 1, round.questions.length), total: round.questions.length };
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
    abort: abort,
    progress: progress
  };
});
