# Feature Specification: Niveaus (makkelijk, moeilijk of mix)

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
| Feature ID      | 003                                                                     |
| Stories         | 009                                                                     |
| Status          | In Review                                                               |
| Author          | gjvs                                                                    |
| Created         | 2026-11-30                                                              |
| Last updated    | 2026-11-30                                                              |
| Epic / Parent   | Story map: [_work/product/story-map.md](../product/story-map.md)        |
| Arc42 reference | [4 Solution Strategy](../starter-pack/docs/architecture/04-solution-strategy.md), [5 Building Block View](../starter-pack/docs/architecture/05-building-block-view.md), [6 Runtime View](../starter-pack/docs/architecture/06-runtime-view.md), [9 Architecture Decisions](../starter-pack/docs/architecture/09-architecture-decisions.md) (ADR-014, ADR-015) |

_Dit spec is achteraf vastgelegd: de feature is eerst in het gesprek besloten en gebouwd, zonder het interview van `/spec`. De status staat daarom op "In Review" tot de cursist de nieuwe schermen in een browser heeft bekeken (zie sectie 10)._

### 1.1 Problem Statement

Alle vragen van een onderwerp zijn voor iedere cursist even moeilijk. Wie net begint, wil eerst de basis oefenen, en wie al veel weet, wil uitgedaagd worden. Zonder keuze is de quiz voor sommigen te makkelijk en voor anderen te moeilijk.

### 1.2 Goal

De cursist kiest een niveau: Makkelijk, Moeilijk of Mix. Daarna kiest hij een onderwerp en krijgt hij een quiz van maximaal 10 vragen op dat niveau.

### 1.3 Non-Goals

- Het niveau automatisch bepalen of aanpassen aan de prestaties van de cursist (adaptief).
- Een mix over meerdere onderwerpen (story 004). De mix in dit spec gaat over makkelijke en moeilijke vragen binnen één onderwerp.
- Niveaus aanmaken, hernoemen of vragen verplaatsen door de cursist; de indeling zit in het vragenbestand.
- Opslag buiten de browser; het bewaren van niveau en scores in de browser staat in [spec 004](004-resultaten-bewaren.md).

## 2. User Stories

### US-009: Niveau kiezen

**As a** cursist,
**I want** te kiezen tussen makkelijke vragen, moeilijke vragen of een mix,
**so that** ik de quiz op mijn eigen niveau kan doen.

## 3. Functional Requirements

| ID     | Requirement                                                                                                                                                  | Priority | User Story |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ---------- |
| FR-001 | Het systeem toont de keuze Makkelijk, Moeilijk en Mix in de onderwerpkeuze. Er is altijd één niveau gekozen; standaard is dat Makkelijk.                      | Must     | US-009     |
| FR-002 | Bij het niveau Makkelijk bestaat een quiz alleen uit makkelijke vragen van het onderwerp; bij Moeilijk alleen uit moeilijke vragen.                           | Must     | US-009     |
| FR-003 | Bij het niveau Mix bestaat een quiz uit 5 makkelijke en 5 moeilijke vragen van het onderwerp, door elkaar. Heeft een kant te weinig vragen, dan wordt het aangevuld met vragen van de andere kant, tot maximaal 10. | Must     | US-009     |
| FR-004 | Een quiz heeft nooit meer dan 10 vragen.                                                                                                                     | Must     | US-009     |
| FR-005 | Het systeem houdt de voortgang bij per onderwerp en per niveau. Een resultaat op het ene niveau telt niet mee voor een ander niveau.                         | Must     | US-009     |
| FR-006 | Het zwakste onderwerp wordt bepaald binnen één niveau, volgens de regels van spec 002 (FR-009).                                                              | Should   | US-009     |
| FR-007 | Het gekozen niveau staat bij de voortgangsregel van elke vraag en op het eindscherm.                                                                         | Should   | US-009     |
| FR-008 | Een onderwerp zonder vragen op het gekozen niveau is niet te starten.                                                                                        | Must     | US-009     |

