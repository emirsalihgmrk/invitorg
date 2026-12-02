---
name: ship
description: Commit the current branch's work, push it, fast-forward it into main and delete the branch locally and on origin. Use when the user asks to commit ("commitle", "commit at", "ship"). If they ask only to push or not to merge ("sadece pushla", "birleştirme", `/ship push`), stop after pushing the branch.
---

# Ship

Finishes a piece of work the way the user always asks for it. Two modes:

| Mode               | Trigger                                                    | Steps |
| ------------------ | ---------------------------------------------------------- | ----- |
| **full** (default) | "commitle", "commit at", `/ship`                           | 1–6   |
| **push**           | "sadece pushla", "birleştirme", "merge etme", `/ship push` | 1–4   |

When the request is ambiguous about merging, use **full**: that is what the user asks for by
default. Stop and report at the first step that fails; never work around a failure.

## 1. Preconditions

- The current branch is not `main`. If it is, stop and ask; work is never committed to `main`
  directly (CLAUDE.md → Workflow).
- There is something to ship: uncommitted changes, or commits ahead of `origin/main`.

## 2. Check

Run `pnpm lint`, `pnpm typecheck` and `pnpm build`, and `pnpm exec prettier --check` on the changed
files. (A full `pnpm format:check` on Windows also flags untouched files whose working copy has CRLF
line endings; CI checks out LF and is not affected.)

When a new environment variable was added to `src/env.ts`, make sure `.github/workflows/ci.yml`
gives it a dummy value too, or CI's build fails.

## 3. Commit

1. Review `git status` and `git diff`. Revert files whose only change is line endings
   (`git diff --ignore-cr-at-eol` shows nothing for them). Never commit `.env*` files other than
   `.env.example`, scratch scripts or build output.
2. Stage the reviewed files by name, not with `git add -A`.
3. Write the message in Turkish, in the style of `git log`: a short title without a trailing period,
   a blank line, then `- ` bullets that say what changed and why, wrapped near 80 characters.
   Split unrelated work into separate commits.
4. No `Co-Authored-By` trailer or any Claude attribution: the user is the sole author.
5. Never skip hooks (`--no-verify`). If a hook fails, fix the cause and create a new commit.

## 4. Push

```bash
git push -u origin <branch>
```

**push mode ends here.** Report the commit(s) and the pushed branch.

## 5. Merge into main (full mode)

The history is linear, so merges are fast-forward only:

```bash
git switch main
git pull --ff-only
git merge --ff-only <branch>
git push origin main
```

If the fast-forward is not possible (`main` moved on), stop and ask whether to rebase the branch.
Never force-push and never create a merge commit on your own.

## 6. Delete the branch (full mode)

```bash
git branch -d <branch>            # -d, not -D: refuses if anything is unmerged
git push origin --delete <branch>
```

Report: the commit hash(es), that `main` is pushed (which starts the production deploy on Vercel),
and that the branch is gone locally and on origin.
