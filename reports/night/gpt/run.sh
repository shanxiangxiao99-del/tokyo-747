#!/bin/bash
set -eu
case "${1:-}" in span) script=test.cjs;; probe|tier) script=$1.cjs;; *) exit 2;; esac
dir="$(pwd)/reports/night/gpt/$1"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git show 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d:game/fall.js > "$tmp/original"
cd "$tmp"
mkdir game
cp original game/fall.js
git apply "$dir/$1.patch"
node --check game/fall.js
node "$dir/$script"
