import { expect, test } from '@playwright/test'

const storageKey = 'starlight-fluent:panel-widths:v1'
const properties = { sidebar: '--sl-sidebar-width', toc: '--fluent-toc-width' }
const sashSelector = (name) => `.fluent-sash[data-property="${properties[name] ?? name}"]`

async function dragBy(page, sash, delta) {
  const pointerBox = await sash.boundingBox()
  const x = pointerBox.x + pointerBox.width / 2
  const y = pointerBox.y + pointerBox.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await expect(sash).toHaveClass(/active/)
  await page.mouse.move(x + delta, y, { steps: 5 })
  await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/start-here/getting-started/')
  await page.evaluate((key) => localStorage.removeItem(key), storageKey)
  await page.reload()
})

test('resizes both panels with the pointer and restores their widths', async ({ page }) => {
  const saved = {}
  for (const [name, direction] of [['sidebar', 1], ['toc', -1]]) {
    const sash = page.locator(sashSelector(name))
    await expect(sash).toBeVisible()
    const initial = Number(await sash.getAttribute('aria-valuenow'))
    const max = Number(await sash.getAttribute('aria-valuemax'))
    const delta = Math.min(40, max - initial)
    const box = await sash.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + 100)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + delta * direction, box.y + 100, { steps: 5 })
    await page.mouse.up()
    await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
    saved[name] = initial + delta
  }

  await page.reload()
  for (const name of ['sidebar', 'toc']) {
    await expect(page.locator(sashSelector(name))).toHaveAttribute('aria-valuenow', String(saved[name]))
  }
  await page.goto('/examples/tabs/')
  for (const name of ['sidebar', 'toc']) {
    await expect(page.locator(sashSelector(name))).toHaveAttribute('aria-valuenow', String(saved[name]))
  }
})

test('resizes a panel with a touch pointer', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  const width = await sash.evaluate((element) => {
    let captured = false
    Object.defineProperties(element, {
      setPointerCapture: { value: () => { captured = true } },
      hasPointerCapture: { value: () => captured },
      releasePointerCapture: { value: () => { captured = false } },
    })
    const box = element.getBoundingClientRect()
    const pointer = { pointerId: 7, pointerType: 'touch', isPrimary: true, clientY: box.top + box.height / 2 }
    element.dispatchEvent(new PointerEvent('pointerdown', { ...pointer, button: 0, clientX: box.left + box.width / 2, bubbles: true, cancelable: true }))
    element.dispatchEvent(new PointerEvent('pointermove', { ...pointer, button: -1, buttons: 1, clientX: box.left + box.width / 2 + 20, bubbles: true }))
    element.dispatchEvent(new PointerEvent('pointerup', { ...pointer, button: 0, clientX: box.left + box.width / 2 + 20, bubbles: true }))
    return Number(element.getAttribute('aria-valuenow'))
  })
  expect(width).toBe(initial + 20)
})

