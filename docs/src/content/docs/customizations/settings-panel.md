---
title: Settings Panel
---

The header includes a **Settings** button, on the right of the default Starlight header, that opens a panel of reader preferences.

## Layout

The panel controls how wide [Enhanced Tables](/customizations/tables/) and [Enhanced Code Blocks](/customizations/code-blocks/) can grow:

- **Full-width tables**: tables use the full page width.
- **Full-width code blocks**: code blocks use the full page width.

[![The Settings panel toggles widening a table and a code block beyond the reading column](/settings-panel.gif)](#lightbox)

The choice is saved in `localStorage` and restored on every page load, before the page is displayed. Changes are also synchronized across open tabs.

The current state is exposed on the `.page` element as `data-layout-extend`:

- `none`: both settings are off.
- `table`: only full-width tables is on.
- `code`: only full-width code blocks is on.
- `all`: both settings are on.
