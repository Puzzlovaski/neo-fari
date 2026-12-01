# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Neo Fari** — a personal fork of [Fari](https://github.com/farirpgs/fari-app) (AGPL-3.0), stripped of the public-product chrome (sponsor widgets, changelog, cookie consent, marketing footer) for private games with friends. Hosted on its own Netlify site + its own Liveblocks project, not upstream's.

- `origin` points at `Puzzlovaski/neo-fari`, not `farirpgs/fari-app` — don't assume PRs/issues go upstream.
- Liveblocks public key is **not** hardcoded; it's read from `VITE_LIVEBLOCKS_PUBLIC_KEY` (`.env` locally, a Netlify env var in production). See `.env.example`.
- `tools/co-dm-mcp/server.mjs` is a separate MCP server (configured in `.mcp.json`, server name `fari-co-dm`) that lets Claude read a live `/play` room's scene and create/update index cards as a scoped "co-DM". It needs its **own** copy of the same `VITE_LIVEBLOCKS_PUBLIC_KEY` passed via `.mcp.json`'s `env` — if the web app's key and the MCP server's key ever point at different Liveblocks projects, `get_scene` will silently return `null` for everything.
- Open cleanup/feature work is tracked as cards in `.work/*.md` (see the `/work` skill) rather than issues — check there before assuming something hasn't been noticed yet.

## Commands

```sh
npm run start          # Dev server on http://localhost:1234
npm run build          # Production build
npm run test           # Vitest watch mode
npm run test:run       # Run tests once
npm run lint           # ESLint on lib/**
npm run tsc            # Type check (no emit)
npm run validate       # tsc + lint + test:run (full CI check)
npm run int:start      # Open Cypress + dev server (interactive e2e)
npm run int            # Build + run Cypress headlessly
```

To run a single test file:

```sh
npx vitest run lib/domains/character/CharacterFactory.test.tsx
```

## Architecture

Fari is a React + TypeScript SPA built with Vite. All source lives in `lib/`.

### Routing

`lib/components/AppRouter/AppRouter.tsx` defines all routes. Routes are lazy-loaded from `lib/routes/`. The multiplayer `/play` and `/play/:id` routes wrap their content in Liveblocks `RoomProvider` for real-time sync.

### State Management

Global state uses React Context + custom hooks. The main contexts are in `lib/contexts/`:

- `CharactersContext` — character CRUD + localStorage persistence
- `ScenesContext` — scene CRUD + localStorage persistence
- `IndexCardCollectionsContext` — card collection CRUD + persistence
- `DiceContext` — dice roller state
- `SettingsContext` — app settings (theme, userId, etc.)
- `MyBinderContext` — controls the global entity manager drawer

All contexts follow the same pattern: the context value is the return value of a `useXxx()` hook exposing `{ state, actions }`.

### Data Persistence

All user data persists to `localStorage`. The `useAppEntity` hook (`lib/hooks/useAppEntity/`) provides generic CRUD + persistence for any entity type. `FariEntity` (`lib/domains/fari-entity/FariEntity.ts`) handles import/export as `.fari.json` files.

### Character System

Characters have a versioned schema (V1–V4). `CharacterFactory` (`lib/domains/character/CharacterFactory.tsx`) handles creation, duplication, and migration. Migrations run automatically on load via `Migrator`. Character templates are JSON files in `lib/domains/character/character-templates/`.

`BlockType` (in `lib/domains/character/types.tsx`) is the enum of available block types: Text, InfoText, Numeric, Skill, DicePool, PointCounter, SlotTracker, Image, Link, Separator.

### Multiplayer (Liveblocks)

The `/play` route uses Liveblocks v3 for real-time sync. Shared state is stored as `LiveObject`s (`scene`, `characters`, `session`, `chat`). Mutations use `useMutation` from `@liveblocks/react`. The public API key is read from `VITE_LIVEBLOCKS_PUBLIC_KEY` in `lib/services/liveblocks/makeLiveBlocksClient.ts` — throws at startup if unset, rather than falling back to a baked-in key.

### Domain Logic

Pure business logic lives in `lib/domains/`. Key domains:

- `character/` — character model, factory, migrations, templates
- `dice/` — dice roll definitions and execution
- `scene/` — scene model and factory
- `fari-entity/` — generic import/export/localStorage utilities

### Testing

Unit tests use Vitest + `@testing-library/react`. Test files sit next to the code they test in `__tests__/` subdirectories. E2e tests use Cypress in `cypress/e2e/`.

The `global-test-setup.ts` sets `process.env.TZ = "UTC"`. Mocks for `env` and `Confetti` live in `lib/constants/__mocks__/` and `lib/domains/confetti/__mocks__/`.

## Import Rules

Enforced by ESLint — violations are errors:

- Use `lodash/myFunction` (not `lodash`)
- Use `@mui/lab/MyComponent` (not `@mui/lab`)

## Internationalization

Translations use i18next. The `useTranslate` hook wraps `useTranslation`. Translation keys are defined in locale files under `lib/services/internationalization/locales/`. Dynamic keys must be explicitly called somewhere (see `useMark()` in `lib/App.tsx`).
