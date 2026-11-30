# Feature Specification: Quiz-kern (onderwerp kiezen, vragen beantwoorden, directe feedback)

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
| Feature ID      | 001                                                                     |
| Stories         | 001, 002, 003                                                           |
| Status          | Implemented                                                             |
| Author          | gjvs                                                                    |
| Created         | 2026-11-30                                                              |
| Last updated    | 2026-11-30                                                              |
| Epic / Parent   | Story map: [_work/product/story-map.md](../product/story-map.md)        |
| Arc42 reference | [Architectuurdocs](../starter-pack/docs/architecture/00-table-of-contents.md): secties 3, 5, 6, 8, 9 en 10 |

### 1.1 Problem Statement

Een cursist wil zijn kennis van werken met Claude testen en verbeteren, maar heeft geen snelle manier om dat te controleren. Zonder directe feedback en uitleg is niet duidelijk of de stof echt is blijven hangen.

### 1.2 Goal

De cursist kan een korte quiz afronden. Hij kiest een onderwerp, beantwoordt meerkeuzevragen één voor één en ziet bij elk antwoord meteen of het goed is, met een korte uitleg.

### 1.3 Non-Goals

- Accounts of inloggen. Het bewaren van scores tussen sessies is toegevoegd in [spec 004](004-resultaten-bewaren.md).
- Vragen aanmaken, bewerken of beheren door de cursist; de vragen komen kant-en-klaar mee.
- Eindscore, voortgang per onderwerp, mix-quiz, streak en opnieuw oefenen van foute vragen. Deze horen bij de stories 004–008 en dus bij een ander spec.

## 2. User Stories

_One user story per story map story this spec covers. The ID is the story map
number (story 004 is US-004), so the same ID means the same story in every spec.
Never renumber from US-001._

### US-001: Onderwerp kiezen

**As a** cursist,
**I want** een onderwerp te kiezen,
**so that** ik gericht een quiz start over de stof die ik wil testen.

### US-002: Vragen één voor één beantwoorden

**As a** cursist,
**I want** meerkeuzevragen één voor één te beantwoorden,
**so that** ik mijn kennis kan testen.

### US-003: Direct feedback met uitleg

**As a** cursist,
**I want** direct te zien of mijn antwoord goed is, met een korte uitleg,
**so that** ik er meteen van leer.

## 3. Functional Requirements

| ID     | Requirement                                                                                                                                          | Priority | User Story |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------- |
| FR-001 | Het systeem toont de vijf onderwerpen van de quiz als keuze.                                                                                         | Must     | US-001     |
| FR-002 | Bij het kiezen van een onderwerp start het systeem een quiz met maximaal 10 vragen van dat onderwerp, op het gekozen niveau (zie [spec 003](003-niveaus.md)).                                                | Must     | US-001     |
| FR-003 | Het systeem toont steeds één vraag met haar vier antwoordopties.                                                                                     | Must     | US-002     |
| FR-004 | De cursist kan precies één antwoordoptie kiezen; het kiezen van een optie is het indienen van het antwoord.                                          | Must     | US-002     |
| FR-005 | Na het indienen kan de cursist het antwoord niet meer wijzigen.                                                                                      | Must     | US-002     |
| FR-006 | Het systeem toont de voortgang in de quiz (bijvoorbeeld "vraag 3 van 10").                                                                            | Should   | US-002     |
| FR-007 | Na de laatste vraag meldt het systeem dat de quiz is afgerond en biedt het aan een nieuw onderwerp te kiezen.                                        | Must     | US-002     |
| FR-008 | Direct na het indienen toont het systeem of het antwoord goed of fout is.                                                                            | Must     | US-003     |
| FR-009 | Bij een fout antwoord toont het systeem ook het juiste antwoord.                                                                                     | Must     | US-003     |
| FR-010 | Na elk antwoord, goed of fout, toont het systeem de korte uitleg bij de vraag.                                                                       | Must     | US-003     |
| FR-011 | De cursist gaat zelf door naar de volgende vraag, nadat de feedback is getoond.                                                                      | Must     | US-003     |
| FR-012 | Het systeem toont de vragen en de antwoordopties in een willekeurige volgorde, opnieuw bepaald bij elke start van een quiz.                          | Could    | US-002     |
| FR-013 | De cursist kan midden in een quiz terug naar de onderwerpkeuze; de lopende ronde wordt dan afgebroken.                                               | Should   | US-001     |

## 4. Acceptance Scenarios

### SC-001: Onderwerpen tonen (FR-001)

```gherkin
Given de cursist opent de app
Then ziet de cursist vijf onderwerpen: "Prompten", "Context en geheugen", "Betrouwbaarheid en beperkingen", "Tools, MCP en agents" en "Veilig en verantwoord gebruik"
```

