# 7. Deployment View

## Infrastructure Level 1

Er is alleen een lokale draaiomgeving. Er is geen productie-deployment, geen hosting en geen CI (Nog niet bepaald). Er is geen build en er zijn geen dependencies; er is geen `package.json`, geen `.github/workflows` en geen ander build- of deploybestand.

Starten (door de gebruiker, lokaal): `python -m http.server 8000 --directory _work`, daarna `http://localhost:8000/app/`. De app haalt `../questions/claude-questions.json` relatief op via `fetch`, dus `app/` en `questions/` moeten naast elkaar onder dezelfde webroot (`_work`) staan. Openen via `file://` werkt niet door `fetch`.

```mermaid
flowchart LR
    subgraph Dev["Ontwikkelmachine (lokaal)"]
        subgraph Browser["Browser"]
            Client["Quiz-client<br/>quiz.js + app.js + index.html + style.css"]
        end
        subgraph Server["Statische webserver<br/>python -m http.server 8000"]
            FS["Webroot _work/<br/>app/ en questions/"]
        end
    end
    Client -- "HTTP GET /app/ en ../questions/claude-questions.json" --> FS
```

| Node | Description |
| ---- | ----------- |
| Browser (ontwikkelmachine) | Voert de quiz-client uit (QuizRound, Answer, Score in het geheugen van de pagina). De afgeronde scores en het niveau worden bewaard in de `localStorage` van de browser (zie [spec 004](../../../specs/004-resultaten-bewaren.md)). Niet geverifieerd welke browsers werken. |
| Statische webserver (lokaal) | `python -m http.server 8000 --directory _work`; serveert alleen bestanden, geen eigen logica. Python wordt alleen hiervoor gebruikt. |
| Bestandssysteem / git-repo | Bronbestanden in `_work/app/` en `_work/questions/`; git-repo (branch `main`, remote `origin` `gvschijndel/claudeproject_cursus` op GitHub). De wiki is een aparte git-repo (`_work/wiki`, git-ignored). |
| Node.js (alleen tests) | `node --test _work/app` voert `test.js` en `test-spec002.js` uit; maakt geen deel uit van de draaiomgeving. |
| Productie / hosting / CI | Nog niet bepaald: geen hosting gekozen, geen pipeline, geen productie-omgeving getest. |

## Infrastructure Level 2 (if needed)

Niet van toepassing: de omgeving bestaat uit één lokale machine met een statische server; verdere detaillering voegt niets toe.

## Mapping: Building Blocks to Infrastructure

| Building Block | Infrastructure Node |
| -------------- | ------------------- |
| `_work/app/index.html`, `style.css` | Geserveerd door de statische webserver; getoond in de browser |
| `_work/app/quiz.js` (quizlogica: QuizRound, Score) | Geserveerd door de statische webserver; uitgevoerd in de browser. Ook uitgevoerd door Node bij `node --test`. |
| `_work/app/app.js` (UI, ophalen vragen via `fetch`) | Geserveerd door de statische webserver; uitgevoerd in de browser |
| `_work/questions/claude-questions.json` (Topic, vragen) | Geserveerd door de statische webserver (relatief pad `../questions/`); ingelezen door de browser |
| `_work/app/test.js`, `test-spec002.js` | Alleen Node.js lokaal; niet geserveerd als onderdeel van de app |
