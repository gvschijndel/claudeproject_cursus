# User Story Map: Quiz-app voor cursisten

## Goal
Een quiz-app waarmee een cursist zijn kennis van werken met Claude test met meerkeuzevragen op een niveau naar keuze (makkelijk, moeilijk of een mix) en direct ziet bij welke onderwerpen de kennis nog niet blijft hangen.

## Primary User
Een cursist (de gebruiker zelf) die met Claude werkt en wil checken of de stof is blijven hangen. De quizvragen komen kant-en-klaar mee; de cursist maakt ze niet zelf aan. De quiz heeft 100 vragen (`_work/questions/claude-questions.json`) in 5 onderwerpen van elk 20 vragen (10 makkelijk en 10 moeilijk): prompten, context en geheugen, betrouwbaarheid en beperkingen, tools/MCP/agents, veilig en verantwoord gebruik.

## Story Map

### Een quiz doen
| #   | Story | Spec |
| --- | -------------------------------------------------------------------------------------------------------- | --- |
| 001 | Als cursist kies ik een onderwerp, zodat ik gericht een quiz start over de stof die ik wil testen. | [Spec 001](../specs/001-quiz-kern.md) |
| 002 | Als cursist beantwoord ik meerkeuzevragen één voor één, zodat ik mijn kennis kan testen. | [Spec 001](../specs/001-quiz-kern.md) |
| 003 | Als cursist zie ik direct of mijn antwoord goed is, met een korte uitleg, zodat ik er meteen van leer. | [Spec 001](../specs/001-quiz-kern.md) |
| 004 | Als cursist start ik een quiz met vragen uit alle onderwerpen door elkaar, zodat ik mijn totale kennis test. | nog geen spec |
| 005 | Als cursist zie ik een streak van opeenvolgende goede antwoorden, zodat de quiz spannend en motiverend blijft. | nog geen spec |

### Resultaten bekijken
| #   | Story | Spec |
| --- | ----------------------------------------------------------------------------------------------------------- | --- |
| 006 | Als cursist zie ik na afloop mijn eindscore en welke vragen fout waren, zodat ik weet hoe ik het deed. | [Spec 002](../specs/002-eindscore-en-voortgang.md) |
| 007 | Als cursist zie ik mijn voortgang per onderwerp, zodat ik mijn zwakke plekken kan vinden. | [Spec 002](../specs/002-eindscore-en-voortgang.md) |

### Gericht oefenen
| #   | Story | Spec |
| --- | ------------------------------------------------------------------------------------------------------------ | --- |
| 008 | Als cursist oefen ik alleen de vragen die ik fout had, tot ze goed gaan, zodat de stof echt blijft hangen. | nog geen spec |

### Op eigen niveau
| #   | Story | Spec |
| --- | ----- | ---- |
| 009 | Als cursist kies ik tussen makkelijke vragen, moeilijke vragen of een mix, zodat ik de quiz op mijn eigen niveau kan doen. | [Spec 003](../specs/003-niveaus.md) |

### Verder waar je gebleven was
| #   | Story | Spec |
| --- | ----- | ---- |
| 010 | Als cursist worden mijn resultaten bewaard en bij een volgende sessie teruggezet, zodat ik verder kan waar ik gebleven was. | [Spec 004](../specs/004-resultaten-bewaren.md) |
