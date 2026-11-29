import { test, expect } from '@playwright/test';

test('funciona completamente offline tras precachear el Service Worker', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entrenamiento Libre' })).toBeVisible();

  // Esperar a que el Service Worker esté activo y haya poblado el caché
  await page.waitForFunction(
    async () => {
      if (!('serviceWorker' in navigator) || !('caches' in window)) return false;
      const reg = await navigator.serviceWorker.ready;
      const keys = await caches.keys();
      return Boolean(reg.active) && keys.length > 0;
    },
    undefined,
    { timeout: 15_000 }
  );

  // Activar modo avión (offline) y recargar
  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'Entrenamiento Libre' })).toBeVisible();

  // Verificar biblioteca y carga de miniaturas sin red
  await page.getByRole('button', { name: 'Ejercicios' }).click();
  await expect(page.getByText(/Biblioteca por Zonas/i)).toBeVisible();
  const firstImg = page.locator('img').first();
  await expect(firstImg).toBeVisible();
  await expect
    .poll(async () => firstImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true);

  // Iniciar entrenamiento libre, registrar serie, recargar offline y finalizar
  await page.getByRole('button', { name: 'Entrenar' }).click();
  await page.getByRole('button', { name: /Iniciar Entrenamiento Libre/i }).click();
  await page.getByRole('button', { name: 'Agregar Ejercicio' }).click();
  await page.locator('[role="dialog"] button').filter({ hasText: /Press de Banca/i }).first().click();
  await page.getByRole('button', { name: 'Agregar 1 ejercicio' }).click();

  await page.getByLabel('Peso serie 1').fill('60');
  await page.getByLabel('Repeticiones serie 1').fill('10');
  await page.getByRole('button', { name: 'Completar serie 1' }).click();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Finalizar' })).toBeVisible();
  await page.getByRole('button', { name: 'Finalizar' }).click();
  await expect(page.getByText(/¡Entrenamiento Completado!/i)).toBeVisible();
});
