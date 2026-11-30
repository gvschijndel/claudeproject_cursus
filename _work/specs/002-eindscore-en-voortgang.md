# Feature Specification: Eindscore en voortgang per onderwerp

<!--
  TEMPLATE INSTRUCTIONS
  =====================
  Fill in each section focusing on WHAT the feature does and WHY - not HOW it should
  be implemented.

  Usage:
  - One spec per feature or functional slice; a spec may cover one or more stories
  - Feature ID: the next free spec number in _work/specs/, independent of story numbers
  - Store in _work/specs/ and version-control alongside your code
  - Use [NEEDS CLARIFICATION: question] markers for unresolved decisions (max 3)
  - Remove optional sections that don't apply - don't leave them as N/A
  - Reference your arc42 architecture docs where relevant rather than duplicating them
-->

## 1. Overview

| Field           | Value                                                                   |
| --------------- | ----------------------------------------------------------------------- |
| Feature ID      | 002                                                                     |
| Stories         | 006, 007                                                                |
| Status          | Implemented                                                                 |
| Author          | gjvs                                                                    |
| Created         | 2026-11-30                                                              |
| Last updated    | 2026-11-30                                                              |
| Epic / Parent   | Story map: [_work/product/story-map.md](../product/story-map.md)        |
| Arc42 reference | [Architectuurdocs](../starter-pack/docs/architecture/00-table-of-contents.md): secties 3, 5, 6, 8, 9 en 10 |

### 1.1 Problem Statement

Na een quiz weet de cursist niet hoe hij het deed, welke vragen hij fout had en bij welke onderwerpen zijn kennis nog tekortschiet. Zonder dat overzicht kan hij niet gericht bepalen wat hij moet herhalen.

### 1.2 Goal

De cursist ziet na elke quiz zijn eindscore en kan de beantwoorde vragen terugkijken. Binnen een sessie ziet hij per onderwerp hoe hij scoort en welk onderwerp het zwakst is.

### 1.3 Non-Goals

- Opslag buiten de browser (server, accounts). Het bewaren van scores in de browser is toegevoegd in [spec 004](004-resultaten-bewaren.md).
- Foute vragen opnieuw oefenen (story 008). De lijst met foute vragen is alleen om terug te kijken.
- Mix-quiz en streak (stories 004 en 005).
- Vergelijken met eerdere sessies, delen of exporteren van resultaten.

## 2. User Stories

_One user story per story map story this spec covers. The ID is the story map
number (story 004 is US-004), so the same ID means the same story in every spec.
Never renumber from US-001._

### US-006: Eindscore en foute vragen zien

**As a** cursist,
**I want** na afloop mijn eindscore te zien en welke vragen fout waren,
**so that** ik weet hoe ik het deed.

### US-007: Voortgang per onderwerp zien

**As a** cursist,
**I want** mijn voortgang per onderwerp te zien,
**so that** ik mijn zwakke plekken kan vinden.

## 3. Functional Requirements

| ID     | Requirement                                                                                                                                                                                                  | Priority | User Story |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ---------- |
| FR-001 | Na de laatste vraag toont het systeem de eindscore als aantal goede antwoorden van het totaal (bijvoorbeeld "8 van 10 goed").                                                                                 | Must     | US-006     |
| FR-002 | Het systeem toont de eindscore ook als percentage.                                                                                                                                                           | Should   | US-006     |
| FR-003 | Het systeem toont een korte beoordeling bij het percentage: 90% of meer "Uitstekend", 70-89% "Goed bezig", 50-69% "Voldoende, er valt nog winst te halen", minder dan 50% "Herhaal dit onderwerp".              | Could    | US-006     |
| FR-004 | Het systeem toont de foute vragen, elk met de vraag, het gegeven antwoord, het juiste antwoord en de uitleg.                                                                                                  | Must     | US-006     |
| FR-005 | De cursist kan ook de goed beantwoorde vragen terugkijken, met het gegeven antwoord en de uitleg.                                                                                                             | Should   | US-006     |
| FR-006 | Een afgebroken quiz (zie spec 001, FR-013) telt niet mee voor de eindscore en de voortgang.                                                                                                                   | Must     | US-006     |
| FR-007 | Het systeem toont bij elk onderwerp in de onderwerpkeuze het aantal goede antwoorden van het totaal van de laatst afgeronde quiz over dat onderwerp op het gekozen niveau (zie [spec 003](003-niveaus.md)).                                                           | Must     | US-007     |
| FR-008 | Onderwerpen waarvoor nog geen quiz is afgerond (ook niet in een eerdere sessie), zijn herkenbaar als "nog niet gedaan".                                                                                                                 | Should   | US-007     |
| FR-009 | Het systeem markeert het onderwerp met de laagste score als zwakste onderwerp, maar alleen als minstens twee onderwerpen zijn afgerond en de scores niet allemaal gelijk zijn. Bij een gelijke laagste score worden alle betrokken onderwerpen gemarkeerd. Dit gebeurt binnen één niveau (zie [spec 003](003-niveaus.md)). | Should   | US-007     |
| FR-010 | Doet de cursist een onderwerp op hetzelfde niveau opnieuw in dezelfde sessie, dan telt alleen de laatst afgeronde quiz voor de voortgang.                                                                                         | Must     | US-007     |

