import { test, expect } from '@playwright/test';

test('sin desborde horizontal en pestañas principales ni modales', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entrenamiento Libre' })).toBeVisible();

  const assertNoHorizontalOverflow = async () => {
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  };

  await assertNoHorizontalOverflow();

  // Ejercicios + ficha de detalle
  await page.getByRole('button', { name: 'Ejercicios' }).click();
  await expect(page.getByText(/Biblioteca por Zonas/i)).toBeVisible();
  await assertNoHorizontalOverflow();

  await page.getByRole('button', { name: /Abducción de Cadera \(Máquina\)/i }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await assertNoHorizontalOverflow();
  await page.getByRole('button', { name: 'Cerrar ficha del ejercicio' }).click();

  // Historial y Datos
  await page.getByRole('button', { name: 'Historial' }).click();
  await assertNoHorizontalOverflow();
  await page.getByRole('button', { name: 'Datos' }).click();
  await assertNoHorizontalOverflow();
});
