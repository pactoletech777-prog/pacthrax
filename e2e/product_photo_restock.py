"""Real photo-replacement regression with a temporary, activated agent-test seller.

Run after creating an agent-test session and activating only that account through
the authorized data tool. Product and uploaded photos are cleaned up in finally.
"""
import asyncio
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

OUT = Path('/tmp/browser/product-photo-restock')

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    photo = OUT / 'replacement.png'
    Image.new('RGB', (320, 240), (60, 180, 110)).save(photo)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={'width': 749, 'height': 720})
        page = await context.new_page()
        await page.goto('http://localhost:8080/dashboard', wait_until='domcontentloaded')
        await expect(page.get_by_text('Test photo rupture').first).to_be_visible()
        product = await page.evaluate('''async () => {
          const {supabase:c} = await import('/src/integrations/supabase/client.ts');
          const {data:{user}} = await c.auth.getUser();
          if (!user?.email?.startsWith('agent-test+')) throw new Error('Dedicated session required');
          const {data,error} = await c.from('products').insert({seller_id:user.id,
            name:'Produit test photo épuisé',price:2500,stock:0}).select('id').single();
          if(error) throw error;
          return data;
        }''')
        try:
            await page.goto(f'http://localhost:8080/products/edit/{product["id"]}')
            await expect(page.get_by_role('spinbutton').nth(1)).to_have_value('0')
            await page.set_input_files('input[type=file]', str(photo))
            await expect(page.get_by_role('button', name='Remplacer la photo')).to_be_enabled(timeout=30000)
            first_url = await page.get_by_alt_text('Produit', exact=True).get_attribute('src')
            await page.get_by_role('button', name='Mettre à jour', exact=True).click()
            await page.wait_for_url('**/dashboard')
            await page.goto(f'http://localhost:8080/products/edit/{product["id"]}')
            await expect(page.get_by_alt_text('Produit', exact=True)).to_have_attribute('src', first_url)
            await expect(page.get_by_role('spinbutton').nth(1)).to_have_value('0')
            async with page.expect_file_chooser() as chooser:
                await page.get_by_role('button', name='Remplacer la photo').click()
            await (await chooser.value).set_files(str(photo))
            await expect(page.get_by_role('button', name='Remplacer la photo')).to_be_enabled(timeout=30000)
            second_url = await page.get_by_alt_text('Produit', exact=True).get_attribute('src')
            assert second_url != first_url, 'Replacement must use a fresh image URL'
            await page.get_by_role('spinbutton').nth(1).fill('5')
            await page.screenshot(path=str(OUT / 'edit.png'))
            await page.get_by_role('button', name='Mettre à jour', exact=True).click()
            await page.wait_for_url('**/dashboard')
            await page.goto(f'http://localhost:8080/products/edit/{product["id"]}')
            await expect(page.get_by_role('spinbutton').nth(1)).to_have_value('5')
            await expect(page.get_by_alt_text('Produit', exact=True)).to_have_attribute('src', second_url)
            await page.screenshot(path=str(OUT / 'saved.png'))
            assert await page.get_by_alt_text('Produit', exact=True).evaluate('(img) => img.complete && img.naturalWidth > 0')
            print('Real upload and replacement at stock 0, same-file reselection, restock to 5 and reload: passed.')
        finally:
            await page.evaluate('''async ({id}) => {
              const {supabase:c} = await import('/src/integrations/supabase/client.ts');
              const {data:{user}} = await c.auth.getUser();
              const {error} = await c.from('products').delete().eq('id',id).eq('seller_id',user.id);
              if(error) throw error;
              const {data:files,error:listError} = await c.storage.from('product-images').list(user.id);
              if(listError) throw listError;
              if(files?.length) {
                const {error:removeError} = await c.storage.from('product-images').remove(files.map(f=>`${user.id}/${f.name}`));
                if(removeError) throw removeError;
              }
            }''', product)
            await browser.close()

asyncio.run(main())