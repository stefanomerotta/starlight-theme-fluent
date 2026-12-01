import { dirname, isAbsolute, relative } from "node:path";
import { fileURLToPath } from "node:url";

export interface TocConfig {
  desktop: "splitted" | "merged";
  mobile: "splitted" | "merged";
  position: "left" | "right";
}

export interface LayoutConfig {
  toc?: Partial<TocConfig>;
  sidebar?: "subtle" | "normal";
  corners?: "rounded" | "squared";
  shadows?: "none" | "all" | "content-only";
  panels?: "islands" | "standard";
}

export interface FeatureConfig {
  sidebarFilter?: boolean;
  resizablePanels?: boolean;
  enhancedTables?: boolean;
  enhancedImages?: boolean;
}

export interface ThemeOptions {
  layout?: Partial<LayoutConfig>;
  features?: Partial<FeatureConfig>;
}

export interface ResolvedLayoutConfig {
  toc: TocConfig;
  sidebar: NonNullable<LayoutConfig["sidebar"]>;
  corners: NonNullable<LayoutConfig["corners"]>;
  shadows: NonNullable<LayoutConfig["shadows"]>;
  panels: NonNullable<LayoutConfig["panels"]>;
}

export interface ResolvedFeatureConfig {
  sidebarFilter: boolean;
  resizablePanels: boolean;
  enhancedTables: boolean;
  enhancedImages: boolean;
}

export interface ResolvedThemeOptions {
  layout: ResolvedLayoutConfig;
  features: ResolvedFeatureConfig;
}

function assertKnownOptions(value: object, allowed: string[], path: string): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) throw new Error(`Unknown ${path} option: ${key}`);
  }
}

declare global {
  namespace App {
    interface Locals {
      starlightFluent: ResolvedThemeOptions;
    }
  }
}

export function resolveThemeOptions(options: ThemeOptions = {}): ResolvedThemeOptions {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new Error("Theme options must be an object");
  }
  assertKnownOptions(options, ["layout", "features"], "theme");
  const { layout = {}, features = {} } = options;
  if (!layout || typeof layout !== "object" || Array.isArray(layout)) {
    throw new Error("Invalid layout option: expected an object");
  }
  assertKnownOptions(layout, ["toc", "sidebar", "corners", "shadows", "panels"], "layout");
  if (!features || typeof features !== "object" || Array.isArray(features)) {
    throw new Error("Invalid features option: expected an object");
  }
  assertKnownOptions(features, ["sidebarFilter", "resizablePanels", "enhancedTables", "enhancedImages"], "features");
  const {
    sidebar = "normal",
    corners = "squared",
    shadows = "content-only",
    toc: tocOptions = {},
    panels = "islands"
  } = layout;
  if (!tocOptions || typeof tocOptions !== "object" || Array.isArray(tocOptions)) {
    throw new Error("Invalid layout.toc option: expected an object");
  }
  assertKnownOptions(tocOptions, ["desktop", "mobile", "position"], "layout.toc");
  const toc: TocConfig = {
    desktop: "splitted",
    mobile: "splitted",
    position: "right",
    ...tocOptions
  };

  if (!["splitted", "merged"].includes(toc.desktop))
    throw new Error(`Invalid layout.toc.desktop option: ${toc.desktop}`);
  if (!["splitted", "merged"].includes(toc.mobile)) throw new Error(`Invalid layout.toc.mobile option: ${toc.mobile}`);
  if (!["left", "right"].includes(toc.position)) throw new Error(`Invalid layout.toc.position option: ${toc.position}`);
  if (!["subtle", "normal"].includes(sidebar)) throw new Error(`Invalid layout.sidebar option: ${sidebar}`);
  if (!["rounded", "squared"].includes(corners)) throw new Error(`Invalid layout.corners option: ${corners}`);
  if (!["none", "all", "content-only"].includes(shadows)) throw new Error(`Invalid layout.shadows option: ${shadows}`);
  if (!["islands", "standard"].includes(panels)) throw new Error(`Invalid layout.panels option: ${panels}`);

  const resolvedFeatures: ResolvedFeatureConfig = {
    sidebarFilter: features.sidebarFilter ?? true,
    resizablePanels: features.resizablePanels ?? true,
    enhancedTables: features.enhancedTables ?? true,
    enhancedImages: features.enhancedImages ?? true
  };
  for (const [name, value] of Object.entries(resolvedFeatures)) {
    if (typeof value !== "boolean") throw new Error(`Invalid features.${name} option: ${value}`);
  }

  return { layout: { toc, sidebar, corners, shadows, panels }, features: resolvedFeatures };
}

export function createSassEntrypoint(entrypoint: string, options: ThemeOptions = {}): string {
  const { layout, features } = resolveThemeOptions(options);

  const sassPath = (path: string) => {
    const result = relative(dirname(entrypoint), fileURLToPath(new URL(path, import.meta.url)));
    if (isAbsolute(result)) throw new Error("Sass entrypoint and theme must be on the same drive");
    return result.replaceAll("\\", "/");
  };
  const sassMap = (values: Record<string, string | boolean>) =>
    `(${Object.entries(values).map(([key, value]) => `${key}: ${value}`).join(", ")})`;
  const layoutMap = sassMap({ ...layout, toc: sassMap({ ...layout.toc }) });
  const featuresMap = sassMap({ ...features });
  return `@use ${JSON.stringify(sassPath("./styles/_config.scss"))} as config with ($layout: ${layoutMap}, $features: ${featuresMap});\n@use ${JSON.stringify(sassPath("./styles/fluent.scss"))};\n`;
}