### SC-002: Quiz starten met alle vragen van het onderwerp (FR-002)

```gherkin
Given de cursist ziet de onderwerpen
When de cursist het onderwerp "Prompten" kiest
Then start een quiz met 10 vragen van het onderwerp "Prompten" op het gekozen niveau
  And geen enkele vraag uit een ander onderwerp komt voor
```

### SC-003: Eén vraag met vier opties (FR-003)

```gherkin
Given een quiz is gestart
Then ziet de cursist één vraag
  And ziet de cursist precies vier antwoordopties
```

### SC-004: Antwoord indienen door een optie te kiezen (FR-004)

```gherkin
Given de cursist ziet een vraag met vier antwoordopties
When de cursist één antwoordoptie kiest
Then wordt dat antwoord ingediend
  And het systeem toont de feedback bij de vraag
```

### SC-005: Antwoord niet meer wijzigen (FR-005)

```gherkin
Given de cursist heeft een antwoord ingediend
When de cursist een andere antwoordoptie probeert te kiezen
Then verandert het ingediende antwoord niet
  And de eerder getoonde feedback blijft hetzelfde
```

### SC-006: Voortgang tonen (FR-006)

```gherkin
Given een quiz van 10 vragen is gestart
When de cursist de derde vraag ziet
Then toont het systeem de voortgang "vraag 3 van 10"
```

### SC-007: Quiz afronden (FR-007)

```gherkin
Given de cursist heeft de laatste vraag beantwoord en de feedback gezien
When de cursist verder gaat
Then meldt het systeem dat de quiz is afgerond
  And biedt het systeem aan een nieuw onderwerp te kiezen
```

### SC-008: Goed antwoord (FR-008)

```gherkin
Given de cursist ziet een vraag
When de cursist het juiste antwoord kiest
Then meldt het systeem direct dat het antwoord goed is
```

### SC-009: Fout antwoord toont het juiste antwoord (FR-008, FR-009)

```gherkin
Given de cursist ziet een vraag
When de cursist een onjuist antwoord kiest
Then meldt het systeem direct dat het antwoord fout is
  And toont het systeem welk antwoord goed is
```

### SC-010: Uitleg bij elk antwoord (FR-010)

```gherkin
Given de cursist heeft een antwoord ingediend, goed of fout
Then toont het systeem de korte uitleg bij die vraag
```

### SC-011: Zelf doorgaan naar de volgende vraag (FR-011)

```gherkin
Given de cursist heeft een antwoord ingediend en ziet de feedback
When de cursist doorgaat
Then toont het systeem de volgende vraag
```

### SC-012: Doorgaan niet mogelijk zonder antwoord (FR-011)

```gherkin
Given de cursist ziet een vraag en heeft nog niet geantwoord
Then kan de cursist niet doorgaan naar de volgende vraag
```

### SC-013: Willekeurige volgorde (FR-012)

```gherkin
Given de cursist start een quiz over een onderwerp
Then komt elke vraag van dat onderwerp precies één keer voor
  And staat elke vraag met haar vier antwoordopties
  And kan de volgorde van vragen en antwoordopties per start verschillen
```

### SC-014: Terug naar de onderwerpkeuze midden in een quiz (FR-013)

```gherkin
Given de cursist is midden in een quiz
When de cursist terug gaat naar de onderwerpkeuze
Then toont het systeem de onderwerpkeuze
  And wordt de lopende ronde afgebroken zonder iets op te slaan
```

## 5. Domain Model

### 5.1 Entities

#### Topic

_Een onderwerp van de quiz._

| Attribute | Type   | Constraints                          | Description                         |
| --------- | ------ | ------------------------------------ | ----------------------------------- |
| id        | string | PK, bijv. `prompting`                | Unieke naam van het onderwerp       |
| name      | string | required                             | Weergavenaam, bijv. "Prompten"      |

#### Question

_Een meerkeuzevraag._

| Attribute   | Type   | Constraints                                       | Description                   |
| ----------- | ------ | ------------------------------------------------- | ----------------------------- |
| id          | string | PK, uniek, bijv. `prompting-03`                   | Vraag-id                      |
| topicId     | string | FK naar Topic, required                           | Onderwerp van de vraag        |
| text        | string | required                                          | De vraagtekst                 |
| options     | list   | precies 4 AnswerOption                            | De antwoordopties             |
| explanation | string | required, niet leeg                               | Korte uitleg bij het antwoord |
| difficulty  | enum   | [easy, hard], required (zie spec 003)             | Moeilijkheid van de vraag     |

#### QuizRound

