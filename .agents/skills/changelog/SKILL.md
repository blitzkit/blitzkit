---
name: changelog
description: Write a BlitzKit release changelog (docs/changelogs/X.Y.Z.md) by diffing main against production, in the style of 1.32.0. Use when the user asks for a changelog or runs /changelog <version>. Only writes the file; never stages, commits, or pushes.
disable-model-invocation: true
allowed-tools: Bash(git diff:*), Bash(git log:*), Bash(git show:*), Bash(ls:*), Bash(bun x prettier:*)
---

# Changelog

Write `docs/changelogs/<version>.md` for the version in the arguments. Do not stage, commit, or push.

## Benchmark

`docs/changelogs/1.32.0.md` is the human-written benchmark. Read it first, every time, and match its style. Do not copy its mistakes (it repeats some entries across sections).

- `# BlitzKit X.Y.Z` title.
- Thank-you line right under it, linking contributors by GitHub login: `Thank you to [HitJack](https://github.com/Hitjack007) for your contributions this update.` Only for people who contributed this release. Leave the line out if there were none.
- `## Features`, `## Fixes`, then `## Technical Features` and `## Technical Fixes` when needed. Each has `###` topic groups (Tankopedia & Armor, Tank Search & Filters, Visuals & UI, ...) when there are enough entries; small releases may use a flat list, like 1.33.x.
- One bullet per user-visible change, plain past-tense sentences without trailing periods. Name what the user sees ("The reload visualizer now displays just 1 decimal place"), not the code.
- Fixes read "X no longer does Y" or "Fixed ...", with the symptom, not the cause.
- Sub-bullets only to explain a non-obvious consequence.
- Credit with ` [Name]` at the end of a bullet, only for outside contributors.
- Never invent changes. Skip purely internal work (refactors, renames, migrations) unless it changes what users or developers of the repo see.

## Finding the changes

- Previous versions: `ls docs/changelogs`. Skip a version that already exists in both branches.
- Commits: `git log --format='%h %an <%ae> %s' production..main`
- Diff: `git diff --stat production main` and targeted `git diff production main -- <path>`.
- Terse commit messages ("checkpoint") need the diff read to know what changed. Say so in the final report if something is a guess.

## Contributors

- Credit outside contributors from commit authors and merged PRs. The maintainer (tresabhi) is never credited.
- Map authors to GitHub logins via the noreply email (`71472221+aeson000@users.noreply.github.com` is `aeson000`), and to PR branches (`pr/<login>/<number>`).
- Do not carry over contributors from older changelogs: only people with commits or merged PRs in `production..main` count. If someone expected is missing, say so in the report.

## Finish

Run `bun x prettier --write docs/changelogs/<version>.md`. Report the file path, who was credited, and which entries are guesses.
