# O₂ — All about the air

Field calculator for gas combustion air (IFGC 304 / IRC G2407), North Carolina makeup air (2018 NCRC M1503.4 default + Model IRC 2024 toggle), and duct & ventilation sizing (field velocity, grille face velocity, whole-house ventilation, and local exhaust minimums).

Built for **Essential Gas Services** (Burgaw, NC) — https://essentialgasservices.com/ · (910) 300-6208.

## Stack
- React 19, Vite, Tailwind CSS 4, TypeScript
- Static PWA with build-time precaching service worker (`pwa/sw-plugin.ts`)
- Cloudflare Workers static assets (`wrangler.jsonc`, worker name `o2`)

## Scripts
```bash
npm test       # unit tests
npm run typecheck
npm run lint
npm run build  # tsc + vite build + dist/sw.js
```
