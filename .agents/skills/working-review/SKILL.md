---
name: working-review
description: Walk the maintainer through every unstaged change one file at a time, staging each one they approve, then commit and push. Use when the user runs /working-review.
disable-model-invocation: true
---

# Working review

Review the working tree with the maintainer file by file, the way they would at a terminal: read a diff, comment or approve, stage. Running this command is the maintainer's explicit permission to stage approved files and, once they say `push`, to commit and push, for this run only.

## Context

- Branch: !`git status -sb | head -1`
- Status: !`git status --porcelain`

## Order

Re-run `git status --porcelain` before every step and build the queue from it, so files the maintainer stages elsewhere drop out:

1. Modified files (unstaged ` M`, or `MM` with unstaged changes left), sorted by path.
2. New files (`??`), sorted by path. Expand untracked folders into their files (`git status --porcelain -uall`).

Deletions are already staged by repo rule; list them once at the start and don't review them.

The maintainer doesn't review the changes below. At the start, stage them, name them in one line, and leave them out of the queue:

- Package dependencies: lockfiles (`bun.lock`) and any `package.json` whose diff only touches dependency lists. A `package.json` that changes anything else (scripts, version, ...) is reviewed like any other file.
- Agent files: everything under `.claude/` and `.agents/`, and `AGENTS.md`.
- Barrel files: an `index.ts` holding nothing but `export ... from` lines.

## Each file

1. Say where you are (`3/12 · modified · path`).
2. Show the change in a `diff` code block: `git diff -- <path>` for a modified file, the whole file for a new one. Past ~150 lines, show it in chunks and wait for `next` between them. For generated or bulky files (translations, data dumps), give the line counts first and ask whether to show it.
3. Wait for the reply:
   - `ok`, `👍`, `stage` or similar: `git add -- <path>`, then go to the next file.
   - `skip`: leave it unstaged and go on.
   - `back`: show the previous file again.
   - Anything else is a comment: answer or make the change, then show the file's new unstaged diff and wait again. Never stage a file the maintainer hasn't seen in its final form. If a change touches a file already staged, put that file back in the queue and show its unstaged diff.
4. Apart from those unreviewed changes, stage only the file just approved. Never `git add -A`, `.`, or a folder.

## Finish

When the queue is empty, show `git diff --cached --stat`, list skipped files, and suggest a commit message in the repo's style (one line, lowercase, no period, no body; see recent `git log --format=%s`). On `push`, commit with that message (or the maintainer's) and push the current branch to its upstream. Report the commit hash. Don't push on anything but an explicit `push`.