test('does not rescan stable anchors during resize bursts', async ({ page }) => {
  await expect(page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')).toBeVisible()
  const scans = await page.evaluate(async () => {
    const marker = document.querySelector('.main-pane h1')
    const getComputedStyle = window.getComputedStyle
    let count = 0
    window.getComputedStyle = function (element, pseudo) {
      if (element === marker) count++
      return getComputedStyle.call(this, element, pseudo)
    }
    for (let event = 0; event < 12; event++) window.dispatchEvent(new Event('resize'))
    await new Promise((resolve) => setTimeout(resolve, 150))
    window.getComputedStyle = getComputedStyle
    return count
  })
  expect(scans).toBe(0)
})

test('does not remeasure panels on viewport resize when their layout is unchanged', async ({ page }) => {
  await expect(page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')).toBeVisible()
  await page.evaluate(() => {
    const anchors = new Set(
      [...document.querySelectorAll('.fluent-sash')]
        .map((sash) => document.getElementById(sash.getAttribute('aria-controls')))
    )
    const original = Element.prototype.getBoundingClientRect
    window.__sashAnchorMeasureCount = 0
    window.__restoreSashRect = original
    Element.prototype.getBoundingClientRect = function () {
      if (anchors.has(this)) window.__sashAnchorMeasureCount++
      return original.call(this)
    }
  })

  for (const width of [1400, 1420, 1380, 1440, 1410]) {
    await page.setViewportSize({ width, height: 900 })
  }
  const measurements = await page.evaluate(() => {
    Element.prototype.getBoundingClientRect = window.__restoreSashRect
    return window.__sashAnchorMeasureCount
  })
  expect(measurements).toBe(0)
})

test('hides sashes at their responsive breakpoints', async ({ page }) => {
  const sidebar = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  const toc = page.locator('.fluent-sash[data-property="--fluent-toc-width"]')
  await expect(sidebar).toBeVisible()
  await expect(toc).toBeVisible()
  await page.setViewportSize({ width: 1000, height: 900 })
  await expect(sidebar).toBeVisible()
  await expect(toc).toBeHidden()
  await page.setViewportSize({ width: 390, height: 900 })
  await expect(sidebar).toBeHidden()
  await expect(toc).toBeHidden()
})

test('hides the sash dots after the page becomes idle', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  await page.mouse.move(700, 450)
  await expect(page.locator('.page')).toHaveAttribute('data-fluent-sash-idle', '', { timeout: 3500 })
  const idleState = await sash.evaluate((element) => ({
    pageContains: document.querySelector('.page').contains(element),
    idleAncestor: Boolean(element.closest('[data-fluent-sash-idle]')),
    hovered: element.classList.contains('hover'),
    active: element.classList.contains('active'),
    focused: element.matches(':focus-visible'),
  }))
  expect(idleState).toEqual({ pageContains: true, idleAncestor: true, hovered: false, active: false, focused: false })
  await expect.poll(() => sash.evaluate((element) => getComputedStyle(element, '::after').opacity)).toBe('0')
})

test('cancels a drag and resets it with a double click', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  const box = await sash.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + 100)
  await page.mouse.down()
  const delta = Math.min(40, Number(await sash.getAttribute('aria-valuemax')) - initial)
  await page.mouse.move(box.x + box.width / 2 + delta, box.y + 100, { steps: 5 })
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
  await sash.dispatchEvent('pointercancel', { pointerId: 1, bubbles: true })
  await page.mouse.up()
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial))

  const resetBox = await sash.boundingBox()
  await page.mouse.move(resetBox.x + resetBox.width / 2, resetBox.y + 100)
  await page.mouse.down()
  await page.mouse.move(resetBox.x + resetBox.width / 2 + 20, resetBox.y + 100)
  await page.mouse.up()
  await expect(sash).not.toHaveAttribute('aria-valuenow', String(initial))
  await sash.dblclick()
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial))
})

test('clamps restored widths to the limits supplied by each sash', async ({ page }) => {
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ '--sl-sidebar-width': 500, '--fluent-toc-width': 500 })), storageKey)
  await page.reload()
  const sidebar = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  const toc = page.locator('.fluent-sash[data-property="--fluent-toc-width"]')
  const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))
  for (const sash of [sidebar, toc]) {
    await expect(sash).toHaveAttribute('data-min', '12')
    await expect(sash).toHaveAttribute('data-max', '20')
    await expect(sash).toHaveAttribute('aria-valuemin', String(12 * rem))
    await expect(sash).toHaveAttribute('aria-valuemax', String(20 * rem))
    await expect(sash).toHaveAttribute('aria-valuenow', String(20 * rem))
  }
})

