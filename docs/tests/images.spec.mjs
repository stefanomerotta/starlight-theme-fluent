import { expect, test } from '@playwright/test'

test('zooms only the image in its dedicated dialog', async ({ page }) => {
  await page.goto('/customizations/images/')

  const trigger = page.locator('.fluent-image[href="#lightbox"]')
  await expect(trigger).toBeVisible()
  await trigger.click()

  const dialog = page.locator('[data-fluent-image-dialog]')
  const viewport = dialog.locator('[data-image-dialog-viewport]')
  const image = viewport.locator('img')
  const surface = dialog.locator('.fluent-image-dialog__surface')
  const controls = dialog.locator('.fluent-image-dialog__controls')
  await expect(dialog).toBeVisible()
  await expect(image).toBeVisible()
  expect(await viewport.evaluate((element) => getComputedStyle(element).overflowY)).toBe('hidden')
  expect(await controls.evaluate((element) => element.parentElement?.matches('dialog.fluent-image-dialog'))).toBe(true)

  const controlPosition = await controls.evaluate((element) => getComputedStyle(element).position)
  expect(controlPosition).toBe('absolute')
  const [dialogBox, controlsBox, surfaceBox] = await Promise.all([
    dialog.boundingBox(),
    controls.boundingBox(),
    surface.boundingBox(),
  ])
  expect(Math.abs((controlsBox.x + controlsBox.width / 2) - (dialogBox.x + dialogBox.width / 2))).toBeLessThan(2)
  expect(controlsBox.y).toBeGreaterThan(surfaceBox.y + surfaceBox.height - 4)

  const pageWidth = await page.evaluate(() => window.innerWidth)
  const initialWidth = await image.evaluate((element) => Number.parseFloat(element.style.width))
  const wheel = await viewport.evaluate((element) => {
    const event = new WheelEvent('wheel', {
      deltaY: -120,
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    })
    return { dispatchResult: element.dispatchEvent(event), defaultPrevented: event.defaultPrevented }
  })

  expect(wheel.defaultPrevented).toBe(true)
  expect(wheel.dispatchResult).toBe(false)
  await expect.poll(() => image.evaluate((element) => Number.parseFloat(element.style.width))).toBeGreaterThan(initialWidth)
  await expect.poll(() => viewport.evaluate((element) => getComputedStyle(element).overflowY)).toBe('auto')
  expect(await page.evaluate(() => window.innerWidth)).toBe(pageWidth)
  await expect(page.locator('[data-fluent-dialog]')).not.toHaveAttribute('open', '')

  const zoomedWidth = await image.evaluate((element) => Number.parseFloat(element.style.width))
  await dialog.locator('[data-image-dialog-zoom-reset]').click()
  await expect.poll(() => image.evaluate((element) => Number.parseFloat(element.style.width))).toBeLessThan(zoomedWidth)
  await expect.poll(() => viewport.evaluate((element) => getComputedStyle(element).overflowY)).toBe('hidden')
})

test('opens every configuration screenshot in the image dialog', async ({ page }) => {
  await page.goto('/customizations/configuration-options/')
  const screenshots = page.locator('main [data-image-dialog-trigger]')
  const dialog = page.locator('[data-fluent-image-dialog]')
  await expect(screenshots).toHaveCount(13)

  for (let index = 0; index < 13; index++) {
    const screenshot = screenshots.nth(index)
    const source = await screenshot.locator('img').first().getAttribute('src')
    await screenshot.click()
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('[data-image-dialog-viewport] img')).toHaveAttribute('src', source)
    await dialog.locator('[data-image-dialog-close]').click()
    await expect(dialog).not.toBeVisible()
    await expect(screenshot).toHaveAttribute('aria-expanded', 'false')
  }
})

test('opens every preset screenshot in the image dialog', async ({ page }) => {
  await page.goto('/customizations/presets/')
  const screenshots = page.locator('main [data-image-dialog-trigger]')
  const dialog = page.locator('[data-fluent-image-dialog]')
  await expect(screenshots).toHaveCount(5)

  for (let index = 0; index < 5; index++) {
    const screenshot = screenshots.nth(index)
    const source = await screenshot.locator('img').first().getAttribute('src')
    await screenshot.click()
    await expect(dialog).toBeVisible()
    const image = dialog.locator('[data-image-dialog-viewport] img')
    await expect(image).toHaveAttribute('src', source)
    await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true)
    await dialog.locator('[data-image-dialog-close]').click()
    await expect(dialog).not.toBeVisible()
  }
})

