import { expect, test } from '@playwright/test'

test('a person logs in, takes over a conversation and replies', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Correo').fill('demo@atiende.app')
  await page.getByLabel('Contraseña').fill('anything')
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByText('En vivo')).toBeVisible()
  await page.getByRole('link', { name: /300 \*\*\* 4512/ }).click()
  await page.getByRole('button', { name: 'Tomar conversación' }).click()
  await page.getByLabel('Respuesta').fill('Hola, cuéntame qué pasó.')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByRole('log').getByText('Hola, cuéntame qué pasó.')).toBeInViewport()

  // A reload restores the session from the refresh token.
  await page.reload()
  await expect(page.getByRole('navigation')).toBeVisible()
})
