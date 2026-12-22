#!/bin/sh
cd "$(dirname "$0")/game" || exit 1
(sleep 1; open http://localhost:8747/ 2>/dev/null || xdg-open http://localhost:8747/ 2>/dev/null) &
python3 -m http.server 8747 --bind 127.0.0.1
