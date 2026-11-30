# 3. System Scope and Context

De quiz-webapp "werken met Claude" is een zelfstandige webapp voor één gebruiker: de cursist. Er zijn geen externe systemen, API's, accounts of analytics. Zie [spec 001](../../../specs/001-quiz-kern.md) en [spec 002](../../../specs/002-eindscore-en-voortgang.md).

## Business Context

```mermaid
flowchart LR
    C["Cursist"] -- "kiest Topic, geeft Answer" --> S["Quiz-webapp"]
    S -- "vraag, feedback, Score, voortgang" --> C
    Q[("claude-questions.json<br/>5 Topics x 20 vragen")] -- "vragen" --> S
```

| Communication Partner | Inputs | Outputs |
| --------------------- | ------ | ------- |
| Cursist | Keuze van een niveau (Makkelijk, Moeilijk of Mix) en een Topic; Answer op een meerkeuzevraag (4 opties); terugkijken | Vraag met opties; direct feedback (juist/onjuist plus uitleg) [spec 001]; eindscore van de QuizRound, terugkijken, voortgang per Topic [spec 002] |
| Vragenbestand (`claude-questions.json`) | Niets (wordt alleen gelezen) | 100 vragen (per onderwerp 10 makkelijk en 10 moeilijk); per vraag: id, topic, difficulty, question, 4 options, answer-index, explanation |

### Buiten scope

| Onderwerp | Status |
| --------- | ------ |
| Externe systemen, API's, analytics | Niet van toepassing: er zijn er geen |
| Accounts, inloggen | Niet van toepassing: niet gebouwd |
| Opslag van Score of voortgang (localStorage, cookies, server) | Niet van toepassing: alles blijft in het geheugen en is weg bij herladen |
| Vragen beheren (toevoegen, wijzigen via de app) | Niet van toepassing: het bestand wordt buiten de app bewerkt |

## Technical Context

```mermaid
flowchart LR
    B["Browser<br/>index.html, style.css, quiz.js, app.js<br/>state in geheugen"] -- "HTTP GET statische bestanden" --> W["Webserver voor statische bestanden<br/>bijv. python -m http.server"]
    B -- "HTTP GET ../questions/claude-questions.json" --> W
    W -- "JSON (zelfde herkomst)" --> B
```

| Technical Interface | Description |
| ------------------- | ----------- |
| Browser (cursist) | Draait `app/index.html`, `style.css`, `quiz.js` (pure logica) en `app.js` (UI, state in geheugen). Spec noemt een "gangbare, actuele browser"; er is geen browserlijst vastgesteld of getest |
| Webserver (statisch) | Serveert de bestanden vanuit `_work`, bijv. `python -m http.server 8000 --directory _work`, daarna `http://localhost:8000/app/`. Openen via `file://` werkt niet vanwege `fetch` |
| `fetch` van het vragenbestand | HTTP GET van `../questions/claude-questions.json` (zelfde herkomst, JSON). Enige netwerkverkeer van de app; zonder webserver toont de app een hint om er een te starten |
| Node.js | Alleen voor tests (`app/test*.js`, `node:test`, 51 tests); geen runtime-onderdeel |
| Opslag | Geen: geen localStorage, cookies of server |

De UI van beide specs is door de gebruiker in een browser als werkend bevestigd. Er is geen browserlijst vastgesteld of getest.
