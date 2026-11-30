# Feature Specification: Resultaten bewaren en terugzetten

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
| Feature ID      | 004                                                                     |
| Stories         | 010                                                                     |
| Status          | In Review                                                               |
| Author          | gjvs                                                                    |
| Created         | 2026-11-30                                                              |
| Last updated    | 2026-11-30                                                              |
| Epic / Parent   | Story map: [_work/product/story-map.md](../product/story-map.md)        |
| Arc42 reference | [4 Solution Strategy](../starter-pack/docs/architecture/04-solution-strategy.md), [5 Building Block View](../starter-pack/docs/architecture/05-building-block-view.md), [6 Runtime View](../starter-pack/docs/architecture/06-runtime-view.md), [8 Cross-cutting Concepts](../starter-pack/docs/architecture/08-cross-cutting-concepts.md), [9 Architecture Decisions](../starter-pack/docs/architecture/09-architecture-decisions.md) (ADR-017) |

_Dit spec is achteraf vastgelegd: de feature is eerst in het gesprek besloten en gebouwd, zonder het interview van `/spec`. De status staat daarom op "In Review" tot de cursist het bewaren in een browser heeft uitgeprobeerd (zie sectie 10)._

_Dit spec wijzigt een eerdere keuze. In spec 001, 002 en 003 was "niets bewaren tussen sessies" een bewust niet-doel (met NFR-003 over privacy). Die teksten zijn aangepast; zie ADR-017 in sectie 9 van de architectuurdocs._

### 1.1 Problem Statement

Wie de quiz sluit, verliest alle resultaten. De cursist ziet bij een volgend bezoek niet meer waar hij stond en welke onderwerpen nog aandacht nodig hebben, en moet steeds opnieuw beginnen.

### 1.2 Goal

De scores van afgeronde quizzen blijven bewaard in de browser en staan bij een volgende sessie weer in de onderwerpkeuze, samen met het laatst gekozen niveau. De cursist kan ze wissen.

### 1.3 Non-Goals

- Bewaren op een server, accounts of inloggen. Wat bewaard wordt, geldt alleen voor deze browser op dit apparaat.
- Synchroniseren tussen apparaten of browsers, exporteren of importeren van resultaten.
- Een geschiedenis van eerdere pogingen: per onderwerp en niveau wordt alleen de laatst afgeronde score bewaard.
- Bewaren van vragen, gegeven antwoorden of de lijst met foute vragen. Het terugkijken (spec 002) werkt alleen direct na een quiz.
- Een lopende quiz hervatten: een quiz die niet is afgerond, wordt niet bewaard.

## 2. User Stories

### US-010: Resultaten bewaren en terugzetten

**As a** cursist,
**I want** dat mijn resultaten worden bewaard en bij een volgende sessie worden teruggezet,
**so that** ik verder kan waar ik gebleven was.

## 3. Functional Requirements

