# Plan 002: Run lint, types, tests and a production build on every pull request

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- '.github/workflows/ci.yml'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: LOW
- **Depends on**: none
- **Category**: dx
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

The repo has no GitHub Actions workflows. The only check on a pull request is Workers Builds, and `main` is unprotected. Dependabot groups every dependency into one weekly PR, so a breaking upgrade can reach production without the test suite having run. The checks exist and work locally; nothing runs them automatically.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

- `.github/` holds `dependabot.yml`, `copilot-instructions.md`, `hooks/` and `skills/`. There is no `workflows/` directory.
- `package.json` sets `"packageManager": "pnpm@12.30.1"`, so the pnpm action needs no version input.
- `.nvmrc` contains `v26.15.1`.
- `test/seo.test.mjs` needs a running server and reads its address from `SEO_BASE_URL`.

All commands in the workflow were run on 2026-12-21 in a clean clone on macOS, with no secrets or `.dev.vars`. They passed. They have not been run on Linux.

Repo conventions that apply:

- Ultracite lint is strict. It rejects explicit return types on functions, and most comments. Allowed comments are TSDoc on exports and single-line `WARNING:` comments. Use the code below as written; it passes.
- Never edit generated files: `src/routeTree.gen.ts`, `.content-collections/`, `.cloudflare/`.
- Do not run `tsc` directly. `pnpm typecheck` generates the types it needs.

## Commands you will need

| Purpose | Command | Expected on success |
| --- | --- | --- |
| Install | `pnpm install --frozen-lockfile` | exit 0 |
| Auto-fix | `pnpm fix` | exit 0 |
| Lint | `pnpm check` | exit 0 |
| Typecheck | `pnpm typecheck` | exit 0 |
| Unit tests | `pnpm test` | all pass |
| Build | `pnpm build` | exit 0 |
| SEO tests | `SEO_BASE_URL=http://localhost:4173 pnpm test:seo` (needs a running preview) | all pass |

## Scope

**In scope** (the only files you may change, besides your row in `plans/README.md`):

- `.github/workflows/ci.yml`

**Out of scope**:

- `design-lock.test.ts`. Its snapshots are macOS-only, so it cannot run on `ubuntu-latest`.
- Deployment. Workers Builds already handles it.
- `package.json` scripts and `.github/dependabot.yml`.

## Git workflow

- Branch: `chore/ci`
- Commit message: `chore(ci): verify pull requests with lint, types, tests and build`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Add the workflow

`.github/workflows/ci.yml` (create):

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  verify:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          cache: pnpm
          node-version-file: .nvmrc
      - run: pnpm install --frozen-lockfile
      - run: pnpm typecheck
      - run: pnpm check
      - run: pnpm test
      - run: pnpm build
      - name: SEO tests against the production build
        run: |
          pnpm exec vite preview --port 4173 --strictPort &
          curl --silent --fail --output /dev/null --retry 30 --retry-delay 1 --retry-connrefused http://localhost:4173/robots.txt
          pnpm test:seo
        env:
          SEO_BASE_URL: http://localhost:4173
```

The actions are pinned to commit SHAs on purpose. The build runs before the SEO tests because they check the production build.

**Verify**: `pnpm check` → exit 0

### Step 2: Run the same commands locally

```bash
pnpm typecheck && pnpm check && pnpm test && pnpm build
pnpm exec vite preview --port 4173 --strictPort &
curl --silent --fail --output /dev/null --retry 30 --retry-delay 1 --retry-connrefused http://localhost:4173/robots.txt
SEO_BASE_URL=http://localhost:4173 pnpm test:seo
```

**Verify**: every command exits 0. Stop the preview afterwards.

## Test plan

The workflow is the test. It is proven only when it passes on GitHub, which needs the operator to push the branch.

## Done criteria

All must hold:

- [ ] `.github/workflows/ci.yml` exists and matches step 1
- [ ] Every command in step 2 exits 0
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- A command needs a secret or a Cloudflare login.

## Maintenance notes

- **Operator**: push the branch and confirm the `verify` job passes. Then require it on `main` in the branch protection settings. Without that rule, a failing PR can still be merged.
- Dependabot is configured for `npm` only, so it will not update the pinned actions. Add a `github-actions` entry if you want that.
- If CI fails only on Linux, look for platform-specific packages first.
