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
  // Elke vraag is "easy" (makkelijk) of "hard" (moeilijk).
  var DIFFICULTIES = ['easy', 'hard'];
  // Niveaus waaruit de cursist kiest: makkelijk, moeilijk, of een mix van beide.
  var LEVELS = ['easy', 'hard', 'mix'];
  // Een quiz heeft maximaal 10 vragen; bij 10 vragen is elke goede vraag 10%.
  var MAX_QUESTIONS = 10;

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
    if (DIFFICULTIES.indexOf(q.difficulty) === -1) return false;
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
        difficulty: q.difficulty,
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

  // De geldige vragen van een onderwerp waaruit een quiz op dit niveau put.
  // Makkelijk en moeilijk: alleen vragen van die moeilijkheid. Mix en zonder niveau: alle vragen.
  function questionsFor(topic, level) {
    if (!topic) return [];
    if (level === 'easy' || level === 'hard') {
      return topic.questions.filter(function (q) { return q.difficulty === level; });
    }
    return topic.questions;
  }

  // Een mix bestaat uit evenveel makkelijke als moeilijke vragen (5 + 5). Is een kant te kort,
  // dan wordt het aangevuld met de andere kant, tot maximaal MAX_QUESTIONS.
  function pickMix(topic, rng) {
    var half = MAX_QUESTIONS / 2;
    var easy = shuffle(topic.questions.filter(function (q) { return q.difficulty === 'easy'; }), rng);
    var hard = shuffle(topic.questions.filter(function (q) { return q.difficulty === 'hard'; }), rng);
    var picked = easy.slice(0, half).concat(hard.slice(0, half));
    var rest = shuffle(easy.slice(half).concat(hard.slice(half)), rng);
    while (picked.length < MAX_QUESTIONS && rest.length > 0) picked.push(rest.shift());
    return picked;
  }

  // De vragen waaruit een ronde bestaat, voor het schudden (maximaal MAX_QUESTIONS).
  function roundPool(topic, level, rng) {
    if (level === 'mix') return pickMix(topic, rng);
    return shuffle(questionsFor(topic, level), rng).slice(0, MAX_QUESTIONS);
  }

  // Aantal vragen van een quiz op dit niveau, voor de weergave in de onderwerpkeuze.
  function roundQuestionCount(topic, level) {
    if (!topic) return 0;
    if (level === 'mix') return pickMix(topic, function () { return 0; }).length;
    return Math.min(questionsFor(topic, level).length, MAX_QUESTIONS);
  }

  // Een onderwerp op een niveau is een eenheid waarvoor een quiz en voortgang bestaan.
  function unitId(topicId, level) {
    return level ? topicId + ':' + level : topicId;
  }

  // De eenheden (onderwerp + niveau) voor een niveau, in dezelfde volgorde als de onderwerpen.
  function unitsFor(topics, level) {
    return topics.map(function (t) {
      return {
        id: unitId(t.id, level),
        topicId: t.id,
        level: level,
        name: t.name,
        questions: questionsFor(t, level),
        count: roundQuestionCount(t, level)
      };
    });
  }

  // Start een ronde op het gekozen niveau (FR-002): maximaal 10 vragen van het onderwerp.
  // Vragen en opties staan in willekeurige volgorde; isCorrect blijft bij de optie.
  function createRound(topic, level, rng) {
    if (!topic) return null;
    var pool = roundPool(topic, level, rng);
    if (pool.length === 0) return null; // EC-3
    var questions = shuffle(pool, rng).map(function (q) {
      return {
        id: q.id,
        topicId: q.topicId,
        difficulty: q.difficulty,
        text: q.text,
        explanation: q.explanation,
        options: shuffle(q.options, rng)
      };
    });
    return {
      topicId: topic.id,
      level: level || null,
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
      level: round.level,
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

  // --- Resultaten bewaren (spec 004) -------------------------------------------------
  // Alleen de score per eenheid (onderwerp + niveau) en het gekozen niveau worden bewaard,
  // geen vraagteksten of antwoorden. Het bewaren zelf (localStorage) doet de interface.
  var STORAGE_VERSION = 1;

  // Zet de te bewaren gegevens om naar tekst.
  function serializeState(state) {
    var results = {};
    Object.keys((state && state.results) || {}).forEach(function (id) {
      var r = state.results[id];
      results[id] = { topicId: r.topicId, level: r.level, correctCount: r.correctCount, totalCount: r.totalCount };
    });
    return JSON.stringify({ version: STORAGE_VERSION, level: state ? state.level : null, results: results });
  }

  // Leest bewaarde tekst terug. Niets dat niet klopt wordt overgenomen: kapotte of vreemde
  // gegevens, onbekende onderwerpen en onmogelijke scores worden genegeerd, zonder foutmelding.
  // Percentage en beoordeling worden opnieuw berekend uit de score.
  function restoreState(text, topics) {
    var out = { level: null, results: {}, restoredCount: 0, ignoredCount: 0 };
    if (typeof text !== 'string' || text === '') return out;
    var raw;
    try { raw = JSON.parse(text); } catch (e) { return out; }
    if (!raw || typeof raw !== 'object' || raw.version !== STORAGE_VERSION) return out;
    if (LEVELS.indexOf(raw.level) !== -1) out.level = raw.level;
    if (!raw.results || typeof raw.results !== 'object' || Array.isArray(raw.results)) return out;

    var topicIds = (topics || []).map(function (t) { return t.id; });
    Object.keys(raw.results).forEach(function (id) {
      var r = raw.results[id];
      var valid = r && typeof r === 'object' &&
        topicIds.indexOf(r.topicId) !== -1 &&
        LEVELS.indexOf(r.level) !== -1 &&
        id === unitId(r.topicId, r.level) &&
        Number.isInteger(r.correctCount) && Number.isInteger(r.totalCount) &&
        r.totalCount > 0 && r.totalCount <= MAX_QUESTIONS &&
        r.correctCount >= 0 && r.correctCount <= r.totalCount;
      if (!valid) { out.ignoredCount += 1; return; }
      var exact = (r.correctCount / r.totalCount) * 100;
      out.results[id] = {
        topicId: r.topicId,
        level: r.level,
        correctCount: r.correctCount,
        totalCount: r.totalCount,
        percentage: Math.round(exact),
        rating: ratingFor(exact),
        wrong: [],
        correct: []
      };
      out.restoredCount += 1;
    });
    return out;
  }

  function parseObject(text) {
    try {
      var value = JSON.parse(text);
      return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
    } catch (e) {
      return null;
    }
  }

  // Staat er al iets bewaard dat een andere versie van het formaat opgeeft? Dan blijft dat onaangeraakt:
  // het kan van een nieuwere versie van de quiz zijn. Dat geldt voor elke opgegeven versie die niet de onze
  // is, ook als die geen getal is (bijvoorbeeld "2"). Een object zonder versie telt als kapot.
  function hasOtherVersion(text) {
    if (typeof text !== 'string') return false;
    var raw = parseObject(text);
    return !!raw && raw.version !== undefined && raw.version !== STORAGE_VERSION;
  }

  // Bepaalt wat er wordt weggeschreven. In plaats van de hele opslag te overschrijven met wat in het
  // geheugen staat, wordt er samengevoegd: wat al is bewaard blijft staan (ook resultaten uit een
  // ander tabblad en onderdelen die bij het terugzetten zijn genegeerd), en alleen de eenheden in
  // `touched` (in deze sessie afgerond) worden vervangen. Bewaarde gegevens van een andere versie
  // worden niet overschreven (blocked). Kapotte gegevens worden wel vervangen.
  function mergeState(storedText, state, touched) {
    if (hasOtherVersion(storedText)) return { text: null, blocked: true };
    var stored = typeof storedText === 'string' ? parseObject(storedText) : null;
    var results = {};
    if (stored && stored.version === STORAGE_VERSION && stored.results &&
        typeof stored.results === 'object' && !Array.isArray(stored.results)) {
      Object.keys(stored.results).forEach(function (id) {
        var r = stored.results[id];
        if (r && typeof r === 'object') results[id] = r;
      });
    }
    Object.keys(touched || {}).forEach(function (id) {
      var r = state && state.results && state.results[id];
      if (r) results[id] = { topicId: r.topicId, level: r.level, correctCount: r.correctCount, totalCount: r.totalCount };
    });
    return {
      text: JSON.stringify({ version: STORAGE_VERSION, level: state ? state.level : null, results: results }),
      blocked: false
    };
  }

  return {
    OPTION_COUNT: OPTION_COUNT,
    STORAGE_VERSION: STORAGE_VERSION,
    hasOtherVersion: hasOtherVersion,
    mergeState: mergeState,
    serializeState: serializeState,
    restoreState: restoreState,
    LEVELS: LEVELS,
    DIFFICULTIES: DIFFICULTIES,
    MAX_QUESTIONS: MAX_QUESTIONS,
    questionsFor: questionsFor,
    roundQuestionCount: roundQuestionCount,
    unitId: unitId,
    unitsFor: unitsFor,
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
