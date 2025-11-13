#!/bin/bash

# This script can be double-clicked in Finder to start the clipboard server

cd "$(dirname "$0")"

echo "╔════════════════════════════════════════════════╗"
echo "║    Starting Figma → Keynote Clipboard Server  ║"
echo "╚════════════════════════════════════════════════╝"
echo ""

# Check if node is installed
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed"
    echo "Please install Node.js from https://nodejs.org/"
    echo ""
    read -p "Press Enter to exit..."
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

# Check if code.js exists
if [ ! -f "code.js" ]; then
    echo "🔨 Compiling TypeScript..."
    npm run build
    echo ""
fi

# Start the server
echo "🚀 Starting server..."
echo ""
npm run server

