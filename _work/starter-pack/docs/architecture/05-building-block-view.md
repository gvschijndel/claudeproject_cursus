# 5. Building Block View

## Level 1: Overall System

Statische webapp zonder backend. De browser laadt `index.html`, die `quiz.js` en daarna `app.js` laadt. `app.js` haalt het vragenbestand op met `fetch`. Details: [spec 001](../../../specs/001-quiz-kern.md), [spec 002](../../../specs/002-eindscore-en-voortgang.md), [spec 003](../../../specs/003-niveaus.md) en [spec 004](../../../specs/004-resultaten-bewaren.md) (resultaten bewaren, In Review). `app.js` bewaart scores en niveau in de browseropslag (`localStorage`).

```mermaid
flowchart LR
    index["index.html (schil)"] -->|laadt| quiz["quiz.js (logica)"]
    index -->|laadt daarna| app["app.js (UI)"]
    index -->|laadt| css["style.css"]
    app -->|"window.Quiz"| quiz
    app -->|"fetch"| json[("claude-questions.json")]
    app -->|"lezen en schrijven"| store[("localStorage")]
    tests["test.js, test-spec002.js, test-levels.js, test-persistence.js"] -->|"require (node:test)"| quiz
    tests -->|leest| json
    uitest["test-ui.js, test-ui-persistence.js"] -->|"nagebootste DOM en opslag"| app
    uitest -->|gebruikt| fake["fake-dom.js"]
```

| Building Block | Description |
| -------------- | ----------- |
| `_work/app/index.html` | Schil: header, `<main id="app">`, laadt `quiz.js` dan `app.js`, `noscript`-melding. |
| `_work/app/style.css` | Opmaak, kleuren, focus-stijl, klassen voor goed/fout, niveauschakelaar, voortgangsbalk, vraagkaart, Score (ring), terugkijken en confetti. |
| `_work/app/quiz.js` | Pure logica (363 regels) zonder DOM en zonder directe opslag; levert wel `serializeState` en `restoreState` voor het bewaren. UMD: `window.Quiz` in de browser, `module.exports` in Node. Geen afhankelijkheden. |
| `_work/app/app.js` | UI (449 regels) in een IIFE. Gebruikt `window.Quiz`, `fetch` en `localStorage`. Houdt de state in geheugen en bewaart scores en niveau in de browser. |
| `_work/questions/claude-questions.json` | Vragenbestand: `title`, `language`, `note`, 5 Topics, 100 vragen (20 per Topic: 10 `easy` en 10 `hard`, per vraag `difficulty`). |
| Browseropslag (`localStorage`) | Externe afhankelijkheid van `app.js`: sleutel `claude-quiz-state-v1`, alleen scores per eenheid en het niveau, per browser en apparaat. Kan ontbreken of falen (privémodus); de quiz werkt dan door. |
| `_work/app/test.js`, `test-spec002.js`, `test-levels.js`, `test-persistence.js` | `node:test`, 73 tests op de logica in `quiz.js` (17, 17, 16 en 23); lezen het vragenbestand. |
| `_work/app/test-ui.js`, `test-ui-persistence.js` | `node:test`, 19 UI-tests van `app.js` (1 rooktest en 18 voor bewaren) tegen een nagebootste DOM en `FakeStorage`, geen echte browser of echte `localStorage`. |
| `_work/app/fake-dom.js` | Hulpbestand (33 regels, geen tests): nagebootste DOM (`El`) en `FakeStorage`. In totaal 92 tests in zes bestanden. |

## Level 2: Component Details

### quiz.js (logica)

Verantwoordelijkheid: vragenbestand valideren en omzetten naar Topics, een QuizRound beheren, antwoorden beoordelen, Score en voortgang berekenen, op een niveau (makkelijk, moeilijk, mix), en bewaarde gegevens omzetten naar tekst en terug. Geen DOM, geen netwerk en zelf geen opslag: bewaren (spec 004) gebeurt in `app.js`.

Constanten: `DIFFICULTIES` (`easy`, `hard`), `LEVELS` (`easy`, `hard`, `mix`), `MAX_QUESTIONS` (10), `OPTION_COUNT`, `STORAGE_VERSION` (1).

Domeinobjecten: Topic `{id, name, questions}`, Question `{id, topicId, difficulty, text, explanation, options[{text, isCorrect}]}`, eenheid (Topic op een niveau) `{id, topicId, level, name, questions, count}`, QuizRound `{topicId, level, questions, index, answers, status}`, Answer `{questionId, chosenOption, isCorrect}`, SavedState `{version, level, results}` (bewaard, tekst), SavedResult `{topicId, level, correctCount, totalCount}` per unit-id (zonder vraagteksten of antwoorden).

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
| `serializeState(state)` | Zet `{level, results}` om naar JSON-tekst met `version`; neemt per resultaat alleen `topicId`, `level`, `correctCount`, `totalCount` over. |
| `mergeState(storedText, state, touched)` | Bepaalt wat er wordt weggeschreven: voegt samen met wat al bewaard is en vervangt alleen de eenheden in `touched`; geeft `{text, blocked}`. Bewaarde gegevens van een andere versie worden niet overschreven (`blocked`). |
| `hasOtherVersion(text)` | Staat er bewaarde tekst met een andere formaatversie? |
| `restoreState(text, topics)` | Geeft `{level, results, restoredCount, ignoredCount}`. Negeert stil kapotte tekst, andere versie, onbekend niveau of Topic, verkeerde sleutel en onmogelijke scores; berekent `percentage` en `rating` opnieuw (`wrong` en `correct` leeg). |