## 4. Acceptance Scenarios

### SC-001: Niveaukeuze tonen (FR-001)

```gherkin
Given de cursist opent de app
Then ziet de cursist de niveaus "Makkelijk", "Moeilijk" en "Mix"
  And is "Makkelijk" gekozen
```

### SC-002: Makkelijk (FR-002)

```gherkin
Given de cursist heeft het niveau "Makkelijk" gekozen
When de cursist het onderwerp "Prompten" kiest
Then bestaat de quiz uit 10 makkelijke vragen over "Prompten"
```

### SC-003: Moeilijk (FR-002)

```gherkin
Given de cursist heeft het niveau "Moeilijk" gekozen
When de cursist het onderwerp "Prompten" kiest
Then bestaat de quiz uit 10 moeilijke vragen over "Prompten"
```

### SC-004: Mix (FR-003)

```gherkin
Given de cursist heeft het niveau "Mix" gekozen
When de cursist het onderwerp "Prompten" kiest
Then bestaat de quiz uit 10 vragen over "Prompten"
  And zijn 5 vragen makkelijk en 5 vragen moeilijk
  And komt elke vraag precies één keer voor
```

### SC-005: Mix staat door elkaar en verschilt per start (FR-003)

```gherkin
Given de cursist start meerdere keren een quiz op het niveau "Mix" over hetzelfde onderwerp
Then staan de makkelijke en moeilijke vragen door elkaar
  And kunnen de gekozen vragen en hun volgorde per start verschillen
```

### SC-006: Mix vult aan als een kant te weinig vragen heeft (FR-003, grensgeval)

```gherkin
Given een onderwerp heeft 2 makkelijke en 12 moeilijke vragen
When de cursist het niveau "Mix" kiest en dat onderwerp start
Then bestaat de quiz uit 10 vragen
  And zijn 2 vragen makkelijk en 8 vragen moeilijk
```

### SC-007: Maximaal 10 vragen (FR-004)

```gherkin
Given een onderwerp heeft 20 makkelijke en 20 moeilijke vragen
When de cursist een quiz start op een van de niveaus
Then bestaat de quiz uit niet meer dan 10 vragen
```

### SC-008: Voortgang per niveau (FR-005)

```gherkin
Given de cursist heeft "Prompten" afgerond op het niveau "Makkelijk" met 8 van 10 goed
When de cursist de onderwerpkeuze bekijkt op het niveau "Moeilijk"
Then staat bij "Prompten" "nog niet gedaan"
  And toont de onderwerpkeuze op het niveau "Makkelijk" bij "Prompten" "8 van 10 goed"
```

### SC-009: Zwakste onderwerp binnen een niveau (FR-006)

```gherkin
Given de cursist heeft op het niveau "Makkelijk" "Prompten" (9 van 10 goed) en "Context en geheugen" (5 van 10 goed) afgerond
  And op het niveau "Moeilijk" alleen "Prompten" met 1 van 10 goed
When de cursist de onderwerpkeuze bekijkt op het niveau "Makkelijk"
Then markeert het systeem "Context en geheugen" als zwakste onderwerp
  And telt de lage score bij "Moeilijk" daarvoor niet mee
```

### SC-010: Niveau bij de vraag (FR-007)

```gherkin
Given de cursist heeft het niveau "Mix" gekozen en start een quiz over "Prompten"
When de cursist de eerste vraag ziet
Then toont het systeem "Prompten", het niveau "Mix" en "Vraag 1 van 10"
```

### SC-011: Niveau op het eindscherm (FR-007)

```gherkin
Given de cursist heeft een quiz op het niveau "Moeilijk" afgerond
Then noemt het eindscherm het niveau "moeilijk"
```

### SC-012: Onderwerp zonder vragen op het niveau (FR-008)

```gherkin
Given een onderwerp heeft alleen makkelijke vragen
When de cursist het niveau "Moeilijk" kiest
Then is dat onderwerp niet te starten
  And meldt het systeem dat er geen vragen beschikbaar zijn
```

