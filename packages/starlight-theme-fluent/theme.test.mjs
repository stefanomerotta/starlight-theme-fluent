import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import starlightFluent from './index.ts'
import { clampWidth, createPanelWidthsHeadScript } from './components/sash/sash.ts'
import { createFluentTablePlugin } from './plugins/tablePlugin.ts'
import { createFluentImagePlugin } from './plugins/imagePlugin.ts'
import { translations } from './translations.ts'
import { createSassEntrypoint, resolveThemeOptions } from './pluginConfig.ts'

const fluentTablePlugin = createFluentTablePlugin()
const fluentImagePlugin = createFluentImagePlugin()

const sassConfigValues = `
  config.layout(toc, desktop) config.layout(toc, mobile) config.layout(toc, position)
  config.layout(sidebar) config.layout(corners) config.layout(shadows) config.layout(panels)
  config.feature(sidebarFilter) config.feature(resizablePanels)
  config.feature(enhancedTables) config.feature(enhancedImages)
`

test('configures Sass with the selected theme options', async () => {
  const sass = await import('sass')
  const url = new URL('./styles/__generated-entrypoint.scss', import.meta.url)
  for (const [options, expected] of [
    [{}, 'splitted splitted right normal squared content-only islands true true true true'],
    [{ layout: { toc: { position: 'left' } } }, 'splitted splitted left normal squared content-only islands true true true true'],
    [{ layout: { toc: { desktop: 'merged' } } }, 'merged splitted right normal squared content-only islands true true true true'],
    [
      {
        layout: { toc: { desktop: 'merged', mobile: 'splitted', position: 'left' }, sidebar: 'subtle', corners: 'rounded', shadows: 'all', panels: 'standard' },
        features: { sidebarFilter: false, enhancedImages: false },
      },
      'merged splitted left subtle rounded all standard false true true false',
    ],
  ]) {
    const source = `${createSassEntrypoint(fileURLToPath(url), options)} .options { value: ${sassConfigValues}; }`
    const { css } = await sass.compileStringAsync(source, { url })
    assert.ok(css.includes(`value: ${expected};`))
  }
  for (const [options, error] of [
    [{ layout: { toc: { desktop: 'invalid', mobile: 'splitted', position: 'right' } } }, /Invalid layout\.toc\.desktop option/],
    [{ layout: { toc: { desktop: 'splitted', mobile: 'invalid', position: 'right' } } }, /Invalid layout\.toc\.mobile option/],
    [{ layout: { toc: { desktop: 'splitted', mobile: 'splitted', position: 'center' } } }, /Invalid layout\.toc\.position option/],
    [{ layout: { sidebar: 'invalid' } }, /Invalid layout\.sidebar option/],
    [{ layout: { corners: 'invalid' } }, /Invalid layout\.corners option/],
    [{ layout: { shadows: 'invalid' } }, /Invalid layout\.shadows option/],
    [{ layout: { panels: 'invalid' } }, /Invalid layout\.panels option/],
    [{ features: { sidebarFilter: 'yes' } }, /Invalid features\.sidebarFilter option/],
    [{ layout: null }, /Invalid layout option/],
    [{ features: null }, /Invalid features option/],
    [{ toc: { position: 'left' } }, /Unknown theme option: toc/],
    [{ layout: { tocc: { position: 'left' } } }, /Unknown layout option: tocc/],
    [{ layout: { toc: { postion: 'left' } } }, /Unknown layout\.toc option: postion/],
  ]) {
    assert.throws(() => createSassEntrypoint(fileURLToPath(url), options), error)
  }
})

test('resolves nested layout and feature defaults', () => {
  assert.deepEqual(resolveThemeOptions(), {
    layout: {
      toc: { desktop: 'splitted', mobile: 'splitted', position: 'right' },
      sidebar: 'normal',
      corners: 'squared',
      shadows: 'content-only',
      panels: 'islands',
    },
    features: { sidebarFilter: true, resizablePanels: true, enhancedTables: true, enhancedImages: true },
  })
  assert.deepEqual(resolveThemeOptions({ features: { sidebarFilter: false, enhancedImages: false } }).features, {
    sidebarFilter: false,
    resizablePanels: true,
    enhancedTables: true,
    enhancedImages: false,
  })
  assert.equal(resolveThemeOptions({ layout: { panels: 'standard' } }).layout.panels, 'standard')
})

