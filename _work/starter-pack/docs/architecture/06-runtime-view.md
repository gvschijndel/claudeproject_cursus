# 6. Runtime View

Alle scenario's draaien in één browsertabblad. State (`data`, `round`, `results`) staat alleen in het geheugen van `app.js`. Zie [app.js](../../../app/app.js) en [quiz.js](../../../app/quiz.js); gedrag staat in [spec 001](../../../specs/001-quiz-kern.md), [spec 002](../../../specs/002-eindscore-en-voortgang.md) en [spec 003](../../../specs/003-niveaus.md). Naast `data`, `round` en `results` staat ook het gekozen `level` (`easy` standaard, `hard` of `mix`) in het geheugen. Een eenheid is een Topic op een niveau (`Quiz.unitId(topicId, level)`).

## Scenario 1: Niveau kiezen, quiz starten en een vraag beantwoorden

De gebruiker opent de app, kiest een niveau en een Topic en beantwoordt de eerste vraag. Een QuizRound heeft maximaal 10 vragen: Makkelijk en Moeilijk nemen 10 vragen van dat niveau; Mix neemt 5 makkelijke en 5 moeilijke, aangevuld vanaf de andere kant als een kant te kort is. De vragen en opties van de QuizRound worden geschud (Fisher-Yates).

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
    A->>Q: unitsFor(topics, level)
    Q-->>A: eenheden (Topic + niveau) met aantal vragen
    A->>Q: buildProgress(units, results)
    Q-->>A: voortgang per eenheid
    A-->>G: showTopics(): niveauschakelaar, hint en onderwerpen met status
    G->>A: klikt op een niveauknop
    Note over A: level = l
    A-->>G: showTopics(true): focus blijft op de niveauknop
    G->>A: klikt op Topic
    A->>Q: createRound(topic, level)
    Q-->>A: QuizRound (geschud, status in_progress)
    A-->>G: showQuestion(null)
    G->>A: klikt op een optie
    A->>Q: submitAnswer(round, i)
    Q-->>A: { answer, correctIndex, explanation }
    A-->>G: showQuestion(result): goed/fout, uitleg, "Volgende vraag" of "Afronden"
```

## Scenario 2: Quiz afronden en voortgang bekijken

Na het laatste Answer wordt `round.status` `completed`. Doorgaan legt de Score vast in `results` en toont de eindscore; daarna toont de onderwerpkeuze de voortgang van het gekozen niveau. Het resultaat geldt voor de eenheid (Topic + niveau) van de ronde.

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
    Note over A: recordResult(): results[Quiz.unitId(round.topicId, round.level)] = resultaat
    A->>Q: getResult(round)
    A-->>G: showFinished(): niveau, score, foute vragen open, goede vragen in details
    Note over A: bij percentage >= 80: confetti() (alleen zonder verminderde beweging)
    G->>A: klikt "Kies een nieuw onderwerp"
    A->>Q: unitsFor(topics, level)
    A->>Q: buildProgress(units, results)
    Q-->>A: "x van n goed", zwakste onderwerp (per niveau)
    A-->>G: showTopics()
```

## Error/Edge Case Scenarios

| Scenario | Wat gebeurt er | Code |
|---|---|---|
| Laden mislukt (bestand ontbreekt, niet-OK status, fetch-fout of ongeldige JSON) | `init()` gooit een fout; `.catch` toont `showError` met de melding en een hint om de app via een webserver te starten | `app.js` `init`, `showError` |
| Ongeldige structuur van het vragenbestand | `Quiz.loadData` gooit een fout; wordt als laadfout getoond | `quiz.js` `loadData` |
| Ongeldige of dubbele vragen | `loadData` slaat ze over en geeft de id's terug in `skipped`; `showTopics` meldt dit bovenaan. De overige vragen blijven bruikbaar | `quiz.js` `loadData`; `app.js` `showTopics` |
| Vraag zonder geldig niveau (`difficulty` niet `easy` of `hard`) | `isValidQuestion` wijst de vraag af; `loadData` slaat haar over en meldt het id in `skipped`, dat `showTopics` bovenaan toont | `quiz.js` `isValidQuestion`, `loadData`; `app.js` `showTopics` |
| Topic zonder vragen op het gekozen niveau | Knop is uitgeschakeld met "(geen vragen beschikbaar)"; `createRound` geeft anders `null` en `startTopic` toont weer de onderwerpkeuze | `app.js` `showTopics`, `startTopic`; `quiz.js` `createRound`, `roundQuestionCount` |
| Mix met te weinig vragen aan één kant | `pickMix` neemt maximaal 5 per kant en vult aan met de overige vragen van de andere kant, tot maximaal 10 | `quiz.js` `pickMix` |
| Wisselen van niveau in de onderwerpkeuze | `level` verandert en `showTopics(true)` toont de eenheden en voortgang van dat niveau; eerdere resultaten blijven in `results` bewaard per eenheid (sessie) | `app.js` `showTopics`; `quiz.js` `unitId`, `unitsFor` |
| Dubbel klikken op een optie | Tweede `submitAnswer` geeft `null`; alleen het eerste Answer telt, UI verandert niet. Na het antwoord zijn de opties ook uitgeschakeld | `app.js` `answer`; `quiz.js` `submitAnswer` |
| Stoppen midden in een quiz | `abortRound`: `Quiz.abort` zet status `aborted`; `recordResult` legt niets vast (geen resultaat bij niet-afgeronde ronde); terug naar `showTopics`. Een afgebroken QuizRound telt niet mee | `app.js` `abortRound`, `recordResult`; `quiz.js` `abort`, `getResult` |
| Stoppen na de laatste vraag (al beantwoord, "Afronden" nog niet geklikt) | `abort` heeft geen effect (status is al `completed`); `recordResult` legt het resultaat wel vast; terug naar `showTopics` met de nieuwe Score | `app.js` `abortRound`; `quiz.js` `abort` |
| Opnieuw doen van een Topic op een niveau | Een nieuw afgeronde ronde vervangt het resultaat van die eenheid (`results[Quiz.unitId(topicId, level)]`). Een afgebroken tweede ronde laat het eerdere resultaat staan | `app.js` `recordResult` |
| Herladen of tabblad sluiten | Alle state is weg (ook het gekozen niveau: weer `easy`); de app start bij de onderwerpkeuze met "nog niet gedaan" bij elk Topic. Er is geen opslag | `app.js` (geheugen-state) |

## Niet geverifieerd

De scenario's zijn afgeleid uit de code. De gebruiker heeft de UI van spec 001 en 002 in een browser als werkend bevestigd. De nieuwe niveauschermen (spec 003: niveauschakelaar, niveau op het eindscherm, confetti) zijn nog niet door de gebruiker in een browser bekeken; `test-ui.js` (rooktest met een nagebootste DOM) dekt de flow wel.
