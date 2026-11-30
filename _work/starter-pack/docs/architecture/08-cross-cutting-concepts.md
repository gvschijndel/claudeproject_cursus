# 8. Cross-cutting Concepts

## Domain Model

Entiteiten staan in [quiz.js](../../../app/quiz.js) (logica, zonder DOM). Specs: [001](../../../specs/001-quiz-kern.md), [002](../../../specs/002-eindscore-en-voortgang.md), [003](../../../specs/003-niveaus.md).

```mermaid
classDiagram
    Topic "1" --> "*" Question : questions
    Topic "1" --> "*" Unit : per niveau
    QuizRound "1" --> "*" Question : questions
    QuizRound "1" --> "*" Answer : answers
    Question "1" --> "4" Option : options
    QuizRound ..> QuizResult : afgeleid
    Unit ..> TopicProgress : afgeleid
    class Topic {
        id
        name
        questions
    }
    class Question {
        id
        topicId
        difficulty
        text
        explanation
    }
    class Option {
        text
        isCorrect
    }
    class Unit {
        id
        topicId
        level
        count
    }
    class QuizRound {
        topicId
        level
        index
        status
    }
    class Answer {
        questionId
        chosenOption
        isCorrect
    }
    class QuizResult {
        correctCount
        totalCount
        percentage
        rating
        wrong
        correct
    }
    class TopicProgress {
        topicId
        status
        correctCount
        totalCount
        percentage
        isWeakest
    }
```

| Regel | Waarde |
|---|---|
| Geldige Question | precies 4 opties, precies 1 juist, niet-lege uitleg, unieke id, `difficulty` is `easy` of `hard` (anders overgeslagen en gemeld) |
| Niveau (`QuizRound.level`) | `easy`, `hard` of `mix` |
| Eenheid (Unit) | onderwerp + niveau, id bijv. `prompting:easy`; quiz, resultaat en voortgang gelden per eenheid |
| Quizlengte | maximaal 10 vragen; Mix = 5 makkelijk + 5 moeilijk, aangevuld vanaf de andere kant bij te weinig |
| QuizRound.status | `in_progress`, `completed`, `aborted` |
| Score | correctCount / totalCount |
| Beoordeling (uit exact percentage, weergave afgerond) | >= 90 Uitstekend; >= 70 Goed bezig; >= 50 Voldoende; anders Herhaal dit onderwerp |
| TopicProgress.status (per eenheid) | `done`, `not_done` |
| Zwakste onderwerp | binnen één niveau; alleen bij minstens twee afgeronde eenheden en niet-gelijke Scores; bij gelijke laagste Score alle gemarkeerd |

## Security

| Aspect | Keuze |
|---|---|
| Authenticatie/autorisatie | Niet van toepassing: geen accounts, geen login |
| Persoonsgegevens | Geen; geen cookies, geen localStorage |
| Externe verzoeken | Alleen de `fetch` van het vragenbestand (`QUESTIONS_URL`) |
| Injectie | Tekst gaat via `textContent` (helper `el` in [app.js](../../../app/app.js)), nooit via `innerHTML`; geen HTML-injectie via vraagtekst |

## Persistence

Niet van toepassing: geen opslag. Alles staat in geheugen (`data`, `round`, `level`, `results` in [app.js](../../../app/app.js)); `results` bevat het laatst afgeronde resultaat per eenheid (onderwerp + niveau). Herladen wist alles. Bewuste keuze, zie NFR-003 in [spec 001](../../../specs/001-quiz-kern.md). Vragen worden alleen gelezen uit [claude-questions.json](../../../questions/claude-questions.json).

## Logging and Monitoring

Niet van toepassing: geen logging, metrics of telemetrie (geen `console`-aanroepen in `app.js` of `quiz.js`). Fouten worden alleen aan de gebruiker getoond.

## Error Handling

| Situatie | Gedrag |
|---|---|
| Fetch mislukt, respons niet OK of ongeldige structuur | Foutscherm (`role="alert"`) met hint om via een webserver te starten |
| Ongeldige of dubbele Question | Overgeslagen en gemeld op de onderwerpkeuze (`role="status"`) |
| Topic zonder geldige vragen | Knop uitgeschakeld |
| Ongeldige actie (dubbel antwoorden, doorgaan zonder Answer) | `submitAnswer`/`next` geven `null`/`false`; toestand verandert niet |

Geen eigen foutklassen of exception-hiërarchie; fouten uit `fetch` worden in één `catch` in `init()` afgehandeld.

## Configuration

Niet van toepassing: geen configuratiebestand en geen omgevingen. Het pad van het vragenbestand is de constante `QUESTIONS_URL` in [app.js](../../../app/app.js).

## Testing

| Aspect | Stand |
|---|---|
| Framework | `node:test`; uitvoeren met `node --test _work/app` |
| Omvang | 51 tests in [test.js](../../../app/test.js), [test-spec002.js](../../../app/test-spec002.js), [test-levels.js](../../../app/test-levels.js) en [test-ui.js](../../../app/test-ui.js), alle geslaagd |
| Dekking | Logica in `quiz.js` en de echte vragen (100 geldig: 5 Topics van 20, per Topic 10 easy + 10 hard) |
| UI-tests / browsertests | Geen browsertests. `test-ui.js` is een rooktest van `app.js` tegen een nagebootste DOM; toetst geen uiterlijk |
| Handmatig | UI van spec 001 en 002 door de gebruiker in de browser uitgeprobeerd (gemeld: werkt); de nieuwe schermen van spec 003 (In Review) nog niet in een browser bekeken; toetsenbord niet apart bevestigd |

## Build and Deployment

Niet van toepassing: geen build, geen CI/CD, geen artefacten. Zie [07 Deployment View](07-deployment-view.md).

## Accessibility

| Keuze | Uitwerking |
|---|---|
| Bediening | Native knoppen, volledig met toetsenbord |
| Focusbeheer | `data-autofocus` plaatst focus na elke schermwissel (kop met `tabindex="-1"`) |
| Aankondigingen | `role="status"` (score, feedback, melding overgeslagen vragen), `role="alert"` (foutscherm) |
| Niveauschakelaar | `aria-pressed` en een vinkje bij de gekozen knop (niet alleen kleur); focus blijft op de niveauknop na wisselen |
| Voortgangsbalk | `role="progressbar"` met `aria-valuemin`/`aria-valuemax`/`aria-valuenow` |
| Sierelementen | Pictogrammen, letters en confetti zijn `aria-hidden` |
| Verminderde beweging | Animaties en confetti alleen bij `prefers-reduced-motion: no-preference` |
| Goed/fout | Ook in tekst, niet alleen kleur; ook het zwakste onderwerp staat als tekst |
| Terugkijken | `details`/`summary` voor goed beantwoorde vragen |
| Contrast | Kleurparen eenmalig met een script berekend op >= 4,5:1; geen geautomatiseerde test, script niet in de repo |