test('applies the selected panels preset styles', async () => {
  const sass = await import('sass')
  const url = new URL('./styles/__generated-entrypoint.scss', import.meta.url)
  for (const [panels, enabled] of [['islands', false], ['standard', true]]) {
    const source = createSassEntrypoint(fileURLToPath(url), { layout: { panels } })
    const { css } = await sass.compileStringAsync(source, { url })
    assert.equal(/:root\s*\{[^}]*--fluent-sash-size:\s*6px;[^}]*\}/s.test(css), enabled)
    assert.equal(/\.sidebar-content\s*\{[^}]*border-inline-end:\s*1px solid var\(--fluent-border-color\)/s.test(css), enabled)
  }
})

test('configures corner radii independently from shadow presets', async () => {
  const sass = await import('sass')
  const url = new URL('./styles/__generated-entrypoint.scss', import.meta.url)
  for (const corners of ['rounded', 'squared']) {
    for (const shadows of ['none', 'content-only', 'all']) {
      const source = createSassEntrypoint(fileURLToPath(url), { layout: { corners, shadows } })
      const { css } = await sass.compileStringAsync(source, { url })
      const hasRoundedRadii = /--fluent-border-radius-lg:\s*24px/.test(css)
      const hasDisabledShadows = /--sl-shadow-md:\s*none/.test(css) && /--sl-shadow-lg:\s*none/.test(css)
      const hasDisabledLayoutShadow = /--fluent-layout-shadow:\s*none/.test(css)
      assert.equal(hasRoundedRadii, corners === 'rounded')
      assert.equal(hasDisabledShadows, shadows === 'none')
      assert.equal(hasDisabledLayoutShadow, shadows === 'content-only')
    }
  }
})

test('clamps a sash width to its caller-provided limits', () => {
  assert.equal(clampWidth(100, 192, 320), 192)
  assert.equal(clampWidth(250, 192, 320), 250)
  assert.equal(clampWidth(500, 192, 320), 320)
})

test('marks Sätteri tables as sources for the shared dialog', () => {
  const table = {
    type: 'element',
    tagName: 'table',
    properties: {},
    children: [{ type: 'element', tagName: 'tbody', properties: {}, children: [] }],
  }
  const wrapper = fluentTablePlugin.element.visit(table)
  const [button, viewport] = wrapper.children
  const renderedTable = viewport.children[0]

  assert.equal(wrapper.tagName, 'div')
  assert.deepEqual(wrapper.properties.className, ['fluent-table'])
  assert.equal(wrapper.properties.dataDialogSource, '')
  assert.equal(wrapper.properties.dataDialogContent, 'fluent-table--dialog')
  assert.equal(button.tagName, 'button')
  assert.equal(button.properties.dataDialogTrigger, '')
  assert.equal(button.properties.dataDialogLabel, 'Expanded table')
  assert.equal(button.children[0].value, 'Expand table')
  assert.equal(button.properties['aria-label'], undefined)
  assert.equal(button.properties['aria-haspopup'], 'dialog')
  assert.equal(button.properties['aria-expanded'], 'false')
  assert.equal(viewport.tagName, 'div')
  assert.deepEqual(viewport.properties.className, ['fluent-table__viewport'])
  assert.equal(renderedTable.tagName, 'table')
  assert.notEqual(renderedTable, table)
})

test('transforms tables regardless of their parent', () => {
  const table = { type: 'element', tagName: 'table', properties: {}, children: [] }
  assert.equal(fluentTablePlugin.element.visit(table).tagName, 'div')
})

