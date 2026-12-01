const min = 12;
const max = 20;

export const sashProperties = {
  sidebar: { property: "--sl-sidebar-width", min, max },
  toc: { property: "--fluent-toc-width", min, max }
} as const;