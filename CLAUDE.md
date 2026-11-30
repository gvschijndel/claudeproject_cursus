# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository state

`CourseMaterial` is course material plus a small learner project built during the labs: a quiz web app about working with Claude. The course PDFs (`labs.pdf`, `preparations.pdf`, `slides.pdf`) and `learning-goals.html` sit in the root; `labs/starter-pack/` is the untouched documentation and skills scaffold the labs started from.

The app is a static web app (vanilla JavaScript, no dependencies, no build) in `_work/app/`. There is no lint or build tooling. There is no `AGENTS.md`; this file is the project instruction file.

## Working rules

- Put all working documents (drafts, notes, generated files, virtual environments) only in `_work/`. Do not create or modify files elsewhere unless explicitly asked. Exceptions the user asked for explicitly: `CLAUDE.md` and the skills in `.claude/skills/`.
- `labs/starter-pack/` is the untouched original. Work on the copy in `_work/starter-pack/` (same structure).
- The repo is a git repository (branch `main`, remote `origin` = `https://github.com/gvschijndel/claudeproject_cursus`). Commit and push only when asked.
- Specs, story map and architecture docs are written in Dutch.

## Layout of `_work/`

| Path | Content |
| ---- | ------- |
| `_work/product/story-map.md` | Numbered user story map (stories 001-010). Has a `Spec` column linking each story to its spec, or "nog geen spec". The skills do not maintain that column: update it when you create or change a spec. |
| `_work/specs/` | Feature specs `NNN-<slug>.md`. 001 `quiz-kern` (stories 001-003), 002 `eindscore-en-voortgang` (stories 006-007), 003 `niveaus` (story 009: choose easy, hard or mix; status In Review until the user has seen the new screens in a browser), 004 `resultaten-bewaren` (story 010: save results in the browser and restore them in a new session; status In Review). Spec numbers are independent of story numbers; user story IDs in a spec are the story map numbers (`US-006`). |
| `_work/questions/claude-questions.json` | Quiz data: 5 topics × 20 questions (10 `easy` + 10 `hard`, 100 in total; each question has a `difficulty`). The app loads it with `fetch`. 50 of the questions and the easy/hard classification were written by an AI agent and are not reviewed. |
| `_work/app/` | The quiz web app. `quiz.js` = pure logic (no DOM, no storage), `app.js` = UI, `index.html`, `style.css`, tests `test.js`, `test-spec002.js`, `test-levels.js`, `test-persistence.js`, `test-ui.js` and `test-ui-persistence.js` (plus the helper `fake-dom.js`). A quiz has at most 10 questions on a chosen level (Makkelijk = 10 easy, Moeilijk = 10 hard, Mix = 5 easy + 5 hard); progress and results are kept per topic and level. |
| `_work/starter-pack/docs/architecture/` | The arc42 docs (sections 00-12), filled in by `/update-arc42` to reflect the code. |
| `_work/wiki/` | Git submodule: the GitHub wiki repo. The main repo records which wiki commit it points to. |
| `_work/e2e/verkenning/` | Screenshots, accessibility snapshots and logs of the exploratory pass with the Playwright MCP (output directory of that server, see `.mcp.json`). |

### Running and testing the app

- Unit and UI tests: `node --test _work/app` (93 tests: logic, plus UI tests in `test-ui.js` and `test-ui-persistence.js` against a fake DOM and a fake localStorage; they do not test the look, animations or real browser storage).
- End-to-end tests (real browser, Playwright, JavaScript) in `_work/e2e/`: `npm install` once, then `npm test` from `_work/e2e` (or `npm --prefix _work/e2e test` from the root). 57 tests in four files cover the start screen, levels, playing a quiz, scoring, saving and restoring, wiping, broken storage, two tabs, keyboard use, small screens and reduced motion. The config starts its own static server on port 8765 and uses the installed Google Chrome (`E2E_BROWSER=msedge` or `chromium` to change it). Only `_work/e2e/` has dependencies (`node_modules/`, git-ignored); the app itself has none. `npm run test:headed` shows the browser, `npm run report` opens the HTML report.
- Run: serve `_work` over HTTP, for example `python -m http.server 8000 --directory _work`, then open `http://localhost:8000/app/`. Opening `index.html` via `file://` does not work because the app fetches `../questions/claude-questions.json`. Starting the server may be blocked by the permission settings; the user can start it.
- Persistence: only the scores per topic and level (the latest completed quiz) and the chosen level are saved, in the browser's `localStorage` under the key `claude-quiz-state-v1` (spec 004, ADR-017). No questions, answers or personal data, no cookies, no server, no accounts. The data is per browser and per device, and the user can erase it with the "Resultaten wissen" button. A running quiz is never saved.