test('does not require a main pane to initialize sash limits', async ({ page }) => {
  await page.evaluate(() => {
    document.dispatchEvent(new Event('astro:before-swap'))
    document.querySelector('.main-pane').remove()
    document.dispatchEvent(new Event('astro:page-load'))
    document.dispatchEvent(new Event('astro:page-load'))
  })
  for (const name of ['sidebar', 'toc']) {
    const sash = page.locator(sashSelector(name))
    await expect(sash).toBeVisible()
    await expect(sash).toHaveAttribute('aria-valuemin', '192')
    await expect(sash).toHaveAttribute('aria-valuemax', '320')
  }
  const sidebar = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  const initial = Number(await sidebar.getAttribute('aria-valuenow'))
  await dragBy(page, sidebar, 10)
  await expect(sidebar).toHaveAttribute('aria-valuenow', String(initial + 10))
})

test('synchronizes widths across tabs', async ({ page, context }) => {
  const secondPage = await context.newPage()
  await secondPage.goto('/start-here/getting-started/')
  const first = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  const second = secondPage.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(first).toBeVisible()
  await expect(second).toBeVisible()
  const initial = Number(await first.getAttribute('aria-valuenow'))
  const delta = Math.min(50, Number(await first.getAttribute('aria-valuemax')) - initial)
  await page.bringToFront()
  await dragBy(page, first, delta)
  await expect(first).toHaveAttribute('aria-valuenow', String(initial + delta))
  await secondPage.bringToFront()
  await expect(second).toHaveAttribute('aria-valuenow', String(initial + delta))
})

test('reinitializes without duplicating handlers after Astro navigation', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  await page.evaluate(() => {
    document.dispatchEvent(new Event('astro:before-swap'))
    document.dispatchEvent(new Event('astro:page-load'))
  })
  await expect(sash).toBeVisible()
  const delta = Math.min(10, Number(await sash.getAttribute('aria-valuemax')) - initial)
  await dragBy(page, sash, delta)
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
})

test('commits an active drag before restoring the incoming document', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  const delta = Math.min(40, Number(await sash.getAttribute('aria-valuemax')) - initial)
  const box = await sash.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + 100)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + delta, box.y + 100, { steps: 5 })
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
  const incomingWidth = await page.evaluate(() => {
    const incoming = document.implementation.createHTMLDocument('')
    document.dispatchEvent(Object.assign(new Event('astro:before-swap'), { newDocument: incoming }))
    return incoming.documentElement.style.getPropertyValue('--sl-sidebar-width')
  })
  await page.mouse.up()
  expect(incomingWidth).toBe(`${initial + delta}px`)
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key))['--sl-sidebar-width'], storageKey)).toBe(initial + delta)
})

test('resizes even when browser storage is unavailable', async ({ page }) => {
  await page.addInitScript((key) => {
    const getItem = Storage.prototype.getItem
    const setItem = Storage.prototype.setItem
    Storage.prototype.getItem = function (name) {
      if (name === key) throw new Error('Storage unavailable')
      return getItem.call(this, name)
    }
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new Error('Storage unavailable')
      return setItem.call(this, name, value)
    }
  }, storageKey)
  await page.reload()
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  await dragBy(page, sash, 10)
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + 10))
})

test('preserves in-memory overrides across an Astro document swap without storage', async ({ page }) => {
  await page.addInitScript((key) => {
    const getItem = Storage.prototype.getItem
    const setItem = Storage.prototype.setItem
    Storage.prototype.getItem = function (name) {
      if (name === key) throw new Error('Storage unavailable')
      return getItem.call(this, name)
    }
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new Error('Storage unavailable')
      return setItem.call(this, name, value)
    }
  }, storageKey)
  await page.reload()
  const sidebar = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sidebar).toBeVisible()
  const initial = Number(await sidebar.getAttribute('aria-valuenow'))
  await dragBy(page, sidebar, 10)
  await expect(sidebar).toHaveAttribute('aria-valuenow', String(initial + 10))

  const incomingWidth = await page.evaluate(() => {
    const incoming = document.implementation.createHTMLDocument('')
    const event = Object.assign(new Event('astro:before-swap'), { newDocument: incoming })
    document.dispatchEvent(event)
    return incoming.documentElement.style.getPropertyValue('--sl-sidebar-width')
  })
  expect(incomingWidth).toBe(`${initial + 10}px`)

  await page.evaluate(() => document.dispatchEvent(new Event('astro:page-load')))
  await expect(sidebar).toHaveAttribute('aria-valuenow', String(initial + 10))
})

