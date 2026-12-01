<h1 align="center">Starlight Theme Fluent</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/starlight-theme-fluent"><img alt="Latest npm version" src="https://img.shields.io/npm/v/starlight-theme-fluent?label=npm&amp;logo=npm"></a>
  <a href="https://www.npmjs.com/package/starlight-theme-fluent"><img alt="Weekly npm downloads" src="https://img.shields.io/npm/dw/starlight-theme-fluent?label=downloads&amp;logo=npm"></a>
  <a href="https://github.com/stefanomerotta/starlight-theme-fluent/actions/workflows/publish-npm.yml"><img alt="Publish to npm status" src="https://github.com/stefanomerotta/starlight-theme-fluent/actions/workflows/publish-npm.yml/badge.svg?branch=main&amp;event=push"></a>
  <a href="https://github.com/stefanomerotta/starlight-theme-fluent/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/stefanomerotta/starlight-theme-fluent?logo=github"></a>
  <a href="https://github.com/stefanomerotta/starlight-theme-fluent/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/github/license/stefanomerotta/starlight-theme-fluent"></a>
</p>

---

<p align="center">
  <a href="https://stefanomerotta.github.io/starlight-theme-fluent/start-here/getting-started/">GET STARTED</a>
  &nbsp;&middot;&nbsp;
  <a href="https://stefanomerotta.github.io/starlight-theme-fluent/start-here/customization/">CONFIGURATION</a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/stefanomerotta/starlight-theme-fluent/issues">ISSUES</a>
</p>

---

A [Starlight](https://starlight.astro.build/) theme inspired by Microsoft's Fluent 2 design system, with light and dark modes. It includes configurable layouts, resizable panels, a sidebar filter, enhanced tables and image dialogs, and full-width options for tables and code blocks.

<p align="center">
  <img src="https://raw.githubusercontent.com/stefanomerotta/starlight-theme-fluent/main/packages/starlight-theme-fluent/theme-preview.png" alt="Getting Started page with the light theme at the top left and the dark theme at the bottom right" width="900">
</p>

---

## Setup

With an existing Starlight project, install the theme and its Sass peer dependency:

```sh
npm install starlight-theme-fluent sass-embedded
```

Add the plugin to `astro.config.mjs`:

```js
import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import starlightFluent from 'starlight-theme-fluent'

export default defineConfig({
  integrations: [
    starlight({
      title: 'My Docs',
      plugins: [starlightFluent()],
    }),
  ],
})
```

See the [getting started guide](https://stefanomerotta.github.io/starlight-theme-fluent/start-here/getting-started/) and [theme options](https://stefanomerotta.github.io/starlight-theme-fluent/start-here/customization/) for more details.

## Documentation site

The [documentation site](https://stefanomerotta.github.io/starlight-theme-fluent/) is built from `docs/` and deployed to GitHub Pages by the **Deploy docs to GitHub Pages** workflow. To enable it, select **GitHub Actions** under **Settings → Pages → Source** in the repository.

## Feedback

Report bugs or suggest improvements through the [issue tracker](https://github.com/stefanomerotta/starlight-theme-fluent/issues).

## License

[MIT](https://github.com/stefanomerotta/starlight-theme-fluent/blob/main/LICENSE)

## Support

Support this project through [GitHub Sponsors](https://github.com/sponsors/stefanomerotta).