_Eén doorloop van een onderwerp door de cursist. Bestaat alleen tijdens de sessie en wordt niet opgeslagen._

| Attribute     | Type    | Constraints                                  | Description                               |
| ------------- | ------- | -------------------------------------------- | ----------------------------------------- |
| topicId       | string  | FK naar Topic, required                      | Gekozen onderwerp                         |
| questionOrder | list    | alle vragen van het onderwerp, elke één keer | De (willekeurige) volgorde van de vragen  |
| currentIndex  | integer | 0 tot en met aantal vragen                   | Positie in de ronde                       |
| answers       | list    | hoogstens één Answer per vraag               | De gegeven antwoorden                     |

#### Answer

_Het antwoord op één vraag in een ronde._

| Attribute    | Type    | Constraints                     | Description                      |
| ------------ | ------- | ------------------------------- | -------------------------------- |
| questionId   | string  | FK naar Question, required      | Welke vraag beantwoord is        |
| chosenOption | integer | 0-3, onveranderlijk             | Gekozen optie                    |
| isCorrect    | boolean | afgeleid van de gekozen optie   | Of het antwoord goed was         |

### 5.2 Relationships

- Een **Topic** heeft meerdere **Questions** (nu 20: 10 makkelijk en 10 moeilijk, zie [spec 003](003-niveaus.md)).
- Een **Question** hoort bij precies één **Topic**.
- Een **QuizRound** hoort bij precies één **Topic** en bevat alle **Questions** daarvan in een eigen volgorde.
- Een **QuizRound** heeft hoogstens één **Answer** per **Question**.

### 5.3 Value Objects

#### AnswerOption

_Een antwoordoptie van een vraag, zonder eigen identiteit._

| Attribute | Type    | Constraints |
| --------- | ------- | ----------- |
| text      | string  | required    |
| isCorrect | boolean | required    |

### 5.4 Domain Rules and Invariants

- **Eén juist antwoord**: elke vraag heeft precies 4 opties en precies 1 daarvan is goed.
- **Uitleg verplicht**: elke vraag heeft een niet-lege uitleg, want die wordt na elk antwoord getoond (FR-010).
- **Unieke vraag-id's**: een vraag-id is uniek.
- **Eén onderwerp per vraag**: elke vraag hoort bij precies één onderwerp.
- **Maximaal 10 vragen, elke vraag één keer**: een ronde bevat maximaal 10 (geldige) vragen van het gekozen onderwerp op het gekozen niveau (zie [spec 003](003-niveaus.md)), elke vraag precies één keer, en geen vragen van andere onderwerpen.
- **Eén antwoord per vraag**: per vraag in een ronde is er hoogstens één antwoord, en dat is na indienen onveranderlijk (FR-005).
- **Volgorde**: er kan pas doorgegaan worden nadat de huidige vraag is beantwoord (SC-012).
- **Afgerond**: een ronde is afgerond zodra alle vragen een antwoord hebben.
- **Husselen verandert niets aan juistheid**: de willekeurige volgorde van opties verandert niet welke optie goed is.

## 6. Non-Functional Requirements

| ID      | Category         | Requirement                                                                                                                                                        |
| ------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| NFR-001 | Performance      | In een gangbare, actuele browser is de feedback na het kiezen van een antwoord binnen 200 ms zichtbaar; het starten van een quiz en het tonen van de volgende vraag duren niet langer dan 1 s. |
| NFR-002 | Reliability      | Bij het laden worden alle vragen gecontroleerd op de domeinregels (4 opties, precies 1 juist, niet-lege uitleg); ongeldige vragen worden niet getoond.            |
| NFR-003 | Privacy          | Het systeem verzamelt geen persoonsgegevens en bewaart geen vragen of antwoorden; alleen scores per onderwerp en niveau worden lokaal in de browser bewaard (zie [spec 004](004-resultaten-bewaren.md)).                                                      |
| NFR-004 | Accessibility    | De webapp is volledig met het toetsenbord te bedienen, tekst heeft een kleurcontrast van minimaal 4,5:1, en goed/fout wordt niet alleen met kleur getoond maar ook met tekst. |
| NFR-005 | Scalability      | Het systeem werkt zonder merkbare vertraging met ten minste 200 vragen, zodat het vragenbestand kan groeien.                                                      |

## 7. Edge Cases and Error Scenarios

