"use strict";
// This plugin exports selected frames as SVG and copies them to clipboard
figma.showUI(__html__, { width: 400, height: 400 });
// Check selection on load
checkSelection();
// Listen for selection changes
figma.on("selectionchange", () => {
    checkSelection();
});
function checkSelection() {
    const selection = figma.currentPage.selection;
    if (selection.length === 0) {
        figma.ui.postMessage({
            type: "selection-invalid",
            message: "Please select one or more frames, components, or groups"
        });
        return;
    }
    // Filter to only exportable nodes
    const exportableNodes = selection.filter(node => 
        node.type === "FRAME" || 
        node.type === "COMPONENT" || 
        node.type === "INSTANCE" || 
        node.type === "GROUP"
    );
    if (exportableNodes.length === 0) {
        figma.ui.postMessage({
            type: "selection-invalid",
            message: "Please select frames, components, or groups"
        });
        return;
    }
    // Valid selection - can be one or more
    const names = exportableNodes.map(node => node.name);
    figma.ui.postMessage({
        type: "selection-valid",
        names: names,
        count: exportableNodes.length
    });
}
figma.ui.onmessage = async (msg) => {
    if (msg.type === "open-server-setup") {
        // Open external link to GitHub or show instructions
        figma.ui.postMessage({
            type: "server-setup-info",
            message: "To use Server Mode, you need to:\n\n1. Download the server files from GitHub\n2. Install Node.js\n3. Run the server\n\nSee README.md for full instructions."
        });
        return;
    }
    
    if (msg.type === "export-svg") {
        const mode = msg.mode || "download"; // Default to download mode
        const selection = figma.currentPage.selection;
        if (selection.length === 0) {
            figma.ui.postMessage({
                type: "error",
                message: "Please select one or more frames, components, or groups"
            });
            return;
        }
        // Filter to only exportable nodes
        const exportableNodes = selection.filter(node => 
            (node.type === "FRAME" || 
             node.type === "COMPONENT" || 
             node.type === "INSTANCE" || 
             node.type === "GROUP") &&
            "exportAsync" in node
        );
        if (exportableNodes.length === 0) {
            figma.ui.postMessage({
                type: "error",
                message: "Selected nodes cannot be exported"
            });
            return;
        }
        try {
            const totalCount = exportableNodes.length;
            figma.ui.postMessage({
                type: "status",
                message: `Exporting ${totalCount} item${totalCount > 1 ? 's' : ''}...`
            });
            // Export all nodes
            const svgExports = [];
            for (let i = 0; i < exportableNodes.length; i++) {
                const node = exportableNodes[i];
                try {
                    figma.ui.postMessage({
                        type: "status",
                        message: `Exporting ${i + 1}/${totalCount}: ${node.name}...`
                    });
                    const svgData = await node.exportAsync({
                        format: "SVG",
                        svgIdAttribute: true,
                        svgOutlineText: true, // Convert text to outlines to preserve fonts
                        svgSimplifyStroke: true
                    });
                    // Convert Uint8Array to string (TextDecoder not available in plugin sandbox)
                    // Use chunked approach to avoid "Maximum call stack size exceeded" for large SVGs
                    let svgString = '';
                    const chunkSize = 8192;
                    
                    // Check if svgData is valid
                    if (!svgData || svgData.length === 0) {
                        throw new Error('SVG export returned empty data');
                    }
                    
                    try {
                        for (let i = 0; i < svgData.length; i += chunkSize) {
                            const chunk = svgData.slice(i, i + chunkSize);
                            const chunkArray = Array.from(chunk);
                            svgString += String.fromCharCode.apply(null, chunkArray);
                        }
                    } catch (conversionError) {
                        // Fallback: try direct conversion for small files
                        if (svgData.length < 10000) {
                            svgString = String.fromCharCode.apply(null, Array.from(svgData));
                        } else {
                            throw new Error(`SVG conversion failed: ${conversionError.message}`);
                        }
                    }
                    
                    // Validate SVG string is not empty
                    if (!svgString || svgString.length === 0) {
                        throw new Error('Exported SVG is empty after conversion');
                    }
                    
                    // Log for debugging (remove in production)
                    console.log(`Exported SVG: ${node.name}, length: ${svgString.length} chars`);
                    
                    // Sanitize filename
                    const sanitizedName = node.name.replace(/[^a-z0-9_-]/gi, '_').replace(/_+/g, '_');
                    svgExports.push({
                        svg: svgString,
                        name: sanitizedName
                    });
                }
                catch (error) {
                    const errorMessage = error instanceof Error ? error.message : String(error);
                    figma.ui.postMessage({
                        type: "error",
                        message: `Failed to export "${node.name}": ${errorMessage}`
                    });
                }
            }
            if (svgExports.length > 0) {
                // Log for debugging
                console.log(`Sending ${svgExports.length} exported SVG(s) to UI (mode: ${mode})`);
                svgExports.forEach((exp, idx) => {
                    console.log(`  ${idx + 1}. ${exp.name}: SVG length = ${exp.svg ? exp.svg.length : 'MISSING'}`);
                });
                
                if (mode === "download") {
                    // Download mode: send to UI to trigger downloads
                    figma.ui.postMessage({
                        type: "download-svgs",
                        svgs: svgExports
                    });
                } else {
                    // Server mode: send to server
                    figma.ui.postMessage({
                        type: "svgs-exported",
                        svgs: svgExports
                    });
                }
            }
            else {
                figma.ui.postMessage({
                    type: "error",
                    message: "No items were successfully exported"
                });
            }
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            figma.ui.postMessage({
                type: "error",
                message: `Export failed: ${errorMessage}`
            });
        }
    }
    if (msg.type === "close-plugin") {
        figma.closePlugin();
    }
};
