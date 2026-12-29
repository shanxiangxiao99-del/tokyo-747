#!/bin/bash
# release.sh OLD NEW "message": new version numbers, GitHub main without the test copy, a page without ?v= for the artifact
set -e; cd /home/claude/base; O=$1; N=$2
sed -i "s/${O//./\\.}/$N/g" game/main.js game/box.js README.md HANDOFF.md
sed -i -E "s/\?v=[0-9a-z.]+\"/?v=$N\"/; s/<b>版本 ${O//./\\.}<\/b>/<b>版本 $N<\/b>/" game/index.html
sed -i "s/main 是 ${O//./\\.}/main 是 $N/" TASKS.md
for f in game/*.js; do node --check $f; done
git add -A; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "$N: $3"
git fetch -q; git -c user.name=Claude -c user.email=noreply@anthropic.com merge -q -X ours origin/main -m "$N: merge" || true
git rm -rq --ignore-unmatch v25; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "$N: $3" || true
git push -q origin opt:main; git push -q origin opt:refs/heads/v25
mkdir -p /home/claude/rel; sed -E 's/\.js\?v=[0-9a-z.]+"/.js"/' game/index.html > /home/claude/rel/index.html
git log --oneline | head -1; git status --short | head -3; ls -d v25 2>/dev/null || true; grep -c "?v=$N\"" game/index.html; grep -c '?v=' /home/claude/rel/index.html || true