```mermaid
flowchart LR
    loadData --> unitsFor --> createRound --> submitAnswer --> next --> isFinished --> getResult --> buildProgress
    getResult -.-> serializeState -.->|"localStorage via app.js"| restoreState -.-> buildProgress
```

### app.js (UI)

Verantwoordelijkheid: laden, schermen tonen, gebruikersacties doorgeven aan `Quiz`, focusbeheer. State: `data` (geladen Topics), `round` (lopende QuizRound, alleen in geheugen), `level` (gekozen niveau, standaard `easy`) en `results` (laatst afgeronde resultaat per unit-id, dus per Topic en niveau); `level` en `results` worden bewaard in `localStorage` en bij het starten teruggezet. Overig: `STORAGE_KEY` (`claude-quiz-state-v1`), `storageOk` (false als lezen of schrijven mislukt), `restoredNotice` (aantal teruggezette resultaten, eenmalig gemeld) en `confirmClear` (wacht op bevestiging van wissen).

| Onderdeel | Type | Doel |
| --------- | ---- | ---- |
| `el()`, `render()` | helper | DOM bouwen; na render focus op `[data-autofocus]`. |
| `decor()`, `confetti()` | helper | `decor`: sier-span verborgen voor schermlezers. `confetti`: sier bij score vanaf 80%, alleen zonder verminderde beweging. |
| `TOPIC_ICONS`, `LEVEL_LABELS`, `LEVEL_HINTS`, `LEVEL_ICONS` | constanten | Pictogrammen en teksten per Topic en niveau; niet in het vragenbestand. |
| `showTopics(focusLevel)` | view | Niveauschakelaar met drie knoppen (wisselen bewaart het niveau en toont het scherm opnieuw met focus op de niveauknop), onderwerpkeuze met aantal vragen en voortgang per Topic op dit niveau (`Quiz.unitsFor`, `buildProgress`) en meldingen: overgeslagen vragen, eenmalig "resultaten teruggezet", "kunnen niet worden bewaard" (bij `!storageOk`) en anders de hint dat resultaten in deze browser worden bewaard. Knop "Resultaten wissen" (alleen als er resultaten zijn) met bevestiging ("Ja, wis alles" of "Annuleren"). |
| `showQuestion` | view | Voortgangsbalk, vraagkaart, antwoordopties, feedback. |
| `showFinished` | view | Eindscore met ring, niveau en terugkijken op goed/fout. |
| `showError` | view | Foutmelding als het vragenbestand niet laadt. |
| `startTopic` | actie | `Quiz.createRound(topic, level)`, toont eerste vraag. |
| `answer` | actie | `Quiz.submitAnswer`; latere klikken doen niets. |
| `goNext` | actie | `Quiz.next`; bij einde `recordResult` en `showFinished`. |
| `recordResult` | actie | Bewaart `getResult` als laatste resultaat van die eenheid (`Quiz.unitId`) en roept `saveState` aan. |
| `readStorage`, `saveState`, `clearState` (geeft `true` bij gelukt wissen) | opslag | Lezen, schrijven (samenvoegen met `Quiz.mergeState`) en verwijderen van `STORAGE_KEY` in `localStorage`; bij een fout `storageOk = false`, zonder de quiz te stoppen. |
| `clearAll` | actie | Leegt `results`, `clearState`, `confirmClear = false`, terug naar `showTopics`. |
| `init` | actie | Laadt het vragenbestand, daarna `Quiz.restoreState(readStorage(), topics)` voor `results`, `restoredNotice` en `level`, dan `showTopics`. |
| `abortRound` | actie | `Quiz.abort`, `recordResult`, terug naar `showTopics`. |

```mermaid
flowchart LR
    init -->|"fetch + loadData + restoreState"| showTopics
    init -.->|fout| showError
    showTopics -->|"niveauknop (saveState)"| showTopics
    showTopics -->|"wissen (bevestigen)"| showTopics
    showTopics -->|startTopic| showQuestion
    showQuestion -->|answer| showQuestion
    showQuestion -->|"goNext (recordResult, saveState)"| showFinished
    showQuestion -->|"abortRound (recordResult)"| showTopics
    showFinished -->|nieuw onderwerp| showTopics
```

## Level 3: Internal Structure (if needed)

Niet van toepassing: het systeem is klein (twee scripts) en Level 2 beschrijft alle functies al; verdere decompositie voegt architectonisch niets toe.
