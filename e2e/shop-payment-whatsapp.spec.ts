import { test, expect } from '@playwright/test';
import { stubBackend, profileRow } from './utils';

for (const active of [false, true]) {
  test(`WhatsApp checkout is ${active ? 'available after validation' : 'blocked before validation'}`, async ({ page }) => {
    await stubBackend(page, {
      public_shops: [profileRow({ whatsapp_number: active ? '+2290190000000' : null })],
      products: [{ id: 'test-product', seller_id: '11111111-1111-1111-1111-111111111111', name: 'Produit test', price: 2500, stock: 3, is_active: true }],
    });
    await page.goto('/shop/boutique-test');
    await page.getByRole('button', { name: 'Commander', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Commander via WhatsApp', exact: true })).toHaveCount(active ? 1 : 0);
  });
}