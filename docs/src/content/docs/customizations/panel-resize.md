---
title: Resizable Panels
---

The sidebar and desktop table of contents each have a resize handle between the panel and the main content. Drag a handle with the primary mouse button or touch to change its width. The animation shows the sidebar handle first, followed by the table of contents handle.

The handles are controlled by `features.resizablePanels`, which defaults to `true`. Set it to `false` to disable resizing; see [Customization: Theme options](/start-here/customization/#theme-options) for the configuration reference.

![The sidebar and table of contents panels being resized with their handles](/panel-resize.gif)

## Reset and persistence

Double-click a handle to restore its panel's default width. Canceling a pointer gesture keeps the previous width.

Customized widths are saved in `localStorage` under `starlight-fluent:panel-widths:v1` and restored across page navigation and browser sessions. If storage is unavailable, resizing still works for the current page.

## Availability and limits

The sidebar handle is available from `50rem`; the table of contents handle is available from `72rem` when the corresponding panel is visible. Both panels are limited to widths between `12rem` and `20rem`, measured using the root font size.

The handles use CSS anchor positioning and require a browser that supports `anchor()`. Their color can be customized with `--fluent-sash-color`; their default width follows `--fluent-layout-spacing`. See [Customization](/start-here/customization/) for other theme and CSS options.