## 5. Domain Model

_Dit spec bouwt voort op het domeinmodel van [spec 001](001-quiz-kern.md) en [spec 002](002-eindscore-en-voortgang.md). Hieronder staat wat nieuw is of wordt uitgebreid._

### 5.1 Entities

#### Question (uitbreiding)

| Attribute  | Type | Constraints                  | Description                                |
| ---------- | ---- | ---------------------------- | ------------------------------------------ |
| difficulty | enum | [easy, hard], required       | Moeilijkheid van de vraag (makkelijk of moeilijk) |

#### QuizRound (uitbreiding)

| Attribute | Type | Constraints                  | Description                               |
| --------- | ---- | ---------------------------- | ----------------------------------------- |
| level     | enum | [easy, hard, mix]            | Het niveau waarop de ronde is gespeeld    |

#### Unit (onderwerp op een niveau, afgeleid)

_Een combinatie van een Topic en een niveau. Hierop worden de quiz en de voortgang gebaseerd._

| Attribute | Type   | Constraints                     | Description                                   |
| --------- | ------ | ------------------------------- | --------------------------------------------- |
| id        | string | topicId en niveau, bijv. `prompting:easy` | Sleutel voor het resultaat van de laatst afgeronde ronde |
| topicId   | string | FK naar Topic                   | Het onderwerp                                 |
| level     | enum   | [easy, hard, mix]               | Het niveau                                    |
| count     | integer| 0 tot en met 10                 | Aantal vragen van een quiz op dit niveau      |

### 5.2 Relationships

- Een **Question** heeft precies één **difficulty**; een **Topic** heeft meerdere makkelijke en moeilijke **Questions** (nu 10 van elk).
- Een **QuizRound** hoort bij precies één **Topic** en één niveau.
- Een **Unit** heeft hoogstens één **TopicProgress**, afgeleid van de laatst afgeronde **QuizRound** op dat niveau.

### 5.3 Value Objects

Geen nieuwe waardeobjecten.

### 5.4 Domain Rules and Invariants

- **Eén moeilijkheid per vraag**: elke vraag is makkelijk of moeilijk. Een vraag zonder geldig niveau is ongeldig en wordt bij het laden overgeslagen en gemeld (spec 001, NFR-002).
- **Maximaal 10 vragen**: een ronde heeft nooit meer dan 10 vragen, zodat bij 10 vragen elke goede vraag 10% is.
- **Makkelijk en Moeilijk**: de ronde bevat alleen vragen van die moeilijkheid.
- **Mix**: de ronde bevat 5 makkelijke en 5 moeilijke vragen; ontbreken er vragen aan één kant, dan wordt aangevuld vanaf de andere kant tot maximaal 10.
- **Voortgang per eenheid**: het resultaat van een ronde telt alleen voor de eenheid (onderwerp en niveau) waarop het is gespeeld.
- **Zwakste onderwerp per niveau**: het zwakste onderwerp wordt vergeleken met andere onderwerpen op hetzelfde niveau, niet met andere niveaus.
- **Niveau is geen vraagniveau**: "mix" is een niveau voor de quiz en geen moeilijkheid van een vraag.

## 6. Non-Functional Requirements

| ID      | Category      | Requirement                                                                                                                                                  |
| ------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| NFR-001 | Accessibility | De niveaukeuze is met het toetsenbord te bedienen. Het gekozen niveau is niet alleen aan kleur te herkennen, maar ook aan een vinkje en aan de toestand `aria-pressed`. Na het wisselen van niveau blijft de focus op de gekozen knop. |
| NFR-002 | Performance   | In een gangbare, actuele browser is de onderwerpkeuze met de voortgang van een ander niveau binnen 1 s zichtbaar na het wisselen van niveau.                  |
| NFR-003 | Reliability   | Vragen met een ontbrekend of ongeldig niveau worden bij het laden overgeslagen en gemeld; de overige vragen blijven bruikbaar.                              |
| NFR-004 | Accessibility | Sierlijke animaties en confetti staan alleen aan als de gebruiker verminderde beweging niet heeft ingesteld (`prefers-reduced-motion`).                      |

