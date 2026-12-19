#!/bin/sh
# Build the Windows app (Electron) and a per-user NSIS installer into windows/dist/.
# Linux: needs node/npm and makensis (apt install nsis). Windows: run the same steps in Git Bash with NSIS installed.
set -e
cd "$(dirname "$0")/../windows"
rm -rf web && cp -R ../web web
npm install
npx electron-builder --win --x64 --dir     # -> dist/win-unpacked (icon + version info set by afterPack.js)
makensis -V2 installer.nsi                 # -> dist/GMT-World-Clock-Setup-<version>.exe
