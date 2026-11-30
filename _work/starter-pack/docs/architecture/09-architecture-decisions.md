# 9. Architecture Decisions

Alle ADR's staan inline in dit bestand. De datum is alleen ingevuld waar die in de bronnen staat; anders "Nog niet bepaald" (de specs en code leggen geen datum vast). Alle beslissingen hebben status Geaccepteerd (ze zijn geïmplementeerd).

## Decision Log

| ID      | Beslissing                                                          | Status       | Datum            |
| ------- | ------------------------------------------------------------------- | ------------ | ---------------- |
| ADR-001 | Webapp in de browser (geen terminalapp)                             | Geaccepteerd | 2026-11-30       |
| ADR-002 | Vanilla JavaScript/HTML/CSS, geen dependencies, geen build          | Geaccepteerd | Nog niet bepaald |
| ADR-003 | Pure logica (`quiz.js`) gescheiden van UI (`app.js`)                | Geaccepteerd | Nog niet bepaald |
| ADR-004 | Geen persistentie; resultaten en voortgang afgeleid uit antwoorden  | Geaccepteerd | Nog niet bepaald |
| ADR-005 | Vragen als apart JSON-bestand, geladen met `fetch`                  | Geaccepteerd | Nog niet bepaald |
| ADR-006 | Maximaal 10 vragen per quiz                                         | Geaccepteerd | Nog niet bepaald |
| ADR-007 | Juist Answer als vlag `isCorrect` per optie                         | Geaccepteerd | Nog niet bepaald |
| ADR-008 | QuizRound is afgerond zodra alle vragen beantwoord zijn             | Geaccepteerd | Nog niet bepaald |
| ADR-009 | Per Topic telt alleen de laatst afgeronde QuizRound                 | Geaccepteerd | Nog niet bepaald |
| ADR-010 | Zwakste Topic alleen markeren bij minstens twee afgeronde Topics en niet-gelijke Scores | Geaccepteerd | Nog niet bepaald |
| ADR-011 | Ongeldige of dubbele vragen overslaan en melden bij laden          | Geaccepteerd | Nog niet bepaald |
| ADR-012 | DOM opbouwen met `textContent` in plaats van `innerHTML`            | Geaccepteerd | Nog niet bepaald |
| ADR-013 | Spec-gedreven werken: story map, specs, implementatie; issues op GitHub | Geaccepteerd | Nog niet bepaald |
| ADR-014 | Niveaus makkelijk, moeilijk en mix                                  | Geaccepteerd | 2026-11-30       |
| ADR-015 | Voortgang per onderwerp en niveau (eenheid)                         | Geaccepteerd | 2026-11-30       |
| ADR-016 | Sier-animaties alleen zonder verminderde beweging                   | Geaccepteerd | 2026-11-30       |

## ADR-001: Webapp in de browser

- **Context**: Open vraag 1 in [spec 001](../../../specs/001-quiz-kern.md) en [spec 002](../../../specs/002-eindscore-en-voortgang.md): webapp of terminalapp. Dit raakte NFR-001 (snelheid) en NFR-004 (toetsenbord).
- **Beslissing**: Webapp in de browser, besloten op 2026-11-30. De open vragen zijn gesloten en NFR's, randvoorwaarden en grensgevallen zijn erop aangepast. Alternatief: terminalapp.
- **Gevolgen**: De app draait in een gangbare, actuele browser. Zie ADR-005 voor de beperking bij `file://`.

## ADR-002: Vanilla JavaScript/HTML/CSS zonder dependencies en build

- **Context**: Kleine quiz-app. De bronnen noemen geen reden voor de keuze.
- **Beslissing**: Vanilla JavaScript, HTML en CSS (`app/`), geen `package.json`, geen build. Node wordt alleen gebruikt om tests te draaien (`app/test.js`, `app/test-spec002.js`).
- **Gevolgen**: Geen dependency-beheer en geen buildstap. Tests vereisen wel Node.

## ADR-003: Pure logica gescheiden van UI