## 4. Acceptance Scenarios

### SC-001: Eindscore na afloop (FR-001)

```gherkin
Given de cursist heeft alle 10 vragen van een onderwerp beantwoord, waarvan 8 goed
When de quiz is afgerond
Then toont het systeem de eindscore "8 van 10 goed"
```

### SC-002: Eindscore als percentage (FR-002)

```gherkin
Given de cursist heeft 10 van 10 vragen goed beantwoord
When de quiz is afgerond
Then toont het systeem bij de score het percentage "100%"
```

### SC-003: Beoordeling bij het percentage (FR-003)

```gherkin
Given de cursist heeft een quiz van 10 vragen afgerond
When het aantal goede antwoorden <goed> is
Then toont het systeem het percentage <percentage>
  And toont het systeem de beoordeling <beoordeling>

Examples:
  | goed | percentage | beoordeling                            |
  | 10   | 100%       | Uitstekend                             |
  | 9    | 90%        | Uitstekend                             |
  | 8    | 80%        | Goed bezig                             |
  | 7    | 70%        | Goed bezig                             |
  | 5    | 50%        | Voldoende, er valt nog winst te halen  |
  | 4    | 40%        | Herhaal dit onderwerp                  |
```

### SC-004: Foute vragen bekijken (FR-004)

```gherkin
Given de cursist heeft een quiz afgerond met 2 foute antwoorden
When de cursist de resultaten bekijkt
Then toont het systeem de 2 foute vragen
  And toont het systeem bij elke foute vraag het gegeven antwoord, het juiste antwoord en de uitleg
```

### SC-005: Alles goed (FR-004, grensgeval)

```gherkin
Given de cursist heeft alle vragen van de quiz goed beantwoord
When de cursist de resultaten bekijkt
Then meldt het systeem dat alle vragen goed waren
  And toont het systeem geen lijst van foute vragen
```

### SC-006: Goede vragen terugkijken (FR-005)

```gherkin
Given de cursist heeft een quiz afgerond
When de cursist de goed beantwoorde vragen opent
Then toont het systeem die vragen met het gegeven antwoord en de uitleg
```

### SC-007: Afgebroken quiz telt niet mee (FR-006)

```gherkin
Given de cursist is een quiz over een onderwerp begonnen
When de cursist de quiz afbreekt en terug gaat naar de onderwerpkeuze
Then toont het systeem geen eindscore voor die quiz
  And toont het systeem bij dat onderwerp geen voortgang uit die afgebroken quiz
```

### SC-008: Voortgang per onderwerp (FR-007)

```gherkin
Given de cursist heeft in deze sessie "Prompten" (8 van 10 goed) en "Context en geheugen" (5 van 10 goed) afgerond
When de cursist de onderwerpkeuze bekijkt
Then toont het systeem bij "Prompten" "8 van 10 goed"
  And toont het systeem bij "Context en geheugen" "5 van 10 goed"
```

### SC-009: Nog niet gedaan (FR-008)

```gherkin
Given de cursist heeft in deze sessie alleen "Prompten" afgerond
When de cursist de onderwerpkeuze bekijkt
Then staat bij de andere vier onderwerpen "nog niet gedaan"
```

### SC-010: Zwakste onderwerp markeren (FR-009)

```gherkin
Given de cursist heeft "Prompten" (8 van 10 goed) en "Context en geheugen" (5 van 10 goed) afgerond
When de cursist de onderwerpkeuze bekijkt
Then markeert het systeem "Context en geheugen" als zwakste onderwerp
```

### SC-011: Geen markering bij één onderwerp (FR-009, grensgeval)

