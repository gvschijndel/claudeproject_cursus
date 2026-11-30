# 8. Cross-cutting Concepts

## Domain Model

Entiteiten staan in [quiz.js](../../../app/quiz.js) (logica, zonder DOM). Specs: [001](../../../specs/001-quiz-kern.md), [002](../../../specs/002-eindscore-en-voortgang.md), [003](../../../specs/003-niveaus.md), [004](../../../specs/004-resultaten-bewaren.md).

```mermaid
classDiagram
    Topic "1" --> "*" Question : questions
    Topic "1" --> "*" Unit : per niveau
    QuizRound "1" --> "*" Question : questions
    QuizRound "1" --> "*" Answer : answers
    Question "1" --> "4" Option : options
    QuizRound ..> QuizResult : afgeleid
    SavedState "1" --> "*" SavedResult : results
    SavedResult ..> QuizResult : terugzetten herberekent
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
    class SavedState {
        version
        level
        results
    }
    class SavedResult {
        topicId
        level
        correctCount
        totalCount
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
| SavedState | `version` is 1, `level` is `easy`, `hard` of `mix`, `results` is een object met een SavedResult per eenheid-id |
| SavedResult geldig (anders genegeerd en geteld) | onderwerp bestaat, niveau geldig, sleutel = onderwerp + niveau (bijv. `prompting:easy`), `totalCount` 1 t/m 10, 0 <= `correctCount` <= `totalCount` |
| Terugzetten | `percentage` en `rating` worden opnieuw berekend; `wrong` en `correct` zijn leeg (geen vraagteksten bewaard) |
| Zwakste onderwerp | binnen één niveau; alleen bij minstens twee afgeronde eenheden en niet-gelijke Scores; bij gelijke laagste Score alle gemarkeerd |

## Security

| Aspect | Keuze |
|---|---|
| Authenticatie/autorisatie | Niet van toepassing: geen accounts, geen login |
| Persoonsgegevens | Geen; geen cookies. Wel `localStorage` (sleutel `claude-quiz-state-v1`), alleen in deze browser, niet gedeeld |
| Wel bewaard | Gekozen niveau en per eenheid onderwerp-id, niveau, aantal goed en totaal |
| Niet bewaard | Vragen, antwoorden, uitleg, namen, tijdstippen of andere persoonsgegevens |
| Ongeldige of gemanipuleerde opslag | `restoreState` valideert alles en negeert de rest zonder fout; opslag wordt nooit als HTML gebruikt |
| Externe verzoeken | Alleen de `fetch` van het vragenbestand (`QUESTIONS_URL`) |
| Injectie | Tekst gaat via `textContent` (helper `el` in [app.js](../../../app/app.js)), nooit via `innerHTML`; geen HTML-injectie via vraagtekst |

## Persistence

Resultaten worden bewaard in `localStorage` van de browser (sleutel `claude-quiz-state-v1`), zie [spec 004](../../../specs/004-resultaten-bewaren.md) en ADR-017 (keert de eerdere keuze "geen opslag", NFR-003 van [spec 001](../../../specs/001-quiz-kern.md), om).

| Aspect | Keuze |
|---|---|
| Inhoud | JSON `{version: 1, level, results: {eenheid-id: {topicId, level, correctCount, totalCount}}}`; zie SavedState hierboven |
| Verdeling | `quiz.js` zet om (`serializeState`, `restoreState`, `mergeState`, zonder DOM of opslag); [app.js](../../../app/app.js) leest, schrijft en wist (`readStorage`, `saveState`, `clearState`) |
| Opslaan | Na een afgeronde quiz; een afgebroken quiz wordt niet bewaard |
| Terugzetten | Bij het starten, na het laden van de vragen; eenmalige melding met het aantal teruggezette resultaten |
| Wissen | Knop "Resultaten wissen" met bevestiging; verwijdert de sleutel |
| Omvang | Klein: < 5 KB bij alle 15 eenheden (getest) |
| Versie | `version` 1; een andere versie wordt genegeerd |

Gesprekstoestand (`data`, `round`) blijft alleen in geheugen. Vragen worden alleen gelezen uit [claude-questions.json](../../../questions/claude-questions.json).

## Logging and Monitoring

Niet van toepassing: geen logging, metrics of telemetrie (geen `console`-aanroepen in `app.js` of `quiz.js`). Fouten worden alleen aan de gebruiker getoond.

## Error Handling

| Situatie | Gedrag |
|---|---|
| Fetch mislukt, respons niet OK of ongeldige structuur | Foutscherm (`role="alert"`) met hint om via een webserver te starten |
| Ongeldige of dubbele Question | Overgeslagen en gemeld op de onderwerpkeuze (`role="status"`) |
| Topic zonder geldige vragen | Knop uitgeschakeld |
| `localStorage` onbeschikbaar of schrijven/lezen mislukt (bijv. privémodus) | Afgevangen; `storageOk` wordt false, melding (`role="status"`) dat resultaten niet worden bewaard; de quiz werkt door |
| Bewaarde gegevens kapot, andere versie of onmogelijk | `restoreState` negeert ze zonder foutmelding; ongeldige eenheden worden overgeslagen, de rest blijft |
| Ongeldige actie (dubbel antwoorden, doorgaan zonder Answer) | `submitAnswer`/`next` geven `null`/`false`; toestand verandert niet |

Geen eigen foutklassen of exception-hiërarchie; fouten uit `fetch` worden in één `catch` in `init()` afgehandeld; fouten van `localStorage` in een `try/catch` rond elke lees-, schrijf- of wisactie.

## Configuration

Niet van toepassing: geen configuratiebestand en geen omgevingen. Het pad van het vragenbestand is de constante `QUESTIONS_URL` in [app.js](../../../app/app.js).

## Testing

| Aspect | Stand |
|---|---|
| Framework | `node:test`; uitvoeren met `node --test _work/app` |
| Omvang | 85 tests in zes bestanden: [test.js](../../../app/test.js), [test-spec002.js](../../../app/test-spec002.js), [test-levels.js](../../../app/test-levels.js), [test-ui.js](../../../app/test-ui.js), [test-persistence.js](../../../app/test-persistence.js) en [test-ui-persistence.js](../../../app/test-ui-persistence.js); hulpbestand [fake-dom.js](../../../app/fake-dom.js) (nagebootste DOM en `FakeStorage`) |
| Dekking | Logica in `quiz.js` (ook bewaren/terugzetten: validatie, grootte) en de echte vragen (100 geldig: 5 Topics van 20, per Topic 10 easy + 10 hard) |
| UI-tests / browsertests | Geen browsertests. `test-ui.js` en `test-ui-persistence.js` draaien `app.js` tegen een nagebootste DOM en `localStorage` (bewaren, terugzetten, wissen met bevestiging, kapotte of ontbrekende opslag); toetsen geen uiterlijk |
| Handmatig | UI van spec 001 en 002 door de gebruiker in de browser uitgeprobeerd (gemeld: werkt); de nieuwe schermen van spec 003 (In Review) en van spec 004 (In Review, bewaren en wissen) nog niet in een browser bekeken; toetsenbord niet apart bevestigd |

## Build and Deployment

Niet van toepassing: geen build, geen CI/CD, geen artefacten. Zie [07 Deployment View](07-deployment-view.md).

## Accessibility

| Keuze | Uitwerking |
|---|---|
| Bediening | Native knoppen, volledig met toetsenbord |
| Focusbeheer | `data-autofocus` plaatst focus na elke schermwissel (kop met `tabindex="-1"`) |
| Aankondigingen | `role="status"` (score, feedback, melding overgeslagen vragen, melding teruggezette resultaten, melding dat bewaren niet lukt), `role="alert"` (foutscherm) |
| Niveauschakelaar | `aria-pressed` en een vinkje bij de gekozen knop (niet alleen kleur); focus blijft op de niveauknop na wisselen |
| Voortgangsbalk | `role="progressbar"` met `aria-valuemin`/`aria-valuemax`/`aria-valuenow` |
| Sierelementen | Pictogrammen, letters en confetti zijn `aria-hidden` |
| Wissen | Native knoppen: "Resultaten wissen" vraagt bevestiging (`role="group"`, label "Resultaten wissen"); focus gaat naar "Ja, wis alles", "Annuleren" wist niets |
| Verminderde beweging | Animaties en confetti alleen bij `prefers-reduced-motion: no-preference` |
| Goed/fout | Ook in tekst, niet alleen kleur; ook het zwakste onderwerp staat als tekst |
| Terugkijken | `details`/`summary` voor goed beantwoorde vragen |
| Contrast | Kleurparen (ook de nieuwe wis-/`danger`-knop) eenmalig met een script berekend op >= 4,5:1; geen geautomatiseerde test, script niet in de repo |
