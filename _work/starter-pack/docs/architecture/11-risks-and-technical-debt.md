# 11. Risks and Technical Debt

## Risks

Gesorteerd op prioriteit (hoogste eerst). Kans en impact zijn een inschatting.

| Risk | Probability | Impact | Mitigation |
| ---- | ----------- | ------ | ---------- |
| Fouten in de inhoud van de 50 vragen of uitleg: de vragen zijn door een AI-agent geschreven (`../../../questions/claude-questions.json`), niet onafhankelijk gecontroleerd of uitgevoerd; deels snel verouderende onderwerpen | Midden | Hoog | Menselijke review van de vragen; periodiek nalopen op veroudering |
| UI van spec 002 (eindscherm, voortgang, zwakste-markering) is nog niet in een browser bekeken en `app.js` heeft geen geautomatiseerde tests (alleen `quiz.js`, 34 tests) | Midden | Midden | Handmatig bekijken in de browser; eventueel UI-tests toevoegen |
| Niet-functionele doelen uit de specs (200 ms feedback, 1 s schermen, contrast 4,5:1, toetsenbordbediening, 200 vragen) zijn niet gemeten of getest | Midden | Midden | Meten en testen (zie [10 Quality](10-quality-requirements.md)) |
| Fout in de omzetting van bron-index `answer` naar vlag `isCorrect` (`quiz.js`) raakt de juistheid van de score | Laag | Hoog | Gedekt door tests op de echte vragen; tests blijven draaien bij wijzigingen |
| Wiki is een losse kopie van specs en story map in een aparte git-repo; loopt uit de pas met de repo | Midden | Laag | Wijzigingen handmatig opnieuw publiceren; bij elke spec- of story map-wijziging controleren |
| Vragenbestand wordt via `fetch` geladen; bij ontbrekende of kapotte webserver of bestand toont de app een foutscherm (geen offline-modus) | Laag | Laag | Foutscherm is aanwezig; app starten via ontwikkelwebserver, `file://` werkt niet |
| Geen CI en geen productie-deployment; de app draait alleen lokaal (`python -m http.server` vanuit `_work`) | Hoog | Laag | Voor nu acceptabel bij dit lokale doel; CI/hosting pas bij een echt gebruiksdoel |

## Technical Debt

| Item | Description | Effort | Priority |
| ---- | ----------- | ------ | -------- |
| Geen tests voor `app.js` | Alleen `quiz.js` is getest (34 tests); UI-logica van beide specs is ongetest | Midden | Midden |
| Spec 002 UI niet bekeken | Eindscherm, voortgang en zwakste-markering nog niet in een browser gecontroleerd | Laag | Hoog |
| Niet-functionele eisen niet gemeten | Prestatie, contrast, toetsenbord en schaalbaarheid (200 vragen) uit de specs niet getest | Midden | Midden |
| Spec 002 status Draft | [`../../../specs/002-eindscore-en-voortgang.md`](../../../specs/002-eindscore-en-voortgang.md) staat op Draft terwijl het is gebouwd; issues #5 en #6 (US-006, US-007) staan nog open | Laag | Hoog |
| Verouderde arc42-verwijzing in specs | Sectie 9.3 van spec 001 en 002 zegt "arc42 nog niet ingevuld"; dit is nu ingevuld | Laag | Laag |
| Geen CI | Tests worden niet automatisch gedraaid | Midden | Laag |
| Ongespecificeerde stories | Stories 004 (mix-quiz), 005 (streak), 008 (foute vragen opnieuw oefenen) zijn niet gespecificeerd en niet gebouwd (zie [story map](../../../product/story-map.md)) | Hoog | Laag |
| Wiki handmatig synchroon houden | Kopie van specs en story map in aparte git-repo; geen automatische publicatie | Laag | Laag |
