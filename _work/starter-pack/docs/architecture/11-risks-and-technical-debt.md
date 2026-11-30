# 11. Risks and Technical Debt

## Risks

Gesorteerd op prioriteit (hoogste eerst). Kans en impact zijn een inschatting.

| Risk | Probability | Impact | Mitigation |
| ---- | ----------- | ------ | ---------- |
| Fouten in de inhoud van de 100 vragen (5 x 20) of uitleg: 50 zijn nieuw en door een AI-agent geschreven; ook de indeling van de oorspronkelijke 50 in makkelijk/moeilijk is een inschatting van die agent (`../../../questions/claude-questions.json`). Niets onafhankelijk gecontroleerd of uitgevoerd; deels snel verouderende onderwerpen | Midden | Hoog | Menselijke review van alle vragen en van het niveau per vraag; periodiek nalopen op veroudering |
| De nieuwe schermen van spec 003 (niveaus; status In Review, issue #7 open) zijn niet door de gebruiker in een browser bekeken; de UI van spec 001 en 002 is wel uitgeprobeerd ("werkt") | Midden | Midden | Schermen van spec 003 in een browser bekijken en spec afronden |
| `app.js` heeft alleen rooktests met een nagebootste DOM (`test-ui.js`, `test-ui-persistence.js`, `fake-dom.js`) en geen browsertests; uiterlijk, animaties, confetti en echte toetsenbordbediening zijn niet getest | Midden | Midden | Browsertests toevoegen |
| Bewaren (spec 004, story 010; status In Review, issue #8 open; ADR-017) is nog niet in een echte browser uitgeprobeerd; de tests gebruiken een nagebootste DOM en een nagebootste `localStorage` | Midden | Midden | In een browser uitproberen (bewaren, herladen, wissen) en spec afronden |
| Twee tabbladen tegelijk: bij het opslaan wordt per eenheid samengevoegd, dus resultaten van het andere tabblad blijven bewaard; alleen als beide dezelfde eenheid afronden wint de laatste. Het andere tabblad ziet nieuwe resultaten pas na herladen | Laag | Laag | Eventueel luisteren naar het `storage`-event om live bij te werken |
| Bewaard geldt alleen in deze browser op dit apparaat; wissen van browsergegevens of een andere browser betekent dat de resultaten weg zijn | Midden | Laag | Verwachting van de gebruiker; duidelijk maken in de app of spec |
| Privacy: in `localStorage` (sleutel `claude-quiz-state-v1`) staan geen persoonsgegevens, vragen of antwoorden, maar de scores per onderwerp en niveau en het gekozen niveau zijn leesbaar in de browser | Laag | Laag | Geen persoonsgegevens opslaan; bij uitbreiding opnieuw beoordelen |
| Het opslagformaat heeft versie 1; een toekomstige wijziging vraagt een migratie of het negeren van oude gegevens (nu wordt een andere versie genegeerd, dus oude resultaten gaan dan verloren) | Laag | Midden | Bij een formaatwijziging versie ophogen en migratie of bewuste reset beslissen |
| Prestatiedoelen (200 ms feedback, 1 s schermen) en schaalbaarheid tot 200 vragen zijn niet gemeten; contrast 4,5:1 is eenmalig met een script berekend (script niet in de repo, geen test) | Midden | Midden | Meten; contrastcontrole als test vastleggen (zie [10 Quality](10-quality-requirements.md)) |
| Antwoordposities in het vragenbestand zijn scheef (index 1: 32 keer, 2: 26, 3: 26, 0: 16); de app husselt de opties, dus geen probleem in de app | Laag | Laag | Geen actie nodig zolang de app blijft husselen; bij nieuwe vragen op spreiding letten |
| Fout in de omzetting van bron-index `answer` naar vlag `isCorrect` (`quiz.js`) raakt de juistheid van de score | Laag | Hoog | Gedekt door tests op de echte vragen; tests blijven draaien bij wijzigingen |
| Wiki is een losse kopie van specs en story map in een aparte git-repo; loopt uit de pas met de repo | Midden | Laag | Wijzigingen handmatig opnieuw publiceren; bij elke spec- of story map-wijziging controleren |
| Vragenbestand wordt via `fetch` geladen; bij ontbrekende of kapotte webserver of bestand toont de app een foutscherm (geen offline-modus) | Laag | Laag | Foutscherm is aanwezig; app starten via ontwikkelwebserver, `file://` werkt niet |
| Geen CI en geen productie-deployment; de app draait alleen lokaal (`python -m http.server` vanuit `_work`) | Hoog | Laag | Voor nu acceptabel bij dit lokale doel; CI/hosting pas bij een echt gebruiksdoel |

## Technical Debt

| Item | Description | Effort | Priority |
| ---- | ----------- | ------ | -------- |
| Geen browsertests voor `app.js` | 85 tests, alle geslaagd; `app.js` heeft alleen rooktests met nagebootste DOM en nagebootste `localStorage` (`test-ui.js`, `test-ui-persistence.js`). Uiterlijk, animaties, confetti en echte toetsenbordbediening zijn niet getest | Midden | Midden |
| Niet-functionele eisen niet gemeten | Prestatie (200 ms, 1 s) en schaalbaarheid (200 vragen) niet gemeten; contrast eenmalig berekend met een script dat niet in de repo staat, geen geautomatiseerde test | Midden | Midden |
| Spec 003 en 004 achteraf geschreven | Spec 003 (niveaus) en spec 004 (resultaten bewaren) zijn zonder het interview van `/spec` geschreven en staan op In Review (issue #7 en #8 open); schermen van spec 003 niet door de gebruiker bekeken, bewaren niet in een echte browser geprobeerd | Laag | Midden |
| Specs 001-003 aangepast voor spec 004 | Het niet-doel "niets bewaren" is vervallen en NFR-003 is herschreven; de wiki-kopie en andere verwijzingen moeten dit volgen | Laag | Laag |
| Open vragen spec 004 | Open vraag 1 (uitproberen in een echte browser) staat nog open; vraag 2 (twee tabbladen) is gesloten door samenvoegen per eenheid | Laag | Midden |
| Vragen niet gereviewd | 100 vragen, waarvan 50 door een AI-agent geschreven; makkelijk/moeilijk-indeling is een inschatting, niets onafhankelijk gecontroleerd | Midden | Midden |
| Verouderde arc42-verwijzing in specs | Sectie 9.3 van spec 001 en 002 zegt "arc42 nog niet ingevuld"; dit is nu ingevuld | Laag | Laag |
| Geen CI | Tests worden niet automatisch gedraaid | Midden | Laag |
| Ongespecificeerde stories | Stories 004 (mix-quiz), 005 (streak), 008 (foute vragen opnieuw oefenen) zijn niet gespecificeerd en niet gebouwd (zie [story map](../../../product/story-map.md)) | Hoog | Laag |
| Wiki handmatig synchroon houden | Kopie van specs en story map in aparte git-repo; geen automatische publicatie | Laag | Laag |
