// This plugin exports selected frames as SVG and copies them to clipboard

figma.showUI(__html__, { width: 400, height: 420 });

function sanitizeFileBase(name: string): string {
  const s = name.replace(/[^a-z0-9_-]/gi, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
  return s.length > 0 ? s : "export";
}

/** First keeps base name; duplicates get _2, _3, … so files never overwrite. */
function uniqueSanitizedFileNames(baseNames: string[]): string[] {
  const sanitized = baseNames.map(sanitizeFileBase);
  const usage = new Map<string, number>();
  return sanitized.map((s) => {
    const n = (usage.get(s) || 0) + 1;
    usage.set(s, n);
    if (n === 1) return s;
    return `${s}_${n}`;
  });
}

/** Any layer on the canvas that supports SVG export (text, shapes, frames, groups, etc.). */
function isSvgExportable(node: SceneNode): boolean {
  return "exportAsync" in node;
}

interface NativeShadow {
  r: number; g: number; b: number; a: number;
  offsetX: number; offsetY: number;
  blur: number; spread: number;
}

interface NativeProps {
  opacity: number;          // 0..1
  shadow: NativeShadow | null;
}

function readNativeProps(node: SceneNode): NativeProps {
  const opacity = "opacity" in node ? (node as any).opacity as number : 1;
  let shadow: NativeShadow | null = null;
  if ("effects" in node) {
    const effects = (node as any).effects as ReadonlyArray<Effect>;
    for (const e of effects) {
      if (e.type === "DROP_SHADOW" && e.visible) {
        shadow = {
          r: e.color.r, g: e.color.g, b: e.color.b, a: e.color.a,
          offsetX: e.offset.x, offsetY: e.offset.y,
          blur: e.radius, spread: (e as any).spread ?? 0,
        };
        break;
      }
    }
  }
  return { opacity, shadow };
}

/**
 * Export SVG with opacity stripped (always) and shadows optionally stripped.
 * Opacity is re-applied natively in Keynote via AppleScript.
 */
async function exportCleanSvg(
  node: SceneNode & { exportAsync: Function },
  stripShadows: boolean
): Promise<{ svg: string; props: NativeProps }> {
  const props = readNativeProps(node);

  const origOpacity = "opacity" in node ? (node as any).opacity : undefined;
  let origEffects: ReadonlyArray<Effect> | undefined;

  if (origOpacity !== undefined && origOpacity !== 1) {
    (node as any).opacity = 1;
  }
  if (stripShadows && "effects" in node && props.shadow) {
    origEffects = (node as any).effects;
    (node as any).effects = origEffects!.map((e: Effect) =>
      e.type === "DROP_SHADOW" ? { ...e, visible: false } : e
    );
  }

  const svgData: Uint8Array = await node.exportAsync({
    format: "SVG",
    svgIdAttribute: true,
    svgOutlineText: true,
    svgSimplifyStroke: true,
  });

  if (origOpacity !== undefined && origOpacity !== 1) {
    (node as any).opacity = origOpacity;
  }
  if (origEffects) {
    (node as any).effects = origEffects;
  }

  let svg = "";
  const chunkSize = 8192;
  for (let k = 0; k < svgData.length; k += chunkSize) {
    const chunk = svgData.slice(k, k + chunkSize);
    svg += String.fromCharCode.apply(null, Array.from(chunk));
  }
  if (!svg || svg.length === 0) throw new Error("Exported SVG is empty");

  return { svg, props };
}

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
      message: "Please select something on the canvas to export",
    });
    return;
  }

  const exportableNodes = selection.filter(isSvgExportable);

  if (exportableNodes.length === 0) {
    figma.ui.postMessage({
      type: "selection-invalid",
      message:
        "Nothing here exports as SVG. Select text, a shape, a frame, group, component, or instance.",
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
    // Show setup instructions
    figma.ui.postMessage({
      type: "server-setup-info",
      message: "To use Server Mode, download the plugin files from GitHub and follow the README instructions."
    });
    return;
  }
  
  if (msg.type === "export-svg") {
    const mode = msg.mode || "server";
    const exportMask = msg.exportMask as boolean[] | undefined;
    const customFileNames = msg.customFileNames as string[] | undefined;
    const stripShadows = !!msg.stripShadows;
    const selection = figma.currentPage.selection;
    
    if (selection.length === 0) {
      figma.ui.postMessage({
        type: "error",
        message: "Please select something on the canvas to export",
      });
      return;
    }

    const exportableNodes = selection.filter(isSvgExportable);

    if (exportableNodes.length === 0) {
      figma.ui.postMessage({
        type: "error",
        message:
          "Nothing selected can export as SVG. Try text, a shape, frame, group, component, or instance.",
      });
      return;
    }
    
    try {
      type WorkItem = { node: (typeof exportableNodes)[number]; fileBase: string };
      const work: WorkItem[] = [];

      for (let i = 0; i < exportableNodes.length; i++) {
        if (
          exportMask &&
          exportMask.length === exportableNodes.length &&
          !exportMask[i]
        ) {
          continue;
        }
        const node = exportableNodes[i];
        let fileBase = node.name;
        if (
          customFileNames &&
          customFileNames.length === exportableNodes.length
        ) {
          const raw = customFileNames[i];
          if (raw != null && String(raw).trim() !== "") {
            fileBase = String(raw).trim();
          }
        }
        work.push({ node, fileBase });
      }

      if (work.length === 0) {
        figma.ui.postMessage({
          type: "error",
          message: "Select at least one item to export",
        });
        return;
      }

      const uniqueNames = uniqueSanitizedFileNames(work.map((w) => w.fileBase));
      const totalCount = work.length;

      figma.ui.postMessage({
        type: "status",
        message: `Exporting ${totalCount} item${totalCount > 1 ? "s" : ""}...`,
      });

      const isNative = mode === "keynote-native";
      const svgExports: Array<{ svg: string; name: string; nativeProps?: NativeProps }> = [];

      for (let j = 0; j < work.length; j++) {
        const { node } = work[j];
        const sanitizedName = uniqueNames[j];
        try {
          figma.ui.postMessage({
            type: "status",
            message: `Exporting ${j + 1}/${totalCount}: ${node.name}...`,
          });

          if (isNative) {
            const { svg, props } = await exportCleanSvg(
              node as SceneNode & { exportAsync: Function },
              stripShadows
            );
            svgExports.push({ svg, name: sanitizedName, nativeProps: props });
          } else {
            const svgData = await node.exportAsync({
              format: "SVG",
              svgIdAttribute: true,
              svgOutlineText: true,
              svgSimplifyStroke: true,
            });

            let svgString = "";
            const chunkSize = 8192;
            for (let k = 0; k < svgData.length; k += chunkSize) {
              const chunk = svgData.slice(k, k + chunkSize);
              svgString += String.fromCharCode.apply(null, Array.from(chunk));
            }
            if (!svgString || svgString.length === 0) {
              throw new Error("Exported SVG is empty");
            }
            svgExports.push({ svg: svgString, name: sanitizedName });
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          figma.ui.postMessage({
            type: "error",
            message: `Failed to export "${node.name}": ${errorMessage}`,
          });
        }
      }
      
      if (svgExports.length > 0) {
        if (mode === "download") {
          figma.ui.postMessage({
            type: "download-svgs",
            svgs: svgExports,
          });
        } else if (mode === "keynote-native") {
          figma.ui.postMessage({
            type: "native-svgs-exported",
            svgs: svgExports,
          });
        } else {
          figma.ui.postMessage({
            type: "svgs-exported",
            svgs: svgExports,
          });
        }
      } else {
        figma.ui.postMessage({
          type: "error",
          message: "No items were successfully exported",
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      figma.ui.postMessage({
        type: "error",
        message: `Export failed: ${errorMessage}`
      });
    }
  }
  
  if (msg.type === "resize") {
    const h = Math.min(Math.max(msg.height as number, 200), 800);
    figma.ui.resize(400, h);
  }

  if (msg.type === "close-plugin") {
    figma.closePlugin();
  }
};
