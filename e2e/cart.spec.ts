import { test, expect } from '@playwright/test';
import { stubBackend } from './utils';

const CART_KEY = 'pacthrax-cart-v1';

const SELLERS = [
  {
    user_id: 'seller-a',
    business_name: 'Boutique A',
    whatsapp_number: '+22990000001',
    tiktok_url: null,
    instagram_url: null,
    facebook_url: null,
    facebook_marketplace_url: null,
    messenger_url: null,
    telegram_url: null,
  },
  {
    user_id: 'seller-b',
    business_name: 'Boutique B',
    whatsapp_number: '+22990000002',
    tiktok_url: null,
    instagram_url: null,
    facebook_url: null,
    facebook_marketplace_url: null,
    messenger_url: null,
    telegram_url: null,
  },
];

const CART = {
  state: {
    items: [
      { productId: 'p1', sellerId: 'seller-a', sellerName: 'Boutique A', name: 'Pagne', price: 5000, image: null, qty: 2 },
      { productId: 'p2', sellerId: 'seller-b', sellerName: 'Boutique B', name: 'Savon', price: 1000, image: null, qty: 1 },
    ],
  },
  version: 0,
};

test.describe('Panier', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(
      ([key, value]) => window.localStorage.setItem(key as string, value as string),
      [CART_KEY, JSON.stringify(CART)],
    );
    // La boutique publique est lue via la vue sécurisée `public_shops`
    await stubBackend(page, { public_shops: SELLERS });
  });

  test('affiche les articles groupés par vendeur avec les sous-totaux', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/cart');

    await expect(page.getByText('🏪 Boutique A')).toBeVisible();
    await expect(page.getByText('🏪 Boutique B')).toBeVisible();
    await expect(page.getByText('10 000', { exact: false }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Commander via WhatsApp/ })).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test('met à jour la quantité et le sous-total', async ({ page }) => {
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Augmenter la quantité de Pagne' }).click();
    await expect(page.getByText('15 000', { exact: false }).first()).toBeVisible();
  });

  test('retire un article du panier', async ({ page }) => {
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Retirer Savon du panier' }).click();
    await expect(page.getByText('🏪 Boutique B')).toHaveCount(0);
    await expect(page.getByText('🏪 Boutique A')).toBeVisible();
  });

  test('affiche un panier vide sans erreur de rendu', async ({ page }) => {
    await page.addInitScript((key) => window.localStorage.removeItem(key as string), CART_KEY);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/cart');
    await expect(page.getByText('Votre panier est vide.')).toBeVisible();
    expect(errors).toEqual([]);
  });

  // Régression : le regroupement par vendeur provoquait une boucle de rendu infinie
  test('ne boucle pas indéfiniment sur les requêtes vendeurs', async ({ page }) => {
    let calls = 0;
    await page.route('**/rest/v1/public_shops*', async (route) => {
      calls += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify(SELLERS),
      });
    });
    await page.goto('/cart');
    await expect(page.getByText('🏪 Boutique A')).toBeVisible();
    await page.waitForTimeout(2000);
    expect(calls).toBeLessThan(4);
  });
});
