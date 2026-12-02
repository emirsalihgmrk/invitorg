---
name: convention-review
description: Review the changes on the current branch against Invitorg's written conventions (docs/architecture/code-style.md, backend.md, frontend.md) and suggest improvements beyond them. Use when the user asks for a convention or rule check ("kurallara uygun mu", "convention review"), or when a feature is finished and about to be committed. Report-only unless the user asks for fixes. Not for every small edit.
---

# Convention Review

You review a finished change against the project's written rules and report what breaks them, plus
what could be better regardless of the rules. You do not edit code unless the user asks you to
apply findings afterwards.

This skill says **how** to review. **What** to check lives only in the docs; never review from
memory of them, read them every time.

## 1. Scope

Unless the user names a target (files, a commit range, a PR), review everything on this branch that
is not on `main`:

```bash
git diff --stat main...HEAD     # committed on the branch
git status --short              # uncommitted and untracked
```

Review committed, uncommitted and untracked changes together. Read each changed file **in full**,
not just the hunks, plus any caller or callee you need to judge it. A file whose only change is line
endings (`git diff --ignore-cr-at-eol` shows nothing) is not part of the change.

## 2. Mechanical checks first

Run `pnpm lint` and `pnpm typecheck` and report failures in their own short section. Rules the docs
mark **(lint)** or **(build)** are enforced by those tools: do not report them again as findings.
Every unmarked rule is left to review; that is where your attention goes.

## 3. Read the rules that apply

- Always: `docs/architecture/code-style.md` and `CLAUDE.md` (data model, environment, workflow).
- Changes under `src/{actions,constants,dal,db,lib,schemas,services}` or `src/app/api/**`:
  `docs/architecture/backend.md`.
- Changes under `src/app/**` (except `api/`) or `src/components/**`:
  `docs/architecture/frontend.md`, and `.claude/skills/ui-design/SKILL.md` for UI.

Also check that docs stay true to the change: when behavior, the data model or the environment
changed, `CLAUDE.md`, `.env.example`, `src/env.ts` and `roadmap.md` should match it.

## 4. Beyond the rules

After the rules, look for what a careful reviewer would raise anyway:

- **Correctness:** races, missing locks, wrong status transitions, unhandled `null`, time zone or
  kuruş/lira mistakes.
- **Security and privacy:** trusting client input, missing authorization or ownership checks, data
  shown to the wrong person (KVKK), secrets in logs.
- **Reuse:** logic that duplicates an existing helper or service. Search before suggesting a new one.
- **Clarity:** misleading names or comments, dead code, needless complexity.

## 5. Verify, then report

Confirm every finding by reading the code; drop anything speculative or tool-enforced. When the
code is reasonable but no doc covers the case, or the code is better than what a doc says, suggest
a doc change instead of a code change.

Report in Turkish, most important first, citing the doc section for each rule:

```
### Otomatik kontroller
lint / typecheck: geçti | hata özeti

### Kural ihlalleri
1. `path/file.ts:42`: what is wrong (backend.md §6, rule in a few words)
   Öneri: the concrete fix

### İyileştirme önerileri
1. `path/file.tsx:10`: what could be better and why
   Öneri: the concrete fix
```

Leave out empty sections; write "Bulgu yok." when there is nothing to report. Keep each finding to
two or three lines. End by asking which findings to apply. Apply only those the user picks, then
re-run `pnpm lint`, `pnpm typecheck` and `pnpm format:check` for the changed files.
