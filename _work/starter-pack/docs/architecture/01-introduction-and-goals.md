# 1. Introduction and Goals

## Requirements Overview

Een quiz-webapp waarmee een cursist zijn kennis van werken met Claude test met meerkeuzevragen en ziet bij welke Topics de kennis nog niet blijft hangen ([story map](../../../product/story-map.md)). De 50 vragen (5 Topics x 10) komen kant-en-klaar mee in [claude-questions.json](../../../questions/claude-questions.json); de cursist maakt ze niet zelf aan.

| Story | Onderwerp | Spec | Status |
| ----- | --------- | ---- | ------ |
| 001-003 | Topic kiezen, vragen een voor een beantwoorden, direct feedback met uitleg | [001-quiz-kern](../../../specs/001-quiz-kern.md) | Gebouwd (spec: Implemented) |
| 006-007 | Eindscore (x van 10, %, beoordeling), foute en goede vragen terugkijken, voortgang per Topic met "zwakste"-markering | [002-eindscore-en-voortgang](../../../specs/002-eindscore-en-voortgang.md) | Gebouwd; in de spec-file nog status Draft |
| 004 | Mix-quiz over alle Topics | Geen spec | Niet gebouwd |
| 005 | Streak van goede antwoorden | Geen spec | Niet gebouwd |
| 008 | Foute vragen opnieuw oefenen | Geen spec | Niet gebouwd |

Niet-doel: persistentie van resultaten (zie [spec 001](../../../specs/001-quiz-kern.md), NFR-003). Code: [app](../../../app/).

## Quality Goals

Afgeleid uit de NFR's in beide specs; de volgorde is een inschatting op basis van de doelen van de app (de specs noemen zelf geen prioriteit).

| Priority | Quality Goal | Motivation |
| -------- | ------------ | ---------- |
| 1 | Correctness (juistheid) | De app is een leermiddel: een verkeerde Score of Answer-beoordeling ondermijnt het doel. Spec 002 NFR-002: in 100% van de afgeronde QuizRounds klopt Score, percentage en beoordeling. Spec 001 NFR-002: ongeldige vragen worden bij het laden uitgefilterd. |
| 2 | Accessibility (toegankelijkheid) | Spec 001 NFR-004 en spec 002 NFR-004: volledig met toetsenbord bedienbaar, contrast minimaal 4,5:1, goed/fout ook in tekst. Contrast en toetsenbord zijn nog niet gemeten. |
| 3 | Privacy | Spec 001 NFR-003 en spec 002 NFR-003: geen persoonsgegevens, niets bewaard buiten de lopende sessie. Enige netwerkverkeer is het ophalen van het vragenbestand. |
| 4 | Performance | Spec 001 NFR-001: feedback binnen 200 ms, schermwissel binnen 1 s; spec 002 NFR-001: eindscherm en voortgang binnen 1 s. Nog niet gemeten. |
| 5 | Scalability (uitbreidbaarheid) | Spec 001 NFR-005: zonder merkbare vertraging met minstens 200 vragen, zodat het vragenbestand kan groeien. Nog niet gemeten. |

## Stakeholders

| Role/Name | Expectations |
| --------- | ------------ |
| Cursist (gebruiker) | Snel een quiz per Topic doen, direct feedback met uitleg, na afloop Score en inzicht in zwakke Topics; geen account of installatie nodig; bruikbaar met toetsenbord. |
| Eigenaar/auteur (gjvs) | Een begrijpelijke, testbare en eenvoudig uit te breiden app (vragen in apart JSON-bestand, pure logica los van UI); specs, code en architectuurdocumentatie die met elkaar kloppen. |
