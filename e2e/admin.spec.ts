import { test, expect } from '@playwright/test';
import { signInAs, stubBackend, profileRow, USER_ID } from './utils';

test.describe('Option administrateur', () => {
  test('le bouton Administration apparaît pour un admin', async ({ page }) => {
    await signInAs(page);
    await stubBackend(page, {
      profiles: [profileRow()],
      public_shops: [profileRow()],
      user_roles: [{ role: 'admin', user_id: USER_ID }],
      products: [],
      orders: [],
    });
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: 'Administration' })).toBeVisible();
  });

  test('le bouton Administration est masqué pour un vendeur standard', async ({ page }) => {
    await signInAs(page);
    await stubBackend(page, {
      profiles: [profileRow()],
      public_shops: [profileRow()],
      user_roles: [],
      products: [],
      orders: [],
    });
    await page.goto('/dashboard');
    await expect(page.getByText('Boutique Test').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Administration' })).toHaveCount(0);
  });

  // Régression : un refus d'accès sur la vérification de rôle faisait disparaître l'admin
  test('la vérification du rôle interroge bien la table des rôles', async ({ page }) => {
    await signInAs(page);
    let roleChecked = false;
    await stubBackend(page, {
      profiles: [profileRow()],
      public_shops: [profileRow()],
      user_roles: () => {
        roleChecked = true;
        return [{ role: 'admin', user_id: USER_ID }];
      },
      products: [],
      orders: [],
    });
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: 'Administration' })).toBeVisible();
    expect(roleChecked).toBe(true);
  });
});