```gherkin
Given de cursist heeft in deze sessie slechts één onderwerp afgerond
When de cursist de onderwerpkeuze bekijkt
Then markeert het systeem geen zwakste onderwerp
```

### SC-012: Gelijke laagste score (FR-009, grensgeval)

```gherkin
Given de cursist heeft drie onderwerpen afgerond, waarvan er twee 5 van 10 goed zijn en één 9 van 10 goed
When de cursist de onderwerpkeuze bekijkt
Then markeert het systeem beide onderwerpen met 5 van 10 goed als zwakste
```

### SC-013: Opnieuw doen telt de laatste quiz (FR-010)

```gherkin
Given de cursist heeft "Prompten" afgerond met 5 van 10 goed
When de cursist "Prompten" opnieuw doet en 9 van 10 goed heeft
Then toont het systeem bij "Prompten" "9 van 10 goed"
  And de eerdere uitslag "5 van 10 goed" telt niet meer mee
```

### SC-014: Alle onderwerpen even hoog (FR-009, grensgeval)

```gherkin
Given de cursist heeft twee onderwerpen afgerond, beide met 8 van 10 goed
When de cursist de onderwerpkeuze bekijkt
Then markeert het systeem geen zwakste onderwerp
```

## 5. Domain Model

_Dit spec bouwt voort op het domeinmodel van [spec 001](001-quiz-kern.md) (Topic, Question, QuizRound, Answer, AnswerOption). Hieronder staat wat nieuw is of wordt uitgebreid._

### 5.1 Entities

#### QuizRound (uitbreiding op spec 001)

| Attribute | Type | Constraints                                  | Description                                                                 |
| --------- | ---- | -------------------------------------------- | --------------------------------------------------------------------------- |
| status    | enum | [in_progress, completed, aborted], required  | Lopende ronde, afgeronde ronde (alle vragen beantwoord) of afgebroken ronde |

#### QuizResult (afgeleid, niet opgeslagen)

_Het resultaat van één afgeronde QuizRound._

| Attribute      | Type    | Constraints                       | Description                         |
| -------------- | ------- | --------------------------------- | ----------------------------------- |
| score          | Score   | required                          | Aantal goed van het totaal          |
| percentage     | integer | 0-100, afgeleid van de score      | Eindscore in procenten              |
| rating         | Rating  | afgeleid van het percentage       | Korte beoordeling                   |
| wrongAnswers   | list    | de Answers met isCorrect = false  | Foute vragen, voor terugkijken      |
| correctAnswers | list    | de Answers met isCorrect = true   | Goede vragen, voor terugkijken      |

#### TopicProgress (afgeleid; de score erachter wordt bewaard, zie [spec 004](004-resultaten-bewaren.md))

_De voortgang van één onderwerp op één niveau, ook uit eerdere sessies zodra die bewaard zijn (spec 004)._

| Attribute | Type    | Constraints                  | Description                                  |
| --------- | ------- | ---------------------------- | -------------------------------------------- |
| topicId   | string  | FK naar Topic, required      | Het onderwerp                                |
| status    | enum    | [not_done, done], required   | Of er een ronde is afgerond (nu of eerder)   |
| score     | Score   | alleen bij status done       | Score van de laatst afgeronde ronde          |
| isWeakest | boolean | zie domeinregels             | Of dit onderwerp als zwakste is gemarkeerd   |

### 5.2 Relationships

- Een afgeronde **QuizRound** heeft precies één **QuizResult**. Een lopende of afgebroken ronde heeft er geen.
- Een **Topic** heeft in een sessie per niveau hoogstens één **TopicProgress**, afgeleid van de laatst afgeronde **QuizRound** van dat onderwerp op dat niveau (zie [spec 003](003-niveaus.md)).
- Een **QuizResult** verwijst naar de **Answers** van zijn ronde, en elk antwoord staat in precies één van de lijsten (fout of goed).

### 5.3 Value Objects

#### Score

| Attribute    | Type    | Constraints               |
| ------------ | ------- | ------------------------- |
| correctCount | integer | 0 tot en met totalCount   |
| totalCount   | integer | groter dan 0              |

#### Rating

_Opsomming van de beoordelingen: Uitstekend, Goed bezig, Voldoende (er valt nog winst te halen) en Herhaal dit onderwerp._

### 5.4 Domain Rules and Invariants

