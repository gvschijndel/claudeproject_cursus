# User Story Map: Quiz-app voor cursisten

## Goal
Een quiz-app waarmee een cursist zijn SQL-kennis test met meerkeuzevragen en direct ziet bij welke onderwerpen de kennis nog niet blijft hangen.

## Primary User
Een cursist (de gebruiker zelf) die SQL leert en wil checken of de stof is blijven hangen. De quizvragen komen kant-en-klaar mee (40 vragen in 5 onderwerpen: SELECT en WHERE, JOINs, GROUP BY en aggregaties, subqueries, datamodellering en DDL; zie `_work/questions/sql-questions.json`); de cursist maakt ze niet zelf aan.

## Story Map

### Een quiz doen
| #   | Story                                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------- |
| 001 | Als cursist kies ik een SQL-onderwerp, zodat ik gericht een quiz start over de stof die ik wil testen.    |
| 002 | Als cursist beantwoord ik meerkeuzevragen één voor één, zodat ik mijn kennis kan testen.                  |
| 003 | Als cursist zie ik direct of mijn antwoord goed is, met een korte uitleg, zodat ik er meteen van leer.    |
| 004 | Als cursist start ik een quiz met vragen uit alle onderwerpen door elkaar, zodat ik mijn totale SQL-kennis test. |
| 005 | Als cursist zie ik een streak van opeenvolgende goede antwoorden, zodat de quiz spannend en motiverend blijft. |

### Resultaten bekijken
| #   | Story                                                                                                       |
| --- | ----------------------------------------------------------------------------------------------------------- |
| 006 | Als cursist zie ik na afloop mijn eindscore en welke vragen fout waren, zodat ik weet hoe ik het deed.       |
| 007 | Als cursist zie ik mijn voortgang per onderwerp, zodat ik mijn zwakke plekken kan vinden.                   |

### Gericht oefenen
| #   | Story                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------ |
| 008 | Als cursist oefen ik alleen de vragen die ik fout had, tot ze goed gaan, zodat de stof echt blijft hangen.    |
