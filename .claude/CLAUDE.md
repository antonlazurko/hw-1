# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Pokédex catalog page: a grid of Pokémon cards (name + official artwork) loaded from PokeAPI. Stack: TypeScript, Vite 8, React 19, Tailwind CSS v4 (via `@tailwindcss/vite`, no `tailwind.config`; `src/index.css` is just `@import "tailwindcss";`). Data is fetched with plain `fetch`, no data-fetching library. UI text is in Ukrainian.

## Commands

- `npm run dev` — dev server (http://localhost:5173)
- `npm run build` — `tsc -b` type-check, then Vite production build
- `npm run lint` — oxlint (config in `.oxlintrc.json`; not ESLint)
- `npm run preview` — serve the production build

There is no test runner or test suite.

## Architecture

Data flows `src/api/pokeapi.ts` → `src/hooks/usePokemonList.ts` → `src/App.tsx` → components.

- **API layer** (`pokeapi.ts`): one request per page to `/pokemon?limit=&offset=`. The list endpoint returns only `name` + `url`, so the Pokémon ID is parsed from `url` and the image URL is built from the ID (PokeAPI sprites repo, official-artwork). Do not add per-Pokémon detail requests just to get images. `hasMore` comes from the response's `next` field. Network failures and non-OK responses are converted to Ukrainian user-facing `Error` messages; `AbortError` is rethrown untouched.
- **Dev-only error testing**: in dev mode, the `?apiBase=<url>` query param overrides the API root (e.g. `?apiBase=http://localhost:1/api` to trigger the error modal); `?detailsApiBase=<url>` does the same only for the Pokémon details request. Gated by `import.meta.env.DEV`.
- **Hook** (`usePokemonList`): pagination ("Load more", `PAGE_SIZE = 24`) is driven by an effect keyed on `offset` and `requestKey`. Retrying the same offset bumps `requestKey`; loading a new page sets `offset` from `nextOffsetRef`. The effect aborts in-flight requests on cleanup (StrictMode double-run safe). `status`/`error` are set to loading in the event handlers (`loadMore`, `retry`), not synchronously in the effect — oxlint's `react(set-state-in-effect)` rule flags the latter.
- **UI states**: `Loader` (Tailwind-only spinner) is shown full-page on initial load and in place of the "Load more" button for later pages. `ErrorModal` is a custom modal (no `alert`/library dialog) with Retry and Close, Esc and backdrop-click to close. After closing, the page button switches to "Спробувати знову" and retries the failed page.

## Working notes

`NOTES.md` records each feature as a `## Feature N` section (Prompt, Plan changes, Plan, Code review, After review, Browser check). Keep existing subsections unchanged when adding to it.