test('marks only image links with #lightbox as dialog sources', () => {
  const image = { type: 'element', tagName: 'img', properties: { src: '/thumb.webp', alt: 'Example' }, children: [] }
  const link = { type: 'element', tagName: 'a', properties: { href: '/full.webp#lightbox' }, children: [image] }
  const result = fluentImagePlugin.element.visit(link)
  assert.equal(result.properties.dataImageDialogTrigger, '')
  assert.equal(result.properties.dataImageDialogSource, '')
  assert.equal(result.properties['aria-label'], 'Expand image: Example')
  assert.equal(result.properties['aria-haspopup'], 'dialog')
  assert.equal(result.properties['aria-expanded'], 'false')
  assert.equal(result.children[0].properties.src, '/thumb.webp')
  assert.equal(result.children[1].properties.hidden, true)
  assert.equal(result.children[1].children[0].properties.dataImageDialogContent, '')
  assert.equal(result.children[1].children[0].children[0].properties.src, '/full.webp')
  assert.equal(link.children.length, 1)
  const fragmentOnly = fluentImagePlugin.element.visit({ ...link, properties: { href: '#lightbox' } })
  assert.equal(fragmentOnly.children[1].children[0].children[0].properties.src, '/thumb.webp')
  assert.equal(fluentImagePlugin.element.visit({ ...link, properties: { href: '/full.webp' } }), undefined)
  assert.equal(fluentImagePlugin.element.visit({ ...link, children: [] }), undefined)
  assert.equal(fluentImagePlugin.element.visit(link, {
    parent: () => ({ type: 'mdxJsxFlowElement', name: 'Dialog', children: [] }),
  }), undefined)
})

test('keeps lightbox images contained and places the magnifier on the image', async () => {
  const sass = await import('sass')
  const { css } = await sass.compileAsync(fileURLToPath(new URL('./styles/components/_image.scss', import.meta.url)))
  assert.match(css, /\.fluent-image\s*\{[^}]*position: relative;[^}]*display: inline-flex;[^}]*cursor: zoom-in/s)
  assert.match(css, /\.fluent-image::before\s*\{[^}]*position: absolute;[^}]*inset-block-end: 4px;[^}]*inset-inline-end: 4px;[^}]*width: 40px;[^}]*height: 40px/s)
  assert.match(css, /\.fluent-image:hover::before\s*\{[^}]*opacity: 0\.4/s)
  assert.match(css, /\.fluent-image--dialog > :is\(picture, span\)\s*\{[^}]*display: contents/s)
  assert.match(css, /\.fluent-image--dialog img\s*\{[^}]*max-block-size: 100%;[^}]*inline-size: auto;[^}]*block-size: auto/s)
})

test('positions the dialog close control outside the surface', async () => {
  const sass = await import('sass')
  const { css } = await sass.compileAsync(fileURLToPath(new URL('./components/dialog/dialog.scss', import.meta.url)))
  const { css: imageCss } = await sass.compileAsync(fileURLToPath(new URL('./components/imageDialog/imageDialog.scss', import.meta.url)))
  assert.doesNotMatch(css, /:root|--sl-shadow-md\s*:/)
  assert.match(css, /\.fluent-dialog__close\s*\{[^}]*position: absolute;[^}]*top: 8px;[^}]*inset-inline-end: 8px/s)
  assert.match(css, /\.fluent-dialog__surface\s*\{[^}]*box-shadow: var\(--fluent-glow\)/s)
  assert.match(css, /\.fluent-dialog__close:focus-visible\s*\{[^}]*outline-offset: 1px/s)
  assert.doesNotMatch(css, /fluent-dialog__header/)
  assert.match(imageCss, /dialog\.fluent-image-dialog\s*\{[^}]*position: fixed/s)
  assert.match(imageCss, /\.fluent-image-dialog__close:focus-visible\s*\{[^}]*outline-offset: 1px/s)
})

test('adds the table HAST plugin to Sätteri without discarding existing plugins', () => {
  let integration
  starlightFluent().hooks['config:setup']({
    config: {},
    updateConfig: () => {},
    addIntegration: (value) => { if (value.name === 'starlight-fluent-tables') integration = value },
  })
  const existingPlugin = { name: 'existing-plugin' }
  const processor = { name: 'satteri', options: { hastPlugins: [existingPlugin] } }
  const warnings = []
  integration.hooks['astro:config:setup']({
    config: { markdown: { processor } },
    logger: { warn: (message) => warnings.push(message) },
  })

  const [existing, ...factories] = processor.options.hastPlugins
  assert.equal(existing, existingPlugin)
  assert.deepEqual(factories.map((factory) => factory({}).name), [fluentTablePlugin.name, fluentImagePlugin.name])
  assert.deepEqual(warnings, [])
})

