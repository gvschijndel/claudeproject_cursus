# 6. Runtime View

Alle scenario's draaien in één browsertabblad. State (`data`, `round`, `results`) staat alleen in het geheugen van `app.js`. Zie [app.js](../../../app/app.js) en [quiz.js](../../../app/quiz.js); gedrag staat in [spec 001](../../../specs/001-quiz-kern.md) en [spec 002](../../../specs/002-eindscore-en-voortgang.md).

## Scenario 1: Quiz starten en een vraag beantwoorden

De gebruiker opent de app, kiest een Topic en beantwoordt de eerste vraag. De vragen en opties van de QuizRound worden geschud (Fisher-Yates).

```mermaid
sequenceDiagram
    actor G as Gebruiker
    participant A as app.js (UI)
    participant Q as quiz.js (window.Quiz)
    participant F as claude-questions.json

    G->>A: opent index.html
    A->>F: fetch('../questions/claude-questions.json')
    F-->>A: JSON
    A->>Q: loadData(raw)
    Q-->>A: { topics, skipped }
    A->>Q: buildProgress(topics, results)
    Q-->>A: voortgang per Topic
    A-->>G: showTopics(): onderwerpen met status
    G->>A: klikt op Topic
    A->>Q: createRound(topic)
    Q-->>A: QuizRound (geschud, status in_progress)
    A-->>G: showQuestion(null)
    G->>A: klikt op een optie
    A->>Q: submitAnswer(round, i)
    Q-->>A: { answer, correctIndex, explanation }
    A-->>G: showQuestion(result): goed/fout, uitleg, "Volgende vraag" of "Afronden"
```

## Scenario 2: Quiz afronden en voortgang bekijken

Na het laatste Answer wordt `round.status` `completed`. Doorgaan legt de Score vast in `results` en toont de eindscore; daarna toont de onderwerpkeuze de voortgang.

```mermaid
sequenceDiagram
    actor G as Gebruiker
    participant A as app.js (UI)
    participant Q as quiz.js (window.Quiz)

    G->>A: beantwoordt laatste vraag
    A->>Q: submitAnswer(round, i)
    Note over Q: round.status = completed
    Q-->>A: resultaat van het Answer
    A-->>G: showQuestion(result), knop "Afronden"
    G->>A: klikt "Afronden"
    A->>Q: next(round)
    Q-->>A: true
    A->>Q: isFinished(round)
    Q-->>A: true
    A->>Q: getResult(round)
    Q-->>A: Score, percentage, beoordeling, foute en goede vragen
    Note over A: recordResult(): results[topicId] = resultaat
    A->>Q: getResult(round)
    A-->>G: showFinished(): score, foute vragen open, goede vragen in details
    G->>A: klikt "Kies een nieuw onderwerp"
    A->>Q: buildProgress(topics, results)
    Q-->>A: "x van n goed", zwakste onderwerp
    A-->>G: showTopics()
```

## Error/Edge Case Scenarios

| Scenario | Wat gebeurt er | Code |
|---|---|---|
| Laden mislukt (bestand ontbreekt, niet-OK status, fetch-fout of ongeldige JSON) | `init()` gooit een fout; `.catch` toont `showError` met de melding en een hint om de app via een webserver te starten | `app.js` `init`, `showError` |
| Ongeldige structuur van het vragenbestand | `Quiz.loadData` gooit een fout; wordt als laadfout getoond | `quiz.js` `loadData` |
| Ongeldige of dubbele vragen | `loadData` slaat ze over en geeft de id's terug in `skipped`; `showTopics` meldt dit bovenaan. De overige vragen blijven bruikbaar | `quiz.js` `loadData`; `app.js` `showTopics` |
| Leeg Topic (geen geldige vragen) | Knop is uitgeschakeld met "(geen vragen beschikbaar)"; `createRound` geeft anders `null` en `startTopic` toont weer de onderwerpkeuze | `app.js` `showTopics`, `startTopic`; `quiz.js` `createRound` |
| Dubbel klikken op een optie | Tweede `submitAnswer` geeft `null`; alleen het eerste Answer telt, UI verandert niet. Na het antwoord zijn de opties ook uitgeschakeld | `app.js` `answer`; `quiz.js` `submitAnswer` |
| Stoppen midden in een quiz | `abortRound`: `Quiz.abort` zet status `aborted`; `recordResult` legt niets vast (geen resultaat bij niet-afgeronde ronde); terug naar `showTopics`. Een afgebroken QuizRound telt niet mee | `app.js` `abortRound`, `recordResult`; `quiz.js` `abort`, `getResult` |
| Stoppen na de laatste vraag (al beantwoord, "Afronden" nog niet geklikt) | `abort` heeft geen effect (status is al `completed`); `recordResult` legt het resultaat wel vast; terug naar `showTopics` met de nieuwe Score | `app.js` `abortRound`; `quiz.js` `abort` |
| Opnieuw doen van een Topic | Een nieuw afgeronde ronde vervangt `results[topicId]`. Een afgebroken tweede ronde laat het eerdere resultaat staan | `app.js` `recordResult` |
| Herladen of tabblad sluiten | Alle state is weg; de app start bij de onderwerpkeuze met "nog niet gedaan" bij elk Topic. Er is geen opslag | `app.js` (geheugen-state) |

## Niet geverifieerd

Er zijn geen UI-tests; de scenario's zijn afgeleid uit de code. De gebruiker heeft de UI van beide specs in een browser als werkend bevestigd.