| ID     | Requirement                                                                                                                                                         | Priority | User Story |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------- |
| FR-001 | Zodra een quiz is afgerond, bewaart het systeem de score (aantal goed van het totaal) van dat onderwerp en niveau in de browser.                                     | Must     | US-010     |
| FR-002 | Bij het starten zet het systeem de bewaarde scores terug, zodat de onderwerpkeuze de voortgang per onderwerp en niveau toont zoals in spec 002 en spec 003.          | Must     | US-010     |
| FR-003 | Het systeem onthoudt het laatst gekozen niveau en gebruikt dat bij het starten.                                                                                      | Must     | US-010     |
| FR-004 | Per onderwerp en niveau is alleen de laatst afgeronde score bewaard; een nieuwe score vervangt de vorige.                                                            | Must     | US-010     |
| FR-005 | Een afgebroken quiz wordt niet bewaard.                                                                                                                              | Must     | US-010     |
| FR-006 | De cursist kan alle bewaarde resultaten wissen. Het systeem vraagt eerst om bevestiging. Dit kan ook als er bewaarde gegevens van een andere versie staan; de bevestiging waarschuwt dan dat die ook verdwijnen. | Must     | US-010     |
| FR-007 | Na het terugzetten meldt het systeem eenmalig dat er resultaten zijn teruggezet, en de onderwerpkeuze meldt dat resultaten in deze browser worden bewaard.            | Should   | US-010     |
| FR-008 | Bewaarde gegevens die onbruikbaar zijn (kapot, van een andere versie, met onmogelijke scores of onbekende onderwerpen) worden genegeerd, zonder foutmelding. Geldige delen blijven bruikbaar. | Must     | US-010     |
| FR-009 | Kan het systeem niet bewaren (opslag niet beschikbaar of geweigerd), dan werkt de quiz gewoon door en meldt het systeem dat resultaten niet worden bewaard.            | Must     | US-010     |
| FR-010 | Het systeem bewaart alleen scores per onderwerp en niveau en het gekozen niveau; geen vragen, antwoorden of persoonsgegevens.                                        | Must     | US-010     |
| FR-011 | Bij het bewaren wordt samengevoegd met wat al bewaard is: resultaten uit een ander tabblad en niet herkende onderdelen blijven staan, en alleen de in deze sessie afgeronde eenheden vervangen een bewaarde score. Bewaarde gegevens die een andere versie van het formaat opgeven (ook als die geen getal is) worden niet overschreven; de cursist krijgt daar een melding van. | Must     | US-010     |
| FR-012 | Lukt het wissen niet, dan blijven de resultaten zichtbaar en meldt het systeem dat het wissen niet gelukt is.                                                      | Must     | US-010     |

## 4. Acceptance Scenarios

### SC-001: Score bewaren na een afgeronde quiz (FR-001)

```gherkin
Given de cursist heeft nog niets bewaard
When de cursist de quiz "Prompten" op het niveau "Makkelijk" afrondt met 8 van 10 goed
Then is de score "8 van 10" voor "Prompten" op "Makkelijk" bewaard in de browser
```

### SC-002: Resultaten terugzetten in een nieuwe sessie (FR-002)

```gherkin
Given de cursist heeft "Prompten" op "Makkelijk" afgerond met 8 van 10 goed
When de cursist de app sluit en later opnieuw opent
Then toont de onderwerpkeuze op "Makkelijk" bij "Prompten" "8 van 10 goed"
  And staat bij de andere onderwerpen "nog niet gedaan"
```

### SC-003: Niveau onthouden (FR-003)

```gherkin
Given de cursist heeft het niveau "Moeilijk" gekozen
When de cursist de app sluit en later opnieuw opent
Then is het niveau "Moeilijk" gekozen
```

### SC-004: Nieuwe score vervangt de oude (FR-004)

```gherkin
Given "Prompten" op "Makkelijk" is bewaard met 5 van 10 goed
When de cursist dat onderwerp opnieuw afrondt met 9 van 10 goed
Then is alleen "9 van 10" bewaard voor "Prompten" op "Makkelijk"
```

### SC-005: Afgebroken quiz wordt niet bewaard (FR-005)

```gherkin
Given de cursist is een quiz begonnen
When de cursist de quiz afbreekt
Then is er niets bewaard voor die quiz
```

### SC-006: Resultaten wissen na bevestiging (FR-006)

```gherkin
Given er zijn resultaten bewaard
When de cursist "Resultaten wissen" kiest en "Ja, wis alles" bevestigt
Then staat elk onderwerp weer op "nog niet gedaan"
  And zijn de bewaarde resultaten verwijderd
  And is ook na het opnieuw openen van de app niets teruggezet
```

### SC-007: Wissen annuleren (FR-006)

```gherkin
Given er zijn resultaten bewaard
When de cursist "Resultaten wissen" kiest en daarna "Annuleren"
Then blijven de resultaten bewaard
```

### SC-008: Melding na het terugzetten (FR-007)

