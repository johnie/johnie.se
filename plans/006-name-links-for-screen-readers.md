# Plan 006: Give the logo, work and project links correct accessible names

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- 'src/routes/__root.tsx' 'components/work.tsx' 'components/projects.tsx'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: S (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

The logo link on every page has no accessible name, so a screen reader announces an unnamed link. The work and project links on the home page have labels that leave out visible text, such as the years. That confuses speech-control users, who say what they see. Lighthouse scored accessibility 96 on the live home page because of these two problems. With this change the local production build scored 100.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

- `src/routes/__root.tsx:60-62` wraps an `aria-hidden` SVG in a link with no label:

```tsx
<Link rel="home" to="/">
  <Logo />
</Link>
```

- `components/work.tsx:62` sets ``aria-label={`${work.company}: ${work.role}`}``, which hides the years. Its logo has ``alt={`${work.company} logo`}``.
- `components/projects.tsx:14` sets ``aria-label={`${project.name}: ${project.description}`}``, which hides the project type.

The visible text already names the work and project links, so the labels can go. The logos sit next to that name and are decorative, so they get an empty `alt`.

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
| Design lock | `URL=http://localhost:4173 pnpm exec playwright test design-lock.test.ts` (macOS only, needs a running preview) | 12 passed |

## Scope

**In scope** (the only files you may change, besides your row in `plans/README.md`):

- `src/routes/__root.tsx`
- `components/work.tsx`
- `components/projects.tsx`

**Out of scope**:

- Visual changes of any kind.
- `components/logo.tsx`. The SVG should stay hidden from screen readers.

## Git workflow

- Branch: `fix/link-names`
- Commit message: `fix(a11y): name the logo link and use visible text for the others`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Name the logo link

In `src/routes/__root.tsx`, change the opening tag. `SITE_NAME` is already imported.

```tsx
                  <Link aria-label={`${SITE_NAME}, home`} rel="home" to="/">
```

**Verify**: `pnpm typecheck` → exit 0

### Step 2: Use the visible text for work links

```diff
--- a/components/work.tsx
+++ b/components/work.tsx
@@ -12,7 +12,7 @@ export const WorkExperience = () => (
           <div className="bg-muted mt-0.5 h-9 w-9 shrink-0 overflow-hidden rounded-full">
             <div className="text-muted-foreground flex h-full items-center justify-center text-sm font-semibold">
               <img
-                alt={`${work.company} logo`}
+                alt=""
                 className="h-9 w-9"
                 decoding="async"
                 height="36"
@@ -59,7 +59,6 @@ export const WorkExperience = () => (

       return (
         <a
-          aria-label={`${work.company}: ${work.role}`}
           className={className}
           href={work.url}
           key={work._meta.path}
```

### Step 3: Use the visible text for project links

This also moves the link content into a `content` constant, as `components/work.tsx` does. Without that, the lint rule `control-has-associated-label` does not see the text and fails.

```diff
--- a/components/projects.tsx
+++ b/components/projects.tsx
@@ -8,45 +8,52 @@ const activeProjects = allProjects

 export const Projects = () => (
   <div>
-    {activeProjects.map((project, index, { length }) => (
-      <a
-        className="group hover:bg-surface active:bg-muted -mx-4 flex gap-x-4 rounded-xl border-none px-4 pt-4 transition-colors active:duration-0"
-        aria-label={`${project.name}: ${project.description}`}
-        href={project.url}
-        key={project._meta.path}
-        rel="noopener noreferrer"
-        target="_blank"
-      >
-        <div className="rounded-logo bg-muted mt-0.5 h-9 w-9 shrink-0 overflow-hidden border">
-          <div className="text-muted-foreground flex h-full items-center justify-center text-sm font-semibold">
-            <img
-              alt={`${project.name} logo`}
-              className="h-auto w-auto"
-              decoding="async"
-              height={36}
-              loading="lazy"
-              src={project.image}
-              width={36}
-            />
+    {activeProjects.map((project, index, { length }) => {
+      const content = (
+        <>
+          <div className="rounded-logo bg-muted mt-0.5 h-9 w-9 shrink-0 overflow-hidden border">
+            <div className="text-muted-foreground flex h-full items-center justify-center text-sm font-semibold">
+              <img
+                alt=""
+                className="h-auto w-auto"
+                decoding="async"
+                height={36}
+                loading="lazy"
+                src={project.image}
+                width={36}
+              />
+            </div>
           </div>
-        </div>
-        <div
-          className={cn(
-            "text-body flex flex-auto flex-col pb-4 text-sm group-hover:border-transparent",
-            {
-              "border-divider border-b": index + 1 !== length,
-            }
-          )}
-        >
-          <div>{project.name}</div>
-          <div className="text-muted-foreground flex items-center justify-between gap-x-2">
-            <div>{project.description}</div>
-            <div className="bg-muted text-body rounded-full border border-black px-2 text-xs">
-              {project.projectType}
+          <div
+            className={cn(
+              "text-body flex flex-auto flex-col pb-4 text-sm group-hover:border-transparent",
+              {
+                "border-divider border-b": index + 1 !== length,
+              }
+            )}
+          >
+            <div>{project.name}</div>
+            <div className="text-muted-foreground flex items-center justify-between gap-x-2">
+              <div>{project.description}</div>
+              <div className="bg-muted text-body rounded-full border border-black px-2 text-xs">
+                {project.projectType}
+              </div>
             </div>
           </div>
-        </div>
-      </a>
-    ))}
+        </>
+      );
+
+      return (
+        <a
+          className="group hover:bg-surface active:bg-muted -mx-4 flex gap-x-4 rounded-xl border-none px-4 pt-4 transition-colors active:duration-0"
+          href={project.url}
+          key={project._meta.path}
+          rel="noopener noreferrer"
+          target="_blank"
+        >
+          {content}
+        </a>
+      );
+    })}
   </div>
 );
```

**Verify**: `pnpm check` → exit 0

### Step 4: Check accessibility and appearance

Start the production build in the background, and stop it when the step is done:

```bash
pnpm build
pnpm exec vite preview --port 4173 --strictPort &
curl --silent --fail --output /dev/null --retry 30 --retry-delay 1 --retry-connrefused http://localhost:4173/robots.txt
```

The preview logs `no such table: VIEWS` because its local D1 is empty. That is expected.

```bash
npx -y lighthouse@latest http://localhost:4173/ --only-categories=accessibility --quiet --chrome-flags="--headless=new" --output=json --output-path=/tmp/a11y.json
jq '.categories.accessibility.score' /tmp/a11y.json
```

**Verify**: prints `1`

On macOS, also run the design lock.

**Verify**: `URL=http://localhost:4173 pnpm exec playwright test design-lock.test.ts` → 12 passed. Stop the preview.

## Test plan

Lighthouse and the design lock are the checks. The existing SEO suite still covers logo dimensions and lazy loading.

## Done criteria

All must hold:

- [ ] The Lighthouse accessibility score is `1`
- [ ] The design lock passes on macOS, or you report that it was not run
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- The design lock shows any difference. Do not update the snapshots.

## Maintenance notes

- New links that contain only an icon need an `aria-label`. Links with visible text usually should not have one.
