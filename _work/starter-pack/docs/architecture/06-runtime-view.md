# 6. Runtime View

Alle scenario's draaien in één browsertabblad. State (`data`, `round`, `results`) staat in het geheugen van `app.js`; alleen `results` en `level` worden daarnaast bewaard in `window.localStorage` (sleutel `claude-quiz-state-v1`, zie [spec 004](../../../specs/004-resultaten-bewaren.md)). Een lopende quiz (`round`) wordt niet bewaard. Zie [app.js](../../../app/app.js) en [quiz.js](../../../app/quiz.js); gedrag staat in [spec 001](../../../specs/001-quiz-kern.md), [spec 002](../../../specs/002-eindscore-en-voortgang.md) en [spec 003](../../../specs/003-niveaus.md). Naast `data`, `round` en `results` staat ook het gekozen `level` (`easy` standaard, `hard` of `mix`) in het geheugen. Een eenheid is een Topic op een niveau (`Quiz.unitId(topicId, level)`).

## Scenario 1: Laden met terugzetten, niveau kiezen, quiz starten en een vraag beantwoorden

De gebruiker opent de app; `init()` haalt het vragenbestand op en zet daarna de bewaarde resultaten en het niveau terug. Daarna kiest een niveau en een Topic en beantwoordt de eerste vraag. Een QuizRound heeft maximaal 10 vragen: Makkelijk en Moeilijk nemen 10 vragen van dat niveau; Mix neemt 5 makkelijke en 5 moeilijke, aangevuld vanaf de andere kant als een kant te kort is. De vragen en opties van de QuizRound worden geschud (Fisher-Yates).

```mermaid
sequenceDiagram
    actor G as Gebruiker
    participant A as app.js (UI)
    participant Q as quiz.js (window.Quiz)
    participant F as claude-questions.json
    participant S as localStorage

    G->>A: opent index.html
    A->>F: fetch('../questions/claude-questions.json')
    F-->>A: JSON
    A->>Q: loadData(raw)
    Q-->>A: { topics, skipped }
    A->>S: readStorage(): getItem (bij fout: storageOk = false)
    S-->>A: tekst of null
    A->>Q: restoreState(tekst, topics)
    Q-->>A: { level, results, restoredCount }
    Note over A: results, restoredNotice en level worden teruggezet
    A->>Q: unitsFor(topics, level)
    Q-->>A: eenheden (Topic + niveau) met aantal vragen
    A->>Q: buildProgress(units, results)
    Q-->>A: voortgang per eenheid
    A-->>G: showTopics(): niveauschakelaar, hint, eenmalige melding over teruggezette resultaten, onderwerpen met status
    G->>A: klikt op een niveauknop
    Note over A: level = l, saveState()
    A->>S: setItem (level en results)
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

## Scenario 2: Quiz afronden, bewaren en voortgang bekijken

Na het laatste Answer wordt `round.status` `completed`. Doorgaan legt de Score vast in `results`, bewaart die direct in de browser en toont de eindscore; daarna toont de onderwerpkeuze de voortgang van het gekozen niveau. Het resultaat geldt voor de eenheid (Topic + niveau) van de ronde.

```mermaid
sequenceDiagram
    actor G as Gebruiker
    participant A as app.js (UI)
    participant Q as quiz.js (window.Quiz)
    participant S as localStorage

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
    Note over A: saveState(): alleen onderwerp, niveau en aantallen goed/totaal
    A->>Q: mergeState(storedText, { level, results }, touched)
    Q-->>A: tekst
    A->>S: setItem (bij fout: storageOk = false)
    A->>Q: getResult(round)
    A-->>G: showFinished(): niveau, score, foute vragen open, goede vragen in details
    Note over A: bij percentage >= 80: confetti() (alleen zonder verminderde beweging)
    G->>A: klikt "Kies een nieuw onderwerp"
    A->>Q: unitsFor(topics, level)
    A->>Q: buildProgress(units, results)
    Q-->>A: "x van n goed", zwakste onderwerp (per niveau)
    A-->>G: showTopics()
