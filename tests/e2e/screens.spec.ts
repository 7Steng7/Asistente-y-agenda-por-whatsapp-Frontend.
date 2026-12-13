import { expect, test } from '@playwright/test'

const SCREENS = [
  { label: 'Citas', heading: 'Citas' },
  { label: 'Base de conocimiento', heading: 'Base de conocimiento' },
  { label: 'Configuración', heading: 'Configuración del negocio' },
  { label: 'Equipo', heading: 'Equipo' },
  { label: 'Consumo de IA', heading: 'Consumo de IA' },
  { label: 'Simulador', heading: 'Simulador' },
]

test('the owner opens every screen without errors or horizontal scroll', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/')
  await page.getByLabel('Correo').fill('demo@atiende.app')
  await page.getByLabel('Contraseña').fill('anything')
  await page.getByRole('button', { name: 'Entrar' }).click()

  for (const { label, heading } of SCREENS) {
    await page.getByRole('navigation').getByRole('link', { name: label }).click()
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    await page.screenshot({ path: info.outputPath(`${label}.png`), fullPage: true })
    // Wide tables scroll inside their card; the page itself must not.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, label).toBeLessThanOrEqual(0)
  }
  expect(errors).toEqual([])
})
