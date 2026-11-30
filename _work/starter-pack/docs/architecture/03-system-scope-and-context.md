# 3. System Scope and Context

De quiz-webapp "werken met Claude" is een zelfstandige webapp voor één gebruiker: de cursist. Er zijn geen externe systemen, API's, accounts, server of analytics; alleen de eigen browser bewaart scores en niveau op dit apparaat. Zie [spec 001](../../../specs/001-quiz-kern.md), [spec 002](../../../specs/002-eindscore-en-voortgang.md) en [spec 004](../../../specs/004-resultaten-bewaren.md).

## Business Context

```mermaid
flowchart LR
    C["Cursist"] -- "kiest Topic, geeft Answer" --> S["Quiz-webapp"]
    S -- "vraag, feedback, Score, voortgang, bewaarde scores" --> C
    S <-- "scores per Topic en niveau, gekozen niveau" --> L[("Browseropslag<br/>localStorage, dit apparaat")]
    Q[("claude-questions.json<br/>5 Topics x 20 vragen")] -- "vragen" --> S
```

| Communication Partner | Inputs | Outputs |
| --------------------- | ------ | ------- |
| Cursist | Keuze van een niveau (Makkelijk, Moeilijk of Mix) en een Topic; Answer op een meerkeuzevraag (4 opties); terugkijken; resultaten wissen (met bevestiging) [spec 004] | Vraag met opties; direct feedback (juist/onjuist plus uitleg) [spec 001]; eindscore van de QuizRound, terugkijken, voortgang per Topic [spec 002]; bewaarde scores en gekozen niveau, teruggezet bij het starten [spec 004] |
| Vragenbestand (`claude-questions.json`) | Niets (wordt alleen gelezen) | 100 vragen (per onderwerp 10 makkelijk en 10 moeilijk); per vraag: id, topic, difficulty, question, 4 options, answer-index, explanation |

### Buiten scope

| Onderwerp | Status |
| --------- | ------ |
| Externe systemen, API's, analytics | Niet van toepassing: er zijn er geen |
| Accounts, inloggen | Niet van toepassing: niet gebouwd |
| Server, accounts, synchronisatie tussen apparaten, export van resultaten | Buiten scope: bewaren gebeurt alleen lokaal in de browser (localStorage); geen vragen, antwoorden of persoonsgegevens |
| Vragen beheren (toevoegen, wijzigen via de app) | Niet van toepassing: het bestand wordt buiten de app bewerkt |

## Technical Context

```mermaid
flowchart LR
    B["Browser<br/>index.html, style.css, quiz.js, app.js<br/>state in geheugen"]
    B <-- "scores en niveau (localStorage)" --> L[("Browseropslag<br/>sleutel claude-quiz-state-v1")] -- "HTTP GET statische bestanden" --> W["Webserver voor statische bestanden<br/>bijv. python -m http.server"]
    B -- "HTTP GET ../questions/claude-questions.json" --> W
    W -- "JSON (zelfde herkomst)" --> B
```

| Technical Interface | Description |
| ------------------- | ----------- |
| Browser (cursist) | Draait `app/index.html`, `style.css`, `quiz.js` (pure logica) en `app.js` (UI, state in geheugen, bewaren in localStorage). Spec noemt een "gangbare, actuele browser"; er is geen browserlijst vastgesteld of getest |
| Webserver (statisch) | Serveert de bestanden vanuit `_work`, bijv. `python -m http.server 8000 --directory _work`, daarna `http://localhost:8000/app/`. Openen via `file://` werkt niet vanwege `fetch` |
| `fetch` van het vragenbestand | HTTP GET van `../questions/claude-questions.json` (zelfde herkomst, JSON). Enige netwerkverkeer van de app; zonder webserver toont de app een hint om er een te starten |
| Node.js | Alleen voor tests (`app/test*.js`, `node:test`, 92 tests); geen runtime-onderdeel |
| Opslag | `localStorage` van de browser (sleutel `claude-quiz-state-v1`, lokaal, dit apparaat; technische interface van de browser, geen extern systeem): alleen laatst afgeronde scores per Topic en niveau en het gekozen niveau; geen vragen, antwoorden of persoonsgegevens. Wissen kan met bevestiging. Geen cookies of server [spec 004] |

De UI van spec 001 en 002 is door de gebruiker in een browser als werkend bevestigd; het bewaren (spec 004, In Review) is nog niet in een echte browser uitgeprobeerd. Er is geen browserlijst vastgesteld of getest.