## Integrations (GitHub)

- Via the `github` MCP server (`.mcp.json`; token `GITHUB_PAT` in the git-ignored `.claude/settings.local.json`; never commit that file; `.claude/settings.local.json.example` shows its shape), authenticated as `gvschijndel`. Pass `owner: gvschijndel`, `repo: claudeproject_cursus` to the tools.
- Issue tracker (project key / board): `gvschijndel/claudeproject_cursus` (GitHub Issues of the repo). There is one issue per user story that has a spec (#2-#6 for US-001 to US-003, US-006, US-007; #7 for US-009, #8 for US-010; #1 was a test issue). Check the tracker for the current open/closed state.
- Wiki (space key / wiki name): `gvschijndel/claudeproject_cursus` (the repo's Wiki tab).
- Wiki URL: `https://github.com/gvschijndel/claudeproject_cursus/wiki`
- The wiki is a separate git repo (`https://github.com/gvschijndel/claudeproject_cursus.wiki.git`, branch `master`) and a git submodule at `_work/wiki/`. The `github` MCP server has no wiki tools, so edit pages via git in `_work/wiki/`. After pushing wiki changes, also commit the updated submodule pointer in the main repo (`git add _work/wiki`). On a new computer, clone with `git clone --recurse-submodules`, or run `git submodule update --init` afterwards. The wiki git identity is not configured; earlier wiki commits used `gjvs` with `-c user.name/user.email` per commit.
- Wiki pages: `Home`, `_Sidebar` (navigation, specs nested under the story map), `User-Story-Map-Claude-Quiz`, `Spec-001-Quiz-kern`, `Spec-002-Eindscore-en-voortgang`, `Spec-003-Niveaus`, `Spec-004-Resultaten-bewaren`, and a test page `Dummy-pagina`. The story map and spec pages are copies of the files in `_work/`, with relative links rewritten (repo files to GitHub URLs, specs to wiki pages). They do not update themselves: republish after changing the source files.
- Repositories (organization / project): `gvschijndel` (personal account, no organization).

## Skills

Claude Code loads project skills from the repo root `.claude/skills/`:

- `story-mapping`: interviews the user (via `AskUserQuestion`, one question at a time) and writes a numbered story map to `_work/product/story-map.md`. It writes no code.
- `spec`: invoked as `/spec <story numbers or name>` (e.g. `4`, `4-6`, `1,5,6`). User-invoked only (`disable-model-invocation: true`). Produces exactly one spec file in `_work/specs/`, based on `spec-template.md` and the stories in the story map.
- `update-arc42`: invoked as `/update-arc42`. User-invoked only. Reads the code, specs and story map, then updates arc42 sections 01-12 in `_work/starter-pack/docs/architecture/` with one parallel subagent per section, and finishes with `00` (table of contents) and a consistency check. It does not commit.

These are copies of the originals in `labs/starter-pack/.claude/skills/` (`story-mapping`, `spec`), adjusted to read and write under `_work/` instead of `docs/`. `.github/agents/` and `.github/skills/` (in `labs/starter-pack/` and in `_work/starter-pack/`) hold Copilot-side counterparts of `story-mapping` and `spec` and still use the original `docs/` paths. When changing a skill, keep the counterparts in sync, apart from that path difference. `update-arc42` has no Copilot counterpart.

## Agents and branches

- `.claude/agents/reviewer.md`: a code review subagent (`reviewer`). Ask "review my code" or "review this PR" and it reads the pull request through the `github` MCP server and posts inline review comments (as a `COMMENT` review, since the PR author and the reviewer are the same GitHub account). It never edits files or merges. After adding or changing an agent file, run `/reload-plugins`.
- Features are built on a branch (`feature/<name>` or `fix/<name>`), pushed, and merged through a pull request after a review. The wiki is a separate repo and is published after the merge.

## Workflow

story map (`_work/product/story-map.md`) → feature spec (`_work/specs/`) → implementation (`_work/app/`) → architecture docs (`/update-arc42`). Each spec's user stories are synced to GitHub Issues, and the story map `Spec` column is kept up to date. Stories 004 (mix quiz across topics), 005 (streak) and 008 (practice wrong questions) have no spec yet. Note that the level "Mix" in spec 003 is a mix of easy and hard questions within one topic, not story 004.
