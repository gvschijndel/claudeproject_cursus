# 5. Building Block View

## Level 1: Overall System

Statische webapp zonder backend. De browser laadt `index.html`, die `quiz.js` en daarna `app.js` laadt. `app.js` haalt het vragenbestand op met `fetch`. Details: [spec 001](../../../specs/001-quiz-kern.md) en [spec 002](../../../specs/002-eindscore-en-voortgang.md).

```mermaid
flowchart LR
    index["index.html (schil)"] -->|laadt| quiz["quiz.js (logica)"]
    index -->|laadt daarna| app["app.js (UI)"]
    index -->|laadt| css["style.css"]
    app -->|"window.Quiz"| quiz
    app -->|"fetch"| json[("claude-questions.json")]
    tests["test.js, test-spec002.js"] -->|"require (node:test)"| quiz
    tests -->|leest| json
```

| Building Block | Description |
| -------------- | ----------- |
| `_work/app/index.html` | Schil: header, `<main id="app">`, laadt `quiz.js` dan `app.js`, `noscript`-melding. |
| `_work/app/style.css` | Opmaak, kleuren, focus-stijl, klassen voor goed/fout, voortgang, Score en terugkijken. |
| `_work/app/quiz.js` | Pure logica (232 regels) zonder DOM of opslag. UMD: `window.Quiz` in de browser, `module.exports` in Node. Geen afhankelijkheden. |
| `_work/app/app.js` | UI (283 regels) in een IIFE. Gebruikt `window.Quiz` en `fetch`. Houdt de state in geheugen. |
| `_work/questions/claude-questions.json` | Vragenbestand: `title`, `language`, `note`, 5 Topics, 50 vragen. |
| `_work/app/test.js`, `test-spec002.js` | `node:test`, 34 tests, alleen op de logica in `quiz.js`; lezen het vragenbestand. `app.js` heeft geen automatische tests. |

## Level 2: Component Details

### quiz.js (logica)

Verantwoordelijkheid: vragenbestand valideren en omzetten naar Topics, een QuizRound beheren, antwoorden beoordelen, Score en voortgang berekenen. Geen DOM, geen opslag, geen netwerk.

Domeinobjecten: Topic `{id, name, questions}`, Question `{id, topicId, text, explanation, options[{text, isCorrect}]}`, QuizRound `{topicId, questions, index, answers, status}`, Answer `{questionId, chosenOption, isCorrect}`.

| Functie | Doel |
| ------- | ---- |
| `isValidQuestion` | Controleert een Question. |
| `loadData(raw)` | Geeft `{topics, skipped}`; ongeldige vragen komen in `skipped`. |
| `shuffle` | Husselt een lijst. |
| `createRound(topic)` | Maakt een QuizRound. |
| `currentQuestion`, `isAnswered`, `progress` | Bevragen de lopende ronde. |
| `submitAnswer(round, optionIndex)` | Geeft `{answer, correctIndex, explanation}`, of `null`. |
| `next`, `isFinished`, `abort` | Laten de ronde doorlopen of afbreken. |
| `ratingFor` | Waardering bij een percentage. |
| `getResult(round)` | Geeft `{correctCount, totalCount, percentage, rating, wrong, correct}`, of `null`. |
| `buildProgress(topics, results)` | Per Topic `{status, correctCount, totalCount, percentage, isWeakest}`. |

```mermaid
flowchart LR
    loadData --> createRound --> submitAnswer --> next --> isFinished --> getResult --> buildProgress
```

### app.js (UI)

Verantwoordelijkheid: laden, schermen tonen, gebruikersacties doorgeven aan `Quiz`, focusbeheer. State (alleen in geheugen, niets wordt bewaard): `data` (geladen Topics), `round` (lopende QuizRound), `results` (laatst afgeronde resultaat per Topic).

| Onderdeel | Type | Doel |
| --------- | ---- | ---- |
| `el()`, `render()` | helper | DOM bouwen; na render focus op `[data-autofocus]`. |
| `showTopics` | view | Onderwerpkeuze met voortgang per Topic en melding over overgeslagen vragen. |
| `showQuestion` | view | Eén vraag, antwoordopties, feedback, voortgang. |
| `showFinished` | view | Eindscore en terugkijken op goed/fout. |
| `showError` | view | Foutmelding als het vragenbestand niet laadt. |
| `startTopic` | actie | `Quiz.createRound`, toont eerste vraag. |
| `answer` | actie | `Quiz.submitAnswer`; latere klikken doen niets. |
| `goNext` | actie | `Quiz.next`; bij einde `recordResult` en `showFinished`. |
| `recordResult` | actie | Bewaart `getResult` als laatste resultaat van dat Topic. |
| `abortRound` | actie | `Quiz.abort`, `recordResult`, terug naar `showTopics`. |

```mermaid
flowchart LR
    init -->|fetch + loadData| showTopics
    init -.->|fout| showError
    showTopics -->|startTopic| showQuestion
    showQuestion -->|answer| showQuestion
    showQuestion -->|goNext| showFinished
    showQuestion -->|abortRound| showTopics
    showFinished -->|nieuw onderwerp| showTopics
```

## Level 3: Internal Structure (if needed)

Niet van toepassing: het systeem is klein (twee scripts) en Level 2 beschrijft alle functies al; verdere decompositie voegt architectonisch niets toe.
