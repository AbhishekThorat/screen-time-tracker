<p align="center"><img src="brand/icon.png" width="112" alt=""></p>

# Screen Time Tracker

A small macOS menu-bar app that times the hours you actually spend at your Mac. It starts when
you log in, pauses when you lock the screen, never counts sleep, and keeps every day you've
tracked on your own disk.

**[Website and live demo](https://abhishekthorat.github.io/screen-time-tracker/)** ·
**[Download](https://github.com/AbhishekThorat/screen-time-tracker/releases/latest/download/Screen-Time-Tracker-mac-universal.zip)**
· MIT licensed

The demo on the website is the app's real interface running in your browser on made-up data,
so you can try the popover, the full window and the reports before installing anything.

## What it does

- **Lives in the menu bar.** No Dock icon. Click the icon for a popover with the current lap,
  today's total, Pause/Resume and New Lap; expand it to the full window for laps and reports.
- **Times laps, not just days.** Each stretch at the screen is a lap. Locking the screen ends the
  lap and unlocking starts the next one, unless you paused it yourself.
- **Never counts sleep.** The lap closes the moment the Mac sleeps, so a closed lid adds nothing.
- **Puts late nights on the right day.** A day doesn't end at midnight. It ends once the date
  has changed and you've been away six hours, or at 06:00 if you never stopped. If it guessed
  wrong, **Merge into previous day** folds a day back into the one before.
- **Survives restarts.** It starts at login and continues the same day after a restart or a power
  cut, leaving out the time the Mac was off. If it ever crashes, macOS starts it again.
- **Reports.** Week, month and year: totals, daily average, longest day, streak, average by
  weekday, active time by hour, a calendar of the year, and **Focus**: how much of your time is in
  laps of 25 minutes or more, and when. Click any day for its laps.
- **Light.** With no window open, no web view runs: just the menu-bar icon and a background thread
  that checks the screen once a second.

## Private by design

No account, no server, no analytics, no network requests. Your history is one file, with a
backup next to it:

```
~/Library/Application Support/screen-time/state.json
```

It doesn't look at what's on the screen, what you type, or which apps you use; it only notices
whether the screen is locked and whether the Mac is asleep. See [SECURITY.md](SECURITY.md).

## Install

Requires macOS 11 or later (Intel or Apple Silicon). Either download the app or build it from
source; building it yourself takes a few minutes and avoids the unsigned-app warning.

### Download

1. [Download the latest release](https://github.com/AbhishekThorat/screen-time-tracker/releases/latest/download/Screen-Time-Tracker-mac-universal.zip),
   unzip it and move `screen-time-tracker.app` to `/Applications`.
2. The app isn't code-signed yet, so macOS blocks the first launch. Open **System Settings →
   Privacy & Security** and click **Open Anyway** (on macOS 14 and earlier you can instead
   right-click the app → **Open** → **Open**), or run:

   ```bash
   xattr -dr com.apple.quarantine /Applications/screen-time-tracker.app
   ```

3. Open it once. The icon appears in the menu bar, and from then on it starts at login. Allow
   notifications if you'd like to be told when a day has been closed for you.

**Checking a download (optional).** Every release is built by this repository's
[release workflow](.github/workflows/release.yml) from a commit on `main`, never on someone's
laptop. To confirm your copy is that build, compare its checksum with the release's `.sha256`
file, and check its signed build provenance with the [GitHub CLI](https://cli.github.com):

```bash
shasum -a 256 Screen-Time-Tracker-mac-universal.zip
gh attestation verify Screen-Time-Tracker-mac-universal.zip -R AbhishekThorat/screen-time-tracker
```

The second command shows the repository, workflow and commit the zip was built from, and fails
if the file was changed after the build.

### Build from source

You need the Xcode Command Line Tools (`xcode-select --install`), Rust from
[rustup.rs](https://rustup.rs), Node 18 or later and Yarn 1 (`npm install -g yarn`).

```bash
git clone https://github.com/AbhishekThorat/screen-time-tracker
cd screen-time-tracker
yarn install --frozen-lockfile
yarn tauri build
```

The app is in `src-tauri/target/release/bundle/macos/`. Move it to `/Applications` and open it.

### Uninstall

Choose **Quit** in the popover, delete the app, and delete its login item,
`~/Library/LaunchAgents/screen-time-tracker.plist`. Your history stays in
`~/Library/Application Support/screen-time/` until you delete that folder too.

## Development

```bash
yarn install --frozen-lockfile
yarn tauri dev                         # the app, with live reload
(cd src-tauri && cargo test --locked)  # the day and lap rules
yarn site:serve                        # the website and its demo, on http://localhost:4173
```

A development build keeps its own history (in a `dev/` subfolder) and doesn't touch your login
item, so it can run next to the copy you use.

| Path | What |
|---|---|
| `src-tauri/src/lib.rs` | The backend: lock and sleep detection, laps, days, saving |
| `src/` | The popover (`popover.ts`), the full window (`main.ts`) and Reports (`reports.ts`) |
| `site/` | The website; `site/demo/` runs `src/` against a simulated backend |
| `.cursor/rules/` | Design notes: the day lifecycle, the menu-bar windows, code conventions |
| `scripts/` | Release helpers, icon drawing, third-party notices |
| `docs/RELEASING.md` | How releases are cut, and the repository settings they rely on |

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md); please
report security issues privately as described in [SECURITY.md](SECURITY.md).

## Credits

Built with [Tauri](https://tauri.app), Rust and plain TypeScript. The open-source components
shipped in the app are listed, with their licences, in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

This project was designed and built with [**Cursor**](https://cursor.com), the AI-first code
editor. Project conventions for the AI assistant live in [`.cursor/rules/`](.cursor/rules).

"Screen Time" in macOS is Apple's own feature; this project is not affiliated with Apple.

## License

[MIT](LICENSE) © 2026 Abhishek Thorat