- **Context**: De logica moet testbaar zijn zonder browser.
- **Beslissing**: `app/quiz.js` (UMD-module) bevat alleen logica, zonder DOM of opslag. `app/app.js` bevat de UI.
- **Gevolgen**: De logica wordt in Node getest. De UI zelf heeft geen geautomatiseerde tests (zie Risico's in sectie 11).

## ADR-004: Geen persistentie

- **Context**: Niet-doel in spec 001 en 002; NFR-003 (privacy) in beide specs.
- **Beslissing**: Niets wordt bewaard buiten de lopende sessie. Score en voortgang worden afgeleid uit de gegeven Answers, niet apart opgeslagen.
- **Gevolgen**: Bij sluiten of herladen van de app is alle voortgang weg. Er worden geen persoonsgegevens verzameld.

## ADR-005: Vragen als apart JSON-bestand met `fetch`

- **Context**: Vragen moeten los van de code te beheren zijn.
- **Beslissing**: Vragen staan in `_work/questions/claude-questions.json` (100 vragen) en worden met `fetch` geladen (`app/app.js`).
- **Gevolgen**: De app werkt niet via `file://`; een lokale webserver is nodig.

## ADR-006: Maximaal 10 vragen per quiz

- **Context**: Eerder was dit "10 vragen per onderwerp" (50 in totaal). Het vragenbestand heeft nu 100 vragen: 5 onderwerpen x 20 (10 makkelijk + 10 moeilijk).
- **Beslissing**: Een quiz heeft maximaal 10 vragen (`MAX_QUESTIONS` in `app/quiz.js`), zodat 10 goed gelijk is aan 100% (elke goede Answer is 10%).
- **Gevolgen**: Score en percentage zijn eenvoudig te lezen. Een quiz put uit een grotere pool dan 10 vragen (zie ADR-014). Bij een overgeslagen vraag (ADR-011) is de basis het werkelijke aantal vragen (spec 002, EC-7).

## ADR-007: Juist Answer als vlag `isCorrect` per optie

- **Context**: Het bronbestand geeft het juiste antwoord als index (`answer`). Vragen en opties worden gehusseld.
- **Beslissing**: Bij het laden wordt de index omgezet naar een vlag `isCorrect` per optie (`app/quiz.js`).
- **Gevolgen**: Husselen kan de juistheid niet breken. Het veld `difficulty` per vraag wordt ongewijzigd overgenomen (ADR-014). Spec 002 NFR-002 toetst Score op `isCorrect`.

## ADR-008: QuizRound is afgerond zodra alle vragen beantwoord zijn

- **Context**: Spec 002, EC-2: de cursist kan na de laatste vraag direct terug naar de onderwerpkeuze.
- **Beslissing**: Een QuizRound telt als afgerond zodra alle vragen beantwoord zijn, niet pas bij "Afronden".
- **Gevolgen**: Stoppen na de laatste vraag telt mee voor de voortgang, ook zonder het eindscherm te bekijken.

## ADR-009: Laatst afgeronde QuizRound telt per Topic

- **Context**: Spec 002, FR-010: een Topic kan in dezelfde sessie opnieuw gedaan worden.
- **Beslissing**: Per Topic telt alleen de laatst afgeronde QuizRound voor de voortgang.
- **Gevolgen**: Een slechtere herkansing vervangt een betere eerdere Score.

## ADR-010: Zwakste Topic alleen bij voldoende vergelijkingsbasis

- **Context**: Spec 002, FR-009 (Should).
- **Beslissing**: Markeer het Topic met de laagste Score alleen bij minstens twee afgeronde Topics en niet-gelijke Scores. Bij een gelijke laagste Score worden alle betrokken Topics gemarkeerd.
- **Gevolgen**: Geen misleidende markering bij één Topic of bij overal gelijke Scores.

## ADR-011: Ongeldige of dubbele vragen overslaan en melden

- **Context**: Spec 001, NFR-002 en EC-2: vragen worden bij het laden gecontroleerd op de domeinregels.
- **Beslissing**: Een ongeldige of dubbele vraag wordt overgeslagen en gemeld; de app crasht niet. De QuizRound bevat de overige geldige vragen.
- **Gevolgen**: Een fout in het vragenbestand blokkeert de quiz niet, maar een QuizRound kan korter zijn dan 10 vragen.

## ADR-012: `textContent` in plaats van `innerHTML`

- **Context**: Tekst uit het vragenbestand komt in de pagina.
- **Beslissing**: De DOM wordt opgebouwd met `textContent`, nooit met `innerHTML` (zie de helper in `app/app.js`).
- **Gevolgen**: Vraagtekst wordt niet als HTML geïnterpreteerd; opmaak in vragen is niet mogelijk.

## ADR-013: Spec-gedreven werken

- **Context**: Werkwijze van de cursus en het project.
- **Beslissing**: Story map (`_work/product/story-map.md`), dan specs (`_work/specs/`), dan implementatie. Issues staan op GitHub (`gvschijndel/claudeproject_cursus`).
- **Gevolgen**: Elke feature is herleidbaar naar een story en een spec.

## ADR-014: Niveaus makkelijk, moeilijk en mix

- **Context**: Een cursist wil op eigen niveau oefenen ([spec 003](../../../specs/003-niveaus.md), story 009, in de chat besloten op 2026-11-30).
- **Beslissing**: Elke vraag heeft `difficulty` `'easy'` of `'hard'`. De cursist kiest Makkelijk (10 makkelijke vragen), Moeilijk (10 moeilijke vragen) of Mix (5 makkelijk + 5 moeilijk door elkaar, aangevuld vanaf de andere kant als een kant te weinig vragen heeft). Standaard is Makkelijk.
- **Gevolgen**: Er zijn 100 vragen nodig; 50 zijn nieuw, door een AI-agent geschreven en niet gereviewd, en de indeling in makkelijk/moeilijk is een inschatting. Het vragenbestand kreeg een extra veld. "Mix" is een niveau voor de quiz, geen moeilijkheid van een vraag. Een mix over meerdere onderwerpen (story 004) is dit niet.

## ADR-015: Voortgang per onderwerp en niveau (eenheid)

- **Context**: Spec 002 hield voortgang per onderwerp bij; met niveaus (ADR-014) is dat te grof.
- **Beslissing**: Een eenheid is onderwerp + niveau (id bijvoorbeeld `prompting:easy`, `unitId` in `app/quiz.js`). Het resultaat van de laatst afgeronde ronde wordt per eenheid in het geheugen bewaard (`results` in `app/app.js`). Het zwakste onderwerp wordt binnen één niveau bepaald, anders is Moeilijk altijd het zwakst.
- **Gevolgen**: Een resultaat op het ene niveau telt niet voor een ander niveau. `buildProgress` werkt op eenheden. ADR-009 en ADR-010 gelden nu per eenheid.

## ADR-016: Sier-animaties alleen zonder verminderde beweging

- **Context**: Een fancier uiterlijk met animaties en confetti (commit "Quiz: new look and feel").
- **Beslissing**: Bewegende elementen staan alleen aan bij `prefers-reduced-motion: no-preference` (`app/style.css`). De confetti wordt in `app/app.js` alleen gestart als dat zo is. Sier-elementen zijn `aria-hidden`; goed/fout/niveau blijven ook als tekst zichtbaar.
- **Gevolgen**: Gebruikers met verminderde beweging krijgen dezelfde informatie zonder beweging.
