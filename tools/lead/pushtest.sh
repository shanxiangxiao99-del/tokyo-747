#!/bin/bash
# a copy for testing on the real graphics card, beside the released one
cd /home/claude/pg && git checkout -q --detach && rm -rf v25 && cp -r /home/claude/base/game v25 && sed -i -E "s/(<script src=\"[a-z0-9.]+js)(\?v=[^\"]*)?\"/\1?t=$(date +%s)\"/" v25/index.html && cp /home/claude/tk/tk.js v25/tk.js && git add -A v25 && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "test copy of 25.0, not released" && git push -q origin HEAD:main && git log --oneline | head -1
