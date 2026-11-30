# 10. Quality Requirements

## Quality Tree

Bron: niet-functionele eisen (NFR) in [spec 001](../../../specs/001-quiz-kern.md), [spec 002](../../../specs/002-eindscore-en-voortgang.md) en [spec 003](../../../specs/003-niveaus.md).

```
Quality
├── Juistheid en betrouwbaarheid
│   ├── Q-01 Ongeldige of dubbele vragen worden niet getoond (001 NFR-002)
│   ├── Q-02 Score, percentage en beoordeling kloppen met de antwoorden (002 NFR-002)
│   ├── Q-03 Alle 100 echte vragen voldoen aan de domeinregels
│   ├── Q-12 Een quiz op elk niveau heeft het juiste aantal en de juiste moeilijkheid (003)
│   └── Q-15 Vragen zonder geldig niveau worden overgeslagen en gemeld (003 NFR-003)
├── Prestaties en schaalbaarheid
│   ├── Q-04 Feedback na een antwoord binnen 200 ms (001 NFR-001)
│   ├── Q-05 Start quiz en volgende vraag binnen 1 s (001 NFR-001)
│   ├── Q-06 Eindscherm en voortgang binnen 1 s (002 NFR-001)
│   ├── Q-07 200 vragen zonder merkbare vertraging (001 NFR-005)
│   └── Q-16 Wisselen van niveau binnen 1 s zichtbaar (003 NFR-002)
├── Privacy
│   └── Q-08 Niets bewaard buiten de lopende sessie (001 NFR-003, 002 NFR-003)
└── Toegankelijkheid
    ├── Q-09 Volledig met het toetsenbord te bedienen (001/002 NFR-004)
    ├── Q-10 Tekstcontrast minimaal 4,5:1 (001/002 NFR-004)
    ├── Q-11 Goed/fout en "zwakste onderwerp" niet alleen met kleur (001/002 NFR-004)
    ├── Q-13 Niveaukeuze toegankelijk: toetsenbord, vinkje, aria-pressed (003 NFR-001)
    └── Q-14 Animaties alleen zonder verminderde beweging (003 NFR-004)
```

## Quality Scenarios

Status van bewijs: **Getest** = geautomatiseerde test (`node --test _work/app`, 51 tests, alle geslaagd); **Handmatig bekeken** = door de gebruiker apart in de browser bevestigd (nog bij geen enkel scenario het geval; de UI van spec 001 en 002 is wel uitgeprobeerd, de schermen van spec 003 nog niet bekeken); **Berekend** = eenmalig met een script berekend, niet in de repo en niet geautomatiseerd; **Alleen geclaimd** = in de spec beloofd, niet gemeten of getest.

