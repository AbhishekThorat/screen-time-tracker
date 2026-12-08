# Contributing to Screen Time Tracker

Screen Time Tracker is open source (MIT) and contributions are welcome: bug reports, ideas, docs
and code.

## Good ways to help

- **Use it and report what it gets wrong.** Time that was counted when it shouldn't have been, or
  a day split in the wrong place, is the most useful bug there is. Open an issue with what
  happened, when (lock, sleep, restart, past midnight), what you expected, and your macOS version.
  The laps for that day from Reports help a lot.
- **Export** (CSV) and **settings** (the 6-hour break and 06:00 cutoff are fixed today) are the
  most asked-for features.
- **The website** (`site/`): unclear wording, accessibility, small screens.

For anything bigger than a small fix, please open an issue first so we can agree on the approach
before you spend time on it.

## Working on the code

You need the tools listed under "Build from source" in the README.

```bash
yarn install --frozen-lockfile
yarn tauri dev                         # the app, with live reload
(cd src-tauri && cargo test --locked)  # the day and lap rules
yarn site:serve                        # the website, with the demo, on http://localhost:4173
```

- A development build keeps its history in `~/Library/Application Support/screen-time/dev/`
  and doesn't register itself to start at login, so it never touches the copy you use every day.
- [`.cursor/rules/`](.cursor/rules) explains the design: the day lifecycle, the menu-bar windows,
  and the conventions for the Rust and TypeScript sides. Read `day-lifecycle.mdc` before changing
  anything that decides which day a lap belongs to.
- Your history is the point of the app. A change that could lose, double-count or re-file it
  needs a test that proves it doesn't. Fields added to the saved state need `#[serde(default)]`,
  so older `state.json` files still load.
- The website's demo runs the real frontend from `src/` against `site/demo/backend.ts`. If you add
  or change a command the frontend calls, update the demo backend to match.

## Dependencies

Fewer is better. A new crate or npm package needs a reason in the pull request. After changing
dependencies, run `python3 scripts/third-party-notices.py` to refresh `THIRD_PARTY_NOTICES.md`;
CI checks licences and advisories with `cargo deny` (`src-tauri/deny.toml`).

## Pull requests

- Keep each pull request to one change, with a clear description of what and why.
- `yarn build`, `yarn site` and `cargo test` must pass.
- By contributing, you agree your work is released under the MIT licence of this project.

## Security issues

Please don't open public issues for vulnerabilities. See [SECURITY.md](SECURITY.md).