test('injects plugin translations and localizes Markdown enhancements per document', () => {
  let injected
  starlightFluent().hooks['i18n:setup']({ injectTranslations: (value) => { injected = value } })
  assert.equal(injected, translations)
  assert.deepEqual(Object.keys(injected), ['en'])

  let integration
  const langs = []
  const overrides = {
    ...translations.en,
    'starlightFluent.table.expand': 'Open table',
    'starlightFluent.table.dialogLabel': 'Table details',
    'starlightFluent.image.expand': 'Open image: {{label}}',
    'starlightFluent.imageDialog.label': 'Picture',
  }
  starlightFluent().hooks['config:setup']({
    config: {},
    updateConfig: () => {},
    addIntegration: (value) => { if (value.name === 'starlight-fluent-tables') integration = value },
    absolutePathToLang: (path) => { langs.push(path); return 'fr' },
    useTranslations: (lang) => (key, options = {}) =>
      (lang === 'fr' ? overrides : translations.en)[key].replace(/\{\{(\w+)\}\}/g, (_, name) => options[name]),
  })
  const processor = { name: 'satteri', options: { hastPlugins: [] } }
  integration.hooks['astro:config:setup']({ config: { markdown: { processor } }, logger: { warn() {} } })
  const fileURL = pathToFileURL(resolve('docs/fr/page.md'))
  const [table, image] = processor.options.hastPlugins.map((factory) => factory({ fileURL }))

  const button = table.element.visit({ type: 'element', tagName: 'table', properties: {}, children: [] }).children[0]
  assert.equal(button.children[0].value, 'Open table')
  assert.equal(button.properties.dataDialogLabel, 'Table details')
  const img = { type: 'element', tagName: 'img', properties: { src: '/a.webp', alt: '' }, children: [] }
  const link = image.element.visit({ type: 'element', tagName: 'a', properties: { href: '#lightbox' }, children: [img] })
  assert.equal(link.properties['aria-label'], 'Open image: Picture')
  assert.equal(langs.length, 2)
})

test('skips table enhancement with a non-Sätteri Markdown processor', () => {
  let integration
  starlightFluent().hooks['config:setup']({
    config: {},
    updateConfig: () => {},
    addIntegration: (value) => { if (value.name === 'starlight-fluent-tables') integration = value },
  })
  const warnings = []
  integration.hooks['astro:config:setup']({
    config: { markdown: { processor: { name: 'custom', options: {} } } },
    logger: { warn: (message) => warnings.push(message) },
    injectScript: () => {},
  })
  assert.equal(warnings.length, 1)
})

test('registers only enabled Markdown enhancements and panel resizing', () => {
  for (const [features, expectedPlugins, expectPanelWidths] of [
    [{}, [fluentTablePlugin, fluentImagePlugin], true],
    [{ enhancedTables: false }, [fluentImagePlugin], true],
    [{ enhancedImages: false }, [fluentTablePlugin], true],
    [{ sidebarFilter: false, resizablePanels: false, enhancedTables: false, enhancedImages: false }, [], false],
  ]) {
    const integrations = []
    starlightFluent({ features }).hooks['config:setup']({
      config: {},
      updateConfig: () => {},
      addIntegration: (integration) => integrations.push(integration),
    })
    const markdown = integrations.find((integration) => integration.name === 'starlight-fluent-tables')
    assert.equal(Boolean(markdown), expectedPlugins.length > 0)
    assert.equal(integrations.some((integration) => integration.name === 'starlight-fluent-panel-widths'), expectPanelWidths)
    if (markdown) {
      const processor = { name: 'satteri', options: { hastPlugins: [] } }
      markdown.hooks['astro:config:setup']({ config: { markdown: { processor } }, logger: { warn() {} } })
      assert.deepEqual(processor.options.hastPlugins.map((factory) => factory({}).name), expectedPlugins.map((plugin) => plugin.name))
    }
  }
})

