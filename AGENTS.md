# AGENTS.md

Wayboard is a pnpm workspace monorepo (React 19, Vite, strict TypeScript, CSS Modules, Vitest, Oxlint, Oxfmt).

## Hard Boundaries

- **Package manager:** `pnpm` only, never `npm`.
- **Dependencies:** Never run `pnpm install` or `pnpm add`. If a package is needed, only edit `package.json` and ask the owner to install it.
- **Git:** Never `git commit` or `git push`. The owner reviews, commits, and pushes.
- **Scope:** Keep changes small, isolated, and shippable. Raise open questions or trade-offs before implementing.

## Planning (OpenSpec)

- Before starting, check `openspec/changes/` for an active change covering the work; follow its design and tick off its `tasks.md`.
- Specs live in `openspec/specs/`. Roadmap and milestones live in `openspec/config.yaml`; don't pull in later-milestone tech early.

## Frontend Structure & Colocation (`frontend/src/`)

- Group by feature, never by file type. Never create generic folders like `components/`, `hooks/`, `contexts/`, or `utils/`.
- **Single-consumer colocation:** Any UI component or helper used by only one component (including `App`) lives directly inside that parent component's folder alongside its tests and CSS (e.g. `src/App/ActionToolbar/`, `src/App/CardDialog/findNextCardPosition.ts`).
- **Barrels:** Every feature folder (`src/cards/`, `src/actions/`) and component folder (`src/App/CardDialog/`) has an `index.ts` barrel exporting only its public surface. External consumers import from the feature barrel, not deep internal paths.
- **`src/common/`:** Holds shared UI primitives, has **no barrel**, and must never import from feature folders (enforced by `dependency-cruiser`).
- **Data-layer encapsulation:** Keep stores, histories, and registries hidden behind domain hook barrels (e.g. `src/cards/useCards/index.ts`, `src/actions/useActions/index.ts`) so backing engines can be swapped cleanly.
- **Types:** Put shared feature types in `types.ts`.

## Code & Testing

- **Styling:** Use CSS Modules (`*.module.css`) with CSS custom properties.
- **No test-only code in production:** Never add test-only props, hooks, or public barrel exports just to support tests.
- **Style:** Use `async/await` for async code. Formatting is enforced by Oxfmt (single quotes, 2-space indent, semicolons, LF).

## Verification

Before finishing any change, run all checks and make sure they pass:

- `pnpm fmt:check` (run `pnpm fmt` to format)
- `pnpm lint`
- `pnpm typecheck`
- `pnpm deps:check`
- `cd frontend && pnpm test --run` (run inside `frontend/` so Vitest exits instead of watching)
- `pnpm build`
