# Architecture Documentation

This documentation follows the [arc42](https://arc42.org) template for architecture documentation.

Beschrijft de quiz-webapp "werken met Claude" (code in `_work/app/`), zoals die nu is gebouwd. Bijgewerkt met `/update-arc42`. De documenten zijn in het Nederlands; de koppen volgen het arc42-sjabloon.

## Table of Contents

| # | Section | Stand |
| - | ------- | ----- |
| 1 | [Introduction and Goals](01-introduction-and-goals.md) | Eisen, 5 kwaliteitsdoelen, stakeholders |
| 2 | [Architecture Constraints](02-architecture-constraints.md) | Technische en organisatorische beperkingen, conventies |
| 3 | [System Scope and Context](03-system-scope-and-context.md) | Cursist en vragenbestand; geen externe systemen |
| 4 | [Solution Strategy](04-solution-strategy.md) | Technologiekeuzes, decompositie, aanpak per kwaliteitsdoel |
| 5 | [Building Block View](05-building-block-view.md) | `quiz.js` (logica), `app.js` (UI), vragenbestand, tests |
| 6 | [Runtime View](06-runtime-view.md) | Twee hoofdscenario's en randgevallen |
| 7 | [Deployment View](07-deployment-view.md) | Alleen lokaal; productie en CI nog niet bepaald |
| 8 | [Cross-cutting Concepts](08-cross-cutting-concepts.md) | Domeinmodel, security, foutafhandeling, testen, toegankelijkheid |
| 9 | [Architecture Decisions](09-architecture-decisions.md) | ADR-001 t/m ADR-017 |
| 10 | [Quality Requirements](10-quality-requirements.md) | 21 kwaliteitsscenario's, met bewijsstatus |
| 11 | [Risks and Technical Debt](11-risks-and-technical-debt.md) | 14 risico's en 10 schuldpunten |
| 12 | [Glossary](12-glossary.md) | 47 termen |
