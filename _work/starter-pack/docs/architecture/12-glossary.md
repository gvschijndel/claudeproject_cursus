# 12. Glossary

| Term | Definition |
| ---- | ---------- |
| ADR | Architecture Decision Record: vastlegging van een architectuurbeslissing (zie sectie 9). |
| afgebroken | Status `aborted` van een QuizRound: de gebruiker stopte voordat alle vragen beantwoord waren. Telt niet mee voor een QuizResult. |
| afgerond | Status `completed` van een QuizRound: alle vragen zijn beantwoord. |
| Answer (antwoord) | Het gekozen antwoord op een vraag: `questionId`, `chosenOption`, `isCorrect`. Wordt bewaard in `answers` van de QuizRound. |
| AnswerOption (antwoordoptie) | Eén keuzemogelijkheid bij een vraag: `text` en `isCorrect`. Waardeobject. |
| ARC42 | Sjabloon voor architectuurdocumentatie, gebruikt voor deze documenten. |
| confetti | Sierlijke regen van papiertjes bij een hoge score (vanaf 80%). Alleen zonder verminderde beweging (`prefers-reduced-motion`). |
| EC | Prefix voor randgevallen (edge cases) in de specs, bijv. EC-3. |
| eenheid (unit) | Combinatie van onderwerp en niveau (id bijv. `prompting:easy`) waarvoor een quiz en voortgang bestaan. |
| feedback | Directe terugkoppeling na een antwoord: goed of fout, met de uitleg. |
| FR | Prefix voor functionele eisen in de specs. |
| husselen (shuffle) | Het in willekeurige volgorde zetten van vragen of antwoordopties. |
| MAX_QUESTIONS | Maximaal 10 vragen per quiz. |
| Mix | Niveau met 5 makkelijke en 5 moeilijke vragen door elkaar van één onderwerp. Heeft een kant te weinig vragen, dan wordt aangevuld vanaf de andere kant. |
| moeilijkheid (difficulty) | Eigenschap van een vraag in het vragenbestand: `easy` of `hard`. Een vraag is nooit `mix`. |
| MoSCoW | Prioriteitsschema Must/Should/Could voor stories en eisen. |
| NFR | Prefix voor niet-functionele eisen in de specs. |
| niveau (level) | Keuze van de cursist die bepaalt welke vragen een quiz bevat: `easy` (Makkelijk), `hard` (Moeilijk) of `mix` (Mix). |
| nog niet gedaan | Weergave van TopicProgress met status `not_done`: voor deze eenheid (onderwerp op dit niveau) is nog geen ronde afgerond. |
| Percentage | Score als percentage van het totaal; basis voor de Rating. |
| prefers-reduced-motion | Instelling van de gebruiker om beweging te verminderen; de app slaat dan de confetti over. |
| Question (vraag) | Vraag met `id`, `topicId`, `difficulty`, `text`, `explanation` en `options` (AnswerOptions). |
| Quiz (quiz) | Een doorloop van vragen over één onderwerp op een gekozen niveau, maximaal 10 vragen. |
| QuizResult (resultaat) | Resultaat van een afgeronde QuizRound: Score, Percentage, Rating, goed beantwoorde en fout beantwoorde (`wrong`, `correct`) vragen. |
| QuizRound (quizronde) | Eén ronde over een onderwerp: `topicId`, `level`, `questions`, `index`, `answers` en `status` (`in_progress`, `completed`, `aborted`). Bestaat alleen in de sessie. |
| Rating (beoordeling) | Beoordeling op basis van het percentage: Uitstekend (vanaf 90), Goed bezig (vanaf 70), Voldoende, er valt nog winst te halen (vanaf 50), Herhaal dit onderwerp (daaronder). |
| rooktest | Test van `app.js` tegen een nagebootste DOM (`test-ui.js`). |
| SC | Prefix voor acceptatiescenario's in de specs. |
| Score | Aantal goede antwoorden (`correctCount`) van het totaal (`totalCount`). |
| sessie | Periode dat de pagina open is. Rondes en voortgang leven alleen hierin. |
| spec | Feature-specificatie in `specs/` (001 quiz-kern, 002 eindscore en voortgang, 003 niveaus). |
| story (US-nummer) | Gebruikersverhaal in de story map, genummerd 001, 002, ... In de specs heet dat nummer US-NNN (story 006 is US-006). |
| story map | Genummerd overzicht van gebruikersverhalen in `product/story-map.md`. |
| SUC | Prefix voor succescriteria in de specs. |
| Topic (onderwerp) | Onderwerp waarover vragen gaan: `id` en `name`. Er zijn 5 onderwerpen met elk 20 vragen: 10 makkelijk en 10 moeilijk. |
| TopicProgress (voortgang per eenheid) | Voortgang bij één eenheid (onderwerp op een niveau): `status` (`done`/`not_done`), score en `isWeakest`. |
| uitleg (explanation) | Toelichting bij een vraag, getoond als feedback. |
| UMD | Universal Module Definition: moduleopmaak van `quiz.js`, bruikbaar in browser en Node. |
| vragenbestand | `claude-questions.json`: bestand met de 100 vragen en 5 onderwerpen, geladen door de app. |
| zwakste onderwerp (`isWeakest`) | Afgeronde eenheid met de laagste score binnen één niveau; wordt in het overzicht gemarkeerd. Bij gelijke laagste score krijgen al die eenheden de markering. |
