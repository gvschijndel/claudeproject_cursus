# 12. Glossary

| Term | Definition |
| ---- | ---------- |
| Answer (antwoord) | Het gekozen antwoord op een vraag: `questionId`, `chosenOption`, `isCorrect`. Wordt bewaard in `answers` van de QuizRound. |
| AnswerOption (antwoordoptie) | Eén keuzemogelijkheid bij een vraag: `text` en `isCorrect`. Waardeobject. |
| ADR | Architecture Decision Record: vastlegging van een architectuurbeslissing (zie sectie 9). |
| afgebroken | Status `aborted` van een QuizRound: de gebruiker stopte voordat alle vragen beantwoord waren. Telt niet mee voor een QuizResult. |
| afgerond | Status `completed` van een QuizRound: alle vragen zijn beantwoord. |
| ARC42 | Sjabloon voor architectuurdocumentatie, gebruikt voor deze documenten. |
| EC | Prefix voor randgevallen (edge cases) in de specs, bijv. EC-3. |
| feedback | Directe terugkoppeling na een antwoord: goed of fout, met de uitleg. |
| FR | Prefix voor functionele eisen in de specs. |
| husselen (shuffle) | Het in willekeurige volgorde zetten van vragen of antwoordopties. |
| MoSCoW | Prioriteitsschema Must/Should/Could voor stories en eisen. |
| NFR | Prefix voor niet-functionele eisen in de specs. |
| nog niet gedaan | Weergave van TopicProgress met status `not_done`: voor dit onderwerp is nog geen ronde afgerond. |
| Percentage | Score als percentage van het totaal; basis voor de Rating. |
| Question (vraag) | Vraag met `id`, `topicId`, `text`, `explanation` en `options` (AnswerOptions). |
| Quiz (quiz) | Een doorloop van vragen over een onderwerp. Spec 001 noemde eerst een keuze tussen twee quizzen; nu is er één quiz. |
| QuizResult (resultaat) | Resultaat van een afgeronde QuizRound: Score, Percentage, Rating, goed beantwoorde en fout beantwoorde (`wrong`, `correct`) vragen. |
| QuizRound (quizronde) | Eén ronde over een onderwerp: `topicId`, `questions`, `index`, `answers` en `status` (`in_progress`, `completed`, `aborted`). Bestaat alleen in de sessie. |
| Rating (beoordeling) | Beoordeling op basis van het percentage: Uitstekend (vanaf 90), Goed bezig (vanaf 70), Voldoende, er valt nog winst te halen (vanaf 50), Herhaal dit onderwerp (daaronder). |
| SC | Prefix voor acceptatiescenario's in de specs. |
| Score | Aantal goede antwoorden (`correctCount`) van het totaal (`totalCount`). |
| sessie | Periode dat de pagina open is. Rondes en voortgang leven alleen hierin. |
| spec | Feature-specificatie in `specs/` (001 quiz-kern, 002 eindscore en voortgang). |
| story (US-nummer) | Gebruikersverhaal in de story map, genummerd 001, 002, ... In de specs heet dat nummer US-NNN (story 006 is US-006). |
| story map | Genummerd overzicht van gebruikersverhalen in `product/story-map.md`. |
| SUC | Prefix voor succescriteria in de specs. |
| Topic (onderwerp) | Onderwerp waarover vragen gaan: `id` en `name`. Er zijn 5 onderwerpen. |
| TopicProgress (voortgang per onderwerp) | Voortgang bij één onderwerp: `status` (`done`/`not_done`), score en `isWeakest`. |
| UMD | Universal Module Definition: moduleopmaak van `quiz.js`, bruikbaar in browser en Node. |
| uitleg (explanation) | Toelichting bij een vraag, getoond als feedback. |
| vragenbestand | `claude-questions.json`: bestand met de vragen en onderwerpen, geladen door de app. |
| zwakste onderwerp (`isWeakest`) | Afgerond onderwerp met de laagste score; wordt in het overzicht gemarkeerd. Bij gelijke laagste score krijgen alle die onderwerpen de markering. |