```

## Scenario 3: Resultaten wissen

Als er resultaten zijn, toont `showTopics` de knop "Resultaten wissen". Eerst volgt een bevestigingsvraag; pas na "Ja, wis alles" worden de resultaten gewist. Het gekozen niveau blijft in het geheugen staan.

```mermaid
sequenceDiagram
    actor G as Gebruiker
    participant A as app.js (UI)
    participant S as localStorage

    G->>A: klikt "Resultaten wissen"
    Note over A: confirmClear = true
    A-->>G: showTopics(): vraag met "Ja, wis alles" en "Annuleren"
    alt Gebruiker bevestigt
        G->>A: klikt "Ja, wis alles"
        Note over A: clearAll(): results = {}, confirmClear = false
        A->>S: clearState(): removeItem (bij fout: storageOk = false)
        A-->>G: showTopics(): alle onderwerpen "nog niet gedaan"
    else Gebruiker annuleert
        G->>A: klikt "Annuleren"
        Note over A: confirmClear = false
        A-->>G: showTopics(): resultaten ongewijzigd
    end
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
| Wisselen van niveau in de onderwerpkeuze | `level` verandert en `showTopics(true)` toont de eenheden en voortgang van dat niveau; eerdere resultaten blijven in `results` bewaard per eenheid; `saveState()` bewaart ook het gekozen niveau | `app.js` `showTopics`, `saveState`; `quiz.js` `unitId`, `unitsFor` |
| Dubbel klikken op een optie | Tweede `submitAnswer` geeft `null`; alleen het eerste Answer telt, UI verandert niet. Na het antwoord zijn de opties ook uitgeschakeld | `app.js` `answer`; `quiz.js` `submitAnswer` |
| Stoppen midden in een quiz | `abortRound`: `Quiz.abort` zet status `aborted`; `recordResult` legt niets vast (geen resultaat bij niet-afgeronde ronde); terug naar `showTopics`. Een afgebroken QuizRound telt niet mee en wordt niet bewaard (`saveState` wordt niet aangeroepen) | `app.js` `abortRound`, `recordResult`; `quiz.js` `abort`, `getResult` |
| Stoppen na de laatste vraag (al beantwoord, "Afronden" nog niet geklikt) | `abort` heeft geen effect (status is al `completed`); `recordResult` legt het resultaat wel vast en bewaart het (`saveState`); terug naar `showTopics` met de nieuwe Score | `app.js` `abortRound`; `quiz.js` `abort` |
| Opnieuw doen van een Topic op een niveau | Een nieuw afgeronde ronde vervangt het resultaat van die eenheid (`results[Quiz.unitId(topicId, level)]`). Een afgebroken tweede ronde laat het eerdere resultaat staan. Het overschreven resultaat wordt ook in de opslag vervangen | `app.js` `recordResult` |
| Herladen of tabblad sluiten | Een lopende quiz gaat verloren. Bij het opnieuw laden zet `init()` via `restoreState` de bewaarde scores en het gekozen niveau terug en meldt eenmalig "Je resultaten van eerdere sessies zijn teruggezet (N)." Zonder bewaarde gegevens start de app met niveau `easy` en "nog niet gedaan" | `app.js` `init`, `showTopics`; `quiz.js` `restoreState` |
| Kapotte of onbruikbare opslag (geen JSON, andere versie, onbekend Topic of niveau, onmogelijke score) | `restoreState` negeert de onbruikbare onderdelen zonder fout en neemt de rest over; bij een onleesbare tekst start de app leeg. Alleen het aantal gelukte (`restoredCount`) wordt gemeld | `quiz.js` `restoreState` |
| Opslag niet beschikbaar (privémodus, uitgeschakeld, vol) | `readStorage`, `saveState` of `clearState` vangen de fout op en zetten `storageOk` op `false`; de quiz werkt gewoon door. `showTopics` toont een melding dat resultaten niet worden bewaard en verbergt de tekst dat ze worden bewaard | `app.js` `readStorage`, `saveState`, `clearState`, `showTopics` |
| Twee tabbladen tegelijk | `saveState` voegt samen met wat al bewaard is (`Quiz.mergeState`): alleen de in dit tabblad afgeronde eenheden vervangen de bewaarde score, resultaten uit het andere tabblad blijven staan. Rondt men in beide tabbladen dezelfde eenheid af, dan wint de laatste. Er is geen live synchronisatie; een ander tabblad ziet wijzigingen pas bij herladen | `app.js` `saveState`; `quiz.js` `mergeState` |
| Bewaarde gegevens van een andere versie | `init()` detecteert dit met `Quiz.hasOtherVersion` (elke opgegeven versie die niet de onze is, ook een niet-numerieke) en `showTopics` meldt het; `saveState` schrijft niets (`mergeState` geeft `blocked`), zodat de bewaarde gegevens ongemoeid blijven. De wisknop blijft beschikbaar (de bevestiging waarschuwt dat ook die gegevens verdwijnen). De voortgang blijft in de sessie wel werken | `app.js` `init`, `saveState`, `showTopics`; `quiz.js` `hasOtherVersion`, `mergeState` |
| Wissen mislukt (`removeItem` gooit) | `clearState` geeft `false`; `clearAll` laat de resultaten in het geheugen staan en zet `clearFailed`; `showTopics` meldt eenmalig dat het wissen niet gelukt is | `app.js` `clearState`, `clearAll`, `showTopics` |
| Wissen geannuleerd | "Annuleren" zet `confirmClear` terug en toont `showTopics`; resultaten en opslag blijven ongewijzigd | `app.js` `showTopics` |

## Niet geverifieerd

De scenario's zijn afgeleid uit de code. De gebruiker heeft de UI van spec 001 en 002 in een browser als werkend bevestigd. De nieuwe niveauschermen (spec 003) en het bewaren, terugzetten en wissen van resultaten (spec 004) zijn nog niet door de gebruiker in een echte browser bekeken. `test-ui.js` en `test-ui-persistence.js` (rooktests met een nagebootste DOM, het laatste ook met een nagebootste `localStorage`) dekken de flows wel; gedrag van echte `localStorage` (privémodus, twee tabbladen) is niet getest.
