#!/usr/bin/env node

/**
 * Local Server for Figma → Keynote Clipboard Integration
 * 
 * This server runs locally on your Mac and receives SVG data from the Figma plugin,
 * then copies it to the macOS clipboard in a format that Keynote can understand.
 * 
 * Usage: node keynote-clipboard-server.js
 * The server will run on http://localhost:3737
 */

const http = require('http');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const config = require('./config.js');

const PORT = process.env.PORT || config.PORT;
const TEMP_DIR = path.join(os.tmpdir(), 'figma-to-keynote');

// Create temp directory if it doesn't exist
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

/**
 * Copy SVG file(s) to clipboard (like Cmd+C on file(s) in Finder)
 * @param {Array} svgExports - Array of { svg: string, name: string } objects
 * @param {Function} callback - Callback function (error, result)
 */
function copyToKeynoteClipboard(svgExports, callback) {
  if (!Array.isArray(svgExports) || svgExports.length === 0) {
    callback(new Error('No SVG data provided'), null);
    return;
  }

  const svgPaths = [];
  const baseTimestamp = Date.now();
  
  // Save all SVG files
  for (let i = 0; i < svgExports.length; i++) {
    const { svg, name } = svgExports[i];
    const sanitizedName = name.replace(/[^a-z0-9_-]/gi, '_').replace(/_+/g, '_');
    const svgFileName = `figma_export_${baseTimestamp}_${i}_${sanitizedName}.svg`;
    const svgPath = path.join(TEMP_DIR, svgFileName);
    
    try {
      fs.writeFileSync(svgPath, svg, 'utf8');
      svgPaths.push(svgPath);
    } catch (error) {
      console.error(`Error writing file ${svgFileName}:`, error.message);
      callback(error, null);
      return;
    }
  }

  // Put file(s) on the clipboard so Cmd+V pastes them all at once.
  // Uses JXA to write both modern NSURL objects AND legacy NSFilenamesPboardType
  // so Keynote (and other apps) can read them.
  const escaped = svgPaths.map(p => p.replace(/\\/g, '\\\\').replace(/"/g, '\\"'));

  const addUrls = escaped
    .map(p => `urls.addObject($.NSURL.fileURLWithPath("${p}"));`)
    .join(' ');
  const addPaths = escaped
    .map(p => `paths.addObject("${p}");`)
    .join(' ');

  const jxa = [
    'ObjC.import("AppKit");',
    'var pb = $.NSPasteboard.generalPasteboard;',
    'pb.clearContents;',
    'var urls = $.NSMutableArray.alloc.init;',
    addUrls,
    'pb.writeObjects(urls);',
    'var paths = $.NSMutableArray.alloc.init;',
    addPaths,
    'pb.setPropertyListForType(paths, "NSFilenamesPboardType");',
  ].join(' ');

  const script = `osascript -l JavaScript -e '${jxa}'`;

  exec(script, (error, stdout, stderr) => {
    if (error) {
      console.error('Clipboard error:', error.message);
      console.error('stderr:', stderr);
      callback(error, null);
    } else {
      const count = svgPaths.length;
      if (count === 1) {
        console.log(`✓ SVG file copied to clipboard: ${path.basename(svgPaths[0])}`);
      } else {
        console.log(`✓ ${count} SVG files copied to clipboard:`);
        svgPaths.forEach((p, i) => console.log(`  ${i + 1}. ${path.basename(p)}`));
      }
      console.log('  Paste into Keynote (Cmd+V) — all items will appear on the slide.');
      callback(null,
        count === 1
          ? 'SVG file copied to clipboard'
          : `${count} files copied to clipboard`
      );

      // Clean up after 5 minutes
      setTimeout(() => {
        svgPaths.forEach(p => {
          try { if (fs.existsSync(p)) { fs.unlinkSync(p); console.log(`Cleaned up: ${path.basename(p)}`); } }
          catch (e) { console.error('Cleanup error:', e.message); }
        });
      }, 300000);
    }
  });
}

/**
 * Place SVG(s) directly into the frontmost Keynote slide via AppleScript
 * and set native opacity. Shadows stay baked into the SVG.
 */
function placeInKeynote(items, callback) {
  if (!Array.isArray(items) || items.length === 0) {
    callback(new Error('No items provided'), null);
    return;
  }

  const baseTimestamp = Date.now();
  const results = [];
  let idx = 0;

  function next() {
    if (idx >= items.length) {
      callback(null, results);
      return;
    }

    const item = items[idx];
    const i = idx;
    idx++;

    const sanitizedName = (item.name || 'export').replace(/[^a-z0-9_-]/gi, '_').replace(/_+/g, '_');
    const svgFileName = `figma_native_${baseTimestamp}_${i}_${sanitizedName}.svg`;
    const svgPath = path.join(TEMP_DIR, svgFileName);

    try {
      fs.writeFileSync(svgPath, item.svg, 'utf8');
    } catch (err) {
      console.error(`Error writing file ${svgFileName}:`, err.message);
      results.push({ name: sanitizedName, placed: false, error: err.message });
      next();
      return;
    }

    const props = item.nativeProps || {};
    const keynoteOpacity = Math.round((props.opacity != null ? props.opacity : 1) * 100);

    const placeScript = `
      tell application "Keynote"
        if not (exists front document) then error "No Keynote presentation is open."
        tell the front document
          tell the current slide
            set img to make new image with properties {file:(POSIX file "${svgPath.replace(/"/g, '\\"')}" as alias)}
            set opacity of img to ${keynoteOpacity}
          end tell
        end tell
      end tell
    `;

    exec(`osascript -e '${placeScript.replace(/'/g, "'\\''")}'`, (err, stdout, stderr) => {
      if (err) {
        console.error(`Failed to place ${sanitizedName}:`, err.message);
        results.push({ name: sanitizedName, placed: false, error: err.message });
        next();
        return;
      }

      console.log(`✓ Placed ${sanitizedName} in Keynote (opacity: ${keynoteOpacity}%)`);
      results.push({ name: sanitizedName, placed: true });

      // Clean up temp file after 5 minutes
      setTimeout(() => {
        try { if (fs.existsSync(svgPath)) fs.unlinkSync(svgPath); } catch (_) {}
      }, 300000);

      next();
    });
  }

  next();
}

/**
 * HTTP Server
 */
const server = http.createServer((req, res) => {
  // Enable CORS for Figma plugin
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  // Handle OPTIONS (preflight) request
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  // Handle POST request with SVG data
  if (req.method === 'POST' && req.url === '/copy-svg') {
    let body = '';
    
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        
        // Support both old format (single SVG) and new format (multiple SVGs)
        let svgExports = [];
        if (data.svgs && Array.isArray(data.svgs)) {
          // New format: multiple SVGs - filter out invalid entries
          svgExports = data.svgs.filter(item => item && item.svg && typeof item.svg === 'string' && item.svg.length > 0);
        } else if (data.svg && data.name) {
          // Legacy format: single SVG
          if (typeof data.svg === 'string' && data.svg.length > 0) {
            svgExports = [{ svg: data.svg, name: data.name }];
          }
        } else if (data.svg) {
          // Legacy format without name
          if (typeof data.svg === 'string' && data.svg.length > 0) {
            svgExports = [{ svg: data.svg, name: 'export' }];
          }
        }
        
        if (svgExports.length === 0) {
          console.error('No valid SVG content provided. Received data:', JSON.stringify(data).substring(0, 200));
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'No SVG content provided. Please ensure you have selected exportable frames/components/groups.' }));
          return;
        }
        
        const totalSize = svgExports.reduce((sum, item) => sum + (item.svg ? item.svg.length : 0), 0);
        console.log(`Received ${svgExports.length} SVG file${svgExports.length > 1 ? 's' : ''} (${totalSize} bytes total), copying to clipboard...`);
        
        copyToKeynoteClipboard(svgExports, (error, result) => {
          if (error) {
            console.error('Error:', error.message);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: error.message }));
          } else {
            console.log('✓ SVG(s) copied to clipboard successfully!');
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, message: result }));
          }
        });
        
      } catch (error) {
        console.error('Parse error:', error.message);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
  }
  // Handle POST to place items directly in Keynote with native properties
  else if (req.method === 'POST' && req.url === '/place-in-keynote') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const items = (data.svgs || []).filter(item => item && item.svg && typeof item.svg === 'string' && item.svg.length > 0);

        if (items.length === 0) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'No valid SVG items provided' }));
          return;
        }

        console.log(`\n🎯 Keynote Native: placing ${items.length} item${items.length > 1 ? 's' : ''} directly into Keynote...`);

        placeInKeynote(items, (error, results) => {
          if (error) {
            console.error('Place error:', error.message);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: error.message }));
          } else {
            const placed = results.filter(r => r.placed).length;
            console.log(`✓ Placed ${placed}/${items.length} items in Keynote`);
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, shadowResults: results }));
          }
        });
      } catch (error) {
        console.error('Parse error:', error.message);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
  }
  // Health check endpoint
  else if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'running', port: PORT }));
  }
  // 404 for other routes
  else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

// Start server
server.listen(PORT, 'localhost', () => {
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log('║   Figma → Keynote Clipboard Server Running    ║');
  console.log('╚════════════════════════════════════════════════╝\n');
  console.log(`🚀 Server listening on http://localhost:${PORT}`);
  console.log('✓  Ready to receive SVG data from Figma plugin');
  console.log('\n📝 Endpoints:');
  console.log(`   POST http://localhost:${PORT}/copy-svg`);
  console.log(`   POST http://localhost:${PORT}/place-in-keynote`);
  console.log(`   GET  http://localhost:${PORT}/health`);
  console.log('\n⏹  Press Ctrl+C to stop the server\n');
});

// Handle shutdown gracefully
process.on('SIGINT', () => {
  console.log('\n\n👋 Shutting down server...');
  server.close(() => {
    console.log('✓ Server stopped');
    process.exit(0);
  });
});

// Handle errors
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`\n❌ Error: Port ${PORT} is already in use.`);
    console.error('Please stop the other process or change the PORT in this script.\n');
  } else {
    console.error('\n❌ Server error:', error.message, '\n');
  }
  process.exit(1);
});

