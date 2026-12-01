export type LayoutExtend = "none" | "all" | "table" | "code";

export const storageKey = "starlight-fluent:layout-extend:v1";
export const layoutExtendValues: readonly LayoutExtend[] = ["none", "all", "table", "code"];
export const toggleIds = { table: "full-width-tables", code: "full-width-code-blocks" } as const;

export function toLayoutExtend(table: boolean, code: boolean): LayoutExtend {
  if (table && code) {
    return "all";
  } else if (table) {
    return "table";
  }
  return code ? "code" : "none";
}

export function readLayoutExtend(): LayoutExtend {
  try {
    const value = localStorage.getItem(storageKey);
    return layoutExtendValues.includes(value as LayoutExtend) ? (value as LayoutExtend) : "none";
  } catch {
    return "none";
  }
}

export function applyLayoutExtend(page: HTMLElement, value: LayoutExtend): void {
  page.dataset.layoutExtend = value;
  for (const [key, toggleId] of Object.entries(toggleIds)) {
    const input = page.querySelector<HTMLInputElement>(`[data-fluent-toggle][data-toggle-id="${toggleId}"] input`);
    if (input) {
      input.checked = value === "all" || value === key;
    }
  }
}

export function createLayoutExtendScript(): string {
  return `(() => {
  const storageKey = ${JSON.stringify(storageKey)};
  const layoutExtendValues = ${JSON.stringify(layoutExtendValues)};
  const toggleIds = ${JSON.stringify(toggleIds)};
  const readLayoutExtend = ${readLayoutExtend.toString()};
  const applyLayoutExtend = ${applyLayoutExtend.toString()};
  const page = document.currentScript?.closest(".page");
  if (page) applyLayoutExtend(page, readLayoutExtend());
})();`;
}
