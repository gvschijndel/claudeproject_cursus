# 8. Cross-cutting Concepts

## Domain Model

Entiteiten staan in [quiz.js](../../../app/quiz.js) (logica, zonder DOM). Specs: [001](../../../specs/001-quiz-kern.md), [002](../../../specs/002-eindscore-en-voortgang.md).

```mermaid
classDiagram
    Topic "1" --> "*" Question : questions
    QuizRound "1" --> "*" Question : questions
    QuizRound "1" --> "*" Answer : answers
    Question "1" --> "4" Option : options
    QuizRound ..> QuizResult : afgeleid
    Topic ..> TopicProgress : afgeleid
    class Topic {
        id
        name
        questions
    }
    class Question {
        id
        topicId
        text
        explanation
    }
    class Option {
        text
        isCorrect
    }
    class QuizRound {
        topicId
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
        status
        correctCount
        totalCount
        percentage
        isWeakest
    }
```

| Regel | Waarde |
|---|---|
| Geldige Question | precies 4 opties, precies 1 juist, niet-lege uitleg, unieke id |
| QuizRound.status | `in_progress`, `completed`, `aborted` |
| Score | correctCount / totalCount |
| Beoordeling (uit exact percentage, weergave afgerond) | >= 90 Uitstekend; >= 70 Goed bezig; >= 50 Voldoende; anders Herhaal dit onderwerp |
| TopicProgress.status | `done`, `not_done` |
| Zwakste onderwerp | alleen bij minstens twee afgeronde Topics en niet-gelijke Scores; bij gelijke laagste Score alle gemarkeerd |

## Security

| Aspect | Keuze |
|---|---|
| Authenticatie/autorisatie | Niet van toepassing: geen accounts, geen login |
| Persoonsgegevens | Geen; geen cookies, geen localStorage |
| Externe verzoeken | Alleen de `fetch` van het vragenbestand (`QUESTIONS_URL`) |
| Injectie | Tekst gaat via `textContent` (helper `el` in [app.js](../../../app/app.js)), nooit via `innerHTML`; geen HTML-injectie via vraagtekst |

## Persistence

Niet van toepassing: geen opslag. Alles staat in geheugen (`data`, `round`, `results` in [app.js](../../../app/app.js)); herladen wist alles. Bewuste keuze, zie NFR-003 in [spec 001](../../../specs/001-quiz-kern.md). Vragen worden alleen gelezen uit [claude-questions.json](../../../questions/claude-questions.json).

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
| Omvang | 34 tests in [test.js](../../../app/test.js) en [test-spec002.js](../../../app/test-spec002.js), alle geslaagd |
| Dekking | Logica in `quiz.js` en de echte vragen (50 geldig, 5 Topics van 10) |
| UI-tests / browsertests | Geen |
| Handmatig | UI van spec 001 door de gebruiker in de browser uitgeprobeerd (gemeld: werkt); toetsenbord en contrast niet apart bevestigd. UI van spec 002 nog niet bekeken |

## Build and Deployment

Niet van toepassing: geen build, geen CI/CD, geen artefacten. Zie [07 Deployment View](07-deployment-view.md).

## Accessibility

| Keuze | Uitwerking |
|---|---|
| Bediening | Native knoppen, volledig met toetsenbord |
| Focusbeheer | `data-autofocus` plaatst focus na elke schermwissel (kop met `tabindex="-1"`) |
| Aankondigingen | `role="status"` (score, feedback, melding overgeslagen vragen), `role="alert"` (foutscherm) |
| Goed/fout | Ook in tekst, niet alleen kleur |
| Terugkijken | `details`/`summary` voor goed beantwoorde vragen |
| Contrast | Kleuren gekozen voor >= 4,5:1; niet gemeten |
