# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository state

`CourseMaterial` is course material, not a buildable codebase. There is no build, lint or test tooling, and no application code. `labs/starter-pack/` is a documentation and skills scaffold for the labs; the course PDFs (`labs.pdf`, `preparations.pdf`, `slides.pdf`) and `learning-goals.html` sit in the root.

## Working rules

- Put all working documents (drafts, notes, generated files, virtual environments) only in `_work/`. Do not create or modify files elsewhere unless explicitly asked.

- `labs/starter-pack/` is the untouched original. Work on the copy in `_work/starter-pack/` (same structure).
- The repo is a git repository (branch `main`, remote `origin` = `https://github.com/gvschijndel/claudeproject_cursus`). Commit and push only when asked.

## Integrations (GitHub)

- Via the `github` MCP server (`.mcp.json`; token in git-ignored `.claude/settings.local.json`), authenticated as `gvschijndel`. Pass `owner: gvschijndel`, `repo: claudeproject_cursus` to the tools.
- Issue tracker (project key / board): `gvschijndel/claudeproject_cursus` (GitHub Issues of the repo; test issue #1 created and verified).
- Wiki (space key / wiki name): `gvschijndel/claudeproject_cursus` (the repo's Wiki tab).
- Wiki URL: `https://github.com/gvschijndel/claudeproject_cursus/wiki`
- The wiki is a separate git repo (`https://github.com/gvschijndel/claudeproject_cursus.wiki.git`, branch `master`). The `github` MCP server has no wiki tools, so edit pages via git. Clone it to `_work/wiki/` (excluded in `.git/info/exclude`).
- Repositories (organization / project): `gvschijndel` (personal account, no organization).

## Structure of `labs/starter-pack/`

- `docs/architecture/` — empty arc42 template (sections 00–12: goals, constraints, context, solution strategy, building blocks, runtime, deployment, cross-cutting concepts, decisions, quality, risks, glossary). The files hold only headings, HTML-comment hints and blank tables; filling them in is part of the labs.
- `.claude/skills/` — Claude Code skills (moved to the repo root `.claude/skills/` so Claude Code loads them; no longer in `labs/starter-pack/`):
  - `story-mapping`: interviews the user (via `AskUserQuestion`, one question at a time) and writes a numbered story map to `docs/product/story-map.md`. It writes no code.
  - `spec`: invoked as `/spec <story numbers or name>` (e.g. `4`, `4-6`, `1,5,6`). It is user-invoked only (`disable-model-invocation: true`) and produces exactly one spec file in `docs/specs/`, based on `spec-template.md` and the stories in `docs/product/story-map.md`.
- `.github/agents/` and `.github/skills/` — Copilot-side counterparts of the same skills (`story-mapping` agent, `spec` skill with template). Keep them in sync with the root `.claude/skills/` versions when changing one.

## Workflow implied by the skills

story map (`docs/product/story-map.md`) → feature spec (`docs/specs/`) → architecture docs (`docs/architecture/`). `docs/product/` and `docs/specs/` do not exist yet; the skills create their outputs there.
