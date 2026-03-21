#!/bin/bash

# Double-click in Finder to start the clipboard helper (Clipboard Server mode).
# Only needs Node.js — no npm install required for this script.

cd "$(dirname "$0")"

echo "╔════════════════════════════════════════════════╗"
echo "║    Starting Figma → Keynote Clipboard Server  ║"
echo "╚════════════════════════════════════════════════╝"
echo ""

if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed or not on your PATH"
    echo "Install Node (e.g. nvm, fnm, Homebrew user install, or the official tarball — see README), then try again."
    echo ""
    read -p "Press Enter to exit..."
    exit 1
fi

echo "🚀 Starting server..."
echo ""
exec node keynote-clipboard-server.js
