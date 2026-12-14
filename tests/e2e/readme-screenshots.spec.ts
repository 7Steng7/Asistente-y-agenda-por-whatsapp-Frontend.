import { expect, test, type Page } from '@playwright/test'

// Regenerates the README images with the fictional mock business:
//   CAPTURE_SCREENSHOTS=1 npx playwright test readme-screenshots
const OUT = 'docs/screenshots'

test.skip(!process.env.CAPTURE_SCREENSHOTS, 'Only when regenerating the README images.')

async function logIn(page: Page) {
  await page.goto('/')
  await page.getByLabel('Correo').fill('demo@atiende.app')
  await page.getByLabel('Contraseña').fill('anything')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('En vivo')).toBeVisible()
}

async function open(page: Page, link: string, heading: string) {
  await page.getByRole('navigation').getByRole('link', { name: link }).click()
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
}

test('desktop screens', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop')

  await logIn(page)
  await page.getByRole('link', { name: /Andrea Gómez/ }).click()
  await expect(page.getByRole('log').getByText(/3 cuotas/)).toBeVisible()
  await page.screenshot({ path: `${OUT}/conversaciones.png` })

  await open(page, 'Citas', 'Citas')
  await page.getByRole('button', { name: 'Semana siguiente' }).click()
  await expect(page.getByRole('table')).toBeVisible()
  await page.screenshot({ path: `${OUT}/citas.png`, fullPage: true })

  await open(page, 'Configuración', 'Configuración del negocio')
  await page.screenshot({ path: `${OUT}/configuracion.png` })

  await open(page, 'Base de conocimiento', 'Base de conocimiento')
  await page.screenshot({ path: `${OUT}/conocimiento.png` })

  await open(page, 'Equipo', 'Equipo')
  await page.screenshot({ path: `${OUT}/equipo.png` })

  await open(page, 'Consumo de IA', 'Consumo de IA')
  await page.screenshot({ path: `${OUT}/consumo.png` })

  await open(page, 'Simulador', 'Simulador')
  await page.getByRole('region', { name: 'Prueba esto' }).getByRole('button').first().click()
  await expect(page.getByText('Qué hizo el asistente')).toBeVisible()
  await expect(
    page.getByRole('list', { name: 'Mensajes del simulador' }).getByRole('listitem'),
  ).toHaveCount(2)
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/simulador.png`, fullPage: true })
})

test('mobile conversation', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile')

  await logIn(page)
  await page.getByRole('link', { name: /Andrea Gómez/ }).click()
  await expect(page.getByRole('log').getByText(/3 cuotas/)).toBeVisible()
  await page.screenshot({ path: `${OUT}/movil-conversacion.png` })
})
