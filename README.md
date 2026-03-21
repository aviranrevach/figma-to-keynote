

# Figma → Keynote

Select anything in Figma. One click. Paste it in Keynote as a crisp vector SVG.



---

## The problem (keynote sucks)

If you've ever tried to copy something from Figma and paste it into Keynote, you know the pain- it lands as a flattened, blurry bitmap. All your crisp vectors, clean text, and transparency are gone.

I ran into this while building a presentation for my courses, and had to do it in keynote and not figma slides. The only workaround was exporting each element as SVG one by one, dragging them into Keynote manually, and positioning everything from scratch. For a deck with dozens of elements, that's brutal.

So I built this plugin. Select anything in Figma- frames, shapes, text, components- click one button, and paste it into Keynote as a sharp vector SVG with transparency and fonts preserved. No more exporting files by hand.

---

## How it works

The plugin exports your selection as SVG through a tiny local Node.js helper that places the file on your macOS clipboard. Switch to Keynote, Cmd+V, done — shapes, text (outlined), transparency, and shadows all come through as vector.



### Two modes


| Mode                   | What it does                                                                                                                                                                             | Setup needed            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| **Copy to Keynote**    | Exports SVG and copies to clipboard for instant Cmd+V paste. Two techniques: *Clipboard paste* (default) or *Direct placement* (auto-places onto the current slide with native opacity). | Node.js + helper server |
| **Quick SVG Download** | Downloads SVG files straight to your machine. Works in browser Figma too.                                                                                                                | None                    |


---

## Quick start

```bash
# 1. Clone the repo
git clone https://github.com/aviranrevach/figma-to-keynote.git
cd figma-to-keynote

# 2. Start the helper (only needs Node.js — no npm install required)
node keynote-clipboard-server.js
# …or just double-click start-server.command in Finder
```

1. In **Figma Desktop** → Plugins → Development → Import plugin from manifest → select `manifest.json`
2. Select frames / shapes / text, run the plugin, click **Copy to Clipboard**
3. **Cmd+V** in Keynote

> The helper server is a plain Node.js script — not a `.app` bundle. Nothing goes into `/Applications`.

---

## Requirements

- **macOS** (clipboard integration uses AppleScript)
- **Node.js v14+** — [nodejs.org](https://nodejs.org/) or install via `nvm` / `fnm` / Homebrew
- **Figma Desktop App** (browser Figma can't reliably reach `localhost`)

### Workplace laptops with install restrictions

You don't need admin access. As long as you can run `node` from your user account, the helper works:

- **nvm / fnm / Homebrew** under your home directory — verify with `node -v`
- **Official tarball** from nodejs.org — extract to e.g. `~/Developer/node-vXX/` and run:
  ```bash
  ~/Developer/node-vXX/bin/node keynote-clipboard-server.js
  ```

If you can't run Node at all, use **Quick SVG Download** mode and drag files into Keynote manually.

---

## Troubleshooting


| Problem                      | Fix                                                                                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| "Helper not running"         | Start the server: `node keynote-clipboard-server.js` or double-click `start-server.command`                                         |
| Port 3737 in use             | Edit `config.js` to change the port, update `SERVER_PORT` in `ui.html` to match                                                     |
| Button is disabled           | Select at least one exportable layer (frame, shape, text, group, component)                                                         |
| SVG appears small in Keynote | SVG preserves the exact Figma dimensions — resize in Keynote (vector quality stays perfect) or make the frame larger in Figma first |
| Plugin not in Figma menu     | Use Figma Desktop (not browser). Plugins → Development → reload if needed                                                           |


---

## Development

```bash
npm install          # install dev dependencies (TypeScript, Figma typings)
npm run build        # compile code.ts → code.js
npm run watch        # recompile on save
npm run server       # start the clipboard helper
```

### Project files


| File                          | Purpose                                             |
| ----------------------------- | --------------------------------------------------- |
| `manifest.json`               | Figma plugin manifest — load this in Figma          |
| `code.ts` / `code.js`         | Plugin logic (exports SVG, reads native properties) |
| `ui.html`                     | Plugin interface                                    |
| `keynote-clipboard-server.js` | Local helper server (clipboard + direct placement)  |
| `config.js`                   | Server port configuration                           |
| `start-server.command`        | Double-click launcher for the helper                |


---

## License

MIT

---

Made for seamless Figma → Keynote workflows