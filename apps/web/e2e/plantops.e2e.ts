import { expect, test } from '@playwright/test'

test('dashboard has source-derived metrics in light and dark themes', async ({ page }, info) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Vista general' })).toBeVisible()
  await expect(page.getByText('Incidencias recientes')).toBeVisible()
  await expect(page.getByText('6', { exact: true }).first()).toBeVisible()
  await page.screenshot({ path: info.outputPath('dashboard-light.png'), fullPage: true })

  await page.getByRole('button', { name: 'Activar modo oscuro' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.screenshot({ path: info.outputPath('dashboard-dark.png'), fullPage: true })
})

test('incidents search and organization context never mix demo records', async ({ page }, info) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('button', { name: 'Incidencias' }).click()
  await expect(page.getByText('6 de 6 incidencias')).toBeVisible()
  await page.screenshot({ path: info.outputPath('incidents-light.png'), fullPage: true })

  await page.getByRole('textbox', { name: 'Buscar incidencias' }).fill('manómetro')
  await expect(page.getByText('1 de 6 incidencias')).toBeVisible()
  await page.getByRole('combobox', { name: 'Organización de demostración' }).selectOption('north')
  await expect(page.getByText('2 de 2 incidencias')).toBeVisible()
  await expect(page.getByText('Presión inestable en circuito auxiliar')).toHaveCount(0)

  await page.getByRole('button', { name: 'Nueva incidencia' }).click()
  const assets = await page.locator('#report-asset option').allTextContents()
  expect(assets.some((value) => value.includes('CNC-004'))).toBe(false)
  expect(assets.some((value) => value.includes('PRS-008'))).toBe(true)
})

test('report flow validates required fields and creates a demo record', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ver incidencias' }).click()
  await expect(page.getByText('6 de 6 incidencias')).toBeVisible()
  await page.getByRole('button', { name: 'Nueva incidencia' }).click()
  await page.getByRole('button', { name: 'Registrar aviso' }).click()
  await expect(page.getByText('Selecciona un activo de esta organización.')).toBeVisible()
  await expect(page.getByText('El título debe contener al menos 3 caracteres.')).toBeVisible()

  await page.getByLabel('Activo afectado').selectOption('a-101')
  await page.getByLabel('Título del problema').fill('Refrigeración anómala')
  await page.getByLabel('Descripción').fill('Se observó un problema durante el turno de mañana.')
  await page.getByRole('button', { name: 'Registrar aviso' }).click()
  await expect(page.getByText('7 de 7 incidencias')).toBeVisible()
  await expect(page.getByRole('dialog')).toContainText('Refrigeración anómala')
})

test('mobile navigation and incident inspector remain usable without page overflow', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Abrir menú' }).click()
  await page.getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('button', { name: 'Incidencias' }).click()
  await expect(page.getByText('6 de 6 incidencias')).toBeVisible()
  // Wait for the accessible mobile dialog to close before capturing the page.
  await expect(page.getByRole('dialog', { name: 'Navegación móvil' })).not.toBeVisible()
  await page.screenshot({ path: info.outputPath('incidents-mobile.png'), fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: /Presión inestable en circuito auxiliar/ }).first().click()
  await expect(page.getByRole('dialog')).toContainText('Compresor principal')
  await page.screenshot({ path: info.outputPath('inspector-mobile.png'), fullPage: true })
})


test('mobile menu is a modal navigation surface and restores keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  const openButton = page.getByRole('button', { name: 'Abrir menú' })
  await openButton.click()
  const navigationDialog = page.getByRole('dialog', { name: 'Navegación móvil' })
  await expect(navigationDialog).toBeVisible()
  await expect(navigationDialog.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible()
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]')
    return Boolean(dialog && document.activeElement && dialog.contains(document.activeElement))
  })).toBe(true)
  await page.keyboard.press('Escape')
  await expect(navigationDialog).not.toBeVisible()
  await expect(openButton).toBeFocused()
})

test('resizing to desktop dismisses the mobile dialog and restores usable navigation', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Abrir menú' }).click()
  const dialog = page.getByRole('dialog', { name: 'Navegación móvil' })
  await expect(dialog).toBeVisible()

  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(dialog).not.toBeVisible()
  const desktopNav = page.locator('aside').getByRole('navigation', { name: 'Navegación principal' })
  await expect(desktopNav.getByRole('button', { name: 'Vista general' })).toBeFocused()
  await desktopNav.getByRole('button', { name: 'Incidencias' }).click()
  await expect(page.getByText('6 de 6 incidencias')).toBeVisible()
})

