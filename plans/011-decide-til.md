# Plan 011: Decide whether to revive or retire Today I Learned

> **Executor instructions**: This is a design task. Do not change source code. Your only output is `plans/011-til-decision.md`. If a STOP condition occurs, stop and report. When done, update this plan's row in `plans/README.md`.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- content/til src/routes/til.tsx lib/site-links.tsx lib/site-index.ts` If any of these changed, update the facts below before you compare the options.

## Status

- **Priority**: P3
- **Effort**: S for this decision. The implementation needs its own plan
- **Risk**: LOW
- **Depends on**: none
- **Category**: direction
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

`/til` is live and listed in the sitemap, but nothing on the site links to it. Search engines are told that it changes weekly, while its newest entry is from January 2026. The page should either be easy to find or be retired.

## Current state

- `content/til/` has four entries, dated 2024-09-24, 2024-10-02, 2024-11-11 and 2026-01-19.
- `src/routes/til.tsx` shows all entries on one page, with no page per entry.
- The page was hidden on purpose. The navigation list had a TIL entry with `enabled: false` until commit `e77533c` removed it. The reason is not recorded.
- `lib/site-index.ts:31` lists it: `"/til": { changeFrequency: "weekly", priority: 0.6 }`.
- `lib/site-index.ts:66` builds `/feed.xml` from posts only.
- `test/seo.test.mjs` expects `/til` in the sitemap, and expects `/til/undici` to return 404. Pages per entry were removed on purpose, so do not propose them without saying so.
- `design-lock.test.ts` includes `/til` in its screenshots.
- `lib/redirects.ts` holds permanent redirects. The repo rule requires one when a published URL is removed.

## Scope

**In scope**: `plans/011-til-decision.md` (create) and your row in `plans/README.md`.

**Out of scope**: all source code, tests and content.

## Steps

### Step 1: Confirm the facts

```bash
grep -rn "publishedAt" content/til
git grep -nE "['\"]/til" -- src components lib test design-lock.test.ts ':!src/routeTree.gen.ts'
```

**Verify**: the four dates match. The second command shows no link to `/til` in `components/` or `lib/site-links.tsx`.

### Step 2: Compare three options

For each option, list every file that would change, what happens to the existing URL, and the ongoing work for the owner.

1. **Revive**: link to `/til` from the navigation or `/writing`, and decide whether entries join `/feed.xml` or get their own feed.
2. **Retire**: redirect `/til`, decide whether any entry should become a post, and remove the route, the collection and its tests.
3. **Keep it hidden**: leave the page up, but remove it from the sitemap and mark it `noindex`.

### Step 3: Recommend one

Write `plans/011-til-decision.md` with these headings: `Recommendation`, `Options compared`, `Files affected`, `Questions for the owner`.

Starting position: revive only if the owner expects to publish regularly. Four entries in 27 months suggest retiring it. Argue against this if the evidence supports it.

**Verify**: `grep -c "^## " plans/011-til-decision.md` → `4`

## Test plan

None. No code changes.

## Done criteria

- [ ] `plans/011-til-decision.md` exists, with the four headings
- [ ] Every option names the files it affects
- [ ] `git status --short` shows changes only under `plans/`
- [ ] `pnpm check` exits 0

## STOP conditions

- `/til` is linked from the site again, or has new entries. The owner may already have decided.
- The decision seems to need traffic data. List it as a question; do not guess.

## Maintenance notes

- Questions for the owner: why was TIL hidden, and do you plan to write more entries?
- The chosen option needs its own implementation plan. Changing `/til` also changes its design-lock snapshots, which need the owner's approval.
