import { expect, test } from '@playwright/test'

test('serves the configured favicon', async ({ page }) => {
  await page.goto('./')
  const href = await page.locator('link[rel="shortcut icon"]').getAttribute('href')
  const response = await page.request.get(new URL(href, page.url()).href)
  expect(response.ok()).toBe(true)
  expect(response.headers()['content-type']).toContain('image/svg+xml')
})

test('adds a minimal settings popover to the right of the header', async ({ page }) => {
  await page.goto('/start-here/getting-started/')
  const header = page.locator('.page > header.header')
  const settings = header.getByRole('button', { name: 'Settings', exact: true })
  await expect(settings).toBeVisible()
  await expect(settings.locator('svg')).toBeVisible()
  await expect(settings).toHaveClass(/\bminimal\b/)
  expect(await settings.evaluate((element) => getComputedStyle(element).borderTopColor)).toBe('rgba(0, 0, 0, 0)')

  const themeToggle = header.locator('fluent-theme-toggle')
  const [settingsBox, themeBox] = [await settings.boundingBox(), await themeToggle.boundingBox()]
  expect(settingsBox.x).toBeGreaterThan(themeBox.x + themeBox.width)

  await expect(header.locator('site-search button[data-open-modal]')).toHaveCSS('position', 'fixed')

  await settings.click()
  const surface = header.locator('[data-fluent-popover] [popover]')
  await expect(surface).toBeVisible()
  for (const [id, name] of [['full-width-tables', 'Full-width tables'], ['full-width-code-blocks', 'Full-width code blocks']]) {
    const item = surface.locator(`[data-fluent-toggle][data-toggle-id="${id}"]`)
    await expect(item.getByRole('switch', { name })).toBeVisible()
    const labelBox = await item.locator('.fluent-toggle__label').boundingBox()
    const trackBox = await item.locator('.fluent-toggle__track').boundingBox()
    expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(trackBox.x)
  }
  const surfaceBox = await surface.boundingBox()
  expect(surfaceBox.y).toBeGreaterThanOrEqual(settingsBox.y + settingsBox.height)
  expect(Math.abs(surfaceBox.x + surfaceBox.width - (settingsBox.x + settingsBox.width))).toBeLessThan(1)
  await page.keyboard.press('Escape')
  await expect(surface).toBeHidden()
})

test('persists the layout extension chosen with the settings toggles', async ({ page }) => {
  await page.goto('/start-here/getting-started/')
  const pageElement = page.locator('.page')
  const header = page.locator('.page > header.header')
  const tables = header.locator('[data-toggle-id="full-width-tables"] input')
  const code = header.locator('[data-toggle-id="full-width-code-blocks"] input')
  const stored = () => page.evaluate(() => localStorage.getItem('starlight-fluent:layout-extend:v1'))
  await expect(pageElement).toHaveAttribute('data-layout-extend', 'none')

  await header.getByRole('button', { name: 'Settings', exact: true }).click()
  for (const [action, value] of [
    [() => tables.click(), 'table'],
    [() => code.click(), 'all'],
    [() => tables.click(), 'code'],
  ]) {
    await action()
    await expect(pageElement).toHaveAttribute('data-layout-extend', value)
    expect(await stored()).toBe(value)
  }

  await page.reload()
  await expect(pageElement).toHaveAttribute('data-layout-extend', 'code')
  await expect(tables).not.toBeChecked()
  await expect(code).toBeChecked()

  await page.evaluate(() => localStorage.setItem('starlight-fluent:layout-extend:v1', 'invalid'))
  await page.reload()
  await expect(pageElement).toHaveAttribute('data-layout-extend', 'none')
  await expect(code).not.toBeChecked()
})
