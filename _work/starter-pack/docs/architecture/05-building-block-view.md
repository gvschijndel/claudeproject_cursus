# 5. Building Block View

## Level 1: Overall System

Statische webapp zonder backend. De browser laadt `index.html`, die `quiz.js` en daarna `app.js` laadt. `app.js` haalt het vragenbestand op met `fetch`. Details: [spec 001](../../../specs/001-quiz-kern.md), [spec 002](../../../specs/002-eindscore-en-voortgang.md) en [spec 003](../../../specs/003-niveaus.md).

```mermaid
flowchart LR
    index["index.html (schil)"] -->|laadt| quiz["quiz.js (logica)"]
    index -->|laadt daarna| app["app.js (UI)"]
    index -->|laadt| css["style.css"]
    app -->|"window.Quiz"| quiz
    app -->|"fetch"| json[("claude-questions.json")]
    tests["test.js, test-spec002.js, test-levels.js"] -->|"require (node:test)"| quiz
    tests -->|leest| json
    uitest["test-ui.js"] -->|"rooktest met nagebootste DOM"| app
```

| Building Block | Description |
| -------------- | ----------- |
| `_work/app/index.html` | Schil: header, `<main id="app">`, laadt `quiz.js` dan `app.js`, `noscript`-melding. |
| `_work/app/style.css` | Opmaak, kleuren, focus-stijl, klassen voor goed/fout, niveauschakelaar, voortgangsbalk, vraagkaart, Score (ring), terugkijken en confetti. |
| `_work/app/quiz.js` | Pure logica (306 regels) zonder DOM of opslag. UMD: `window.Quiz` in de browser, `module.exports` in Node. Geen afhankelijkheden. |
| `_work/app/app.js` | UI (380 regels) in een IIFE. Gebruikt `window.Quiz` en `fetch`. Houdt de state in geheugen. |
| `_work/questions/claude-questions.json` | Vragenbestand: `title`, `language`, `note`, 5 Topics, 100 vragen (20 per Topic: 10 `easy` en 10 `hard`, per vraag `difficulty`). |
| `_work/app/test.js`, `test-spec002.js`, `test-levels.js` | `node:test`, 50 tests op de logica in `quiz.js`; lezen het vragenbestand. |
| `_work/app/test-ui.js` | `node:test`, 1 rooktest van `app.js` met een nagebootste DOM, geen echte browser. In totaal 51 tests in vier bestanden. |

## Level 2: Component Details

### quiz.js (logica)

Verantwoordelijkheid: vragenbestand valideren en omzetten naar Topics, een QuizRound beheren, antwoorden beoordelen, Score en voortgang berekenen, op een niveau (makkelijk, moeilijk, mix). Geen DOM, geen opslag, geen netwerk.

Constanten: `DIFFICULTIES` (`easy`, `hard`), `LEVELS` (`easy`, `hard`, `mix`), `MAX_QUESTIONS` (10), `OPTION_COUNT`.

Domeinobjecten: Topic `{id, name, questions}`, Question `{id, topicId, difficulty, text, explanation, options[{text, isCorrect}]}`, eenheid (Topic op een niveau) `{id, topicId, level, name, questions, count}`, QuizRound `{topicId, level, questions, index, answers, status}`, Answer `{questionId, chosenOption, isCorrect}`.

