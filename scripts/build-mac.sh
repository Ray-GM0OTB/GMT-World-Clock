#!/bin/sh
# Build "GMT World Clock.app" and a .dmg into dist/. Runs on macOS or Linux (needs python3 + pycdlib).
set -e
cd "$(dirname "$0")/.."
APP="dist/GMT World Clock.app"
rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp macos/Info.plist macos/PkgInfo "$APP/Contents/"
cp macos/launcher.sh "$APP/Contents/MacOS/GMTWorldClock"; chmod 755 "$APP/Contents/MacOS/GMTWorldClock"
cp macos/main.js macos/AppIcon.icns "$APP/Contents/Resources/"
cp -R web "$APP/Contents/Resources/web"
python3 scripts/make_dmg.py "$APP" "dist/GMT World Clock.dmg"