- **Score**: het aantal goede antwoorden van het totaal aantal vragen in de ronde. Bij 10 vragen is elke goede vraag 10%.
- **Percentage**: `correctCount / totalCount × 100`. Een perfecte score is dus 100%.
- **Beoordeling uit percentage**: 90% of meer = Uitstekend, 70-89% = Goed bezig, 50-69% = Voldoende, minder dan 50% = Herhaal dit onderwerp. Percentage en beoordeling kunnen nooit tegenstrijdig zijn, want de beoordeling wordt altijd uit het percentage afgeleid.
- **Alleen afgeronde rondes tellen**: een ronde telt pas mee voor de score en voortgang als alle vragen beantwoord zijn. Een afgebroken ronde telt nergens mee (FR-006).
- **Laatste ronde telt**: per onderwerp en niveau telt alleen de laatst afgeronde ronde voor de voortgang (FR-010).
- **Zwakste onderwerp**: het onderwerp met het laagste percentage onder de onderwerpen met een afgeronde ronde. Het wordt alleen gemarkeerd zodra minstens twee onderwerpen afgerond zijn en de scores niet allemaal gelijk zijn. Bij een gelijke laagste score worden alle betrokken onderwerpen gemarkeerd. Dit gebeurt binnen één niveau (zie [spec 003](003-niveaus.md)).
- **Fout en goed sluiten elkaar uit**: elke beantwoorde vraag van een afgeronde ronde staat in precies één van de lijsten, foute of goede vragen. Samen dekken ze alle vragen van de ronde.
- **Bewaard in de browser**: de laatst afgeronde score per onderwerp en niveau wordt lokaal in de browser bewaard en bij een nieuwe sessie teruggezet ([spec 004](004-resultaten-bewaren.md)). De foute en goede vragen (QuizResult) worden niet bewaard.

## 6. Non-Functional Requirements

| ID      | Category      | Requirement                                                                                                                                                              |
| ------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| NFR-001 | Performance   | In een gangbare, actuele browser zijn het eindscherm met score, percentage en beoordeling, en de onderwerpkeuze met voortgang, binnen 1 s zichtbaar nadat de cursist ze opent. |
| NFR-002 | Correctness   | In 100% van de afgeronde rondes is het aantal goed in de score gelijk aan het aantal antwoorden met isCorrect = waar; percentage en beoordeling kloppen daarmee.        |
| NFR-003 | Privacy       | Scores worden alleen lokaal in de browser bewaard; er worden geen persoonsgegevens, vragen of antwoorden bewaard (zie [spec 004](004-resultaten-bewaren.md)).                                                                            |
| NFR-004 | Accessibility | Goed/fout in de terugkijklijst en de markering "zwakste onderwerp" worden niet alleen met kleur getoond maar ook met tekst; het terugkijken is met het toetsenbord te bedienen en tekst heeft een kleurcontrast van minimaal 4,5:1. |

## 7. Edge Cases and Error Scenarios

| ID   | Scenario                                                                                    | Expected Behavior                                                                                                                              |
| ---- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| EC-1 | De cursist breekt een quiz af (spec 001, FR-013)                                            | Er is geen eindscore en de quiz telt niet mee voor de voortgang (zie FR-006).                                                                  |
| EC-2 | De cursist gaat terug naar de onderwerpkeuze direct nadat de laatste vraag is beantwoord     | Alle vragen zijn beantwoord, dus de ronde is afgerond en telt mee voor de voortgang, ook als het eindscherm niet is bekeken.                   |
| EC-3 | De cursist heeft alle vragen fout (0 van 10)                                                | Het systeem toont 0%, de beoordeling "Herhaal dit onderwerp" en alle 10 vragen als fout, en meldt dat er geen goed beantwoorde vragen zijn.    |
| EC-4 | Alle vijf onderwerpen zijn afgerond                                                         | Geen enkel onderwerp staat nog op "nog niet gedaan" en het zwakste onderwerp wordt gemarkeerd (tenzij alle scores gelijk zijn, zie EC-5).      |
| EC-5 | Alle afgeronde onderwerpen hebben dezelfde score                                            | Er wordt geen zwakste onderwerp gemarkeerd, want niemand is zwakker dan een ander (zie SC-014).                                                |
| EC-6 | De cursist herlaadt de pagina of sluit het tabblad                                          | Een lopende quiz gaat verloren; afgeronde scores zijn bewaard en worden bij de volgende start teruggezet (zie [spec 004](004-resultaten-bewaren.md)).                                         |
| EC-7 | Een vraag in de ronde was ongeldig en is overgeslagen (spec 001, EC-2)                      | De score en het percentage gaan uit van het werkelijke aantal vragen in de ronde, bijvoorbeeld "7 van 9 goed".                                  |
| EC-8 | De cursist doet een onderwerp opnieuw en breekt die tweede ronde af                         | De eerder afgeronde ronde blijft de voortgang van dat onderwerp.                                                                                |