| Functie | Doel |
| ------- | ---- |
| `isValidQuestion` | Controleert een Question. |
| `loadData(raw)` | Geeft `{topics, skipped}`; ongeldige vragen komen in `skipped`. |
| `shuffle` | Husselt een lijst. |
| `questionsFor(topic, level)` | Vragen van een Topic op dit niveau (`easy`/`hard` filtert op `difficulty`, anders alle). |
| `roundQuestionCount(topic, level)` | Aantal vragen van een quiz op dit niveau (maximaal `MAX_QUESTIONS`). |
| `unitId(topicId, level)`, `unitsFor(topics, level)` | Sleutel `topicId:level` en de eenheden per Topic voor een niveau. |
| `createRound(topic, level, rng)` | Maakt een QuizRound met `level`; `null` zonder vragen. Gebruikt intern `roundPool` en `pickMix` (niet geëxporteerd; mix is 5 makkelijk + 5 moeilijk, aangevuld tot maximaal 10). |
| `currentQuestion`, `isAnswered`, `progress` | Bevragen de lopende ronde. |
| `submitAnswer(round, optionIndex)` | Geeft `{answer, correctIndex, explanation}`, of `null`. |
| `next`, `isFinished`, `abort` | Laten de ronde doorlopen of afbreken. |
| `ratingFor` | Waardering bij een percentage. |
| `getResult(round)` | Geeft `{topicId, level, correctCount, totalCount, percentage, rating, wrong, correct}`, of `null`. |
| `buildProgress(units, results)` | Per eenheid `{topicId, status, correctCount, totalCount, percentage, isWeakest}`; `results` is gekeyed op unit-id. |

```mermaid
flowchart LR
    loadData --> unitsFor --> createRound --> submitAnswer --> next --> isFinished --> getResult --> buildProgress
```

### app.js (UI)

Verantwoordelijkheid: laden, schermen tonen, gebruikersacties doorgeven aan `Quiz`, focusbeheer. State (alleen in geheugen, niets wordt bewaard): `data` (geladen Topics), `round` (lopende QuizRound), `level` (gekozen niveau, standaard `easy`), `results` (laatst afgeronde resultaat per unit-id, dus per Topic en niveau).

| Onderdeel | Type | Doel |
| --------- | ---- | ---- |
| `el()`, `render()` | helper | DOM bouwen; na render focus op `[data-autofocus]`. |
| `decor()`, `confetti()` | helper | `decor`: sier-span verborgen voor schermlezers. `confetti`: sier bij score vanaf 80%, alleen zonder verminderde beweging. |
| `TOPIC_ICONS`, `LEVEL_LABELS`, `LEVEL_HINTS`, `LEVEL_ICONS` | constanten | Pictogrammen en teksten per Topic en niveau; niet in het vragenbestand. |
| `showTopics(focusLevel)` | view | Niveauschakelaar met drie knoppen (wisselen toont het scherm opnieuw met focus op de niveauknop), onderwerpkeuze met aantal vragen en voortgang per Topic op dit niveau (`Quiz.unitsFor`, `buildProgress`) en melding over overgeslagen vragen. |
| `showQuestion` | view | Voortgangsbalk, vraagkaart, antwoordopties, feedback. |
| `showFinished` | view | Eindscore met ring, niveau en terugkijken op goed/fout. |
| `showError` | view | Foutmelding als het vragenbestand niet laadt. |
| `startTopic` | actie | `Quiz.createRound(topic, level)`, toont eerste vraag. |
| `answer` | actie | `Quiz.submitAnswer`; latere klikken doen niets. |
| `goNext` | actie | `Quiz.next`; bij einde `recordResult` en `showFinished`. |
| `recordResult` | actie | Bewaart `getResult` als laatste resultaat van die eenheid (`Quiz.unitId`). |
| `abortRound` | actie | `Quiz.abort`, `recordResult`, terug naar `showTopics`. |

```mermaid
flowchart LR
    init -->|fetch + loadData| showTopics
    init -.->|fout| showError
    showTopics -->|"niveauknop"| showTopics
    showTopics -->|startTopic| showQuestion
    showQuestion -->|answer| showQuestion
    showQuestion -->|goNext| showFinished
    showQuestion -->|abortRound| showTopics
    showFinished -->|nieuw onderwerp| showTopics
```

## Level 3: Internal Structure (if needed)

Niet van toepassing: het systeem is klein (twee scripts) en Level 2 beschrijft alle functies al; verdere decompositie voegt architectonisch niets toe.