test('preserves in-memory preferences across breakpoints without storage', async ({ page }) => {
  await page.addInitScript((key) => {
    const getItem = Storage.prototype.getItem
    const setItem = Storage.prototype.setItem
    Storage.prototype.getItem = function (name) {
      if (name === key) throw new Error('Storage unavailable')
      return getItem.call(this, name)
    }
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new Error('Storage unavailable')
      return setItem.call(this, name, value)
    }
  }, storageKey)
  await page.reload()
  for (const [name, direction] of [['sidebar', 1], ['toc', -1]]) {
    const sash = page.locator(sashSelector(name))
    await expect(sash).toHaveAttribute('aria-valuenow', '300')
    await dragBy(page, sash, direction * 20)
    await expect(sash).toHaveAttribute('aria-valuenow', '320')
  }
  await page.setViewportSize({ width: 1200, height: 900 })
  const sidebar = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sidebar).toHaveAttribute('aria-valuenow', '320')
  await page.setViewportSize({ width: 1000, height: 900 })
  await expect(page.locator('.fluent-sash[data-property="--fluent-toc-width"]')).toBeHidden()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(sidebar).toHaveAttribute('aria-valuenow', '320')
  await expect(page.locator('.fluent-sash[data-property="--fluent-toc-width"]')).toHaveAttribute('aria-valuenow', '320')
})

test('resets a panel with a double click', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  const delta = Math.min(50, Number(await sash.getAttribute('aria-valuemax')) - initial)
  await dragBy(page, sash, delta)
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
  await sash.dblclick()
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial))
})

test('persists only user overrides and keeps reset panels at their defaults', async ({ page }) => {
  const sidebar = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  const toc = page.locator('.fluent-sash[data-property="--fluent-toc-width"]')
  await expect(sidebar).toBeVisible()
  await expect(toc).toBeVisible()
  const sidebarDefault = Number(await sidebar.getAttribute('aria-valuenow'))
  const tocDefault = Number(await toc.getAttribute('aria-valuenow'))

  await dragBy(page, sidebar, 10)
  await expect(sidebar).toHaveAttribute('aria-valuenow', String(sidebarDefault + 10))
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey)).toEqual({ '--sl-sidebar-width': sidebarDefault + 10 })

  await sidebar.dblclick()
  await expect(sidebar).toHaveAttribute('aria-valuenow', String(sidebarDefault))
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey)).toEqual({})

  await dragBy(page, toc, -10)
  await expect(toc).toHaveAttribute('aria-valuenow', String(tocDefault + 10))
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey)).toEqual({ '--fluent-toc-width': tocDefault + 10 })

  await page.reload()
  await expect(sidebar).toHaveAttribute('aria-valuenow', String(sidebarDefault))
  await expect(toc).toHaveAttribute('aria-valuenow', String(tocDefault + 10))
})

test('does not persist a width when the mouse is clicked without dragging', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  const box = await sash.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.up()
  expect(await page.evaluate((key) => localStorage.getItem(key), storageKey)).toBeNull()
})

test('restores stored widths on the incoming Astro document', async ({ page }) => {
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ '--sl-sidebar-width': 360, '--fluent-toc-width': 280 })), storageKey)
  const widths = await page.evaluate(() => {
    const incoming = document.implementation.createHTMLDocument('')
    const event = Object.assign(new Event('astro:before-swap'), { newDocument: incoming })
    document.dispatchEvent(event)
    return {
      sidebar: incoming.documentElement.style.getPropertyValue('--sl-sidebar-width'),
      toc: incoming.documentElement.style.getPropertyValue('--fluent-toc-width'),
    }
  })
  expect(widths).toEqual({ sidebar: '320px', toc: '280px' })
})

