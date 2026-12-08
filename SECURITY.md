# Security

## Reporting a problem

Please report security issues privately through GitHub: **Security → Report a vulnerability**
on this repository. Don't open a public issue for them. You'll get a reply within a week.

## What Screen Time Tracker does and doesn't do

- The app makes no network requests and opens no ports. It has no account, no server and no
  telemetry. Its only file is your history, `~/Library/Application Support/screen-time/state.json`,
  with a backup next to it.
- It installs one login item, `~/Library/LaunchAgents/screen-time-tracker.plist`, so it starts at
  login and is restarted if it crashes. Quitting from the popover stops it for good.
- To notice a locked screen it asks macOS which app is in front and runs `/usr/bin/pgrep -x
  ScreenSaverEngine`; to notice sleep it listens for the system's sleep notification and reads
  the boot time with `/usr/sbin/sysctl`. Programs are run by absolute path with fixed arguments,
  never through a shell. It doesn't read the screen, keystrokes, window titles or app usage.
- The windows' pages can only call the app's own commands (Tauri IPC), under a strict content
  security policy: no inline scripts, nothing loaded from the internet, and no file system,
  shell or network access granted to the pages (`src-tauri/capabilities/default.json`).
- Builds use locked dependency versions, and no npm install scripts run in CI or releases. CI
  checks Rust dependencies against the RustSec advisory database and an allow-list of licences
  and sources (`src-tauri/deny.toml`); Dependabot proposes updates as pull requests.
- Releases are built only by this repository's release workflow, from a tagged commit that is
  already on `main`, after the maintainer approves the run. Each zip has a signed build-provenance
  attestation: `gh attestation verify Screen-Time-Tracker-mac-universal.zip -R AbhishekThorat/screen-time-tracker`
  shows the workflow and commit it came from, and fails if the file was changed.
- Release builds are not yet code-signed or notarized by Apple. Check the attestation or the
  `.sha256` file published with each release, or build from source (see the README).

## The website

The site (`site/`, published by `.github/workflows/pages.yml`) runs the app's real interface
against a simulated backend, entirely in your browser tab. It stores nothing, sends nothing, and
loads nothing from other sites: every page has a content security policy that allows only the
site's own files.

## Forks and pull requests

- A fork is its own copy; nothing done in a fork changes this repository, its releases or its site.
- Pull requests from forks run CI with a read-only token and no access to secrets. No workflow
  uses `pull_request_target`, and the release and Pages workflows only run in this repository.
- Every change to `main` is reviewed by the maintainer (`.github/CODEOWNERS`), and release tags
  can only be created by the maintainer.
