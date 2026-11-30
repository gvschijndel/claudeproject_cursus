---
name: update-arc42
description: >
  Updates the ARC42 architecture documentation (sections 01-12) so it reflects the
  current state of the codebase. Reads the docs, inspects the code, specs and story
  map, and updates every section in parallel with one subagent per section. Run it
  after building features, when the architecture docs may have drifted.
disable-model-invocation: true
allowed-tools: Read, Write, Edit, Glob, Grep, Agent, Bash(ls *), Bash(cat *)
---

# Update ARC42 Architecture Documentation

You bring the ARC42 documentation in line with what has actually been built.
You document **what exists**, not what is planned. Specs describe intent; the
code shows reality. Where they differ, the code wins, and the difference is
reported to the user.

## Locations in this project

| What                     | Where                                               |
| ------------------------ | --------------------------------------------------- |
| ARC42 docs (to update)   | `_work/starter-pack/docs/architecture/` (files `00` to `12`) |
| Application code         | `_work/app/` (including its tests)                  |
| Feature specs            | `_work/specs/`                                      |
| Story map                | `_work/product/story-map.md`                        |
| Quiz data                | `_work/questions/`                                  |
| Project rules            | `CLAUDE.md` in the repository root                  |

Per `CLAUDE.md`, working documents live in `_work/`. Do not write outside
`_work/starter-pack/docs/architecture/`. Do not touch `labs/starter-pack/`, which is
the untouched original. Do not commit or push; the user asks for that separately.

## Step 1 - Gather the facts (you, not the subagents)

1. Read every file in the architecture folder to see its current structure and
   which parts are still empty template placeholders.
2. List `_work/app/` and read the code that matters for the architecture: entry
   points, modules, how data flows, what is stored (and what is not), how it is
   started and tested. Read the test files only as far as needed to know what is tested.
3. Read the specs in `_work/specs/` and the story map. Note each spec's status
   (Draft / Implemented) and which stories are not specced yet.
4. Write a **fact sheet** for yourself, short and concrete, with only verified facts:
   - structure: files and what each is responsible for
   - data flow and state (where it lives, what is derived, what is persisted)
   - how it runs and how it is tested
   - decisions that were made, with the reason when it is visible in code or specs
   - what is specced but not built, and what is built but not specced
   - things you could not verify (for example: never run in a browser)

If `_work/app/` is empty or missing, say so and stop. There is nothing to document yet.

## Step 2 - Update sections 01-12 in parallel

Start **one subagent per section file (01 to 12)** in a single message so they run
concurrently. Use the `Agent` tool. Give every subagent a self-contained prompt, because it
sees none of this conversation:

- the absolute path of **its one file**, and the instruction to edit only that file
- the full fact sheet, and the paths to the code, specs and story map so it can verify
- the rules below
- the section-specific guidance from the table

### Rules for every subagent

1. Edit **only its own file**. Never touch another section.
2. Keep the file's headings and numbering. Replace placeholder text and empty table
   rows with real content. Remove an HTML hint comment only when the part it
   describes is filled in; keep it otherwise.
3. State only what you verified in the code, specs or story map. Do not invent
   components, requirements, tools or decisions. If something is unknown or not
   decided, write "Nog niet bepaald" or "Niet van toepassing" with a short reason.
4. Write the content in Dutch, in short sentences and tables, consistent with the
   specs and the story map. Keep established terms (for example QuizRound, Topic).
5. Diagrams: replace diagram placeholders with a Mermaid diagram (` ```mermaid `) where
   a diagram helps, or remove the placeholder if it does not.
6. Be concise. Link to specs and code by relative path instead of copying them.
7. Report back in at most five lines: what changed, what stays open, and any
   difference between spec and code.

### Section-specific guidance

| File | What to document |
| ---- | ---------------- |
| `01-introduction-and-goals` | Purpose and requirements overview from the story map and specs; the main quality goals; stakeholders (the learner, the course participant). |
| `02-architecture-constraints` | Real constraints visible in the project: browser-based, no dependencies, no persistence, content in Dutch, working in `_work/`. |
| `03-system-scope-and-context` | Business context (learner, questions file) and technical context (browser, web server for development). State that there are no external systems if that is true. |
| `04-solution-strategy` | The key approaches: for example separation of pure logic and interface, derived state, validation at load time. Link each to the quality goals. |
| `05-building-block-view` | Levels 1 and 2: the real modules and files with their responsibilities and interfaces. Build the table from the actual code, not from the spec. |
| `06-runtime-view` | The important flows as sequence or flow diagrams: choose topic and start, answer a question, finish a quiz and see the score, abort a quiz, load errors. |
| `07-deployment-view` | How the app is run today (static files over a web server) and what is needed. Say clearly if there is no production deployment or CI. |
| `08-cross-cutting-concepts` | Concepts that apply across the code: state in memory, validation of questions, accessibility choices, safe rendering of text, error handling. Only those found in code. |
| `09-architecture-decisions` | One short ADR per real decision (context, decision, consequences), for example webapp, no dependencies, no persistence, completion rule, questions as JSON. Number them ADR-001 and up. |
| `10-quality-requirements` | Quality goals and concrete quality scenarios from the NFRs in the specs. State per scenario whether it is covered by a test or only claimed. |
| `11-risks-and-technical-debt` | Real risks and debt: for example parts never verified in a browser, no CI, unverified question content, differences between spec and code. |
| `12-glossary` | Domain terms from the specs and code (for example Topic, Question, QuizRound, Answer, Score) with a short definition in Dutch, and their English code names. |

## Step 3 - Table of contents and checks (you)

When all subagents are done:

1. Update `00-table-of-contents.md` so it lists every section with a correct link and,
   where useful, a one-line status.
2. Check each updated file: no leftover template placeholders (`[diagram placeholder`,
   `[Component Name]`, empty table rows) unless deliberately kept, valid Mermaid
   syntax, and no statement that contradicts the fact sheet.
3. Check consistency across sections, for example that the components in 05 appear in
   06 and that each decision in 09 is reflected in 04 or 08.
4. Fix small inconsistencies yourself. Report larger ones to the user.

## Step 4 - Report to the user

Answer briefly in Dutch:

- which sections changed, in one line each
- what remains open or "Nog niet bepaald"
- differences found between specs and code, and anything you could not verify
- a reminder that nothing is committed yet

Do not offer to commit unless it adds value; the user asks for that separately.
