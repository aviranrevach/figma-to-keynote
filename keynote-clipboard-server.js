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

  // Copy files to clipboard
  // For multiple files, copy the last one (most recent) to clipboard
  // Keynote doesn't support pasting multiple files at once, so we copy the last file
  // All files are saved and available in the temp directory
  if (svgPaths.length === 1) {
    // Single file - copy directly
    const script = `osascript -e 'set the clipboard to (POSIX file "${svgPaths[0]}") as «class furl»'`;
    exec(script, (error, stdout, stderr) => {
      handleExecResult(error, stdout, stderr, svgPaths);
    });
  } else {
    // Multiple files - copy the last one to clipboard
    // This is the most common use case (user wants the last selected item)
    const lastFile = svgPaths[svgPaths.length - 1];
    const script = `osascript -e 'set the clipboard to (POSIX file "${lastFile}") as «class furl»'`;
    exec(script, (error, stdout, stderr) => {
      handleExecResult(error, stdout, stderr, svgPaths);
    });
  }
  
  function handleExecResult(error, stdout, stderr, svgPaths) {
    if (error) {
      console.error('File copy error:', error.message);
      console.error('stderr:', stderr);
      callback(error, null);
    } else {
      const count = svgPaths.length;
      if (count === 1) {
        console.log(`✓ SVG file copied to clipboard: ${path.basename(svgPaths[0])}`);
        console.log('  You can now paste it into Keynote, Finder, etc.');
        callback(null, 'SVG file copied to clipboard');
      } else {
        // This shouldn't happen with carousel (always sends 1 item at a time)
        // But keep for backward compatibility
        console.log(`✓ ${count} SVG files saved`);
        console.log(`  Last file copied to clipboard: ${path.basename(svgPaths[count - 1])}`);
        svgPaths.forEach((svgPath, i) => {
          console.log(`  ${i + 1}. ${path.basename(svgPath)}`);
        });
        console.log('  Note: Keynote pastes one file at a time. The last file is ready to paste.');
        console.log('  All files are saved in:', TEMP_DIR);
        callback(null, `${count} files saved, last one copied to clipboard`);
      }
      
      // Clean up files after 5 minutes (in case user wants to paste multiple times)
      setTimeout(() => {
        svgPaths.forEach(svgPath => {
          try {
            if (fs.existsSync(svgPath)) {
              fs.unlinkSync(svgPath);
              console.log(`Cleaned up: ${path.basename(svgPath)}`);
            }
          } catch (e) {
            console.error('Cleanup error:', e.message);
          }
        });
      }, 300000); // 5 minutes
    }
  }
}

/**
 * HTTP Server
 */
const server = http.createServer((req, res) => {
  // Enable CORS for Figma plugin
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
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