test('displays the mobile table of contents comparisons side by side', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/customizations/configuration-options/')
    const splitted = page.getByRole('link', { name: 'Expand image: Mobile with separate content and table of contents panels' })
    const merged = page.getByRole('link', { name: 'Expand image: Mobile with joined content and table of contents panels' })
    await expect(splitted).toBeVisible()
    await expect(merged).toBeVisible()
    const [splittedBox, mergedBox] = await Promise.all([splitted.boundingBox(), merged.boundingBox()])
    expect(splittedBox.x + splittedBox.width).toBeLessThanOrEqual(mergedBox.x)
    expect(Math.abs(splittedBox.y - mergedBox.y)).toBeLessThan(2)
    expect(mergedBox.x + mergedBox.width).toBeLessThanOrEqual(width)
  }
})

test('fits the image dialog below the mobile breakpoint without initial overflow', async ({ page }) => {
  await page.goto('/customizations/images/')
  await page.locator('.fluent-image[href="#lightbox"]').click()
  const dialog = page.locator('[data-fluent-image-dialog]')
  const surface = dialog.locator('.fluent-image-dialog__surface')
  const viewport = dialog.locator('[data-image-dialog-viewport]')
  await expect(dialog).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  const surfaceBounds = await surface.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    return {
      fits: rect.left >= 0 && rect.right <= window.innerWidth,
      left: rect.left,
      right: rect.right,
      viewportWidth: window.innerWidth,
      width: rect.width,
      boxSizing: style.boxSizing,
      paddingInline: `${style.paddingInlineStart} ${style.paddingInlineEnd}`,
      dialogWidth: element.parentElement?.clientWidth,
    }
  })
  expect(surfaceBounds.fits, JSON.stringify(surfaceBounds)).toBe(true)

  const overflow = await viewport.evaluate((element) => {
    const style = getComputedStyle(element)
    return { x: style.overflowX, y: style.overflowY }
  })
  expect(overflow).toEqual({ x: 'hidden', y: 'hidden' })
})

test('pans the zoomed image on both axes with mouse and touch', async ({ page }) => {
  await page.goto('/customizations/images/')
  await page.locator('.fluent-image[href="#lightbox"]').click()
  const dialog = page.locator('[data-fluent-image-dialog]')
  const viewport = dialog.locator('[data-image-dialog-viewport]')
  const zoomIn = dialog.locator('[data-image-dialog-zoom-in]')
  await expect(dialog).toBeVisible()

  for (let step = 0; step < 5; step++) await zoomIn.click()
  await expect.poll(() => viewport.evaluate((element) =>
    element.scrollWidth > element.clientWidth && element.scrollHeight > element.clientHeight
  )).toBe(true)

  const box = await viewport.boundingBox()
  const startX = box.x + box.width / 2
  const startY = box.y + box.height / 2
  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.mouse.move(startX - 80, startY - 80, { steps: 4 })
  await page.mouse.up()
  const mouseScroll = await viewport.evaluate((element) => ({ left: element.scrollLeft, top: element.scrollTop }))
  expect(mouseScroll.left).toBeGreaterThan(0)
  expect(mouseScroll.top).toBeGreaterThan(0)

  const touchScroll = await viewport.evaluate((element) => {
    let captured = false
    Object.defineProperties(element, {
      setPointerCapture: { value: () => { captured = true } },
      hasPointerCapture: { value: () => captured },
      releasePointerCapture: { value: () => { captured = false } },
    })
    element.scrollTo({ left: 0, top: 0 })
    const center = element.getBoundingClientRect()
    const dispatch = (type, x, y) => element.dispatchEvent(new PointerEvent(type, {
      pointerId: 7,
      pointerType: 'touch',
      isPrimary: true,
      button: type === 'pointermove' ? -1 : 0,
      buttons: type === 'pointerup' ? 0 : 1,
      clientX: x,
      clientY: y,
      bubbles: true,
      cancelable: true,
    }))
    dispatch('pointerdown', center.left + center.width / 2, center.top + center.height / 2)
    dispatch('pointermove', center.left + center.width / 2 - 80, center.top + center.height / 2 - 80)
    dispatch('pointerup', center.left + center.width / 2 - 80, center.top + center.height / 2 - 80)
    return { left: element.scrollLeft, top: element.scrollTop }
  })
  expect(touchScroll.left).toBeGreaterThan(0)
  expect(touchScroll.top).toBeGreaterThan(0)
})