# 2. Architecture Constraints

## Technical Constraints

| Constraint | Explanation |
| ---------- | ----------- |
| Webapp in de browser | Platform besloten op 2026-11-30 (zie [001-quiz-kern](../../../specs/001-quiz-kern.md)). Geen native of mobiele app. |
| Vanilla JavaScript, geen dependencies | Geen `package.json`, geen build, geen framework. Code staat in `_work/app/` (`index.html`, `style.css`, `quiz.js`, `app.js`). |
| Alleen lokale persistentie | Alleen scores per Topic en niveau (laatst afgeronde) en het gekozen niveau worden bewaard, in de browser (zie [004-resultaten-bewaren](../../../specs/004-resultaten-bewaren.md), ADR-017). Geen vragen, antwoorden of persoonsgegevens; geen server of accounts. Een lopende QuizRound wordt niet bewaard en is weg bij herladen. |
| Browseropslag (localStorage) | Sleutel `claude-quiz-state-v1`, versie 1. Geldt alleen voor dit apparaat en deze browser. Opslaan kan geweigerd worden: de quiz werkt door met een melding. Kapotte gegevens worden genegeerd. Gebruiker kan wissen, met bevestiging. |
| Geen server of backend | Enige netwerkverkeer is de `fetch` van `../questions/claude-questions.json`. |
| Draaien via webserver | `file://` werkt niet door de `fetch`. Voorbeeld: `python -m http.server 8000 --directory _work`, daarna `http://localhost:8000/app/`. |
| Vragen in apart JSON-bestand | `_work/questions/claude-questions.json`, 100 vragen (5 Topics x 20: 10 makkelijk en 10 moeilijk), per vraag `id`, `topic`, `difficulty` (`easy` of `hard`), `question`, 4 `options`, `answer`-index, `explanation`. Wordt bij laden gevalideerd. |
| Node alleen voor tests | `node --test _work/app` (node:test, 85 tests: logica en persistentie, plus UI-tests tegen een nagebootste DOM en localStorage, `fake-dom.js`). Nog niet in een echte browser uitgeprobeerd. Niet nodig om de app te draaien. |
| Toegankelijkheid | Native knoppen, toetsenbord, focusbeheer, goed/fout ook in tekst. Kleuren gekozen voor contrast >= 4,5:1 (eenmalig berekend, geen geautomatiseerde test). Animaties alleen bij `prefers-reduced-motion: no-preference`. |
| Geen CI, geen productie-deployment | Niet van toepassing: er is geen pipeline of hostingomgeving. |

## Organizational Constraints

| Constraint | Explanation |
| ---------- | ----------- |
| Werkdocumenten alleen in `_work/` | Volgens [CLAUDE.md](../../../../CLAUDE.md): drafts, gegenereerde bestanden en omgevingen alleen in `_work/`, tenzij expliciet anders gevraagd. |
| Origineel onaangeroerd | `labs/starter-pack/` blijft ongewijzigd; werk gebeurt in de kopie `_work/starter-pack/`. |
| Commit en push alleen op verzoek | Repo is git, branch `main`, remote `origin` = `gvschijndel/claudeproject_cursus`. |
| GitHub voor issues en wiki | Issues in de GitHub Issues van de repo, wiki in de Wiki-tab (aparte git-repo, bewerken via git in `_work/wiki/`; de `github` MCP-server heeft geen wikitools). |
| Werkwijze story map, spec, architectuur | Story map (`_work/product/`) leidt tot specs (`_work/specs/`) en daarna architectuurdocumentatie. Werkkopie van de skills staat in `.claude/skills/`. |
| Team, planning en budget | Nog niet bepaald: niet vastgelegd in project of CLAUDE.md. |

## Conventions

| Convention | Explanation |
| ---------- | ----------- |
| Nederlandse inhoud | Specs, story map en vragen zijn in het Nederlands. |
| Spec-ID-prefixen | `US-`, `FR-`, `SC-`, `NFR-`, `EC-`, `SUC-` in de specs. |
| Story-nummers als US-nummers | US-nummers zijn de nummers uit de story map. Niet gebouwd en niet gespecificeerd: stories 004, 005, 008. |
| Vaste termen | QuizRound, Topic, Answer, Score. |
| Logica gescheiden van UI | `quiz.js` is pure logica zonder DOM of opslag (serialiseren en lezen van de bewaarde staat zit er wel in, het bewaren zelf niet); `app.js` bevat de UI en de localStorage-aanroepen. Tests dekken de logica en, via een nagebootste DOM, de UI. |
| UMD-module | `quiz.js` gebruikt UMD: `module.exports` onder Node (tests), `window.Quiz` in de browser. |
| `textContent`, nooit `innerHTML` | `app.js` bouwt DOM via de `el()`-helper en zet tekst met `textContent`. UI zit in een IIFE; de state van de lopende quiz zit in het geheugen. |
