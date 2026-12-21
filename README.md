# Johnie Hjelm

I'm a self-taught developer and Head of Engineering at Omni. I write and speak about engineering leadership, inclusive teams, and AI as assistive technology.

This is my portfolio and personal website, where I share my work, projects, writing, and things I learn along the way.

[Visit johnie.se](https://johnie.se)

## Colophon

I built this site with [TanStack Start](https://tanstack.com/start), React, TypeScript, and Tailwind CSS. It runs on [Cloudflare Workers](https://workers.cloudflare.com), with icons from [Phosphor](https://phosphoricons.com).

## Cloudflare

Run `pnpm run deploy` to deploy to `johnie.se`. Run `pnpm exec cf previews deploy` to deploy a branch preview. Previews do not use production D1, so view counts and Spotify listening history are unavailable there.

Copy `.dev.vars.example` to `.dev.vars` and fill in your local Spotify credentials. Keep production credentials in the Worker's Variables and Secrets settings.
