# 4. Solution Strategy

De quiz-webapp "werken met Claude" is een statische webapp in de browser: vanilla JavaScript, pure logica gescheiden van de UI, vragen in een apart JSON-bestand en alleen scores per eenheid die in de browser worden bewaard (`localStorage`).

## Technology Decisions

| Keuze | Reden | Bron |
| ----- | ----- | ---- |
| Webapp in de browser | Besloten op 2026-11-30 (open vraag 1 in beide specs, gesloten); bepaalt NFR-001 en NFR-004 | [spec 001](../../../specs/001-quiz-kern.md), [spec 002](../../../specs/002-eindscore-en-voortgang.md) |
| Vanilla JavaScript, geen dependencies, geen build | Klein project; alleen bestanden openen of statisch serveren, geen toolchain | [index.html](../../../app/index.html) laadt `quiz.js` en `app.js` direct |
| Pure logica in `quiz.js` (UMD: `window.Quiz` of `module.exports`) | Testbaar in Node zonder browser; geen DOM en geen opslag in de logica (ook het bewaren is zuiver: `serializeState` en `restoreState`) | [quiz.js](../../../app/quiz.js) |
| Vragen in apart JSON-bestand, opgehaald met `fetch` | Vragen uitbreiden zonder code te wijzigen (NFR-005, schaalbaarheid) | [claude-questions.json](../../../questions/claude-questions.json): 5 Topics x 20 vragen = 100 (10 makkelijk, 10 moeilijk); elke vraag heeft `difficulty` |
| Juist antwoord als vlag `isCorrect` per optie | Husselen van opties kan de juistheid niet breken | [quiz.js](../../../app/quiz.js) |
| Validatie bij het laden (`loadData`) | Ongeldige of dubbele vragen worden overgeslagen en gemeld; een geldige `difficulty` (`easy` of `hard`) is verplicht | [quiz.js](../../../app/quiz.js) |
| ronde is afgerond zodra alle vragen beantwoord zijn | Eenduidig moment om het Result vast te leggen | [spec 002](../../../specs/002-eindscore-en-voortgang.md) |
| Niveaus makkelijk/moeilijk/mix, maximaal 10 vragen per quiz (`MAX_QUESTIONS`) | Korte quiz van gelijke lengte; 10 goed = 100%. Mix = 5 makkelijk + 5 moeilijk, aangevuld vanaf de andere kant bij te weinig vragen | [spec 003](../../../specs/003-niveaus.md) (status In Review), ADR-014 in [09-architecture-decisions.md](09-architecture-decisions.md) |
| Voortgang per eenheid (onderwerp + niveau) | `unitId(topicId, level)`, bijv. `prompting:easy`; zwakste onderwerp wordt binnen een niveau bepaald | ADR-015 in [09-architecture-decisions.md](09-architecture-decisions.md) |
| Resultaten bewaren in `localStorage` (sleutel `claude-quiz-state-v1`) | Voortgang blijft na sluiten bewaard; alleen op dit apparaat, geen server of accounts. Bewaard: `topicId`, `level`, `correctCount`, `totalCount` per eenheid plus het gekozen niveau; een lopende quiz niet. Vervangt "geen persistentie" uit ADR-004 | ADR-017 in [09-architecture-decisions.md](09-architecture-decisions.md), [spec 004](../../../specs/004-resultaten-bewaren.md) (story 010, status In Review, issue #8 open), [app.js](../../../app/app.js) |
| Bewaarde gegevens worden bij terugzetten gevalideerd (`restoreState`) | Kapotte of vreemde gegevens worden genegeerd zonder foutmelding; percentage en beoordeling worden opnieuw berekend | [quiz.js](../../../app/quiz.js), [test-persistence.js](../../../app/test-persistence.js) |
| `textContent` via `el()`-helper, nooit `innerHTML` | Voorkomt dat vraagtekst als HTML wordt geinterpreteerd | [app.js](../../../app/app.js) |
| `node:test` voor de logica | Geen extra dependency; 85 tests in zes bestanden (logica, bewaren en rooktests van `app.js`), alle geslaagd | [test.js](../../../app/test.js), [test-spec002.js](../../../app/test-spec002.js), [test-levels.js](../../../app/test-levels.js), [test-persistence.js](../../../app/test-persistence.js) |
| Rooktests van `app.js` tegen nagebootste DOM en `localStorage` | Vangt grove UI-fouten (ook bewaren, terugzetten en wissen) zonder browser; geen echte browser, dus geen visuele of toetsenbordcontrole | [test-ui.js](../../../app/test-ui.js), [test-ui-persistence.js](../../../app/test-ui-persistence.js), [fake-dom.js](../../../app/fake-dom.js) |
| Sier-animaties alleen bij `prefers-reduced-motion: no-preference` | Respecteert verminderde beweging (confetti bij >= 80% en CSS-animaties) | ADR-016 in [09-architecture-decisions.md](09-architecture-decisions.md), [app.js](../../../app/app.js), [style.css](../../../app/style.css) |

## Top-level Decomposition

| Laag | Onderdeel | Verantwoordelijkheid |
| ---- | --------- | -------------------- |
| UI | `index.html`, `style.css`, `app.js` (IIFE) | Schil, opmaak, schermen, DOM-opbouw, state in geheugen (`data`, `round`, `results`, `level`), niveauschakelaar, onderwerpkeuze per niveau, `fetch` van de vragen, bewaren in `localStorage` (`readStorage`, `saveState`, `clearState`, alles in try/catch; `storageOk`), terugzetten in `init()`, melding bij terugzetten (`restoredNotice`) of als bewaren niet kan, knop "Resultaten wissen" met bevestiging (`confirmClear`, `clearAll`) |
| Logica | `quiz.js` | `isValidQuestion`, `loadData`, `shuffle` (Fisher-Yates), `questionsFor`, `roundQuestionCount`, `unitId`, `unitsFor`, `createRound` (met niveau), `currentQuestion`, `isAnswered`, `submitAnswer`, `next`, `isFinished`, `abort`, `progress`, `ratingFor`, `getResult` (met niveau), `buildProgress` (op eenheden), `serializeState`, `restoreState`, `mergeState`, `hasOtherVersion`; intern `pickMix`, `roundPool`; constanten `LEVELS`, `DIFFICULTIES`, `MAX_QUESTIONS`, `STORAGE_VERSION` |
| Data | `claude-questions.json` | Topics met meerkeuzevragen, elk met `difficulty`; alleen-lezen |
| Opslag | `localStorage` van de browser | Eén item met versie, niveau en score per eenheid; geschreven en gelezen door `app.js` |

```mermaid
flowchart LR
    JSON[claude-questions.json] -->|fetch| APP[app.js: UI en state]
    APP -->|loadData| Q[quiz.js: logica]
    APP -->|"unitsFor(topics, level)"| Q
    APP -->|"createRound(topic, level), submitAnswer, next"| Q
    APP -->|"results[unitId] = getResult(round)"| APP
    APP -->|"buildProgress(units, results)"| Q
    APP -->|"serializeState, saveState"| LS[(localStorage)]
    LS -->|"readStorage, restoreState(text, topics)"| APP
```

Dataflow: laden, `loadData`, niveaukeuze (standaard makkelijk), `unitsFor`, onderwerpkeuze, `createRound(topic, level)`, `submitAnswer`/`next`. Bij afronden (of stoppen na het laatste Answer) wordt `results[unitId(topicId, level)] = getResult(round)`; een eenheid is een onderwerp + niveau en de laatste afgeronde QuizRound per eenheid vervangt een eerdere. `buildProgress(units, results)` leidt voortgang en zwakste Topic af, binnen het gekozen niveau. Een afgebroken QuizRound telt niet mee.

Bewaren: zodra een afgeronde QuizRound is vastgelegd (`recordResult`) en bij het wisselen van niveau schrijft `saveState` naar `localStorage`: `mergeState` voegt samen met wat al bewaard is (alleen de in deze sessie afgeronde eenheden worden vervangen; gegevens van een andere versie blijven ongemoeid). In `init()` volgt na het laden van de vragen `restoreState(readStorage(), data.topics)`; ongeldige onderdelen (versie, onbekend onderwerp, ongeldig niveau, sleutel die niet klopt, totaal buiten 1..10, score buiten 0..totaal) worden genegeerd. Een lopende quiz wordt niet bewaard; vraagteksten en antwoorden ook niet. Mislukt lezen of schrijven, dan werkt de app door met alleen het geheugen en meldt dat.

## Approaches to Achieve Quality Goals

De doelen zijn de NFR's uit de specs; zie sectie 01 voor de doelen zelf.

| Quality Goal (NFR) | Approach |
| ------------------ | -------- |
| Snelle feedback (spec 001 NFR-001: 200 ms, 1 s; spec 002 NFR-001: 1 s) | Alles in het geheugen, geen server na het laden; vragen worden eenmalig geladen. Niet gemeten. |
| Betrouwbaarheid (spec 001 NFR-002) | Validatie in `loadData`: ongeldige vragen worden niet getoond maar gemeld; bewaarde gegevens worden in `restoreState` gevalideerd en kapotte onderdelen genegeerd; als `localStorage` niet werkt (alles in try/catch) draait de app door en meldt dat; fetch-fout of ongeldige structuur geeft een foutscherm met hint; een leeg Topic krijgt een uitgeschakelde knop. |
| Juistheid van Score (spec 002 NFR-002) | Score en beoordeling worden afgeleid uit `isCorrect` per Answer in `getResult`; niet apart bijgehouden. Gedekt door unit tests op de logica. |
| Privacy (spec 001 NFR-003, spec 002 NFR-003) | Geen server, geen accounts, geen cookies; alleen `localStorage` op dit apparaat. Bewaard worden alleen `topicId`, `level`, `correctCount`, `totalCount` per eenheid en het niveau, geen vraagteksten of antwoorden. De gebruiker wordt erover geinformeerd en kan alles wissen (met bevestiging). Zie ADR-017. |
| Toegankelijkheid (spec 001 NFR-004, spec 002 NFR-004) | Tekst naast kleur voor goed/fout en "zwakste onderwerp"; toetsenbordbediening en contrast 4,5:1 als ontwerpeis. Niveauschakelaar: groep met `aria-label`, knoppen met `aria-pressed` en een vinkje bij de gekozen knop (niet alleen kleur); focus blijft na wisselen op de knop; voortgangsbalk met `aria-*`; sier-elementen `aria-hidden`; sier-animaties alleen zonder verminderde beweging. Kleurparen eenmalig met een script op >= 4,5:1 berekend (geen geautomatiseerde test, script niet in de repo). Toetsenbordbediening niet gemeten; de nieuwe schermen zijn niet in een browser bekeken. |
| Schaalbaarheid tot 200 vragen (spec 001 NFR-005) | Vragen in apart JSON-bestand, lineaire logica zonder vaste aantallen. Niet gemeten; nu 100 vragen, een quiz toont er maximaal 10. |

Niet geverifieerd: prestatie en toetsenbordbediening zijn niet gemeten, contrast is alleen eenmalig berekend, `app.js` heeft alleen rooktests tegen een nagebootste DOM (contrast van de nieuwe knoppen eenmalig berekend, >= 4,5:1), en bewaren en terugzetten zijn niet in een echte browser uitgeprobeerd (alleen nagebootste DOM en `localStorage`), en de 50 nieuwe vragen en de indeling makkelijk/moeilijk (door een AI-agent gemaakt) zijn niet gereviewd.

## Organizational Decisions

| Keuze | Toelichting |
| ----- | ----------- |
| Spec-gedreven werken | Story map ([story-map.md](../../../product/story-map.md)), dan specs 001 t/m 004, dan implementatie door een AI-agent op basis van de spec |
| Issues op GitHub | Issues #2 t/m #8 in `gvschijndel/claudeproject_cursus` |
| Werkmap `_work/` | Alle werkdocumenten en code staan in `_work/`; `labs/starter-pack/` blijft ongewijzigd |
| Teamstructuur en reviewproces | Nog niet bepaald: niet vastgelegd in specs of story map |
