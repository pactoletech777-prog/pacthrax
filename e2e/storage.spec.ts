import { test, expect } from '@playwright/test';
import { signInAs, stubBackend, profileRow, USER_ID } from './utils';

test.describe('Upload des images', () => {
  test.beforeEach(async ({ page }) => {
    await signInAs(page);
    await stubBackend(page, {
      profiles: [profileRow()],
      public_shops: [profileRow()],
      user_roles: [],
      products: [],
      orders: [],
    });
  });

  test('le logo boutique est envoyé dans le dossier du vendeur', async ({ page }) => {
    let uploadPath = '';
    await page.route('**/storage/v1/object/seller-logos/**', async (route) => {
      uploadPath = new URL(route.request().url()).pathname.split('/seller-logos/')[1];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ Key: `seller-logos/${uploadPath}` }),
      });
    });

    await page.goto('/profile');
    await page.setInputFiles('input[type="file"]', {
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64',
      ),
    });

    await expect.poll(() => uploadPath, { timeout: 15000 }).toContain(`${USER_ID}/`);
    // Régression : un chemin sans dossier vendeur était rejeté par les règles de sécurité
    expect(uploadPath.startsWith(`${USER_ID}/`)).toBe(true);
  });

  test("la photo d'un produit est envoyée dans le dossier du vendeur", async ({ page }) => {
    let uploadPath = '';
    await page.route('**/storage/v1/object/product-images/**', async (route) => {
      uploadPath = new URL(route.request().url()).pathname.split('/product-images/')[1];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ Key: `product-images/${uploadPath}` }),
      });
    });

    // On passe par le tableau de bord pour que le statut d'activation soit chargé
    await page.goto('/dashboard');
    await expect(page.getByText('Boutique Test').first()).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Ajouter/i }).first().click();
    await expect(page.locator('input[type="file"]')).toHaveCount(1, { timeout: 15000 });
    await page.setInputFiles('input[type="file"]', {
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64',
      ),
    });

    await expect.poll(() => uploadPath, { timeout: 15000 }).toContain(`${USER_ID}/`);
    expect(uploadPath.startsWith(`${USER_ID}/`)).toBe(true);
  });
});
