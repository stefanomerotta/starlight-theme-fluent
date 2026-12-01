const en = {
  "starlightFluent.header.settings": "Settings",
  "starlightFluent.header.fullWidthTables": "Full-width tables",
  "starlightFluent.header.fullWidthCodeBlocks": "Full-width code blocks",
  "starlightFluent.sidebarFilter.label": "Filter by title",
  "starlightFluent.sidebarFilter.clear": "Clear filter",
  "starlightFluent.sidebarFilter.noMatches": "No matching titles",
  "starlightFluent.dialog.label": "Dialog",
  "starlightFluent.dialog.close": "Close",
  "starlightFluent.table.expand": "Expand table",
  "starlightFluent.table.dialogLabel": "Expanded table",
  "starlightFluent.image.expand": "Expand image: {{label}}",
  "starlightFluent.imageDialog.label": "Image",
  "starlightFluent.imageDialog.close": "Close image",
  "starlightFluent.imageDialog.viewer": "Image viewer",
  "starlightFluent.imageDialog.zoomControls": "Image zoom controls",
  "starlightFluent.imageDialog.zoomOut": "Zoom out",
  "starlightFluent.imageDialog.zoomIn": "Zoom in",
  "starlightFluent.imageDialog.resetZoom": "Reset zoom",
  "starlightFluent.imageDialog.reset": "Reset"
};

export type TranslationKey = keyof typeof en;
export type Translate = (key: TranslationKey, options?: Record<string, string>) => string;

export const translations: Record<string, Record<TranslationKey, string>> = {
  en
};

export const defaultTranslate: Translate = (key, options = {}) =>
  en[key].replace(/\{\{(\w+)\}\}/g, (match, name: string) => options[name] ?? match);
