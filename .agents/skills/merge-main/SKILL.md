---
name: merge-main
description: Merge the latest main into the current branch, resolve any conflicts, and push to the branch's upstream (including a contributor's fork for PR branches). Use when the user runs /merge-main.
disable-model-invocation: true
---

# Merge main

Merge `origin/main` into the current branch, resolve conflicts, and push. Running this command is the maintainer's explicit permission to stage, commit the merge, and push, for this branch and this run only.

## Context

- Status: !`git status -sb`
- Upstream: !`git for-each-ref --format="%(refname:short) -> %(upstream:short)" refs/heads --points-at HEAD`
- Remotes: !`git remote -v`

## Steps

1. Stop and tell the user if the current branch is `main`, HEAD is detached, the branch has no upstream, or tracked files have uncommitted changes. Never stash.
2. Fetch `origin main` and the branch's own upstream. If the upstream has commits the local branch lacks, fast-forward to it first (`git merge --ff-only`); if the two have diverged, stop and ask.
3. Run `git merge origin/main`. If it is already up to date, skip to step 6.
4. For each conflict, read both sides and the commits behind them (`git log --merge -p -- <file>`), then keep the intent of both. Never take one side wholesale just to clear the markers. Follow `AGENTS.md`. Regenerate lockfiles with `bun install` instead of merging them by hand. If the two sides want incompatible behavior, ask the user which wins.
5. Format the files you resolved with `bun x prettier --write <files>`, check that no conflict markers remain (`git diff --check`), stage only those files, and commit with git's default merge message. Also check that code from `main` didn't rename or remove something the branch uses, even where git merged cleanly.
6. Push to the upstream's remote and branch by name (`git push <remote> HEAD:<upstream branch>`), since a PR branch's local name often differs from the one on the fork. Never force push. If the push is rejected, report why and stop.
7. Reply briefly: the merge commit, where it was pushed, and how each conflict was resolved, or that there were none.
