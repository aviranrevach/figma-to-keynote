# Publishing Guide: Figma → Keynote Plugin

## Current Architecture Limitation

This plugin requires a **local Node.js server** to bridge Figma's sandboxed environment with macOS clipboard functionality. This means it **cannot be published as a standard Community plugin** that works out-of-the-box.

## Publishing Options

### Option 1: GitHub Repository (Recommended)

**Best for:** Developers and power users who don't mind setup

1. **Create a GitHub repository** with all files
2. **Add clear setup instructions** in README
3. **Share the GitHub link** in Figma Community with a note about setup requirements
4. **Include:**
   - All plugin files (`code.js`, `ui.html`, `manifest.json`)
   - Server files (`keynote-clipboard-server.js`, `start-server.command`)
   - Setup instructions
   - Troubleshooting guide

**Pros:**
- Full functionality preserved
- Users can customize if needed
- Open source

**Cons:**
- Requires manual setup
- Not a "one-click install" experience

### Option 2: Package as macOS App (Advanced)

**Best for:** Better user experience, but more complex

1. **Create a macOS app bundle** that includes:
   - The Node.js server (packaged with Electron or similar)
   - Auto-start server on launch
   - The Figma plugin files

2. **Distribution:**
   - GitHub Releases
   - Or your own website

**Pros:**
- Better UX (app handles server automatically)
- Still requires setup but more streamlined

**Cons:**
- Much more complex to build
- Requires code signing for distribution
- Still not a standard Figma Community plugin

### Option 3: Alternative Architecture (Future)

**Best for:** True Community plugin

To publish as a standard Community plugin, you'd need to:

1. **Remove server dependency** - Use Figma's built-in clipboard API (if available)
2. **Or use a web service** - Host a server that users connect to (privacy concerns)
3. **Or use browser extension** - Create a companion browser extension

**Note:** Figma plugins run in a sandbox and cannot directly access macOS clipboard, which is why the server is needed.

## Recommended Approach

**For now: Publish on GitHub with clear instructions**

1. Create a well-documented GitHub repo
2. Include:
   - Clear installation steps
   - Requirements (Node.js, macOS)
   - Troubleshooting section
   - Screenshots/GIFs showing it working

3. Share in Figma Community with:
   - Link to GitHub
   - Clear note: "Requires local setup - see GitHub for instructions"
   - Demo video showing the workflow

## What to Include in GitHub Repo

```
figma-to-keynote-plugin/
├── README.md (setup instructions)
├── manifest.json
├── code.js
├── ui.html
├── keynote-clipboard-server.js
├── start-server.command
├── config.js
├── package.json
└── .gitignore (node_modules, etc.)
```

## Community Plugin Listing

When listing in Figma Community:

**Title:** "Figma → Keynote (Requires Setup)"

**Description:**
```
Export Figma designs as SVG and paste directly into Keynote.

⚠️ Setup Required: This plugin requires a local helper server.
See GitHub for installation instructions: [link]

Features:
- Export single or multiple frames/components
- Preserves transparency and fonts
- Direct paste into Keynote
- macOS only

Requirements:
- macOS
- Node.js
- Figma Desktop App
```

## Alternative: Simplified Version

If you want a true Community plugin, consider creating a simplified version that:
- Exports SVG and downloads it (no clipboard)
- Users manually import into Keynote
- No server required
- Works in browser Figma too

This would be less convenient but more accessible.

