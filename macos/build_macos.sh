#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BUILD_DIR="$ROOT_DIR/macos/build"
APP_BUNDLE="$BUILD_DIR/WoollyDesk.app"
CONTENTS="$APP_BUNDLE/Contents"
MACOS_BIN="$CONTENTS/MacOS"
RESOURCES="$CONTENTS/Resources"

echo "==> [1/5] Building WoollyDesk frontend bundle..."
cd "$ROOT_DIR"
npm run build

echo "==> [2/5] Preparing WoollyDesk.app bundle structure..."
rm -rf "$BUILD_DIR"
mkdir -p "$MACOS_BIN" "$RESOURCES"

cp "$ROOT_DIR/macos/Info.plist" "$CONTENTS/Info.plist"
cp -R "$ROOT_DIR/dist" "$RESOURCES/dist"

# Build macOS .icns from apple-touch-icon.png if available
ICON_PNG="$ROOT_DIR/public/brand/apple-touch-icon.png"
if [ -f "$ICON_PNG" ] && command -v sips >/dev/null 2>&1 && command -v iconutil >/dev/null 2>&1; then
  ICONSET="$BUILD_DIR/AppIcon.iconset"
  mkdir -p "$ICONSET"
  for sz in 16 32 128 256 512; do
    sips -z $sz $sz "$ICON_PNG" --out "$ICONSET/icon_${sz}x${sz}.png" >/dev/null 2>&1 || true
    sz2=$((sz * 2))
    sips -z $sz2 $sz2 "$ICON_PNG" --out "$ICONSET/icon_${sz}x${sz}@2x.png" >/dev/null 2>&1 || true
  done
  iconutil -c icns "$ICONSET" -o "$RESOURCES/AppIcon.icns" || true
  rm -rf "$ICONSET"
fi

echo "==> [3/5] Compiling native Swift binary for Apple Silicon (arm64-apple-macos12.0)..."
swiftc \
  -O \
  -target arm64-apple-macos12.0 \
  -framework Cocoa \
  -framework WebKit \
  "$ROOT_DIR/macos/WoollyDesk.swift" \
  -o "$MACOS_BIN/WoollyDesk"

echo "==> [4/5] Ad-hoc signing WoollyDesk.app for Apple Silicon M1/M2/M3..."
codesign --force --deep --sign - "$APP_BUNDLE"

echo "==> [5/5] Packaging WoollyDesk-macOS-M1.zip and WoollyDesk.dmg..."
cd "$BUILD_DIR"
ditto -c -k --sequesterRsrc --keepParent "WoollyDesk.app" "WoollyDesk-macOS-M1.zip"

DMG_STAGE="$BUILD_DIR/dmg_stage"
mkdir -p "$DMG_STAGE"
cp -R "$APP_BUNDLE" "$DMG_STAGE/WoollyDesk.app"
ln -s /Applications "$DMG_STAGE/Applications"

# Helper double-click command inside DMG to remove Safari quarantine & open cleanly
cat > "$DMG_STAGE/Open WoollyDesk (First Time).command" << 'EOF'
#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
echo "Installing WoollyDesk to /Applications..."
rm -rf "/Applications/WoollyDesk.app"
cp -R "$DIR/WoollyDesk.app" "/Applications/WoollyDesk.app"
xattr -cr "/Applications/WoollyDesk.app" 2>/dev/null || true
codesign --force --deep --sign - "/Applications/WoollyDesk.app" 2>/dev/null || true
open "/Applications/WoollyDesk.app"
echo "Done! Look for the cloud-and-sun icon in your top menu bar and sheep on your desktop!"
EOF
chmod +x "$DMG_STAGE/Open WoollyDesk (First Time).command"

# Helper double-click uninstaller inside DMG
cat > "$DMG_STAGE/Uninstall WoollyDesk.command" << 'EOF'
#!/bin/bash
echo "Closing WoollyDesk and removing it cleanly..."
osascript -e 'tell application "WoollyDesk" to quit' >/dev/null 2>&1 || true
killall WoollyDesk >/dev/null 2>&1 || true
sleep 0.5
rm -rf "/Applications/WoollyDesk.app"
rm -rf "$HOME/Library/Application Support/SheepFarm"
echo "WoollyDesk has been completely removed from your Mac!"
EOF
chmod +x "$DMG_STAGE/Uninstall WoollyDesk.command"

hdiutil create \
  -volname "WoollyDesk" \
  -srcfolder "$DMG_STAGE" \
  -ov \
  -format UDZO \
  "$BUILD_DIR/WoollyDesk.dmg"

rm -rf "$DMG_STAGE"
echo "==> Build complete! Output in $BUILD_DIR:"
ls -lh "$BUILD_DIR"
