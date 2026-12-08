# Releasing

Releases are built by `.github/workflows/release.yml` on GitHub, never on a laptop. The website
is published by `.github/workflows/pages.yml`. Both depend on the repository settings below.

## One-time repository setup

Do these once, in the repository's **Settings** on GitHub. The workflows' safety rules are only
as strong as these settings.

**General**

- Features: keep Issues on. Turn on **Private vulnerability reporting** (Security → Advanced
  Security), which SECURITY.md points people to.
- Pull Requests: allow **squash merging** only (one commit per change on `main`), and turn on
  **Automatically delete head branches**.

**Rules → Rulesets → New branch ruleset** (`main`, enforcement Active, no bypass list)

- Restrict deletions; Block force pushes.
- Require a pull request before merging: 1 approval, **Require review from Code Owners**,
  dismiss stale approvals when new commits are pushed. (As the only maintainer you can't approve
  your own pull request; either add yourself to the bypass list for pull requests only, or leave
  the approval count at 0 and rely on Code Owners for outside contributions.)
- Require status checks to pass: `web`, `app`, `deny` (they appear after CI has run once).
- Require linear history.

**Rules → Rulesets → New tag ruleset** (target `v*`, enforcement Active, bypass list: yourself)

- Restrict creations, Restrict updates, Restrict deletions. Only you can create a release tag,
  and a published tag can never be moved to another commit.

**Actions → General**

- Actions permissions: allow actions created by GitHub, and the ones this repository uses:
  `EmbarkStudios/cargo-deny-action@*`.
- Fork pull request workflows: **Require approval for all external contributors**.
- Workflow permissions: **Read repository contents** (the default token is read-only; the
  workflows ask for more only in the jobs that need it). Leave "Allow GitHub Actions to create
  and approve pull requests" off.

**Environments**

- `release`: Required reviewers: yourself (tick "Prevent self-review" off, or you can't approve
  your own release). Deployment branches and tags: **Selected** → add tag rule `v*`.
- `github-pages` (created when Pages is turned on): Deployment branches: **Selected** → `main`.

**Pages**

- Build and deployment → Source: **GitHub Actions**. The site appears at
  https://abhishekthorat.github.io/screen-time-tracker/ after the next push to `main` (or run the
  `pages` workflow by hand). Set it as the repository's website in the About box.

**Security**

- Turn on Dependabot alerts and Dependabot security updates. Version updates come from
  `.github/dependabot.yml`. Secret scanning and push protection are on by default for public
  repositories; keep them on.

## Cutting a release

1. On a branch, set the new version in **all three** files: `package.json`,
   `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml` (`scripts/check-version.sh` checks they
   agree). Run `cargo update -p screen-time-tracker` in `src-tauri/` so Cargo.lock follows.
   If dependencies changed, run `python3 scripts/third-party-notices.py`.
2. Open a pull request, let CI pass, merge it into `main`.
3. Tag the merged commit on `main` and push the tag:

   ```bash
   git switch main && git pull
   git tag -a v0.1.0 -m "Screen Time Tracker v0.1.0"
   git push origin v0.1.0
   ```

4. The `release` workflow waits for your approval (Actions → the run → Review deployments).
   It checks the tag matches the version and is on `main`, runs the tests, builds the universal
   app, and publishes the release with the zip, its `.sha256` and a provenance attestation.
5. Check the release page, then download it once and verify it:

   ```bash
   gh attestation verify Screen-Time-Tracker-mac-universal.zip -R AbhishekThorat/screen-time-tracker
   ```

If something is wrong with a release, delete the release (not the tag), fix it on `main`, and
release the next patch version. Never move or reuse a tag.

## Versions

`0.x` while the app is young. Bump the patch for fixes, the minor for features. A change to the
saved history's format must stay readable by the previous version's data (see CONTRIBUTING.md).
