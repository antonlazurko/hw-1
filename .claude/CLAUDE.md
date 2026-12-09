# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Pokédex catalog page: a grid of Pokémon cards (name + official artwork) loaded from PokeAPI. Stack: TypeScript, Vite 8, React 19, Tailwind CSS v4 (via `@tailwindcss/vite`, no `tailwind.config`; `src/index.css` is just `@import "tailwindcss";`). Data is fetched with plain `fetch`, no data-fetching library. UI text is in Ukrainian.

## Commands

- `npm run dev` — dev server (http://localhost:5173)
- `npm run build` — `tsc -b` type-check, then Vite production build
- `npm run lint` — oxlint (config in `.oxlintrc.json`; not ESLint)
- `npm run preview` — serve the production build (at http://localhost:4173/hw-1/)
- `npm run test` — run all unit tests once (Vitest)
- `npm run test:watch` — Vitest in watch mode
- `npm run test:coverage` — tests with v8 coverage; fails if line coverage of `src` (except `main.tsx`) drops below 85%

## Tests

Vitest + jsdom + Testing Library (`@testing-library/react`, `user-event`, `jest-dom`), configured in the `test` block of `vite.config.ts`. Tests live in `src/__tests__/`, mirroring `src` (`api/`, `hooks/`, `components/`, `App.test.tsx`); `setup.ts` resets mocks, stubbed globals, the `<html>` theme, `localStorage` and the URL after each test, and `helpers.ts` holds fixtures. Test files import `describe/it/expect/vi` from `vitest` explicitly (no globals) and are type-checked by `tsc -b`. Private helpers in `pokeapi.ts` are tested through the exported functions with a stubbed `fetch`, not exported for tests. jsdom is pinned to `^29` because later versions require Node ≥ 22.22.2.

Pre-commit hook (husky, installed on `npm install` by the `prepare` script `.husky/install.mjs`, which skips quietly when husky is absent, e.g. `npm ci --omit=dev`, and lets other husky errors fail the install) runs `lint-staged` with `lint-staged.config.js`: staged `src/**/*.{ts,tsx}` files go to `vitest related --run`, so only the tests that import them run; a staged `vite.config.ts`, `package.json`, `package-lock.json` or `src/__tests__/setup.ts` runs the whole suite; commits without `src` code run no tests. A failing test aborts the commit (`git commit --no-verify` skips the hook). lint-staged is pinned to `^16` because 17 requires Node ≥ 22.22.1.

## Architecture

Data flows `src/api/pokeapi.ts` → `src/hooks/usePokemonList.ts` → `src/App.tsx` → components.

- **API layer** (`pokeapi.ts`): one request per page to `/pokemon?limit=&offset=`. The list endpoint returns only `name` + `url`, so the Pokémon ID is parsed from `url` and the image URL is built from the ID (PokeAPI sprites repo, official-artwork). Do not add per-Pokémon detail requests just to get images. `hasMore` comes from the response's `next` field. Network failures and non-OK responses are converted to Ukrainian user-facing `Error` messages; `AbortError` is rethrown untouched.
- **Dev-only error testing**: in dev mode, the `?apiBase=<url>` query param overrides the API root (e.g. `?apiBase=http://localhost:1/api` to trigger the error modal); `?detailsApiBase=<url>` does the same only for the Pokémon details request. Gated by `import.meta.env.DEV`.
- **Hook** (`usePokemonList`): pagination ("Load more", `PAGE_SIZE = 24`) is driven by an effect keyed on `offset` and `requestKey`. Retrying the same offset bumps `requestKey`; loading a new page sets `offset` from `nextOffsetRef`. The effect aborts in-flight requests on cleanup (StrictMode double-run safe). `status`/`error` are set to loading in the event handlers (`loadMore`, `retry`), not synchronously in the effect — oxlint's `react(set-state-in-effect)` rule flags the latter.
- **UI states**: `Loader` (Tailwind-only spinner) is shown full-page on initial load and in place of the "Load more" button for later pages. `ErrorModal` is a custom modal (no `alert`/library dialog) with Retry and Close, Esc and backdrop-click to close. After closing, the page button switches to "Спробувати знову" and retries the failed page.

## Deployment

GitHub Pages: https://antonlazurko.github.io/hw-1/. `.github/workflows/deploy.yml` runs on every push to `master` (and manually via `workflow_dispatch`): `npm ci` → lint → test → build, then uploads `dist` with `actions/upload-pages-artifact` and publishes it with `actions/deploy-pages`. The repo's Settings → Pages → Source must be "GitHub Actions". `vite.config.ts` sets `base: '/hw-1/'` only for `vite build` (`command === 'build'`); the dev server and Vitest stay on `/`. Don't use root-absolute paths to local assets in `src` — use imports or `import.meta.env.BASE_URL`. No deploy script in `package.json`.

## Working notes

`NOTES.md` records each feature as a `## Feature N` section (Prompt, Plan changes, Plan, Code review, After review, Browser check). Keep existing subsections unchanged when adding to it.