test('Órdenes de trabajo se navega y filtra en demo sin mezclarse con API', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('button', { name: 'Órdenes de trabajo' }).click()
  await expect(page.getByRole('heading', { name: 'Órdenes de trabajo' })).toBeVisible()
  await expect(page.getByText('Datos ficticios · Solo lectura')).toBeVisible()
  await expect(page.getByText('Ajustar rodillos y alineación de banda')).toBeVisible()
  await page.getByLabel('Estado de orden').selectOption('COMPLETED')
  await expect(page.getByText('Revisar alimentación del panel CNC')).toBeVisible()
  await expect(page.getByText('Ajustar rodillos y alineación de banda')).toHaveCount(0)
  await page.getByRole('button', { name: /Revisar alimentación del panel CNC/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Historial de intervención')
  await expect(page.getByRole('dialog')).toContainText('INC-1038')
})

test('Activos ya es una sección operativa de la demo, con historial enlazado', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Navegación principal' })
  await nav.getByRole('button', { name: 'Activos' }).click()
  await expect(page.getByRole('heading', { name: 'Activos' })).toBeVisible()
  await expect(page.getByText('Datos ficticios · Solo lectura')).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar activos de demostración' }).fill('CVY-012')
  await expect(page.getByText('Fresadora CNC')).toHaveCount(0)
  await page.getByRole('button', { name: /Cinta transportadora/ }).click()
  const asset = page.getByRole('dialog', { name: 'Ficha del activo' })
  await expect(asset).toContainText('Nave A · Línea 1')
  await expect(asset).toContainText('Desalineación de banda en rodillos')
  await expect(asset).toContainText('Ajustar rodillos y alineación de banda')
  await asset.getByRole('button', { name: /Ajustar rodillos/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Historial de intervención')
  await page.keyboard.press('Escape')
  await expect(nav.getByRole('button', { name: 'Órdenes de trabajo' }))
    .toHaveAttribute('aria-current', 'page')
  await nav.getByRole('button', { name: 'Activos' }).click()
  await page.getByRole('button', { name: /Cinta transportadora/ }).click()
  await page.getByRole('dialog').getByRole('button', {
    name: /Desalineación de banda en rodillos/,
  }).click()
  await expect(page.getByRole('dialog')).toContainText('La banda se desvía')
  await page.keyboard.press('Escape')
  await expect(nav.getByRole('button', { name: 'Incidencias' }))
    .toHaveAttribute('aria-current', 'page')
})

test('report dialog returns focus to its opener after Escape and Cancelar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ver incidencias' }).click()
  const trigger = page.getByRole('button', { name: 'Nueva incidencia' })
  await trigger.click()
  await expect(page.getByRole('dialog', { name: 'Registrar incidencia' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Registrar incidencia' })).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await trigger.click()
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(trigger).toBeFocused()
})

test('order sheet returns focus to its row after Escape and close', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('button', { name: 'Órdenes de trabajo' }).click()
  const trigger = page.getByRole('button', { name: /Ajustar rodillos y alineación/ })
  await trigger.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await trigger.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click()
  await expect(trigger).toBeFocused()
})

test('asset sheet returns focus to its row after Escape and close', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('button', { name: 'Activos' }).click()
  const trigger = page.getByRole('button', { name: /Cinta transportadora/ })
  await trigger.click()
  await expect(page.getByRole('dialog', { name: 'Ficha del activo' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await trigger.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click()
  await expect(trigger).toBeFocused()
})

test('demo controls use Spanish accessible labels and current dashboard copy', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Consulta las órdenes correctivas ficticias')).toBeVisible()
  await expect(page.locator('[aria-label="Perfil de demostración"]')).toHaveCount(0)
  await expect(page.locator('header [aria-hidden="true"]').last()).toBeVisible()
  await page.getByRole('button', { name: 'Ver incidencias' }).click()
  await page.getByRole('button', { name: 'Nueva incidencia' }).click()
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Cerrar' })).toBeVisible()
})

test('built demo ignores API surface query and does not request protected endpoints', async ({ page }) => {
  test.skip(process.env.PLANTOPS_E2E_PREVIEW !== '1', 'Explicit production demo preview only')
  const protectedRequests: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (/^\/(api|auth)(\/|$)/.test(path)) protectedRequests.push(path)
  })
  await page.goto('/?source=api')
  await expect(page.getByRole('heading', { name: 'Vista general' })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Navegación principal' })
  for (const screen of ['Activos', 'Incidencias', 'Órdenes de trabajo']) {
    await nav.getByRole('button', { name: screen, exact: true }).click()
    await expect(page.getByRole('heading', { name: screen, exact: true })).toBeVisible()
  }
  expect(protectedRequests).toEqual([])
})
