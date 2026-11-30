# 4. Solution Strategy

De quiz-webapp "werken met Claude" is een statische webapp in de browser: vanilla JavaScript, pure logica gescheiden van de UI, vragen in een apart JSON-bestand en niets wat wordt bewaard.

## Technology Decisions

| Keuze | Reden | Bron |
| ----- | ----- | ---- |
| Webapp in de browser | Besloten op 2026-11-30 (open vraag 1 in beide specs, gesloten); bepaalt NFR-001 en NFR-004 | [spec 001](../../../specs/001-quiz-kern.md), [spec 002](../../../specs/002-eindscore-en-voortgang.md) |
| Vanilla JavaScript, geen dependencies, geen build | Klein project; alleen bestanden openen of statisch serveren, geen toolchain | [index.html](../../../app/index.html) laadt `quiz.js` en `app.js` direct |
| Pure logica in `quiz.js` (UMD: `window.Quiz` of `module.exports`) | Testbaar in Node zonder browser; geen DOM en geen opslag in de logica | [quiz.js](../../../app/quiz.js) |
| Vragen in apart JSON-bestand, opgehaald met `fetch` | Vragen uitbreiden zonder code te wijzigen (NFR-005, schaalbaarheid) | [claude-questions.json](../../../questions/claude-questions.json): 5 Topics x 10 vragen = 50 |
| Juist antwoord als vlag `isCorrect` per optie | Husselen van opties kan de juistheid niet breken | [quiz.js](../../../app/quiz.js) |
| Validatie bij het laden (`loadData`) | Ongeldige of dubbele vragen worden overgeslagen en gemeld | [quiz.js](../../../app/quiz.js) |
| ronde is afgerond zodra alle vragen beantwoord zijn | Eenduidig moment om het Result vast te leggen | [spec 002](../../../specs/002-eindscore-en-voortgang.md) |
| Geen persistentie | Privacy (NFR-003); resultaten en voortgang worden afgeleid uit antwoorden in het geheugen | [app.js](../../../app/app.js) (state: `data`, `round`, `results`) |
| `textContent` via `el()`-helper, nooit `innerHTML` | Voorkomt dat vraagtekst als HTML wordt geinterpreteerd | [app.js](../../../app/app.js) |
| `node:test` voor de logica | Geen extra dependency; 34 tests, alle geslaagd | [test.js](../../../app/test.js), [test-spec002.js](../../../app/test-spec002.js) |

## Top-level Decomposition

| Laag | Onderdeel | Verantwoordelijkheid |
| ---- | --------- | -------------------- |
| UI | `index.html`, `style.css`, `app.js` (IIFE) | Schil, opmaak, schermen, DOM-opbouw, state in geheugen (`data`, `round`, `results`), `fetch` van de vragen |
| Logica | `quiz.js` | `isValidQuestion`, `loadData`, `shuffle` (Fisher-Yates), `createRound`, `currentQuestion`, `isAnswered`, `submitAnswer`, `next`, `isFinished`, `abort`, `progress`, `ratingFor`, `getResult`, `buildProgress` |
| Data | `claude-questions.json` | Topics met meerkeuzevragen; alleen-lezen |

```mermaid
flowchart LR
    JSON[claude-questions.json] -->|fetch| APP[app.js: UI en state]
    APP -->|loadData| Q[quiz.js: logica]
    APP -->|createRound, submitAnswer, next| Q
    APP -->|"results[topicId] = getResult(round)"| APP
    APP -->|buildProgress| Q
```

Dataflow: laden, `loadData`, onderwerpkeuze, `createRound`, `submitAnswer`/`next`. Bij afronden (of stoppen na het laatste Answer) wordt `results[topicId] = getResult(round)`; de laatste afgeronde QuizRound per Topic vervangt een eerdere. `buildProgress` leidt voortgang en zwakste Topic af. Een afgebroken QuizRound telt niet mee.

## Approaches to Achieve Quality Goals

De doelen zijn de NFR's uit de specs; zie sectie 01 voor de doelen zelf.

| Quality Goal (NFR) | Approach |
| ------------------ | -------- |
| Snelle feedback (spec 001 NFR-001: 200 ms, 1 s; spec 002 NFR-001: 1 s) | Alles in het geheugen, geen server of opslag na het laden; vragen worden eenmalig geladen. Niet gemeten. |
| Betrouwbaarheid (spec 001 NFR-002) | Validatie in `loadData`: ongeldige vragen worden niet getoond maar gemeld; fetch-fout of ongeldige structuur geeft een foutscherm met hint; een leeg Topic krijgt een uitgeschakelde knop. |
| Juistheid van Score (spec 002 NFR-002) | Score en beoordeling worden afgeleid uit `isCorrect` per Answer in `getResult`; niet apart bijgehouden. Gedekt door unit tests op de logica. |
| Privacy (spec 001 NFR-003, spec 002 NFR-003) | Geen persistentie; geen cookies of opslag-API's in de strategie; alleen sessiegeheugen. |
| Toegankelijkheid (spec 001 NFR-004, spec 002 NFR-004) | Tekst naast kleur voor goed/fout en "zwakste onderwerp"; toetsenbordbediening en contrast 4,5:1 als ontwerpeis. Niet gemeten of in een browser gecontroleerd. |
| Schaalbaarheid tot 200 vragen (spec 001 NFR-005) | Vragen in apart JSON-bestand, lineaire logica zonder vaste aantallen. Niet gemeten; nu 50 vragen. |

Niet geverifieerd: de UI van spec 002 is niet in een browser bekeken, prestatie, contrast en toetsenbordbediening zijn niet gemeten, en `app.js` heeft geen automatische tests.

## Organizational Decisions

| Keuze | Toelichting |
| ----- | ----------- |
| Spec-gedreven werken | Story map ([story-map.md](../../../product/story-map.md)), dan specs 001 en 002, dan implementatie door een AI-agent op basis van de spec |
| Issues op GitHub | Issues #2 t/m #6 in `gvschijndel/claudeproject_cursus` |
| Werkmap `_work/` | Alle werkdocumenten en code staan in `_work/`; `labs/starter-pack/` blijft ongewijzigd |
| Teamstructuur en reviewproces | Nog niet bepaald: niet vastgelegd in specs of story map |
