#!/usr/bin/env bash
# The version lives in three files; they must agree, and a release tag must match them.
#   scripts/check-version.sh            the three files agree
#   scripts/check-version.sh v0.2.0     ...and equal the tag
set -euo pipefail
cd "$(dirname "$0")/.."
pkg=$(sed -n 's/^  "version": "\(.*\)",$/\1/p' package.json)
conf=$(sed -n 's/^  "version": "\(.*\)",$/\1/p' src-tauri/tauri.conf.json)
cargo=$(sed -n 's/^version = "\(.*\)"$/\1/p' src-tauri/Cargo.toml | head -1)
echo "package.json $pkg, tauri.conf.json $conf, Cargo.toml $cargo"
if [ "$pkg" != "$conf" ] || [ "$pkg" != "$cargo" ] || [ -z "$pkg" ]; then
  echo "::error::The versions differ. Set the same version in all three files."; exit 1
fi
if [ -n "${1:-}" ] && [ "v$pkg" != "$1" ]; then
  echo "::error::Tag $1 doesn't match the app version $pkg."; exit 1
fi
