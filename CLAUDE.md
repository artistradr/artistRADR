# Project rules

- No source file may be longer than 350 lines. Split it into smaller components or modules.
- Check with `npm run lint:lines`.

## Branch rule (read before any new work)

1. **Before starting a new branch, list the branches that are not in `main` and ask the editor about merging them.** Check with `git fetch --prune && git branch -r --no-merged origin/main`.
2. **Always ask before creating a branch, merging, or deleting a branch.** Say which branch, what is in it, and what merging it affects.
3. Merge the old work first, then start the new branch from the updated `main`.
4. After any merge, update `ARTIST_RADR_STATUS.md` and `ARTIST_RADR_PLAN.md`.