test('keeps content usable when resizing the only visible panel', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 })
  const sidebar = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sidebar).toBeVisible()
  await expect(page.locator('.fluent-sash[data-property="--fluent-toc-width"]')).toBeHidden()
  const delta = Number(await sidebar.getAttribute('aria-valuemax')) - Number(await sidebar.getAttribute('aria-valuenow'))
  await dragBy(page, sidebar, delta)
  await expect(sidebar).toHaveAttribute('aria-valuenow', await sidebar.getAttribute('aria-valuemax'))
  const width = await page.locator('.main-pane').evaluate((element) => element.getBoundingClientRect().width)
  expect(width).toBeGreaterThanOrEqual(320)
})

test('cancels a drag on pointercancel without saving it', async ({ page }) => {
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ '--sl-sidebar-width': 250 })), storageKey)
  await page.reload()
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toHaveAttribute('aria-valuenow', '250')
  const box = await sash.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + 100)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + 100, { steps: 5 })
  await expect(sash).toHaveAttribute('aria-valuenow', '290')
  await sash.dispatchEvent('pointercancel', { pointerId: 1, bubbles: true })
  await page.mouse.up()
  await expect(sash).toHaveAttribute('aria-valuenow', '250')
  await expect(sash).not.toHaveClass(/active/)
  await expect(page.locator('html')).not.toHaveClass(/fluent-resizing/)
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey)).toEqual({ '--sl-sidebar-width': 250 })
})

test('commits a drag when pointer capture is lost', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  const delta = Math.min(40, Number(await sash.getAttribute('aria-valuemax')) - initial)
  const box = await sash.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + 100)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + delta, box.y + 100, { steps: 5 })
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
  await sash.evaluate((element) => element.releasePointerCapture(1))
  await page.mouse.move(box.x + box.width / 2 + delta + 1, box.y + 100)
  await expect(sash).not.toHaveClass(/active/)
  await expect(page.locator('html')).not.toHaveClass(/fluent-resizing/)
  await page.mouse.up()
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key))['--sl-sidebar-width'], storageKey)).toBe(initial + delta)
})

test('commits an active drag when its panel crosses a breakpoint', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--fluent-toc-width"]')
  await expect(sash).toBeVisible()
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  const delta = Math.min(40, Number(await sash.getAttribute('aria-valuemax')) - initial)
  const box = await sash.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + 100)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 - delta, box.y + 100, { steps: 5 })
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
  await page.setViewportSize({ width: 1000, height: 900 })
  await expect(sash).toBeHidden()
  await expect(page.locator('html')).not.toHaveClass(/fluent-resizing/)
  await page.mouse.up()
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key))['--fluent-toc-width'], storageKey)).toBe(initial + delta)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
})

test('anchors each sash to its panel edge and height in LTR and RTL', async ({ page }) => {
  for (const direction of ['ltr', 'rtl']) {
    await page.evaluate((value) => {
      document.documentElement.dir = value
      window.dispatchEvent(new Event('resize'))
    }, direction)
    for (const name of ['sidebar', 'toc']) {
      const sash = page.locator(sashSelector(name))
      await expect(sash).toBeVisible()
      await expect.poll(async () => page.evaluate(({ name, direction }) => {
        const selector = name === 'sidebar' ? 'nav.sidebar sl-sidebar-pane' : '.right-sidebar-container'
        const panel = document.querySelector(selector).getBoundingClientRect()
        const property = name === 'sidebar' ? '--sl-sidebar-width' : '--fluent-toc-width'
        const sash = document.querySelector(`.fluent-sash[data-property="${property}"]`).getBoundingClientRect()
        const onLeft = (name === 'sidebar') === (direction === 'ltr')
        const expected = onLeft ? panel.right : panel.left
        const edgeDistance = Math.abs((onLeft ? sash.left : sash.right) - expected)
        return Math.max(
          edgeDistance - sash.width / 2,
          Math.abs(sash.top - panel.top),
          Math.abs(sash.bottom - panel.bottom),
        )
      }, { name, direction })).toBeLessThan(1)
    }
  }
})

