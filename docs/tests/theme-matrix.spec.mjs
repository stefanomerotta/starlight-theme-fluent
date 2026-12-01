import { expect, test } from '@playwright/test'

const widths = [390, 960, 1280]
const themes = ['light', 'dark']
const directions = ['ltr', 'rtl']
const mediaTypes = ['screen', 'print']

async function resolvedColor(locator, variable) {
  return locator.evaluate((element, name) => {
    const probe = document.createElement('span')
    probe.style.color = `var(${name})`
    element.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }, variable)
}

for (const media of mediaTypes) {
  for (const theme of themes) {
    for (const direction of directions) {
      for (const width of widths) {
        test(`${media} ${theme} ${direction} ${width}px: layout and component styles`, async ({ page }) => {
          await page.setViewportSize({ width, height: 900 })
          await page.addInitScript((selectedTheme) => {
            localStorage.setItem('starlight-theme', selectedTheme)
            localStorage.removeItem('starlight-fluent:panel-widths:v1')
          }, theme)
          await page.emulateMedia({ media, colorScheme: theme })
          await page.goto('/examples/kitchen-sink/')
          await page.evaluate((selectedDirection) => {
            document.documentElement.dir = selectedDirection
            window.dispatchEvent(new Event('resize'))
          }, direction)

          await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
          await expect(page.locator('html')).toHaveCSS('direction', direction)

          const frame = page.locator('.main-frame')
          const pane = page.locator('.main-pane')
          const main = page.locator('main')
          await expect(frame).toBeVisible()
          await expect(pane).toBeVisible()
          await expect(pane).toHaveCSS('background-color', await resolvedColor(pane, '--sl-color-bg-nav'))
          await expect(main.getByRole('heading', { name: 'Kitchen sink', exact: true })).toBeVisible()

          if (media === 'screen') {
            await expect(frame).toHaveCSS('overflow-y', 'hidden')
            await expect(pane).toHaveCSS('overflow-y', 'auto')
            const sidebarSash = page.locator('.fluent-sash[data-property="--sl-sidebar-width"]')
            const tocSash = page.locator('.fluent-sash[data-property="--fluent-toc-width"]')
            if (width >= 800) await expect(sidebarSash).toBeVisible()
            else await expect(sidebarSash).toBeHidden()
            if (width >= 1152) await expect(tocSash).toBeVisible()
            else await expect(tocSash).toBeHidden()
            for (const [sash, side] of [[sidebarSash, 1], [tocSash, -1]]) {
              if (!await sash.isVisible()) continue
              const initial = Number(await sash.getAttribute('aria-valuenow'))
              const delta = Math.min(20, Number(await sash.getAttribute('aria-valuemax')) - initial)
              expect(delta).toBeGreaterThan(0)
              const box = await sash.boundingBox()
              const x = box.x + box.width / 2
              const y = box.y + box.height / 2
              await page.mouse.move(x, y)
              await page.mouse.down()
              await page.mouse.move(x + delta * side * (direction === 'rtl' ? -1 : 1), y, { steps: 5 })
              await page.mouse.up()
              await expect(sash).toHaveAttribute('aria-valuenow', String(initial + delta))
              await sash.dblclick()
              await expect(sash).toHaveAttribute('aria-valuenow', String(initial))
            }
          } else {
            await expect(frame).toHaveCSS('overflow-y', 'visible')
            await expect(pane).toHaveCSS('overflow-y', 'visible')
            await expect(page.locator('.fluent-sash')).toHaveCount(2)
            for (const sash of await page.locator('.fluent-sash').all()) await expect(sash).toBeHidden()
            await expect(main.locator('.fluent-table__expand').first()).toBeHidden()
            const contentFits = await pane.evaluate((element) => {
              const footer = element.querySelector('footer')
              return !!footer && footer.getBoundingClientRect().bottom <= element.getBoundingClientRect().bottom + 2
            })
            expect(contentFits).toBe(true)
          }

          const aside = main.locator('aside.starlight-aside').first()
          const badge = main.locator('.sl-badge').first()
          const card = main.locator('.card').first()
          const linkCard = main.locator('.sl-link-card').first()
          const tabs = main.locator('starlight-tabs').first()
          const code = main.locator('.expressive-code').first()
          const fileTree = main.locator('starlight-file-tree').first()
          const steps = main.locator('.sl-steps').first()
          const details = main.locator('details').first()
          await expect(aside).toBeVisible()
          await expect(aside).toHaveCSS('border-top-width', '1px')
          const tip = main.locator('aside.starlight-aside--tip')
          await expect(tip).toHaveCSS('background-color', await resolvedColor(tip, '--sl-color-green-low'))
          await expect(tip).toHaveCSS('border-top-color', await resolvedColor(tip, '--sl-color-green'))
          await expect(badge).toBeVisible()
          await expect(badge).toHaveCSS('border-radius', '10000px')
          for (const [size, height] of [['small', '20px'], ['medium', '24px'], ['large', '32px']]) {
            await expect(main.locator(`.sl-badge.${size}`).first()).toHaveCSS('height', height)
          }
          await expect(card).toBeVisible()
          await expect(card).toHaveCSS('border-top-width', '1px')
          await expect(card).toHaveCSS('background-color', await resolvedColor(card, '--sl-color-bg-nav'))
          await expect(linkCard).toBeVisible()
          await expect(linkCard).toHaveCSS('border-top-width', '1px')
          await expect(linkCard).toHaveCSS('background-color', await resolvedColor(linkCard, '--sl-color-bg-nav'))
          await expect(tabs).toBeVisible()
          await expect(tabs).toHaveCSS('border-top-width', '1px')
          const tabIndicator = await tabs.getByRole('tablist').evaluate((element) => ({
            height: getComputedStyle(element, '::after').height,
            printColorAdjust: getComputedStyle(element, '::after').printColorAdjust,
          }))
          expect(tabIndicator).toEqual({ height: '3px', printColorAdjust: 'exact' })
          await expect(code).toBeVisible()
          await expect(code).toHaveCSS('border-top-width', '1px')
          await expect(code).toHaveCSS('overflow', 'clip')
          await expect(fileTree).toBeVisible()
          await expect(fileTree).toHaveCSS('border-top-width', '1px')
          await expect(fileTree).toHaveCSS('background-color', await resolvedColor(fileTree, '--sl-color-bg-nav'))
          await expect(steps).toBeVisible()
          await expect(details).toBeVisible()
          const detailMarkerWidth = await details.evaluate((element) => getComputedStyle(element, '::before').width)
          expect(detailMarkerWidth).toBe('3px')
          for (const variant of ['primary', 'secondary', 'minimal']) {
            const button = main.locator(`.sl-link-button.${variant}`).first()
            await expect(button).toBeVisible()
            await expect(button).toHaveCSS('font-weight', '600')
          }

          if (media === 'screen') {
            const tab = tabs.getByRole('tab', { name: 'pnpm' })
            await tab.click()
            await expect(tab).toHaveAttribute('aria-selected', 'true')

            const tableTrigger = main.locator('.fluent-table__expand').first()
            await tableTrigger.click()
            const tableDialog = page.locator('[data-fluent-dialog]')
            await expect(tableDialog).toBeVisible()
            await expect(tableDialog.locator('table td').first()).toHaveText('Cell 1-1')
            await expect(tableTrigger).toHaveAttribute('aria-expanded', 'true')
            await expect(tableDialog.locator('[data-dialog-close]')).toBeFocused()
            await expect(tableDialog.locator('.fluent-table__expand')).toBeHidden()
            await page.keyboard.press('Escape')
            await expect(tableDialog).toBeHidden()
            await expect(tableTrigger).toHaveAttribute('aria-expanded', 'false')
            await expect(tableTrigger).toBeFocused()
          } else {
            const pdf = await page.pdf({ format: 'A4', printBackground: false })
            expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
            expect((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length).toBeGreaterThan(1)
          }

          await page.goto('/customizations/images/')
          await page.evaluate((selectedDirection) => {
            document.documentElement.dir = selectedDirection
          }, direction)
          const imageTrigger = page.locator('main .fluent-image[href="#lightbox"]').first()
          const imageDialog = page.locator('[data-fluent-image-dialog]')
          const imageTriggers = page.locator('main [data-image-dialog-trigger]')
          await expect(imageTriggers).toHaveCount(2)
          const ordinaryImages = await page.locator('main img').evaluateAll((images) => images.slice(0, 2).map((image) => ({
            link: image.closest('a')?.getAttribute('href') ?? null,
            enhanced: Boolean(image.closest('[data-image-dialog-trigger]')),
          })))
          expect(ordinaryImages).toEqual([{ link: null, enhanced: false }, { link: '/', enhanced: false }])
          await expect(imageTrigger).toBeVisible()
          if (media === 'screen') {
            const linkedImage = imageTriggers.first()
            await linkedImage.click()
            await expect(imageDialog.locator('[data-image-dialog-viewport] img')).toHaveAttribute('src', '/lightbox-example.webp')
            await page.keyboard.press('Escape')
            await expect(imageDialog).toBeHidden()
            await expect(linkedImage).toBeFocused()
            const imageSource = await imageTrigger.locator('img').first().getAttribute('src')
            await imageTrigger.click()
            await expect(imageDialog).toBeVisible()
            const image = imageDialog.locator('[data-image-dialog-viewport] img')
            await expect(image).toHaveAttribute('src', imageSource)
            await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true)
            await expect.poll(() => image.evaluate((element) => Number.parseFloat(element.style.width) || 0)).toBeGreaterThan(0)
            const initialWidth = await image.evaluate((element) => Number.parseFloat(element.style.width))
            await imageDialog.locator('[data-image-dialog-zoom-in]').click()
            await expect.poll(() => image.evaluate((element) => Number.parseFloat(element.style.width))).toBeGreaterThan(initialWidth)
            await imageDialog.locator('[data-image-dialog-zoom-reset]').click()
            await expect.poll(() => image.evaluate((element) => Number.parseFloat(element.style.width))).toBe(initialWidth)
            await imageDialog.locator('[data-image-dialog-close]').click()
            await expect(imageDialog).toBeHidden()
            await expect(imageTrigger).toBeFocused()

            if (width < 800) await page.getByRole('button', { name: 'Menu' }).click()
            const filter = page.getByRole('searchbox', { name: 'Filter by title' })
            await expect(filter).toBeVisible()
            await filter.fill('  CaRd  ')
            await expect(page.getByRole('link', { name: 'Cards', exact: true })).toBeVisible()
            await expect(page.getByRole('link', { name: 'Enhanced Tables', exact: true })).toBeHidden()
            await filter.fill('zzzz')
            await expect(page.getByRole('status').filter({ hasText: 'No matching titles' })).toBeVisible()
            await filter.press('Escape')
            await expect(filter).toHaveValue('')
          } else {
            await expect(imageDialog).toBeHidden()
            await expect(page.locator('[data-fluent-dialog]')).toBeHidden()
            await expect(imageTrigger.locator('img').first()).toBeVisible()
          }

          await page.goto('/customizations/tables/')
          await page.evaluate((selectedDirection) => {
            document.documentElement.dir = selectedDirection
          }, direction)
          const tables = page.locator('main .fluent-table')
          await expect(tables).toHaveCount(3)
          const aligned = tables.nth(1)
          await expect(aligned.locator('tbody tr').first().locator('td').nth(1)).toHaveCSS('text-align', 'center')
          await expect(aligned.locator('tbody tr').first().locator('td').nth(3)).toHaveCSS('text-align', 'right')
          const wide = tables.nth(2)
          const viewport = wide.locator('.fluent-table__viewport')
          await expect(viewport).toHaveCSS('border-top-width', '1px')
          if (media === 'screen') {
            const table = viewport.locator('table')
            await expect.poll(() => table.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
            await expect(table).toHaveCSS('overflow-x', 'auto')
            const scrollOffset = await table.evaluate((element) => {
              element.scrollLeft = getComputedStyle(element).direction === 'rtl' ? -100 : 100
              return element.scrollLeft
            })
            expect(Math.abs(scrollOffset)).toBeGreaterThan(0)
            const trigger = wide.locator('.fluent-table__expand')
            await trigger.click()
            const dialog = page.locator('[data-fluent-dialog]')
            await expect(dialog.locator('tbody tr')).toHaveCount(3)
            await expect(dialog.locator('table')).toContainText('GlobalRoutingAndHealthProbeFailoverAcrossMultipleEdgeLocations')
            await dialog.locator('[data-dialog-close]').click()
            await expect(dialog).toBeHidden()
            await expect(trigger).toBeFocused()
          } else {
            for (const trigger of await tables.locator('.fluent-table__expand').all()) await expect(trigger).toBeHidden()
            await expect(wide.locator('table')).toBeVisible()
          }

          await page.goto('/examples/banner/')
          await page.evaluate((selectedDirection) => {
            document.documentElement.dir = selectedDirection
          }, direction)
          const banner = page.locator('.sl-banner')
          await expect(banner).toBeVisible()
          await expect(banner).toHaveCSS('position', 'relative')

          await page.goto('/examples/banner-splash/')
          await page.evaluate((selectedDirection) => { document.documentElement.dir = selectedDirection }, direction)
          await expect(page.locator('.sl-banner')).toBeVisible()
          await expect(page.locator('.sl-banner')).toHaveCSS('position', 'relative')

          await page.goto('/examples/hero/')
          await page.evaluate((selectedDirection) => { document.documentElement.dir = selectedDirection }, direction)
          await expect(page.getByRole('heading', { name: 'Hero title' })).toBeVisible()
          await expect(page.locator('main .sl-link-button.primary')).toBeVisible()
          await expect.poll(() => page.locator('main img').first().evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true)
        })
      }
    }
  }
}