```gherkin
Given er zijn resultaten bewaard
When de cursist de app opnieuw opent
Then meldt het systeem eenmalig dat er resultaten zijn teruggezet
  And meldt de onderwerpkeuze dat resultaten in deze browser worden bewaard
  And verschijnt die eenmalige melding niet opnieuw na een klik op een ander niveau
```

### SC-009: Onbruikbare bewaarde gegevens (FR-008)

```gherkin
Given de bewaarde gegevens zijn beschadigd of afkomstig van een andere versie
When de cursist de app opent
Then start de app gewoon
  And staat elk onderwerp op "nog niet gedaan"
  And toont het systeem geen foutmelding
```

### SC-010: Gedeeltelijk bruikbare gegevens (FR-008)

```gherkin
Given de bewaarde gegevens bevatten één geldige score en één onmogelijke score (11 van 10 goed)
When de cursist de app opent
Then is alleen de geldige score teruggezet
```

### SC-011: Opslag niet beschikbaar (FR-009)

```gherkin
Given de browser staat opslaan niet toe
When de cursist de app opent en een quiz afrondt
Then werkt de quiz gewoon door
  And meldt het systeem dat resultaten niet worden bewaard
  And blijft de voortgang binnen de sessie zichtbaar
```

### SC-012: Alleen scores worden bewaard (FR-010)

```gherkin
Given de cursist heeft een quiz afgerond
Then bevatten de bewaarde gegevens alleen het gekozen niveau en per onderwerp en niveau het aantal goed en het totaal
  And bevatten ze geen vraagteksten, antwoorden of persoonsgegevens
```

### SC-013: Twee tabbladen overschrijven elkaars resultaten niet (FR-011)

```gherkin
Given de app staat in twee tabbladen open
When de cursist in het ene tabblad "Prompten" afrondt en in het andere tabblad "Context en geheugen"
Then zijn beide resultaten bewaard
  And zien beide resultaten bij een volgende sessie
```

### SC-014: Gegevens van een andere versie blijven ongemoeid (FR-011)

```gherkin
Given er staan bewaarde gegevens van een andere versie van het formaat
When de cursist de app opent en een quiz afrondt
Then meldt het systeem dat er bewaarde resultaten van een andere versie staan
  And blijven die bewaarde gegevens ongewijzigd
  And blijft de voortgang binnen de sessie wel zichtbaar
```

### SC-015: Wissen lukt niet (FR-012)

```gherkin
Given er zijn resultaten bewaard
  And de browser staat het verwijderen van opgeslagen gegevens niet toe
When de cursist de resultaten probeert te wissen en bevestigt
Then meldt het systeem dat het wissen niet gelukt is
  And blijven de resultaten zichtbaar
```

### SC-016: Gegevens van een andere versie wissen (FR-006, FR-011)

```gherkin
Given er staan bewaarde gegevens van een andere versie van het formaat
When de cursist "Resultaten wissen" kiest
Then waarschuwt de bevestiging dat ook die gegevens verdwijnen
When de cursist "Ja, wis alles" bevestigt
Then zijn de gegevens van de andere versie gewist
  And worden nieuwe resultaten daarna weer bewaard
```

## 5. Domain Model

_Dit spec bouwt voort op het domeinmodel van [spec 002](002-eindscore-en-voortgang.md) en [spec 003](003-niveaus.md). Hieronder staat wat nieuw is._

### 5.1 Entities

#### SavedState (bewaarde toestand)

_De gegevens die in de browser worden bewaard._

| Attribute | Type    | Constraints                                  | Description                                    |
| --------- | ------- | -------------------------------------------- | ---------------------------------------------- |
| version   | integer | required, nu 1                               | Versie van het formaat; een andere versie wordt genegeerd |
| level     | enum    | [easy, hard, mix]                            | Het laatst gekozen niveau                      |
| results   | map     | sleutel is een eenheid-id (bijv. `prompting:easy`) | De laatst afgeronde score per eenheid (onderwerp en niveau) |

#### SavedResult (bewaard resultaat)

