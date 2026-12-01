---
title: Preset combinations
---

These examples combine configuration options to produce layouts inspired by familiar Microsoft products. They are starting points, not built-in named presets: pass the options object to `starlightFluent()` and adjust any value to suit your site.

Each screenshot shows the Cards example at the Link card section, including the footer, so the layout and shadows can be compared.

## OneNote

```js
starlightFluent({
  layout: {
    toc: { desktop: 'merged', mobile: 'merged', position: 'left' },
    sidebar: 'subtle',
    corners: 'squared',
    shadows: 'content-only',
    panels: 'islands',
  },
  features: {
    sidebarFilter: false,
  },
})
```

The screenshot uses this accent palette in the site's custom stylesheet:

```css
/* Dark mode colors. */
:root {
  --sl-color-accent-low: #2e193d;
  --sl-color-accent: #8d36c2;
  --sl-color-accent-high: #d6bdec;
}

/* Light mode colors. */
:root[data-theme='light'] {
  --sl-color-accent-low: #e1cef2;
  --sl-color-accent: #8f39c5;
  --sl-color-accent-high: #421f5a;
}
```

[![OneNote and Outlook inspired layout](/presets/onenote-outlook.jpg)](#lightbox)

## VS Code

```js
starlightFluent({
  layout: {
    toc: { desktop: 'splitted', mobile: 'splitted', position: 'right' },
    sidebar: 'normal',
    corners: 'squared',
    shadows: 'content-only',
    panels: 'islands',
  },
  features: {
    sidebarFilter: false,
  },
})
```

The screenshot uses this palette in the site's custom stylesheet:

```css
/* Dark mode colors. */
:root {
  --sl-color-accent-low: #10243e;
  --sl-color-accent: #0f67c8;
  --sl-color-accent-high: #b1cbed;
}

/* Light mode colors. */
:root[data-theme='light'] {
  --sl-color-accent-low: #c5d9f3;
  --sl-color-accent: #1269ca;
  --sl-color-accent-high: #10325c;
  --sl-color-bg: #e5e5e5;
  --sl-color-bg-sidebar: #f3f3f3;
}
```

[![VS Code inspired layout](/presets/vscode.jpg)](#lightbox)

## Copilot

```js
starlight({
  tableOfContents: false,
  plugins: [
    starlightFluent({
      layout: {
        toc: { desktop: 'splitted', mobile: 'splitted', position: 'right' },
        sidebar: 'normal',
        corners: 'rounded',
        shadows: 'none',
        panels: 'standard',
      },
      features: {
        sidebarFilter: false,
      },
    }),
  ],
})
```

The screenshot uses this palette in the site's custom stylesheet:

```css
:root {
  --sl-color-bg: var(--sl-color-black);
}

/* Dark mode colors. */
:root {
  --sl-color-accent-low: #242424;
  --sl-color-accent: #6a6a6a;
  --sl-color-accent-high: #c8c8c8;
}

/* Light mode colors. */
:root[data-theme='light'] {
  --sl-color-accent-low: #d7d7d7;
  --sl-color-accent: #6b6b6b;
  --sl-color-accent-high: #323232;
}
```

[![Copilot inspired layout](/presets/copilot.jpg)](#lightbox)

## Fluent 2

```js
starlightFluent({
  layout: {
    toc: { desktop: 'splitted', mobile: 'splitted', position: 'right' },
    sidebar: 'normal',
    corners: 'squared',
    shadows: 'all',
    panels: 'islands',
  },
})
```

[![Fluent 2 inspired layout](/presets/fluent2.jpg)](#lightbox)

## Microsoft Learn

```js
starlightFluent({
  layout: {
    toc: { desktop: 'merged', mobile: 'merged', position: 'right' },
    sidebar: 'normal',
    corners: 'squared',
    shadows: 'none',
    panels: 'standard',
  },
})
```

[![Microsoft Learn inspired layout](/presets/ms-learn.jpg)](#lightbox)

For details and individual comparisons, see [Layout options](/customizations/configuration-options/). The option structure, defaults, and feature toggles are listed in [Customization: Theme options](/start-here/customization/#theme-options).