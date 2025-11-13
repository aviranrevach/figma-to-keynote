# Figma → Keynote Plugin

Export Figma frames as SVG files and paste them directly into Keynote.

> **⚠️ Setup Required:** This plugin requires a local helper server to bridge Figma's sandbox with macOS clipboard. See [Installation](#installation) below.

## Installation

### Prerequisites
- **macOS** (required for clipboard integration)
- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **Figma Desktop App** (not browser version)

### Setup Steps

1. **Clone or download this repository**
   ```bash
   git clone https://github.com/aviranrevach/figma-to-keynote.git
   cd figma-to-keynote
   ```

2. **Install dependencies** (if needed)
   ```bash
   npm install
   ```

3. **Start the helper server**
   - Double-click `start-server.command`
   - Or run: `npm run server`
   - **Keep the Terminal window open** while using the plugin

4. **Load plugin in Figma**
   - Open Figma Desktop App
   - Go to **Plugins** → **Development** → **Import plugin from manifest...**
   - Select `manifest.json` from this folder

## Quick Start

1. **Start the server** (double-click `start-server.command`)
2. **Select frame(s)** in Figma
3. **Run the plugin** from Plugins menu
4. **Click "Copy to Keynote Clipboard"**
5. **Paste in Keynote** with `Cmd+V`

## How It Works

The plugin exports your frame as SVG, saves it to a temporary file, and copies the **file** to your clipboard (like Cmd+C on a file in Finder). You can then paste it anywhere - Keynote, Slack, Finder, etc.

## Files

- `START-SERVER.command` - Double-click to start the helper server
- `manifest.json` - Load this in Figma
- `keynote-clipboard-server.js` - The helper server
- `code.ts` / `code.js` - Plugin code
- `ui.html` - Plugin interface

## Troubleshooting

**"Helper not running"** - Double-click `START-SERVER.command`

**Port 3737 in use** - Edit `config.js` to change the port

**Button disabled** - Select exactly one frame

**Low resolution/small size** - SVG is vector-based and maintains the frame's exact size from Figma. If the frame is 100x100px in Figma, it will paste as 100x100px in Keynote. To get larger graphics:
  - Make your frame larger in Figma before exporting
  - Or resize the SVG in Keynote after pasting (vector quality will remain perfect)

## Features

- ✨ **Preserves transparency and fonts** - Text is converted to outlines
- 📦 **Export multiple items** - Select and export multiple frames at once
- ⌨️ **Keyboard navigation** - Use arrow keys to cycle through exported items
- 🎯 **Direct paste** - Copy directly to macOS clipboard for Keynote

## Requirements

- **macOS** (clipboard integration requires macOS)
- **Node.js** v14+ ([Download](https://nodejs.org/))
- **Figma Desktop App** (browser version doesn't support local plugins)

## Troubleshooting

**"Helper not running"**
- Make sure you've started the server (double-click `start-server.command`)
- Check that Terminal shows "Server listening on http://localhost:3737"

**Port 3737 in use**
- Edit `config.js` to change the port
- Update the port in `ui.html` (line ~580) to match

**Button disabled**
- Select one or more frames, components, or groups
- Make sure they're exportable (not locked)

**SVG appears small in Keynote**
- SVG maintains the exact size from Figma
- Resize in Keynote after pasting (vector quality remains perfect)
- Or make your frame larger in Figma before exporting

**Plugin not appearing in Figma**
- Make sure you're using Figma Desktop App (not browser)
- Check that `manifest.json` is in the plugin folder
- Try reloading: Plugins → Development → Your Plugin → Reload

## How It Works

The plugin exports your selection as SVG, sends it to a local Node.js server, which then:
1. Saves the SVG to a temporary file
2. Uses macOS AppleScript to copy the file to clipboard
3. You can paste it anywhere (Keynote, Finder, etc.)

This architecture is necessary because Figma plugins run in a sandboxed environment and cannot directly access the macOS clipboard.

## Development

```bash
# Install dependencies
npm install

# Build TypeScript (if editing code.ts)
npm run build

# Start server
npm run server

# Watch TypeScript changes
npm run watch
```

## License

MIT

## Contributing

Contributions welcome! Please open an issue or pull request.

---

Made with ❤️ for seamless Figma → Keynote workflow
