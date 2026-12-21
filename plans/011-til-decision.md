# Decision: retire Today I Learned

Input for the owner, written for [plan 011](011-decide-til.md). No code has changed. The chosen option needs its own implementation plan.

## Recommendation

Retire `/til`. Redirect it to `/writing` and do not turn any entry into a post.

- The section has four entries in 27 months. Three are from September to November 2024, and one is from January 2026.
- The entries total about 330 words, code and frontmatter included. The longest is about 115 words, too short for a post.
- Nothing links to the page. The navigation entry was already disabled when commit `e77533c` removed it.
- The page still costs work. It has its own collection, route, sitemap rule, test expectations and two design-lock snapshots.

One fact argues against this. The newest entry was added while the page was hidden, so the owner still had a use for the format. If the owner plans to write entries regularly, choose "Revive" instead.

If the owner cannot decide now, choose "Keep it hidden" as a holding position. It is the smallest change, and it stops the sitemap from advertising a weekly update that does not happen.

## Options compared

|  | Revive | Retire | Keep it hidden |
| --- | --- | --- | --- |
| `/til` | Stays, and gets a link | Permanent redirect to `/writing` | Stays, with `noindex` |
| `/til/<entry>` | Stays 404 | Stays 404 | Stays 404 |
| Sitemap | Stays, with an honest change frequency | Removed | Removed |
| Entries | Kept, and more are needed | Deleted, but kept in git history | Kept |
| Snapshots to approve | 12 with a navigation link, or 2 with a link on `/writing` | The 2 for `/til` are deleted | None |
| Ongoing work | Regular entries | None | The route and collection still need upkeep |

### Revive

Link from `/writing` first. A navigation link promises more than four entries can deliver, and it changes the header on every page.

Leave the entries out of `/feed.xml` at first. A feed item needs a title and a link. The entries have no `title` or `summary` in their frontmatter and no URL of their own. Adding them to a feed needs both fields, plus an anchor for each entry on `/til`. A separate feed has the same requirements and adds a route.

Pages per entry were removed on purpose. This option does not bring them back.

### Retire

A permanent redirect keeps old links working. `/writing` is the closest match, although it does not contain the entries.

The redirect matches only the exact path `/til`, so `/til/undici` still returns 404 and its test stays valid.

### Keep it hidden

The root route sets `index, follow`, so `/til` must override it. `src/routes/wp-admin.tsx` already does this. Do not block the page in `robots.txt`, because crawlers must load the page to see `noindex`.

## Files affected

### Files for "Revive"

- `src/routes/writing/index.tsx`: add the link. For a navigation link, change `lib/site-links.tsx` instead, which also adds it to the command palette.
- `lib/site-index.ts`: change the `/til` frequency from `weekly` to `monthly`.
- `content/til/`: add new entries.
- `design-lock.test.ts-snapshots/`: update the affected snapshots.
- Only if entries join a feed: `content-collections.ts`, the four files in `content/til/`, `src/routes/til.tsx`, `lib/site-index.ts` and `test/site-index.test.ts`. A separate feed also needs a new route in `src/routes/`.

### Files for "Retire"

- `lib/redirects.ts`: add `/til` to `/writing`.
- `src/routes/til.tsx`: delete. The build then regenerates `src/routeTree.gen.ts`.
- `content/til/dependabot.mdx`, `content/til/disable-claude-code-attribution.mdx`, `content/til/fmt.mdx` and `content/til/undici.mdx`: delete.
- `content-collections.ts`: remove `TILS_DIRECTORY`, the `TodayILearned` collection and its entry in `defineConfig`.
- `lib/mdx-modules.ts`: remove the `/content/til/*.mdx` glob.
- `lib/site-index.ts`: remove the `/til` rule. The type check fails if it stays after the route is gone.
- `test/seo.test.mjs`: remove `/til` from the expected sitemap paths. Keep the `/til/undici` test.
- `test/site-index.test.ts`: remove `til` from the page fixtures and the expected URLs.
- `design-lock.test.ts`: remove `/til`, and delete its two snapshots in `design-lock.test.ts-snapshots/`.
- `AGENTS.md`: remove `content/til/` from the structure list.

`PERF.md` also mentions `/til`. It is a historical log, so leave it.

### Files for "Keep it hidden"

- `lib/site-index.ts`: set `/til` to `NOT_INDEXABLE`.
- `src/routes/til.tsx`: add a `noindex` robots tag.
- `test/seo.test.mjs` and `test/site-index.test.ts`: stop expecting `/til` in the sitemap.

## Questions for the owner

1. Why was TIL hidden? The commit history does not say.
2. Do you plan to write more entries? How many each month?
3. Does `/til` get visits from search or old links? The repo has no traffic data. If the answer is yes, check which entry people look for before you retire the page.
4. Is `/writing` the right target for the redirect?