test('uses a supplied anchor name and side for positioning and resizing', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  await page.evaluate(() => {
    document.dispatchEvent(new Event('astro:before-swap'))
    document.documentElement.dir = 'ltr'
    document.querySelector('nav.sidebar sl-sidebar-pane').style.anchorName = 'none'
    const panel = document.createElement('div')
    panel.id = 'custom-start-panel'
    panel.style.cssText = 'anchor-name: --test-sash-anchor; position: fixed; top: 80px; left: 400px; height: 300px; width: var(--sl-sidebar-width); pointer-events: none;'
    document.querySelector('.page').prepend(panel)
    const element = document.querySelector('.fluent-sash[data-property="--sl-sidebar-width"]')
    element.style.setProperty('--fluent-sash-anchor', '--test-sash-anchor')
    element.dataset.side = 'start'
    document.dispatchEvent(new Event('astro:page-load'))
  })
  await expect(sash).toBeVisible()
  await expect(sash).toHaveAttribute('aria-controls', 'custom-start-panel')
  await expect.poll(() => page.evaluate(() => {
    const panel = document.querySelector('#custom-start-panel').getBoundingClientRect()
    const sash = document.querySelector('.fluent-sash[data-property="--sl-sidebar-width"]').getBoundingClientRect()
    return Math.abs(sash.right - panel.left)
  })).toBeLessThan(1)
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  await dragBy(page, sash, -10)
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + 10))
})

test('resolves a panel from its anchor without a fixed selector', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  await page.evaluate(() => {
    document.dispatchEvent(new Event('astro:before-swap'))
    document.querySelector('nav.sidebar sl-sidebar-pane').style.anchorName = 'none'
    const panel = document.createElement('div')
    panel.id = 'custom-resizable-panel'
    panel.style.cssText = 'anchor-name: --custom-panel; position: fixed; top: 48px; left: 10px; height: 300px; width: var(--sl-sidebar-width); pointer-events: none;'
    document.querySelector('.page').prepend(panel)
    document.querySelector('.fluent-sash[data-property="--sl-sidebar-width"]').style.setProperty('--fluent-sash-anchor', '--custom-panel')
    document.dispatchEvent(new Event('astro:page-load'))
  })
  await expect(sash).toBeVisible()
  await expect(sash).toHaveAttribute('aria-controls', 'custom-resizable-panel')
  const initial = Number(await sash.getAttribute('aria-valuenow'))
  await dragBy(page, sash, 10)
  await expect(sash).toHaveAttribute('aria-valuenow', String(initial + 10))
  await expect.poll(() => page.evaluate(() => {
    const panel = document.querySelector('#custom-resizable-panel').getBoundingClientRect()
    const sash = document.querySelector('.fluent-sash[data-property="--sl-sidebar-width"]').getBoundingClientRect()
    return Math.abs(sash.left - panel.right)
  })).toBeLessThan(1)
})

test('does not bind a sash to an ambiguous anchor name', async ({ page }) => {
  const sidebar = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  const toc = page.locator('.fluent-sash[data-property="--fluent-toc-width"]')
  await expect(sidebar).toBeVisible()
  await page.evaluate(() => {
    document.dispatchEvent(new Event('astro:before-swap'))
    const duplicate = document.createElement('div')
    duplicate.style.anchorName = '--fluent-sash-sidebar'
    document.querySelector('.page').append(duplicate)
    document.dispatchEvent(new Event('astro:page-load'))
  })
  await expect(sidebar).toBeHidden()
  await expect(toc).toBeVisible()
})

