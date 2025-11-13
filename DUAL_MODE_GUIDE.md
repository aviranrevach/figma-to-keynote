# Dual Mode Plugin Guide

## Overview

This plugin now supports **two modes** to accommodate different user needs:

### 📥 Download Mode (Default - Recommended)
- **No setup required** - Works immediately
- Downloads SVG files directly to your Downloads folder
- Works in both **browser** and **desktop** Figma
- Perfect for users who want a simple, one-click solution
- Files can be manually imported into Keynote

### 🔗 Server Mode (Advanced)
- **Requires setup** - Needs local Node.js server
- Copies directly to macOS clipboard
- **Instant paste** into Keynote (Cmd+V)
- Only works in **Figma Desktop App**
- Best for power users who want the fastest workflow

## How It Works

### Mode Selection
Users can toggle between modes using the buttons in the welcome screen:
- **Download Mode** - Selected by default
- **Server Mode** - Shows setup instructions when clicked

### Download Mode Flow
1. User selects items in Figma
2. Clicks "Download SVG Files"
3. Files automatically download to Downloads folder
4. User manually imports into Keynote

### Server Mode Flow
1. User sets up local server (one-time)
2. User selects items in Figma
3. Clicks "Copy to Keynote Clipboard"
4. Files are copied to clipboard via server
5. User pastes directly into Keynote (Cmd+V)

## Publishing Strategy

### For Figma Community
1. **Publish with Download Mode as default**
   - Most users can use it immediately
   - No setup friction
   - Works for everyone

2. **Server Mode as optional enhancement**
   - Advanced users can enable it
   - Clear setup instructions provided
   - Link to GitHub for server files

### Benefits
- ✅ **Accessible to all users** (Download Mode)
- ✅ **Power user option** (Server Mode)
- ✅ **Single plugin** - no need to maintain two versions
- ✅ **User choice** - they pick what works for them

## Setup Instructions for Server Mode

When users click "Server Mode", they see:
1. Setup instructions modal
2. Link to GitHub repository
3. Step-by-step guide

The modal includes:
- Prerequisites (Node.js, macOS)
- Installation steps
- How to start the server
- Troubleshooting tips

## Code Structure

### Mode Detection
- `currentMode` variable tracks selected mode
- Passed to plugin code via `export-svg` message
- Plugin code routes to appropriate handler

### Download Mode Handler
- Creates Blob from SVG string
- Triggers browser download
- Handles multiple files with delays

### Server Mode Handler
- Sends SVG data to local server
- Server copies to clipboard
- Shows carousel for navigation

## Updating GitHub URL

In `ui.html`, line ~671, update:
```javascript
[Your GitHub Repo URL]
```

Replace with your actual GitHub repository URL.

## Future Enhancements

- Save mode preference (localStorage)
- Auto-detect if server is running
- Better error messages for each mode
- Mode-specific help tooltips

