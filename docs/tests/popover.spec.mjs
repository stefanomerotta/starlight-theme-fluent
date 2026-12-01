import { expect, test } from '@playwright/test'

const trigger = (page, name) => page.locator('main').getByRole('button', { name, exact: true })
const surfaceOf = (page, name) => page.locator('main [data-fluent-popover]', { has: page.getByRole('button', { name, exact: true }) }).locator('[popover]')

async function open(page, name) {
  await trigger(page, name).click()
  const surface = surfaceOf(page, name)
  await expect(surface).toBeVisible()
  expect(await surface.evaluate((element) => element.matches(':popover-open'))).toBe(true)
  return { trigger: await trigger(page, name).boundingBox(), surface: await surface.boundingBox() }
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/extensions/popover/')
})

test('opens slotted content and closes with Escape, outside click, and trigger', async ({ page }) => {
  const surface = surfaceOf(page, 'Details')
  await expect(surface).toBeHidden()
  await open(page, 'Details')
  await expect(surface.getByRole('heading', { name: 'Popover title' })).toBeVisible()
  await expect(surface.getByRole('link', { name: 'Fluent 2' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(surface).toBeHidden()
  await open(page, 'Details')
  await page.mouse.click(5, 450)
  await expect(surface).toBeHidden()

  await open(page, 'Details')
  await trigger(page, 'Details').click()
  await expect(surface).toBeHidden()
})

test('places the panel on the configured side', async ({ page }) => {
  for (const name of ['Above', 'Below', 'Before', 'After']) {
    await trigger(page, name).scrollIntoViewIfNeeded()
    const { trigger: t, surface: s } = await open(page, name)
    if (name === 'Above') expect(s.y + s.height).toBeLessThanOrEqual(t.y)
    if (name === 'Below') expect(s.y).toBeGreaterThanOrEqual(t.y + t.height)
    if (name === 'Before') expect(s.x + s.width).toBeLessThanOrEqual(t.x)
    if (name === 'After') expect(s.x).toBeGreaterThanOrEqual(t.x + t.width)
    await page.keyboard.press('Escape')
  }
})

test('aligns the panel along the trigger edge', async ({ page }) => {
  let result = await open(page, 'Below start')
  expect(Math.abs(result.surface.x - result.trigger.x)).toBeLessThan(1)
  await page.keyboard.press('Escape')

  result = await open(page, 'Below center')
  const center = (box) => box.x + box.width / 2
  expect(Math.abs(center(result.surface) - center(result.trigger))).toBeLessThan(1)
  await page.keyboard.press('Escape')

  result = await open(page, 'Below end')
  expect(Math.abs(result.surface.x + result.surface.width - (result.trigger.x + result.trigger.width))).toBeLessThan(1)
})

test('renders custom trigger content with an accessible name and custom class', async ({ page }) => {
  const settings = trigger(page, 'Settings')
  await expect(settings.locator('svg')).toBeVisible()
  await expect(settings).toHaveAttribute('aria-label', 'Settings')
  await open(page, 'Settings')
  await expect(surfaceOf(page, 'Settings')).toContainText('Icon-only trigger')
  await page.keyboard.press('Escape')

  const favorites = trigger(page, 'Favorites')
  await expect(favorites.locator('svg')).toBeVisible()
  await expect(favorites).not.toHaveAttribute('aria-label')
  await expect(favorites).toHaveClass(/\bfluent-popover__trigger\b/)
  await expect(favorites).toHaveClass(/\bpopover-demo-trigger\b/)
  expect(await favorites.evaluate((element) => getComputedStyle(element).borderTopLeftRadius)).toBe('10000px')
  await favorites.focus()
  await page.keyboard.press('Enter')
  await expect(surfaceOf(page, 'Favorites')).toBeVisible()
})

test('flips to the opposite side when there is no room', async ({ page }) => {
  const above = trigger(page, 'Above')
  await above.evaluate((element) => {
    element.scrollIntoView({ block: 'start' })
    window.scrollBy(0, -10)
  })
  const { trigger: t, surface: s } = await open(page, 'Above')
  expect(s.y).toBeGreaterThanOrEqual(t.y + t.height)
})
