#!/bin/sh
# Launch the JXA/WebKit front end bundled in Resources.
DIR="$(cd "$(dirname "$0")/../Resources" && pwd)"
exec /usr/bin/osascript -l JavaScript "$DIR/main.js" "$DIR"