test('rejects duplicate properties and invalid limits until corrected', async ({ page }) => {
  const sidebar = page.locator('.fluent-sash[data-side="end"]')
  const toc = page.locator('.fluent-sash[data-side="start"]')
  const reinitialize = () => page.evaluate(() => {
    document.dispatchEvent(new Event('astro:before-swap'))
    document.dispatchEvent(new Event('astro:page-load'))
  })
  await expect(sidebar).toBeVisible()
  await expect(toc).toBeVisible()

  await toc.evaluate((sash) => { sash.dataset.property = '--sl-sidebar-width' })
  await reinitialize()
  await expect(sidebar).toBeHidden()
  await expect(toc).toBeHidden()

  await toc.evaluate((sash) => { sash.dataset.property = '--fluent-toc-width' })
  await sidebar.evaluate((sash) => { sash.dataset.min = '' })
  await reinitialize()
  await expect(sidebar).toBeHidden()
  await expect(toc).toBeVisible()

  await sidebar.evaluate((sash) => { sash.dataset.min = '12' })
  await reinitialize()
  await expect(sidebar).toBeVisible()
})

test('keeps anchor bindings stable across responsive breakpoints', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
  await expect(sash).toBeVisible()
  const controls = await sash.getAttribute('aria-controls')
  await page.setViewportSize({ width: 390, height: 900 })
  await expect(sash).toBeHidden()
  await page.setViewportSize({ width: 1000, height: 900 })
  await expect(sash).toBeVisible()
  await expect(sash).toHaveAttribute('aria-controls', controls)
})

test('resizes both panels in the expected direction with the pointer in RTL', async ({ page }) => {
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
    window.dispatchEvent(new Event('resize'))
  })
  for (const [name, direction] of [['sidebar', -1], ['toc', 1]]) {
    const sash = page.locator(sashSelector(name))
    await expect(sash).toBeVisible()
    const initial = Number(await sash.getAttribute('aria-valuenow'))
    const delta = Math.min(40, Number(await sash.getAttribute('aria-valuemax')) - initial)
    const box = await sash.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + 100)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + delta * direction, box.y + 100, { steps: 5 })
    await page.mouse.up()
    await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
  }
})

test('receives each panel width property from its caller', async ({ page }) => {
  await expect(page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')).toHaveAttribute('data-property', '--sl-sidebar-width')
  await expect(page.locator('.fluent-sash[data-property="--fluent-toc-width"]')).toHaveAttribute('data-property', '--fluent-toc-width')
})

test('resizes and restores the property provided by the caller', async ({ page }) => {
  const sash = page.locator('.fluent-sash[data-side="end"]')
  await expect(sash).toBeVisible()
  await page.evaluate(() => {
    document.dispatchEvent(new Event('astro:before-swap'))
    const root = document.documentElement
    root.style.setProperty('--custom-sidebar-width', '300px')
    document.querySelector('nav.sidebar sl-sidebar-pane').style.width = 'var(--custom-sidebar-width)'
    document.querySelector('.fluent-sash[data-property="--sl-sidebar-width"]').dataset.property = '--custom-sidebar-width'
    document.dispatchEvent(new Event('astro:page-load'))
  })
  await expect(sash).toBeVisible()
  await dragBy(page, sash, 10)
  await expect(sash).toHaveAttribute('aria-valuenow', '310')
  const result = await page.evaluate(() => {
    const incoming = document.implementation.createHTMLDocument('')
    document.dispatchEvent(Object.assign(new Event('astro:before-swap'), { newDocument: incoming }))
    return {
      custom: document.documentElement.style.getPropertyValue('--custom-sidebar-width'),
      standard: document.documentElement.style.getPropertyValue('--sl-sidebar-width'),
      incoming: incoming.documentElement.style.getPropertyValue('--custom-sidebar-width'),
    }
  })
  expect(result).toEqual({ custom: '310px', standard: '', incoming: '310px' })
})

