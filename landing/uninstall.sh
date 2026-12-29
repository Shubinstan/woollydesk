#!/usr/bin/env bash
set -euo pipefail

echo ""
echo "  🐑  Uninstalling WoollyDesk..."
echo "  ───────────────────────────────────────────────"

# 1. Gently quit running app
osascript -e 'tell application "WoollyDesk" to quit' >/dev/null 2>&1 || true
killall WoollyDesk >/dev/null 2>&1 || true
sleep 0.5

# 2. Restore any farm-colored Desktop folder icons back to standard macOS blue folders
MANIFEST="$HOME/Library/Application Support/SheepFarm/managed_folders.json"
if [ -f "$MANIFEST" ] && command -v python3 >/dev/null 2>&1; then
  python3 - "$MANIFEST" << 'PYEOF' || true
import json, os, sys
try:
    with open(sys.argv[1], "r", encoding="utf-8") as f:
        paths = json.load(f)
    for p in paths:
        icon_file = os.path.join(p, "Icon\r")
        if os.path.exists(icon_file):
            os.remove(icon_file)
except Exception:
    pass
PYEOF
  killall Finder >/dev/null 2>&1 || true
fi

# 3. Remove application bundle and local save folder
rm -rf "/Applications/WoollyDesk.app"
rm -rf "$HOME/Library/Application Support/SheepFarm"

echo "  ✓ WoollyDesk and all its files have been completely removed from your Mac."
echo ""