| ID   | Scenario                                                                               | Expected Behavior                                                                                              |
| ---- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| EC-1 | Het vragenbestand ontbreekt of is onleesbaar                                           | Het systeem toont een duidelijke foutmelding in plaats van een lege quiz.                                      |
| EC-2 | Een vraag is ongeldig (niet 4 opties, geen of meerdere juiste antwoorden, geen uitleg) | Die vraag wordt niet getoond en dat wordt gemeld; de ronde bevat de overige geldige vragen.                    |
| EC-3 | Een onderwerp heeft geen geldige vragen                                                | Het onderwerp is niet te starten en toont een melding dat er geen vragen zijn.                                 |
| EC-4 | De cursist klikt snel meerdere keren op opties                                         | Alleen de eerste keuze telt; latere klikken veranderen niets (zie FR-005).                                     |
| EC-5 | De cursist herlaadt de pagina of sluit het tabblad midden in een quiz                                 | De lopende ronde gaat verloren, want een ronde zelf wordt niet bewaard; reeds bewaarde scores blijven bestaan (zie [spec 004](004-resultaten-bewaren.md)); de cursist begint opnieuw bij de onderwerpkeuze.      |
| EC-6 | De cursist wil midden in een quiz stoppen                                              | De cursist kan terug naar de onderwerpkeuze; de lopende ronde wordt afgebroken en niet opgeslagen (zie FR-013).|
| EC-7 | Een vraag of antwoordoptie bevat lange tekst                                           | De tekst wordt volledig getoond, niet afgekapt, en blijft leesbaar.                                            |

## 8. Success Criteria

| ID      | Criterion                                                                                  |
| ------- | ------------------------------------------------------------------------------------------ |
| SUC-001 | Alle acceptatiescenario's (SC-001 t/m SC-014) slagen.                                      |
| SUC-002 | Een cursist is na één keuze (het onderwerp) bij de eerste vraag.                           |
| SUC-003 | Elk van de 5 onderwerpen is van begin tot eind te doorlopen zonder foutmelding.            |
| SUC-004 | Bij elk van de 100 vragen toont het systeem na het antwoord een niet-lege uitleg.           |

## 9. Dependencies and Constraints

### 9.1 Dependencies

- Vragenbestand: [claude-questions.json](../questions/claude-questions.json).
- [Spec 003](003-niveaus.md) voegt de niveaus makkelijk, moeilijk en mix toe en bepaalt welke en hoeveel vragen een quiz bevat.
- Latere stories bouwen hierop voort: eindscore en voortgang (006, 007) hebben de antwoorden (Answer) uit dit spec nodig.

### 9.2 Constraints

- De vragen komen kant-en-klaar mee; de cursist maakt ze niet zelf aan.
- Er zijn geen accounts. Alleen scores worden lokaal in de browser bewaard (zie [spec 004](004-resultaten-bewaren.md)).
- De quizinhoud is in het Nederlands.
- De app is een webapp die in de browser draait.

### 9.3 Architecture References

| Arc42 Section                      | Relevance to This Feature                                  |
| ---------------------------------- | ---------------------------------------------------------- |
| 3. Context & Scope                 | [System Scope and Context](../starter-pack/docs/architecture/03-system-scope-and-context.md): de cursist en het vragenbestand, geen externe systemen |
| 5. Building Block View             | [Building Block View](../starter-pack/docs/architecture/05-building-block-view.md): `quiz.js` (logica), `app.js` (scherm) en het vragenbestand |
| 6. Runtime View                    | [Runtime View](../starter-pack/docs/architecture/06-runtime-view.md): een onderwerp kiezen, een vraag beantwoorden, quiz afronden of stoppen |
| 8. Crosscutting Concepts           | [Cross-cutting Concepts](../starter-pack/docs/architecture/08-cross-cutting-concepts.md): domeinmodel, foutafhandeling, testen, toegankelijkheid |
| 9. Architecture Decisions (ADRs)   | [Architecture Decisions](../starter-pack/docs/architecture/09-architecture-decisions.md): ADR-001 (webapp), ADR-002, ADR-003, ADR-005, ADR-006, ADR-007, ADR-008, ADR-011, ADR-012 |
| 10. Quality Requirements           | [Quality Requirements](../starter-pack/docs/architecture/10-quality-requirements.md): Q-01 en Q-03 (NFR-002), Q-04 en Q-05 (NFR-001), Q-07 (NFR-005), Q-08 (NFR-003, later aangepast door spec 004), Q-09, Q-10 en Q-11 (NFR-004) |

## 10. Open Questions

| #   | Question                                                                                                              | Owner | Status | Resolution |
| --- | --------------------------------------------------------------------------------------------------------------------- | ----- | ------ | ---------- |
| 1   | Op welk platform draait de app (webapp of terminal)? Dit raakt NFR-001 (snelheid) en NFR-004 (toetsenbordbediening).  | gjvs  | Closed | Webapp in de browser (besloten op 2026-11-30); NFR-001, NFR-004, EC-5 en de randvoorwaarden zijn hierop aangepast. |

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