test('declares theme layout tokens and resolves their CSS references', async () => {
  const sass = await import('sass')
  const { css } = await sass.compileAsync(fileURLToPath(new URL('./styles/fluent.scss', import.meta.url)))
  assert.match(css, /:root\s*\{[^}]*--fluent-layout-spacing: 6px/)
  assert.match(css, /--fluent-layout-shadow: var\(--sl-shadow-md\)/)
  assert.match(css, /--sl-shadow-sm: none/)
  assert.match(css, /--sl-shadow-lg: 0 0 2px rgba\(0, 0, 0, 0\.12\), 0 4px 8px rgba\(0, 0, 0, 0\.14\)/)
  assert.match(css, /:root\[data-theme=dark\]\s*\{[^}]*--sl-shadow-md: 0 0 2px rgba\(0, 0, 0, 0\.24\)/)
  assert.match(css, /box-shadow: var\(--fluent-layout-shadow\)/)
})

test('restores valid saved widths in a head-inline script', () => {
  let integration
  starlightFluent().hooks['config:setup']({
    config: {},
    updateConfig: () => {},
    addIntegration: (value) => { if (value.name === 'starlight-fluent-panel-widths') integration = value },
  })

  integration.hooks['astro:config:setup']({
    injectScript(stage, script) {
      assert.equal(stage, 'head-inline')
      for (const [stored, expected] of [
        ['{"--sl-sidebar-width":360,"--fluent-toc-width":-1,"--unknown-width":200,"__proto__":100}', [['--sl-sidebar-width', '320px']]],
        ['{"--sl-sidebar-width":"300","--fluent-toc-width":275}', [['--fluent-toc-width', '275px']]],
        ['{"--fluent-toc-width":280,"--sl-sidebar-width":360}', [['--sl-sidebar-width', '320px'], ['--fluent-toc-width', '280px']]],
        ['invalid json', []],
        ['[]', []],
      ]) {
        const widths = new Map()
        const document = { documentElement: { style: { setProperty: widths.set.bind(widths) } } }
        const localStorage = { getItem: () => stored }
        const getComputedStyle = () => ({ fontSize: '16px' })
        runInNewContext(script, { document, localStorage, getComputedStyle })
        assert.deepEqual([...widths], expected)
      }
    },
  })
})

test('appends the Fluent stylesheet without replacing existing styles', () => {
  let config
  starlightFluent().hooks['config:setup']({
    config: { customCss: ['existing.css'] },
    updateConfig: (value) => { config = value },
    addIntegration: () => {},
  })
  assert.deepEqual(config.customCss, ['existing.css', './.astro/integrations/starlight-fluent-styles/fluent.scss'])
})

