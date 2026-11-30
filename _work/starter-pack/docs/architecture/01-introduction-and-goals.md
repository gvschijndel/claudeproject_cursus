# 1. Introduction and Goals

## Requirements Overview

Een quiz-webapp waarmee een cursist zijn kennis van werken met Claude test met meerkeuzevragen en ziet bij welke Topics de kennis nog niet blijft hangen ([story map](../../../product/story-map.md)). De cursist kiest een Topic en een niveau (makkelijk, moeilijk of mix), zodat de kennis per Topic en per niveau zichtbaar wordt. De 100 vragen (5 Topics x 20: 10 makkelijk en 10 moeilijk, veld `difficulty`) komen kant-en-klaar mee in [claude-questions.json](../../../questions/claude-questions.json); de cursist maakt ze niet zelf aan. Een quiz heeft maximaal 10 vragen. De scores per Topic en niveau (laatst afgeronde) en het gekozen niveau blijven in de browser bewaard en worden bij een nieuwe sessie teruggezet, zodat de cursist verder kan waar hij gebleven was; hij kan alles wissen. De 50 vragen die bij niveaus zijn toegevoegd en de indeling van de bestaande 50 in makkelijk/moeilijk zijn door een AI-agent gemaakt en niet gereviewd.

| Story | Onderwerp | Spec | Status |
| ----- | --------- | ---- | ------ |
| 001-003 | Topic kiezen, vragen een voor een beantwoorden, direct feedback met uitleg | [001-quiz-kern](../../../specs/001-quiz-kern.md) | Gebouwd (spec: Implemented) |
| 006-007 | Eindscore (x van 10, %, beoordeling), foute en goede vragen terugkijken, voortgang per Topic (nu per niveau, zie 009) met "zwakste"-markering | [002-eindscore-en-voortgang](../../../specs/002-eindscore-en-voortgang.md) | Gebouwd (spec: Implemented) |
| 009 | Niveau kiezen (makkelijk, moeilijk of mix); voortgang en zwakste Topic per niveau; standaard makkelijk | [003-niveaus](../../../specs/003-niveaus.md) | Gebouwd, 92 tests geslaagd (test-ui.js is een rooktest tegen een nagebootste DOM); spec: In Review, nog niet in een browser bekeken; issue #7 open |
| 010 | Resultaten bewaren en terugzetten: scores per Topic en niveau plus gekozen niveau in de browser (localStorage), wissen met bevestiging, kapotte opslag negeren | [004-resultaten-bewaren](../../../specs/004-resultaten-bewaren.md) | Gebouwd, 92 tests geslaagd (nagebootste DOM en localStorage); spec: In Review, nog niet in een echte browser uitgeprobeerd; issue #8 open |
| 004 | Mix-quiz over alle Topics | Geen spec | Niet gebouwd |
| 005 | Streak van goede antwoorden | Geen spec | Niet gebouwd |
| 008 | Foute vragen opnieuw oefenen | Geen spec | Niet gebouwd |

Geen niet-doel meer: persistentie van resultaten (eerder uitgesloten in spec 001, omgekeerd door [spec 004](../../../specs/004-resultaten-bewaren.md) en ADR-017). Nog steeds buiten scope: server, accounts, synchroniseren tussen apparaten, een lopende quiz hervatten. Code: [app](../../../app/).

## Quality Goals

Afgeleid uit de NFR's in de vier specs; de volgorde is een inschatting op basis van de doelen van de app (de specs noemen zelf geen prioriteit).

| Priority | Quality Goal | Motivation |
| -------- | ------------ | ---------- |
| 1 | Correctness (juistheid) | De app is een leermiddel: een verkeerde Score of Answer-beoordeling ondermijnt het doel. Spec 002 NFR-002: in 100% van de afgeronde QuizRounds klopt Score, percentage en beoordeling. Spec 001 NFR-002 en spec 003 NFR-003: ongeldige vragen (ook zonder geldig niveau) worden bij het laden overgeslagen en gemeld. Spec 004 NFR-002 (betrouwbaarheid): kapotte, vreemde of ontbrekende bewaarde gegevens en niet beschikbare opslag laten de app nooit crashen en tonen geen foutmelding; ongeldige delen worden genegeerd, de quiz werkt door met een melding dat niet wordt bewaard. |
| 2 | Accessibility (toegankelijkheid) | Spec 001 NFR-004 en spec 002 NFR-004: volledig met toetsenbord bedienbaar, contrast minimaal 4,5:1, goed/fout ook in tekst; spec 003 NFR-001 en NFR-004: gekozen niveau ook aan vinkje en `aria-pressed`, sier-animaties alleen zonder `prefers-reduced-motion`. Kleurparen zijn eenmalig met een script op >= 4,5:1 berekend (geen geautomatiseerde test, script niet in de repo); toetsenbord niet gemeten. |
| 3 | Privacy | Spec 001 NFR-003, spec 002 NFR-003 en spec 004 NFR-001: geen persoonsgegevens; alleen scores (aantal goed en totaal) en het gekozen niveau worden bewaard, lokaal in de browser (localStorage), nooit vragen of antwoorden, en de cursist kan alles wissen. Enige netwerkverkeer is het ophalen van het vragenbestand. Spec 004 NFR-003: bewaarde gegevens kleiner dan 5 KB (nog niet gemeten). |
| 4 | Performance | Spec 001 NFR-001: feedback binnen 200 ms, schermwissel binnen 1 s; spec 002 NFR-001: eindscherm en voortgang binnen 1 s; spec 003 NFR-002: onderwerpkeuze na niveauwissel binnen 1 s. Nog niet gemeten. |
| 5 | Scalability (uitbreidbaarheid) | Spec 001 NFR-005: zonder merkbare vertraging met minstens 200 vragen (nu 100), zodat het vragenbestand kan groeien. Nog niet gemeten. |

## Stakeholders

| Role/Name | Expectations |
| --------- | ------------ |
| Cursist (gebruiker) | Snel een quiz per Topic en niveau doen, direct feedback met uitleg, na afloop Score en inzicht in zwakke Topics; bij een volgend bezoek verder waar hij gebleven was (scores en niveau bewaard in de browser) en alles kunnen wissen; geen account of installatie nodig; bruikbaar met toetsenbord. |
| Eigenaar/auteur (gjvs) | Een begrijpelijke, testbare en eenvoudig uit te breiden app (vragen in apart JSON-bestand, pure logica los van UI); specs, code en architectuurdocumentatie die met elkaar kloppen. |