| Attribute    | Type    | Constraints                              | Description                          |
| ------------ | ------- | ---------------------------------------- | ------------------------------------ |
| topicId      | string  | verwijst naar een bestaand Topic         | Het onderwerp                        |
| level        | enum    | [easy, hard, mix]                        | Het niveau                           |
| correctCount | integer | 0 tot en met totalCount                  | Aantal goede antwoorden              |
| totalCount   | integer | 1 tot en met 10                          | Aantal vragen van de quiz            |

### 5.2 Relationships

- Een **SavedState** bevat hoogstens één **SavedResult** per eenheid (onderwerp en niveau).
- Een teruggezet **SavedResult** vormt de basis van het **TopicProgress** van die eenheid.

### 5.3 Value Objects

Geen nieuwe waardeobjecten.

### 5.4 Domain Rules and Invariants

- **Alleen scores**: bewaard worden het niveau en per eenheid het aantal goed en het totaal. Geen vragen, antwoorden of persoonsgegevens (FR-010).
- **Opnieuw berekend**: percentage en beoordeling worden bij het terugzetten opnieuw uit de score berekend en niet bewaard, zodat ze nooit tegenstrijdig kunnen zijn.
- **Controle bij het terugzetten**: een resultaat is alleen geldig als het onderwerp bestaat, het niveau geldig is, de sleutel klopt met onderwerp en niveau, het totaal tussen 1 en 10 ligt en het aantal goed tussen 0 en het totaal. Alles anders wordt genegeerd (FR-008).
- **Laatste score telt**: per eenheid is alleen de laatst afgeronde score bewaard (FR-004).
- **Alleen afgeronde quizzen**: een quiz die niet is afgerond, wordt niet bewaard (FR-005).
- **Lokaal**: de gegevens staan alleen in de browser op dit apparaat en verlaten het apparaat niet.
- **Samenvoegen bij het opslaan**: de opslag wordt niet overschreven met wat in het geheugen staat, maar samengevoegd met wat al bewaard is; alleen de in deze sessie afgeronde eenheden vervangen een bewaarde score (FR-011).
- **Andere versie blijft ongemoeid**: bewaarde gegevens die een andere formaatversie opgeven (ook een niet-numerieke) worden niet overschreven, omdat ze van een nieuwere versie van de quiz kunnen zijn. Een object zonder versie telt als kapot en wordt wel vervangen; een expliciet opgegeven versie die niet het getal 1 is (ook `null` of de tekst "1") telt als andere versie. Een bewaarde toestand met `version: 1` die verder onbruikbaar is, blokkeert niet en wordt vervangen. De cursist kan ze wel zelf wissen (FR-006).
- **Wissen is eerlijk**: het geheugen wordt alleen leeggemaakt als het wissen in de opslag gelukt is (FR-012).

## 6. Non-Functional Requirements

| ID      | Category      | Requirement                                                                                                                                                |
| ------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-001 | Privacy       | Er worden geen persoonsgegevens, vragen of antwoorden bewaard en niets verlaat het apparaat; het enige netwerkverkeer blijft het ophalen van het vragenbestand. |
| NFR-002 | Reliability   | Beschadigde, vreemde of ontbrekende bewaarde gegevens, en niet beschikbare opslag, laten de app nooit crashen of een foutmelding tonen.                     |
| NFR-003 | Size          | De bewaarde gegevens zijn kleiner dan 5 KB, ook als alle 15 eenheden zijn afgerond.                                                                         |
| NFR-004 | Accessibility | Het wissen van resultaten is met het toetsenbord te bedienen; de bevestiging krijgt de focus, en de melding wordt aan schermlezers aangekondigd (`role="status"`). |

## 7. Edge Cases and Error Scenarios