## 7. Edge Cases and Error Scenarios

| ID   | Scenario                                                                    | Expected Behavior                                                                                               |
| ---- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| EC-1 | Een niveau heeft minder dan 10 vragen voor een onderwerp                    | De quiz bevat alle beschikbare vragen; de score gaat uit van het werkelijke aantal (zie spec 002, EC-7).         |
| EC-2 | Bij Mix heeft een kant minder dan 5 vragen                                  | Aangevuld vanaf de andere kant tot maximaal 10 (zie SC-006).                                                    |
| EC-3 | Een vraag heeft geen of een ongeldig niveau                                 | De vraag wordt overgeslagen en gemeld (zie NFR-003).                                                            |
| EC-4 | De cursist doet hetzelfde onderwerp op meerdere niveaus in één sessie        | De resultaten zijn onafhankelijk van elkaar (zie SC-008).                                                       |
| EC-5 | De cursist herlaadt de pagina of sluit het tabblad                          | Bewaarde scores en het laatst gekozen niveau worden teruggezet (zie [spec 004](004-resultaten-bewaren.md)); een lopende quiz gaat verloren.                            |
| EC-6 | Alle onderwerpen op een niveau hebben dezelfde score                        | Geen zwakste onderwerp (zie spec 002, EC-5).                                                                    |

## 8. Success Criteria

| ID      | Criterion                                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| SUC-001 | Alle acceptatiescenario's (SC-001 t/m SC-012) slagen.                                                              |
| SUC-002 | Het vragenbestand heeft per onderwerp 10 makkelijke en 10 moeilijke vragen (100 in totaal).                         |
| SUC-003 | Elk van de 15 combinaties van onderwerp en niveau levert een quiz van 10 vragen die van begin tot eind te doorlopen is. |
| SUC-004 | Bij het niveau Mix bevat elke quiz van het echte vragenbestand 5 makkelijke en 5 moeilijke vragen.                  |

## 9. Dependencies and Constraints

### 9.1 Dependencies

- [Spec 001](001-quiz-kern.md): de quiz en de onderwerpkeuze.
- [Spec 002](002-eindscore-en-voortgang.md): de eindscore en de voortgang per onderwerp, die hier per niveau gelden.
- Vragenbestand: [claude-questions.json](../questions/claude-questions.json), met per vraag een niveau (`difficulty`).

### 9.2 Constraints

- Een quiz heeft maximaal 10 vragen, zodat 10 goed gelijk is aan 100%.
- Er zijn geen accounts. Alleen scores en het gekozen niveau worden lokaal in de browser bewaard (zie [spec 004](004-resultaten-bewaren.md)).
- De app is een webapp die in de browser draait.

### 9.3 Architecture References

| Arc42 Section                      | Relevance to This Feature                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| 4. Solution Strategy               | Niveaus en eenheden (onderwerp + niveau) als basis voor quiz en voortgang        |
| 5. Building Block View             | `quiz.js` (`questionsFor`, `unitsFor`, `createRound`) en `app.js` (niveauschakelaar) |
| 6. Runtime View                    | Niveau kiezen en een quiz starten                                               |
| 9. Architecture Decisions (ADRs)   | ADR-014 (niveaus makkelijk, moeilijk, mix), ADR-015 (voortgang per eenheid)       |

## 10. Open Questions

| #   | Question                                                                                                                              | Owner | Status | Resolution |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------ | ---------- |
| 1   | De nieuwe schermen (niveauschakelaar, vragenkaart, stoere achtergrond) zijn nog niet door de cursist in een browser bekeken.            | gjvs  | Open   |            |
| 2   | De 50 nieuwe vragen en de indeling van de bestaande 50 in makkelijk en moeilijk zijn door een AI-agent gemaakt en nog niet gereviewd.   | gjvs  | Open   |            |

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
