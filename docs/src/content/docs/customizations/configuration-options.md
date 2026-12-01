---
title: Layout options
---

Configure the theme by passing an options object to `starlightFluent()` in your Starlight configuration. Each comparison below shows the same site built with the indicated value. Other settings remain at their defaults unless noted.

For the complete option structure, defaults, and feature toggles, see [Customization: Theme options](/start-here/customization/#theme-options).

All options are optional. Layout defaults are `toc: { desktop: 'splitted', mobile: 'splitted', position: 'right' }`, `sidebar: 'normal'`, `corners: 'squared'`, `shadows: 'content-only'`, and `panels: 'islands'`. Theme features are enabled by default.

See [Preset combinations](/customizations/presets/) for complete configuration examples.

## Desktop table of contents

`toc.desktop` controls whether the desktop table of contents is separated from or joined to the content panel. This setting applies from `72rem`.

```js
starlightFluent({ layout: { toc: { desktop: 'merged' } } })
```

**`splitted` (default)**

[![Desktop with separate content and table of contents panels](/configuration-options/default-desktop.jpg)](#lightbox)

**`merged`**

[![Desktop with joined content and table of contents panels](/configuration-options/toc-desktop-merged.jpg)](#lightbox)

## Mobile table of contents

`toc.mobile` controls whether the mobile table of contents is separated from or joined to the content panel below `72rem`.

```js
starlightFluent({ layout: { toc: { mobile: 'merged' } } })
```

<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; align-items: start;">
<div style="margin: 0;">

**`splitted` (default)**

[![Mobile with separate content and table of contents panels](/configuration-options/default-mobile.jpg)](#lightbox)

</div>
<div style="margin: 0;">

**`merged`**

[![Mobile with joined content and table of contents panels](/configuration-options/toc-mobile-merged.jpg)](#lightbox)

</div>
</div>

## Table of contents position

`toc.position` places the desktop table of contents on the right or left side of the main content.

```js
starlightFluent({ layout: { toc: { position: 'left' } } })
```

**`right` (default)**

[![Desktop table of contents on the right](/configuration-options/default-desktop.jpg)](#lightbox)

**`left`**

[![Desktop table of contents on the left](/configuration-options/toc-position-left.jpg)](#lightbox)

## Sidebar

`sidebar` selects the standard or subdued sidebar appearance. These screenshots use `shadows: 'all'` to make the difference easier to see.

```js
starlightFluent({ layout: { sidebar: 'subtle' } })
```

**`normal` (default)**

[![Standard sidebar appearance](/configuration-options/sidebar-normal.jpg)](#lightbox)

**`subtle`**

[![Subdued sidebar appearance](/configuration-options/sidebar-subtle.jpg)](#lightbox)

## Corners

`corners` selects the base radii or larger rounded radii for the layout and components.

```js
starlightFluent({ layout: { corners: 'rounded' } })
```

**`squared` (default)**

[![Default panel and component corner radii](/configuration-options/default-desktop.jpg)](#lightbox)

**`rounded`**

[![Larger rounded panel and component corners](/configuration-options/corners-rounded.jpg)](#lightbox)

## Shadows

`shadows` controls layout and Starlight shadow presets. `content-only` disables the layout-panel shadow; `all` leaves it enabled; `none` sets the medium and large Starlight shadow variables to `none`. Dialog glow uses the separate `--fluent-glow` token.

```js
starlightFluent({ layout: { shadows: 'all' } })
```

**`content-only` (default)**

[![Default content-only shadow preset](/configuration-options/shadows-content-only.jpg)](#lightbox)

**`all`**

[![Layout panels with all shadows enabled](/configuration-options/shadows-all.jpg)](#lightbox)

**`none`**

[![Layout with Starlight medium and large shadows disabled](/configuration-options/shadows-none.jpg)](#lightbox)

## Panel style

`panels` selects between separated island-like panels and a continuous standard layout. `islands` is the default and uses the configured panel spacing, corners, and shadows. `standard` removes panel gaps and layout shadows, squares the panel corners, and adds dividers between the sidebar, header, and table of contents.

```js
starlightFluent({ layout: { panels: 'standard' } })
```

See [Customization](/start-here/customization/) for CSS custom properties and additional theme settings.