| ID   | Scenario                                                                              | Expected Behavior                                                                                                         |
| ---- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| EC-1 | De browser staat opslaan niet toe (bijvoorbeeld privémodus of uitgeschakeld)           | De quiz werkt door; het systeem meldt dat resultaten niet worden bewaard (zie SC-011).                                    |
| EC-2 | De bewaarde gegevens zijn beschadigd of van een andere versie                          | Genegeerd; de app start met een lege voortgang (zie SC-009).                                                              |
| EC-3 | Een bewaard onderwerp bestaat niet meer in het vragenbestand                           | Dat resultaat wordt genegeerd; de rest blijft bruikbaar.                                                                  |
| EC-4 | De cursist wist de browsergegevens                                                     | De resultaten zijn weg; de app start met een lege voortgang.                                                              |
| EC-5 | De cursist gebruikt een andere browser of een ander apparaat                           | Daar zijn de resultaten niet beschikbaar; ze zijn niet gesynchroniseerd.                                                  |
| EC-6 | Twee tabbladen van de app staan tegelijk open                                          | Bij het opslaan wordt per eenheid samengevoegd: resultaten van het andere tabblad blijven bewaard. Rondt men in beide dezelfde eenheid af, dan wint de laatste. Het andere tabblad ziet nieuwe resultaten pas na herladen (zie SC-013). |
| EC-7 | De cursist rondt een quiz af terwijl de opslag vol is of schrijven mislukt             | De score blijft binnen de sessie zichtbaar; het systeem meldt dat bewaren niet lukt.                                      |
| EC-8 | De cursist breekt een quiz af nadat alle vragen zijn beantwoord                        | De quiz telt als afgerond (spec 002, EC-2) en wordt dus wel bewaard.                                                      |

## 8. Success Criteria

| ID      | Criterion                                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| SUC-001 | Alle acceptatiescenario's (SC-001 t/m SC-016) slagen.                                                              |
| SUC-002 | Na het sluiten en opnieuw openen van de app staan alle afgeronde scores en het niveau weer zoals ze waren.          |
| SUC-003 | De bewaarde gegevens zijn kleiner dan 5 KB bij 15 afgeronde eenheden.                                              |
| SUC-004 | De cursist kan alle bewaarde resultaten in twee stappen (wissen, bevestigen) verwijderen.                           |

## 9. Dependencies and Constraints

### 9.1 Dependencies

- [Spec 002](002-eindscore-en-voortgang.md): de score en de voortgang per onderwerp.
- [Spec 003](003-niveaus.md): de niveaus en de eenheid (onderwerp en niveau).
- De opslag van de browser (localStorage).

### 9.2 Constraints

- Geen server en geen accounts: bewaard wordt alleen in de browser op dit apparaat.
- Alleen scores en het gekozen niveau worden bewaard (privacy).
- De app is een webapp die in de browser draait.

### 9.3 Architecture References

| Arc42 Section                      | Relevance to This Feature                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| 4. Solution Strategy               | Opslag in de browser; bewaarde toestand wordt bij het laden gevalideerd           |
| 5. Building Block View             | `quiz.js` (`serializeState`, `restoreState`) en `app.js` (lezen, bewaren, wissen) |
| 6. Runtime View                    | Terugzetten bij het starten, bewaren na een afgeronde quiz, wissen                |
| 8. Crosscutting Concepts           | Persistence, privacy en foutafhandeling                                           |
| 9. Architecture Decisions (ADRs)   | ADR-017 (resultaten bewaren in de browser), die het niet-doel uit ADR-004 vervangt |

## 10. Open Questions

| #   | Question                                                                                                                                  | Owner | Status | Resolution |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------ | ---------- |
| 1   | Het bewaren en terugzetten is nog niet door de cursist in een echte browser uitgeprobeerd (de tests gebruiken een nagebootste opslag).      | gjvs  | Open   |            |
| 2   | Bij twee tabbladen tegelijk wint het laatst opgeslagen tabblad. Is dat acceptabel, of moet het tabblad eerst de bewaarde toestand samenvoegen? | gjvs  | Closed | Samenvoegen per eenheid bij het opslaan (naar aanleiding van de code review van PR #9); zie FR-011 en SC-013. |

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
