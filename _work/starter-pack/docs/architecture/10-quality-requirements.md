# 10. Quality Requirements

## Quality Tree

Bron: niet-functionele eisen (NFR) in [spec 001](../../../specs/001-quiz-kern.md) en [spec 002](../../../specs/002-eindscore-en-voortgang.md).

```
Quality
├── Juistheid en betrouwbaarheid
│   ├── Q-01 Ongeldige of dubbele vragen worden niet getoond (001 NFR-002)
│   ├── Q-02 Score, percentage en beoordeling kloppen met de antwoorden (002 NFR-002)
│   └── Q-03 Alle 50 echte vragen voldoen aan de domeinregels
├── Prestaties en schaalbaarheid
│   ├── Q-04 Feedback na een antwoord binnen 200 ms (001 NFR-001)
│   ├── Q-05 Start quiz en volgende vraag binnen 1 s (001 NFR-001)
│   ├── Q-06 Eindscherm en voortgang binnen 1 s (002 NFR-001)
│   └── Q-07 200 vragen zonder merkbare vertraging (001 NFR-005)
├── Privacy
│   └── Q-08 Niets bewaard buiten de lopende sessie (001 NFR-003, 002 NFR-003)
└── Toegankelijkheid
    ├── Q-09 Volledig met het toetsenbord te bedienen (001/002 NFR-004)
    ├── Q-10 Tekstcontrast minimaal 4,5:1 (001/002 NFR-004)
    └── Q-11 Goed/fout en "zwakste onderwerp" niet alleen met kleur (001/002 NFR-004)
```

## Quality Scenarios

Status van bewijs: **Getest** = geautomatiseerde test (`node --test _work/app`, 34 tests, alle geslaagd); **Handmatig bekeken** = door de gebruiker apart in de browser bevestigd (nog bij geen enkel scenario het geval); **Alleen geclaimd** = in de spec beloofd, niet gemeten of getest.

| ID   | Quality Goal     | Scenario                                                                                       | Expected Response                                                                                   | Priority | Status |
| ---- | ---------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------- | ------ |
| Q-01 | Betrouwbaarheid  | Het vragenbestand wordt geladen en bevat een ongeldige of dubbele vraag.                       | De vraag wordt overgeslagen en gemeld; alleen geldige vragen (4 opties, 1 juist, uitleg) worden getoond. | Hoog     | Getest: [test.js](../../../app/test.js), "NFR-002/EC-2" |
| Q-02 | Juistheid        | Een ronde wordt afgerond met 0 t/m 10 goede antwoorden.                                        | In 100% van de rondes kloppen score, percentage en beoordeling met het aantal goede antwoorden; grenzen 90/70/50 correct. | Hoog     | Getest: [test-spec002.js](../../../app/test-spec002.js), "NFR-002" en "SC-003" |
| Q-03 | Betrouwbaarheid  | De app laadt het echte vragenbestand.                                                          | Alle 50 vragen zijn geldig, 5 onderwerpen met elk 10 vragen.                                        | Hoog     | Getest: [test.js](../../../app/test.js), "SC-001/SC-002" en "SUC-004" |
| Q-04 | Prestaties       | De cursist kiest een antwoord in een gangbare, actuele browser.                                | Feedback binnen 200 ms zichtbaar.                                                                   | Middel   | Alleen geclaimd (niet gemeten) |
| Q-05 | Prestaties       | De cursist start een quiz of gaat door naar de volgende vraag.                                 | Weergave duurt niet langer dan 1 s.                                                                 | Middel   | Alleen geclaimd (niet gemeten) |
| Q-06 | Prestaties       | De cursist opent het eindscherm of de onderwerpkeuze met voortgang.                            | Score, percentage, beoordeling en voortgang binnen 1 s zichtbaar.                                   | Laag     | Alleen geclaimd (niet gemeten; UI van spec 002 niet handmatig bekeken) |
| Q-07 | Schaalbaarheid   | Het vragenbestand groeit tot 200 vragen.                                                       | Geen merkbare vertraging.                                                                           | Laag     | Alleen geclaimd (niet getest met 200 vragen) |
| Q-08 | Privacy          | De cursist rondt quizzen af en sluit de app.                                                   | Geen persoonsgegevens of antwoorden bewaard buiten de sessie. Ontwerpkeuze: geen opslag, geen localStorage of cookies in de code. | Hoog     | Alleen geclaimd (ontwerpkeuze; geen test die het afdwingt) |
| Q-09 | Toegankelijkheid | De cursist bedient de app alleen met het toetsenbord.                                          | Alle functies, ook terugkijken, zijn bereikbaar zonder muis.                                        | Middel   | Alleen geclaimd (de UI van spec 001 is door de gebruiker uitgeprobeerd, maar toetsenbordbediening is niet apart bevestigd of getest; UI spec 002 niet bekeken) |
| Q-10 | Toegankelijkheid | Tekst wordt weergegeven op de gekozen kleuren.                                                 | Kleurcontrast minimaal 4,5:1.                                                                       | Middel   | Alleen geclaimd (kleuren bewust gekozen, contrast niet gemeten) |
| Q-11 | Toegankelijkheid | Een antwoord is goed of fout; een onderwerp is het zwakste.                                    | Dit staat ook in tekst, niet alleen in kleur.                                                       | Middel   | Deels getest: logica van "zwakste" in [test-spec002.js](../../../app/test-spec002.js) (SC-010 t/m SC-014); de tekstweergave van goed/fout en "zwakste onderwerp" is niet getest of apart bevestigd |

Er zijn geen UI-tests, browsertests of CI; alleen de logica in [quiz.js](../../../app/quiz.js) wordt geautomatiseerd getest.