## 8. Success Criteria

| ID      | Criterion                                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| SUC-001 | Alle acceptatiescenario's (SC-001 t/m SC-014) slagen.                                                              |
| SUC-002 | Na de laatste vraag ziet de cursist de score, het percentage en de beoordeling zonder extra stappen.               |
| SUC-003 | Bij elk van de 5 onderwerpen kan de cursist na afronding de foute vragen terugvinden, met uitleg.                  |
| SUC-004 | Na het afronden van twee onderwerpen is in de onderwerpkeuze direct te zien welk onderwerp het zwakst is.          |

## 9. Dependencies and Constraints

### 9.1 Dependencies

- [Spec 001](001-quiz-kern.md): de QuizRound en Answer, het afrondscherm, de onderwerpkeuze en het afbreken van een quiz.
- Vragenbestand: [claude-questions.json](../questions/claude-questions.json), met 100 vragen (per onderwerp 10 makkelijk en 10 moeilijk) en uitleg.
- Story 008 (foute vragen opnieuw oefenen) bouwt later voort op de lijst met foute vragen uit dit spec.

### 9.2 Constraints

- Alleen scores worden lokaal in de browser bewaard (zie [spec 004](004-resultaten-bewaren.md)).
- De inhoud is in het Nederlands.
- De app is een webapp die in de browser draait (zie spec 001).

### 9.3 Architecture References

| Arc42 Section                      | Relevance to This Feature                                  |
| ---------------------------------- | ---------------------------------------------------------- |
| 3. Context & Scope                 | [System Scope and Context](../starter-pack/docs/architecture/03-system-scope-and-context.md): de cursist, geen externe systemen |
| 5. Building Block View             | [Building Block View](../starter-pack/docs/architecture/05-building-block-view.md): `getResult`, `ratingFor` en `buildProgress` in `quiz.js`; eindscherm en onderwerpkeuze in `app.js` |
| 6. Runtime View                    | [Runtime View](../starter-pack/docs/architecture/06-runtime-view.md): een quiz afronden en de voortgang bekijken |
| 8. Crosscutting Concepts           | [Cross-cutting Concepts](../starter-pack/docs/architecture/08-cross-cutting-concepts.md): domeinmodel (QuizResult, TopicProgress), testen |
| 9. Architecture Decisions (ADRs)   | [Architecture Decisions](../starter-pack/docs/architecture/09-architecture-decisions.md): ADR-008 (afgerond zodra alle vragen beantwoord zijn), ADR-009, ADR-010 en ADR-015 |
| 10. Quality Requirements           | [Quality Requirements](../starter-pack/docs/architecture/10-quality-requirements.md): Q-02 (NFR-002, juistheid van de score), Q-06 (NFR-001), Q-08 (NFR-003, later aangepast door spec 004), Q-09, Q-10 en Q-11 (NFR-004) |

## 10. Open Questions

| #   | Question                                                                                                                             | Owner | Status | Resolution |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | ----- | ------ | ---------- |
| 1   | Op welk platform draait de app (webapp of terminal)? Zie ook open vraag 1 van spec 001. Dit raakt NFR-001 (snelheid) en NFR-004 (toetsenbord). | gjvs  | Closed | Webapp in de browser (besloten op 2026-11-30); NFR-001, NFR-004, EC-6 en de randvoorwaarden zijn hierop aangepast. |

---

<!--
  CHECKLIST
  =========
  - [x] Problem statement is clear and concise
  - [x] Every US-NNN matches a story map number listed in the Stories row
  - [x] All user stories have acceptance scenarios
  - [x] Each functional requirement traces to a user story
  - [x] Domain model covers all entities mentioned in the requirements
  - [x] Domain rules and invariants are listed
  - [x] Edge cases cover failure modes, not just happy paths
  - [x] Non-functional requirements are specific and measurable
  - [x] Arc42 references point to the right sections
  - [x] No more than 3 [NEEDS CLARIFICATION] markers remain
  - [x] Open questions are assigned and have a resolution path
-->
