<h1 align="center">Starlight Theme Fluent</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/starlight-theme-fluent"><img alt="Latest npm version" src="https://img.shields.io/npm/v/starlight-theme-fluent?label=npm&amp;logo=npm"></a>
  <a href="https://www.npmjs.com/package/starlight-theme-fluent"><img alt="Weekly npm downloads" src="https://img.shields.io/npm/dw/starlight-theme-fluent?label=downloads&amp;logo=npm"></a>
  <a href="https://github.com/stefanomerotta/starlight-theme-fluent/actions"><img alt="Build checks" src="https://img.shields.io/github/checks-status/stefanomerotta/starlight-theme-fluent/main?label=build%20checks&amp;logo=github"></a>
  <a href="https://github.com/stefanomerotta/starlight-theme-fluent/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/stefanomerotta/starlight-theme-fluent?logo=github"></a>
  <a href="https://github.com/stefanomerotta/starlight-theme-fluent/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/github/license/stefanomerotta/starlight-theme-fluent"></a>
</p>

<p align="center"><sub>The build checks badge reports status once CI is configured on <code>main</code>.</sub></p>

---

<p align="center">
  <a href="https://github.com/stefanomerotta/starlight-theme-fluent/blob/main/docs/src/content/docs/start-here/getting-started.mdx">GET STARTED</a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/stefanomerotta/starlight-theme-fluent/blob/main/docs/src/content/docs/start-here/customization.md">CONFIGURATION</a>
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

See the [getting started guide](https://github.com/stefanomerotta/starlight-theme-fluent/blob/main/docs/src/content/docs/start-here/getting-started.mdx) and [theme options](https://github.com/stefanomerotta/starlight-theme-fluent/blob/main/docs/src/content/docs/start-here/customization.md) for more details.

## Feedback

Report bugs or suggest improvements through the [issue tracker](https://github.com/stefanomerotta/starlight-theme-fluent/issues).

## License

[MIT](https://github.com/stefanomerotta/starlight-theme-fluent/blob/main/LICENSE)

## Support

Support this project through [GitHub Sponsors](https://github.com/sponsors/stefanomerotta).
