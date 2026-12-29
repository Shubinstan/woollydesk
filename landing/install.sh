#!/usr/bin/env bash
set -euo pipefail

REPO="__GITHUB_REPO__"
ZIP_URL="https://github.com/${REPO}/releases/latest/download/WoollyDesk-macOS-M1.zip"
TMP_DIR="$(mktemp -d)"

cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

echo ""
echo "  🐑  WoollyDesk Installer for Mac (Apple Silicon M1/M2/M3/M4)"
echo "  ───────────────────────────────────────────────────────────"
echo "  1/3  Downloading WoollyDesk..."
curl -fL "$ZIP_URL" -o "$TMP_DIR/WoollyDesk.zip"

echo "  2/3  Installing to /Applications/WoollyDesk.app..."
ditto -x -k "$TMP_DIR/WoollyDesk.zip" "$TMP_DIR"

# Quit running instance gently if updating
osascript -e 'tell application "WoollyDesk" to quit' >/dev/null 2>&1 || true
sleep 0.5

rm -rf "/Applications/WoollyDesk.app"
mv "$TMP_DIR/WoollyDesk.app" "/Applications/WoollyDesk.app"

# Clear quarantine & ensure valid local Apple Silicon signature
xattr -cr "/Applications/WoollyDesk.app" 2>/dev/null || true
codesign --force --deep --sign - "/Applications/WoollyDesk.app" >/dev/null 2>&1 || true

echo "  3/3  Launching WoollyDesk..."
open "/Applications/WoollyDesk.app"

echo ""
echo "  ✨ Ready! Look for the cloud-and-sun icon in your top menu bar,"
echo "     and minimize your windows to see your new sheep farm on your desktop!"
echo ""
