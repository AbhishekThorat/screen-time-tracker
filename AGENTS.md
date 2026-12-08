# Screen Time Tracker: agent guide

A macOS menu-bar app (Tauri 2, Rust + vanilla TypeScript) that times active screen time and
keeps history locally. The design notes are in `.cursor/rules/`: read `project-overview.mdc`
first, then the one for the area you're changing (`day-lifecycle.mdc`, `menu-bar-ui.mdc`,
`backend-rust.mdc`, `frontend-ts.mdc`). Releases: `docs/RELEASING.md`.

## Commands

```bash
yarn install --frozen-lockfile
yarn tauri dev                          # dev build: own history in dev/, no login item
(cd src-tauri && cargo test --locked)   # the day and lap rules
yarn site:serve                         # website + demo on http://localhost:4173
```

Yarn 1 swallows `--`: run `./node_modules/.bin/tauri build ... -- --locked` directly.

## Rules

- Keep `identifier: "screen-time"` and `productName: "screen-time-tracker"`. Changing them moves
  the history folder and the LaunchAgent name, and can leave two instances writing one
  `state.json`.
- `yarn tauri dev` is safe to run. Never run a release build on a real machine without isolating
  `$HOME`: it registers a login item and writes the real history.
- The website demo runs the real `src/` against `site/demo/backend.ts` (with
  `@tauri-apps/api/core` aliased to `site/demo/tauri-core.ts`). Every new Tauri command must be
  mirrored there.
- Keep the Rust and TypeScript data types in sync (see `project-overview.mdc`).
