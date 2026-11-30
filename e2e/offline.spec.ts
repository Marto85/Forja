import { test, expect } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

test('funciona completamente offline tras precachear el Service Worker', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entrenamiento Libre' })).toBeVisible();

  // Esperar a que el Service Worker esté activo, precachee el shell/anatomía y descargue fotos offline
  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          if (!('serviceWorker' in navigator) || !('caches' in window)) return false;
          const reg = await navigator.serviceWorker.ready;
          if (!reg.active || !navigator.serviceWorker.controller) return false;
          const keys = await caches.keys();
          const precacheKey = keys.find((k) => k.includes('precache'));
          if (!precacheKey) return false;
          const precache = await caches.open(precacheKey);
          const precacheEntries = await precache.keys();
          if (precacheEntries.length < 5) return false;

          const mediaCache = await caches.open('forja-exercises-media-v2');
          const mediaEntries = await mediaCache.keys();
          return (
            mediaEntries.length >= 620 &&
            Boolean(await caches.match('/exercises/Barbell_Bench_Press_-_Medium_Grip/0.webp')) &&
            Boolean(await caches.match('/exercises/Barbell_Bench_Press_-_Medium_Grip/1.webp'))
          );
        }),
      { timeout: 30_000 }
    )
    .toBe(true);

  // Activar modo avión (offline) y recargar
  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'Entrenamiento Libre' })).toBeVisible();

  // Verificar biblioteca, miniaturas y foto grande de detalle sin red
  await page.getByRole('button', { name: 'Ejercicios' }).click();
  await expect(page.getByText(/Biblioteca por Zonas/i)).toBeVisible();
  const firstImg = page.locator('img').first();
  await expect(firstImg).toBeVisible();
  await expect
    .poll(async () => firstImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true);

  await page.getByRole('button', { name: /Press de Banca Plano \(Barra\)/i }).first().click();
  const detailDialog = page.getByRole('dialog');
  await expect(detailDialog).toBeVisible();
  const detailImg = detailDialog.locator('img').first();
  await expect
    .poll(async () => detailImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true);
  await page.getByRole('button', { name: 'Cerrar ficha del ejercicio' }).click();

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

test('instala el Service Worker y funciona offline aunque una foto devuelva 503', async ({
  page,
  context,
}) => {
  test.setTimeout(60_000);
  await context.route('**/exercises/Zottman_Curl/thumb.webp', (route) =>
    route.fulfill({ status: 503, contentType: 'text/plain', body: 'Service Unavailable' })
  );

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entrenamiento Libre' })).toBeVisible();

  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          if (!('serviceWorker' in navigator) || !('caches' in window)) return false;
          const reg = await navigator.serviceWorker.ready;
          if (!reg.active || !navigator.serviceWorker.controller) return false;
          const mediaCache = await caches.open('forja-exercises-media-v2');
          const entries = await mediaCache.keys();
          const failedCached = await mediaCache.match('/exercises/Zottman_Curl/thumb.webp');
          return entries.length >= 600 && !failedCached;
        }),
      { timeout: 45_000 }
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Entrenamiento Libre' })).toBeVisible();
});