test('generates the configured stylesheet in the Astro codegen directory', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'starlight-fluent-'))
  try {
    let integration
    let middleware
    const options = {
      layout: { toc: { desktop: 'merged', mobile: 'splitted', position: 'left' }, sidebar: 'normal', corners: 'squared', panels: 'standard' },
      features: { resizablePanels: false, enhancedTables: false },
    }
    starlightFluent(options).hooks['config:setup']({
      config: {},
      updateConfig: () => {},
      addIntegration: (value) => { if (value.name === 'starlight-fluent-styles') integration = value },
    })
    integration.hooks['astro:config:setup']({
      createCodegenDir: () => pathToFileURL(`${directory}/`),
      addMiddleware: (value) => { middleware = value },
    })
    const file = join(directory, 'fluent.scss')
    const source = await readFile(file, 'utf8')
    const configPath = relative(directory, fileURLToPath(new URL('./styles/_config.scss', import.meta.url))).replaceAll('\\', '/')
    await writeFile(join(directory, 'consumer.scss'), `@use ${JSON.stringify(configPath)} as config; .consumer { value: ${sassConfigValues}; }`)
    await writeFile(file, `${source}@use './consumer.scss';\n`)
    const sass = await import('sass')
    const { css } = await sass.compileAsync(file)
    assert.match(css, /@layer starlight, fluent/)
    assert.match(css, /value: merged splitted left normal squared content-only standard true false false true;/)

    const generatedMiddleware = await import(`${pathToFileURL(middleware.entrypoint).href}?test=${Date.now()}`)
    const locals = {}
    const response = generatedMiddleware.onRequest({ locals }, () => 'next')
    assert.equal(response, 'next')
    assert.deepEqual(locals.starlightFluent, {
      layout: {
        toc: { desktop: 'merged', mobile: 'splitted', position: 'left' },
        sidebar: 'normal',
        corners: 'squared',
        shadows: 'content-only',
        panels: 'standard',
      },
      features: { sidebarFilter: true, resizablePanels: false, enhancedTables: false, enhancedImages: true },
    })
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('registers the sash layout alongside existing component overrides', () => {
  let config
  starlightFluent().hooks['config:setup']({
    config: { components: { Header: './Header.astro' } },
    updateConfig: (value) => { config = value },
    addIntegration: () => {},
  })
  assert.equal(config.components.PageFrame, fileURLToPath(new URL('./components/PageFrame.astro', import.meta.url)))
  assert.equal(config.components.TwoColumnContent, undefined)
  assert.equal(config.components.ThemeSelect, fileURLToPath(new URL('./components/ThemeSelect.astro', import.meta.url)))
  assert.equal(config.components.Header, './Header.astro')
})

test('defaults Expressive Code themes and terminal icon without overriding user choices', async () => {
  const expressiveCodeFor = (expressiveCode) => {
    let config
    starlightFluent().hooks['config:setup']({
      config: { expressiveCode },
      updateConfig: (value) => { config = value },
      addIntegration: () => {},
    })
    return config.expressiveCode
  }
  const svg = await readFile(new URL('./assets/terminal-icon.svg', import.meta.url), 'utf8')
  const styleOverrides = { frames: { terminalIcon: `url("data:image/svg+xml,${encodeURIComponent(svg)}")` } }
  assert.deepEqual(expressiveCodeFor(undefined), { themes: ['github-dark', 'github-light'], styleOverrides })
  assert.deepEqual(expressiveCodeFor(true), { themes: ['github-dark', 'github-light'], styleOverrides })
  assert.deepEqual(expressiveCodeFor({ tabWidth: 4 }), { tabWidth: 4, themes: ['github-dark', 'github-light'], styleOverrides })
  assert.deepEqual(expressiveCodeFor({ themes: ['dracula'] }), { themes: ['dracula'], styleOverrides })
  assert.deepEqual(expressiveCodeFor({ styleOverrides: { borderColor: 'red', frames: { terminalTitlebarDotsOpacity: '0.5' } } }), {
    themes: ['github-dark', 'github-light'],
    styleOverrides: { borderColor: 'red', frames: { ...styleOverrides.frames, terminalTitlebarDotsOpacity: '0.5' } },
  })
  const customOverrides = { borderColor: 'red', frames: { terminalIcon: 'url(custom.svg)', terminalTitlebarDotsOpacity: '0.5' } }
  assert.deepEqual(expressiveCodeFor({ styleOverrides: customOverrides }), {
    themes: ['github-dark', 'github-light'],
    styleOverrides: customOverrides,
  })
  assert.equal(expressiveCodeFor(false), false)
})

test('preserves explicit layout overrides', () => {
  let config
  starlightFluent().hooks['config:setup']({
    config: { components: { PageFrame: './CustomPageFrame.astro', TwoColumnContent: './CustomLayout.astro', ThemeSelect: './CustomThemeSelect.astro' } },
    updateConfig: (value) => { config = value },
    addIntegration: () => {},
  })
  assert.equal(config.components.PageFrame, './CustomPageFrame.astro')
  assert.equal(config.components.TwoColumnContent, './CustomLayout.astro')
  assert.equal(config.components.ThemeSelect, './CustomThemeSelect.astro')
})

test('renders both sashes inside the default page frame', async () => {
  const component = await readFile(new URL('./components/PageFrame.astro', import.meta.url), 'utf8')
  assert.match(component, /<DefaultPageFrame[^>]*>[\s\S]*<slot\s*\/>[\s\S]*<Sash\s*\{\.\.\.sashProperties\.sidebar\}[\s\S]*<Sash\s*\{\.\.\.sashProperties\.toc\}[\s\S]*<slot name="header" slot="header"\s*\/>[\s\S]*<slot name="sidebar" slot="sidebar"\s*\/>[\s\S]*<\/DefaultPageFrame>/)
  assert.match(component, /pluginConfig\.features\.resizablePanels && hasSidebar/)
  assert.match(component, /pluginConfig\.features\.resizablePanels && toc/)
  assert.match(component, /side=\{pluginConfig\.layout\.toc\.position === "left" \? "end" : "start"\}/)
  assert.match(component, /pluginConfig\.features\.enhancedTables && <Dialog \/>/)
  assert.match(component, /pluginConfig\.features\.enhancedImages && <ImageDialog \/>/)
  assert.match(component, /Astro\.locals\.starlightFluent/)
  assert.doesNotMatch(component, /as unknown as/)
})

test('renders the sidebar title filter only when enabled', async () => {
  const component = await readFile(new URL('./components/Sidebar.astro', import.meta.url), 'utf8')
  assert.match(component, /features\.sidebarFilter && <SidebarTextbox \/>/)
  assert.match(component, /Astro\.locals\.starlightFluent/)
})

test('ties the panel width script to the PageFrame override', () => {
  for (const [components, expected] of [
    [{ TwoColumnContent: './CustomLayout.astro' }, true],
    [{ PageFrame: './CustomPageFrame.astro' }, false],
  ]) {
    const integrations = []
    starlightFluent().hooks['config:setup']({
      config: { components },
      updateConfig: () => {},
      addIntegration: (integration) => integrations.push(integration),
    })
    assert.equal(integrations.some((integration) => integration.name === 'starlight-fluent-panel-widths'), expected)
  }
})

test('keeps sash styles independent from the Starlight layout', async () => {
  const sass = await import('sass')
  const { css } = await sass.compileAsync(fileURLToPath(new URL('./components/sash/sash.scss', import.meta.url)))
  assert.match(css, /\.fluent-sash\s*\{[^}]*width: var\(--fluent-sash-size\)/s)
  assert.doesNotMatch(css, /\.main-pane|data-property=--fluent-toc-width|anchor\(--fluent-sash-/)
  const url = new URL('./styles/__sash-test.scss', import.meta.url)
  const configured = await sass.compileStringAsync('@use "../components/sash/sash" with ($panels-gap: 9px);', { url })
  assert.match(configured.css, /\.fluent-sash\s*\{[^}]*width: var\(--fluent-sash-size\)/s)
})

test('keeps only shared sash variables in the default stylesheet', async () => {
  const sass = await import('sass')
  const { css } = await sass.compileAsync(fileURLToPath(new URL('./styles/fluent.scss', import.meta.url)))
  const { css: sashCss } = await sass.compileAsync(fileURLToPath(new URL('./components/sash/sash.scss', import.meta.url)))
  const script = await readFile(new URL('./components/sash/sash.ts', import.meta.url), 'utf8')
  assert.doesNotMatch(css, /--fluent-(?:panel|content|sidebar|toc)-min-width|--fluent-sash-gap/)
  assert.doesNotMatch(css, /fluent-sash-measure/)
  assert.match(css, /--fluent-sash-size:\s*var\(--fluent-layout-spacing\)/)
  assert.match(sashCss, /\.fluent-sash\s*\{[^}]*position: fixed/s)
  assert.match(sashCss, /\.fluent-sash\s*\{[^}]*position-anchor: var\(--fluent-sash-anchor\)/s)
  assert.doesNotMatch(css, /\.main-pane\s*\{[^}]*contain:\s*(?:paint|content|strict)/s)
  assert.match(sashCss, /\.fluent-sash\s*\{[^}]*width: var\(--fluent-sash-size\)/s)
  assert.match(sashCss, /\.fluent-sash::before\s*\{[^}]*width: var\(--fluent-sash-size\)/s)
  assert.match(css, /anchor-name: --fluent-sash-sidebar/)
  assert.match(css, /anchor-name: --fluent-sash-toc/)
  assert.match(sashCss, /\.fluent-sash\[data-side=start\][^{]*\{[^}]*left:\s*calc\(anchor\(left\)\s*-/s)
  assert.match(sashCss, /\.fluent-sash\[data-side=end\][^{]*\{[^}]*left:\s*calc\(anchor\(right\)\s*\+/s)
  assert.doesNotMatch(script, /sash\.style\.(?:left|top|height)\s*=/)
  assert.match(sashCss, /\.fluent-sash\.active::before/)
  assert.match(css, /\.right-sidebar-container\s*\{[^}]*flex-shrink: 0/s)
})

test('rejects removed token variants in Sass helpers', async () => {
  const sass = await import('sass')
  const url = new URL('./styles/__typography-test.scss', import.meta.url)
  for (const [call, error] of [
    ['spacing(xl)', /Unsupported spacing: xl/],
    ['font-weight(light)', /Unsupported font weight: light/],
    ['radius(square)', /Unsupported radius: square/],
    ['stroke(mega)', /Unsupported stroke: mega/],
    ['duration(slowest)', /Unsupported duration: slowest/],
  ]) {
    await assert.rejects(sass.compileStringAsync(`@use "./tokens"; .invalid { value: tokens.${call}; }`, { url }), error)
  }
})

test('maps LinkButton typography, appearances and states to Fluent CSS tokens', async () => {
  const sass = await import('sass')
  const { css } = await sass.compileAsync(fileURLToPath(new URL('./styles/components/_linkButton.scss', import.meta.url)))
  const rule = (selector) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const match = css.match(new RegExp(`(?:^|[\\n,])\\s*${escaped}(?=\\s*[,\\{])[^{}]*\\{([^}]*)\\}`))
    assert.ok(match, `Missing CSS rule: ${selector}`)
    return match[1]
  }
  const base = rule('.sl-link-button')
  assert.match(base, /font-size: var\(--sl-text-base\)/)
  assert.match(base, /font-weight: 600/)
  assert.match(base, /line-height: var\(--sl-line-height\)/)
  assert.match(base, /padding-block: 5px/)
  assert.match(base, /border: 1px solid var\(--fluent-border-color\)/)
  const button = '.sl-link-button'
  assert.match(rule(`${button}.primary`), /color: var\(--sl-color-black\)/)
  assert.match(rule(`${button}.primary`), /background: var\(--sl-color-text-accent\)/)
  assert.match(rule(`${button}.primary`), /border-color: var\(--sl-color-text-accent\)/)
  assert.match(rule(`${button}.primary:hover`), /background: var\(--sl-color-accent-high\)/)
  assert.match(rule(`${button}.secondary`), /background: var\(--sl-color-bg-nav\)/)
  assert.match(rule(`${button}.secondary:active:focus-visible`), /background: var\(--sl-color-gray-6\)/)
  assert.match(rule(`${button}.minimal:hover`), /background: var\(--sl-color-gray-6\)/)
  assert.match(rule(`${button}:focus-visible`), /outline-offset: 1px/)
})

test('restores widths using generic caller-provided CSS properties', () => {
  const widths = new Map()
  const document = { documentElement: { style: { setProperty: widths.set.bind(widths) } } }
  const localStorage = { getItem: () => '{"--custom-start-width":360,"--custom-end-width":280}' }
  const properties = [
    { property: '--custom-start-width', min: 12, max: 20 },
    { property: '--custom-end-width', min: 12, max: 20 },
  ]
  const script = createPanelWidthsHeadScript(properties)
  runInNewContext(script, { document, localStorage, getComputedStyle: () => ({ fontSize: '16px' }) })
  assert.deepEqual([...widths], [['--custom-start-width', '320px'], ['--custom-end-width', '280px']])
})