| ID   | Quality Goal     | Scenario                                                                                       | Expected Response                                                                                   | Priority | Status |
| ---- | ---------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------- | ------ |
| Q-01 | Betrouwbaarheid  | Het vragenbestand wordt geladen en bevat een ongeldige of dubbele vraag.                       | De vraag wordt overgeslagen en gemeld; alleen geldige vragen (4 opties, 1 juist, uitleg) worden getoond. | Hoog     | Getest: [test.js](../../../app/test.js), "NFR-002/EC-2" |
| Q-02 | Juistheid        | Een ronde wordt afgerond met 0 t/m 10 goede antwoorden.                                        | In 100% van de rondes kloppen score, percentage en beoordeling met het aantal goede antwoorden; grenzen 90/70/50 correct. | Hoog     | Getest: [test-spec002.js](../../../app/test-spec002.js), "NFR-002" en "SC-003" |
| Q-03 | Betrouwbaarheid  | De app laadt het echte vragenbestand.                                                          | Alle 100 vragen zijn geldig: 5 onderwerpen met elk 20 vragen (10 makkelijk, 10 moeilijk), elke vraag met uitleg en precies één juist antwoord.                                        | Hoog     | Getest: [test.js](../../../app/test.js), "SC-001/SC-002" en "SUC-004"; [test-levels.js](../../../app/test-levels.js), "het bestand heeft per onderwerp 10 makkelijke en 10 moeilijke vragen" |
| Q-04 | Prestaties       | De cursist kiest een antwoord in een gangbare, actuele browser.                                | Feedback binnen 200 ms zichtbaar.                                                                   | Middel   | Alleen geclaimd (niet gemeten) |
| Q-05 | Prestaties       | De cursist start een quiz of gaat door naar de volgende vraag.                                 | Weergave duurt niet langer dan 1 s.                                                                 | Middel   | Alleen geclaimd (niet gemeten) |
| Q-06 | Prestaties       | De cursist opent het eindscherm of de onderwerpkeuze met voortgang.                            | Score, percentage, beoordeling en voortgang binnen 1 s zichtbaar.                                   | Laag     | Alleen geclaimd (niet gemeten) |
| Q-07 | Schaalbaarheid   | Het vragenbestand groeit tot 200 vragen.                                                       | Geen merkbare vertraging.                                                                           | Laag     | Alleen geclaimd (niet getest met 200 vragen) |
| Q-08 | Privacy          | De cursist rondt quizzen af en sluit de app.                                                   | Geen persoonsgegevens of antwoorden bewaard buiten de sessie. Ontwerpkeuze: geen opslag, geen localStorage of cookies in de code. | Hoog     | Alleen geclaimd (ontwerpkeuze; geen test die het afdwingt) |
| Q-09 | Toegankelijkheid | De cursist bedient de app alleen met het toetsenbord.                                          | Alle functies, ook terugkijken, zijn bereikbaar zonder muis.                                        | Middel   | Alleen geclaimd (de UI van spec 001 en 002 is door de gebruiker uitgeprobeerd, maar toetsenbordbediening is niet apart bevestigd of getest; de rooktest klikt via nagebootste events, dat is geen toetsenbordtest) |
| Q-10 | Toegankelijkheid | Tekst wordt weergegeven op de gekozen kleuren.                                                 | Kleurcontrast minimaal 4,5:1.                                                                       | Middel   | Berekend, niet getest in de repo: de gekozen kleurparen zijn eenmalig met een script berekend op minimaal 4,5:1; het script staat niet in de repo en er is geen geautomatiseerde test |
| Q-11 | Toegankelijkheid | Een antwoord is goed of fout; een onderwerp is het zwakste.                                    | Dit staat ook in tekst, niet alleen in kleur.                                                       | Middel   | Deels getest: logica van "zwakste" in [test-spec002.js](../../../app/test-spec002.js) (SC-010 t/m SC-014); de tekstweergave van goed/fout en "zwakste onderwerp" is niet getest of apart bevestigd |
| Q-12 | Juistheid        | Een quiz wordt gestart op Makkelijk, Moeilijk of Mix.                                          | Maximaal 10 vragen, allemaal van de gekozen moeilijkheid (Mix: 5 makkelijk en 5 moeilijk, elke vraag één keer); nooit meer vragen dan er zijn. | Hoog     | Getest: [test-levels.js](../../../app/test-levels.js), "Makkelijk: tien makkelijke vragen en niets anders", "Moeilijk: …", "Mix: tien vragen, vijf makkelijke en vijf moeilijke, elke vraag één keer" en "een quiz heeft nooit meer dan 10 vragen" |
| Q-13 | Toegankelijkheid | De cursist kiest een niveau, met het toetsenbord of de muis.                                   | Het gekozen niveau is ook aan een vinkje en `aria-pressed` te herkennen; de focus blijft op de gekozen knop. | Middel   | Deels getest: `aria-pressed` en de focus na wisselen in de rooktest [test-ui.js](../../../app/test-ui.js) (nagebootste DOM, geen echte browser, geen toetsenbordtest); het vinkje staat in [style.css](../../../app/style.css) en is niet getest; het scherm is nog niet door de gebruiker bekeken |
| Q-14 | Toegankelijkheid | De gebruiker heeft verminderde beweging ingesteld.                                             | Animaties en confetti staan uit.                                                                    | Laag     | Alleen geclaimd (in [style.css](../../../app/style.css) en [app.js](../../../app/app.js) afhankelijk van `prefers-reduced-motion`; niet getest of bekeken) |
| Q-15 | Betrouwbaarheid  | Het vragenbestand bevat een vraag met een ontbrekend of ongeldig niveau.                       | De vraag wordt overgeslagen en gemeld; de overige vragen blijven bruikbaar.                         | Hoog     | Getest: [test-levels.js](../../../app/test-levels.js), "een vraag zonder geldig niveau is ongeldig en wordt overgeslagen" |
| Q-16 | Prestaties       | De cursist wisselt van niveau op de onderwerpkeuze.                                            | Onderwerpkeuze met voortgang van dat niveau binnen 1 s zichtbaar.                                   | Laag     | Alleen geclaimd (niet gemeten) |

Er zijn geen browsertests of CI. De logica in [quiz.js](../../../app/quiz.js) wordt geautomatiseerd getest; [test-ui.js](../../../app/test-ui.js) is slechts een rooktest van [app.js](../../../app/app.js) tegen een nagebootste DOM.
