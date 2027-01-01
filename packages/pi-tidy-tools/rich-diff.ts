/**
 * Rich expanded diff rendering for edit/write, adapted from the vendored
 * pi-tool-display-intent diff renderer (see vendor/pi-tool-display-intent).
 */
import type { Component } from "@earendil-works/pi-tui";
import { renderEditDiffResult, renderWriteDiffResult } from "./vendor/pi-tool-display-intent/diff-renderer.js";
import { DEFAULT_TOOL_DISPLAY_CONFIG } from "./vendor/pi-tool-display-intent/types.js";

const DIFF_CONFIG = {
  ...DEFAULT_TOOL_DISPLAY_CONFIG,
  // Ctrl+O expansion asks for the whole diff, so do not re-limit it.
  expandedPreviewMaxRows: 0,
};

function textFromResult(result: any): string {
  const content = result?.content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((part: any) => part?.type === "text" && typeof part.text === "string")
    .map((part: any) => part.text)
    .join("\n");
}

function hasRemoval(diff: string): boolean {
  return diff.split("\n").some((line) => /^-\s*\d+[ |]/.test(line) || line.startsWith("--- "));
}

function toDiffTheme(theme: any): any {
  if (theme && typeof theme.fg === "function") return theme;
  return {
    fg: (_color: string, text: string) => text,
    bold: (text: string) => text,
  };
}

export function buildExpandedDiffComponent(
  name: string,
  args: Record<string, unknown>,
  result: any,
  theme: any
): Component | undefined {
  const diff =
    typeof result?.details?.diff === "string" ? result.details.diff : "";
  return buildDiffComponent(name, args, diff, textFromResult(result), theme);
}

/**
 * A diff component for one recorded turn change (`/diff` recap).
 * `write` entries carry no previous content, so they render as written content.
 */
export function buildRecapDiffComponent(
  change: { tool: string; path: string; diff: string },
  theme: any
): Component | undefined {
  return buildDiffComponent(change.tool, { path: change.path }, change.diff, "", theme);
}

function buildDiffComponent(
  name: string,
  args: Record<string, unknown>,
  diff: string,
  fallbackText: string,
  theme: any
): Component | undefined {
  if (name !== "edit" && name !== "write") return undefined;
  const filePath = typeof args.path === "string" ? args.path : undefined;
  const paint = toDiffTheme(theme);

  if (name === "edit") {
    if (!diff.trim()) return undefined;
    return renderEditDiffResult(
      { diff },
      { expanded: true, filePath },
      DIFF_CONFIG,
      paint,
      fallbackText
    );
  }

  if (typeof args.content === "string") {
    if (diff.trim() && hasRemoval(diff)) {
      return renderEditDiffResult(
        { diff },
        { expanded: true, filePath },
        DIFF_CONFIG,
        paint,
        fallbackText
      );
    }
    return renderWriteDiffResult(
      args.content,
      { expanded: true, filePath },
      DIFF_CONFIG,
      paint,
      fallbackText
    );
  }

  if (diff.trim()) {
    return renderEditDiffResult(
      { diff },
      { expanded: true, filePath },
      DIFF_CONFIG,
      paint,
      fallbackText
    );
  }
  return undefined;
}
