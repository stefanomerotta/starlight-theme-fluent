import { expect, test } from '@playwright/test'

const toggle = (page, id) => page.locator(`[data-fluent-toggle][data-toggle-id="${id}"]`)

test.beforeEach(async ({ page }) => {
  await page.goto('/extensions/toggle/')
  await page.evaluate(() => {
    window.__toggleChanges = []
    document.addEventListener('fluent-toggle-change', (event) => {
      window.__toggleChanges.push({
        detail: event.detail,
        target: event.target.dataset.toggleId,
        custom: event instanceof CustomEvent,
        bubbles: event.bubbles,
        composed: event.composed,
      })
    })
  })
})

test('emits one identifiable custom event per pointer or keyboard change', async ({ page }) => {
  const notifications = toggle(page, 'notifications').getByRole('switch', { name: 'Notifications' })
  const updates = toggle(page, 'updates').getByRole('switch', { name: 'Automatic updates' })
  await expect(notifications).not.toBeChecked()
  await expect(updates).toBeChecked()
  await toggle(page, 'notifications').getByText('Notifications', { exact: true }).click()
  await expect(notifications).toBeChecked()
  await notifications.focus()
  await page.keyboard.press('Space')
  await expect(notifications).not.toBeChecked()
  await updates.click()
  await expect(updates).not.toBeChecked()
  expect(await page.evaluate(() => window.__toggleChanges)).toEqual([
    { detail: { toggleId: 'notifications', checked: true }, target: 'notifications', custom: true, bubbles: true, composed: true },
    { detail: { toggleId: 'notifications', checked: false }, target: 'notifications', custom: true, bubbles: true, composed: true },
    { detail: { toggleId: 'updates', checked: false }, target: 'updates', custom: true, bubbles: true, composed: true },
  ])
})

test('preserves disabled states and native form values and resets', async ({ page }) => {
  await expect(toggle(page, 'unavailable').getByRole('switch')).toBeDisabled()
  await expect(toggle(page, 'managed').getByRole('switch')).toBeChecked()
  await expect(toggle(page, 'managed').getByRole('switch')).toBeDisabled()
  await toggle(page, 'unavailable').getByText('Unavailable setting', { exact: true }).click({ force: true })
  await toggle(page, 'managed').getByText('Managed setting', { exact: true }).click({ force: true })
  expect(await page.evaluate(() => window.__toggleChanges)).toEqual([])

  await toggle(page, 'notifications').getByRole('switch').check()
  expect(await page.locator('[data-toggle-example]').evaluate((form) => Object.fromEntries(new FormData(form)))).toEqual({
    notifications: 'enabled', updates: 'on',
  })
  await page.getByRole('button', { name: 'Reset settings' }).click()
  await expect(toggle(page, 'notifications').getByRole('switch')).not.toBeChecked()
  await expect(toggle(page, 'updates').getByRole('switch')).toBeChecked()
  expect(await page.evaluate(() => window.__toggleChanges.length)).toBe(1)
})

test('places the label before the switch when requested', async ({ page }) => {
  const before = toggle(page, 'label-before')
  await expect(before).toHaveAttribute('data-label-position', 'before')
  const labelBox = await before.locator('.fluent-toggle__label').boundingBox()
  const trackBox = await before.locator('.fluent-toggle__track').boundingBox()
  expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(trackBox.x)
  await before.locator('.fluent-toggle__track').click({ force: true })
  await expect(before.getByRole('switch', { name: 'Label before' })).toBeChecked()
  expect(await page.evaluate(() => window.__toggleChanges.map((event) => event.detail))).toEqual([
    { toggleId: 'label-before', checked: true },
  ])
})

test('supports dynamically inserted instances without duplicate listeners', async ({ page }) => {
  await page.evaluate(() => {
    const clone = document.querySelector('[data-toggle-id="notifications"]').cloneNode(true)
    clone.dataset.toggleId = 'dynamic'
    document.querySelector('[data-toggle-example]').append(clone)
  })
  await toggle(page, 'dynamic').getByRole('switch').check()
  await expect(toggle(page, 'notifications').getByRole('switch')).not.toBeChecked()
  expect(await page.evaluate(() => window.__toggleChanges.map((event) => event.detail))).toEqual([
    { toggleId: 'dynamic', checked: true },
  ])
})

test('renders a mirrored thumb in RTL and distinguishes states in forced colors', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const notifications = toggle(page, 'notifications')
  await notifications.evaluate((element) => { element.dir = 'rtl' })
  const thumbPosition = () => notifications.locator('.fluent-toggle__track').evaluate(
    (element) => parseFloat(getComputedStyle(element, '::before').left)
  )
  const unchecked = await thumbPosition()
  await notifications.getByRole('switch').check()
  expect(await thumbPosition()).toBeLessThan(unchecked)

  await page.emulateMedia({ forcedColors: 'active' })
  const trackColor = () => notifications.locator('.fluent-toggle__track').evaluate(
    (element) => getComputedStyle(element).backgroundColor
  )
  const checkedColor = await trackColor()
  await notifications.getByRole('switch').uncheck()
  expect(await trackColor()).not.toBe(checkedColor)
})
