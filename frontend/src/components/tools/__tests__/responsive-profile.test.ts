import { describe, expect, it } from "vitest";

import { resolveWorkspaceDensity, resolveWorkspaceViewportMode } from "@/components/tools/figma-workspace/responsive-profile";

describe("resolveWorkspaceDensity", () => {
  it("keeps the design baseline viewport in regular mode", () => {
    expect(resolveWorkspaceDensity({ width: 1536, height: 1024 })).toBe("regular");
  });

  it("uses compact mode for wide-but-short desktop viewports that cannot fit the full right rail", () => {
    expect(resolveWorkspaceDensity({ width: 1720, height: 960 })).toBe("compact");
  });

  it("uses compact mode for mainstream laptop screens that cannot fit the full workspace chrome", () => {
    expect(resolveWorkspaceDensity({ width: 1440, height: 900 })).toBe("compact");
  });

  it("keeps taller wide desktops in condensed mode before reaching the 1536 baseline", () => {
    expect(resolveWorkspaceDensity({ width: 1720, height: 980 })).toBe("condensed");
  });

  it("uses compact mode for smaller desktop canvases", () => {
    expect(resolveWorkspaceDensity({ width: 1280, height: 800 })).toBe("compact");
  });
});

describe("resolveWorkspaceViewportMode", () => {
  it("uses desktop mode for the baseline design viewport", () => {
    expect(resolveWorkspaceViewportMode({ width: 1536, height: 1024 })).toBe("desktop");
  });

  it("keeps mainstream laptop screens in desktop mode so the left rail stays visible", () => {
    expect(resolveWorkspaceViewportMode({ width: 1280, height: 820 })).toBe("desktop");
    expect(resolveWorkspaceViewportMode({ width: 1366, height: 768 })).toBe("desktop");
  });

  it("uses stacked mode only for tablet-width workspaces", () => {
    expect(resolveWorkspaceViewportMode({ width: 1024, height: 768 })).toBe("stacked");
    expect(resolveWorkspaceViewportMode({ width: 900, height: 1200 })).toBe("stacked");
  });

  it("uses mobile mode for phone-sized viewports", () => {
    expect(resolveWorkspaceViewportMode({ width: 390, height: 844 })).toBe("mobile");
  });
});
