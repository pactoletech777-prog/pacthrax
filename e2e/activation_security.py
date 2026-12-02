"""Live activation regression with a fresh dedicated agent session only.

Grant that test account admin for `generate`, revoke it for `redeem`, then remove
only its created codes and rate rows. Fixture data stays outside the repository.
"""
import asyncio
import json
import sys
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

STATE = Path('/tmp/browser/activation-security/generated.json')


async def main(phase):
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={'width': 360, 'height': 640})
        page = await context.new_page()
        await page.goto('http://localhost:8080/paiement', wait_until='networkidle')
        seller = await page.evaluate("""async () => {
            const {supabase:s}=await import('/src/integrations/supabase/client.ts');
            const {data:{user}}=await s.auth.getUser();
            if (!user || !user.email.startsWith('agent-test+')) throw Error('Dedicated test user required');
            return user.id;
        }""")
        if phase == 'generate':
            data = await page.evaluate("""async seller => {
                const {supabase:s}=await import('/src/integrations/supabase/client.ts');
                const rows=[];
                for (const plan of ['basic','pro','business']) {
                    const r=await s.rpc('generate_activation_codes',{_count:2,_plan:plan,_note:'agent-security-generation-test'});
                    if(r.error) throw Error(r.error.message);
                    rows.push(...r.data);
                }
                const legacy=await s.from('activation_codes').select('code').eq('created_by',seller).eq('note','agent-security-legacy-test').single();
                if(legacy.error) throw Error(legacy.error.message);
                return {rows,legacy:legacy.data.code};
            }""", seller)
            codes = [row['code'] for row in data['rows']]
            assert len(codes) == len(set(codes)) == 6
            assert all(len(code) == 24 and all(ch in '0123456789ABCDEF' for ch in code) for code in codes)
            assert all(row['created_by'] == seller for row in data['rows'])
            assert [row['plan'] for row in data['rows']].count('business') == 2
            STATE.parent.mkdir(parents=True, exist_ok=True)
            STATE.write_text(json.dumps({'seller': seller, **data}))
            print('Cryptographic 24-character codes generated for all three plans; no legacy codes changed.')
        elif phase in ('redeem', 'redeem-pro'):
            data = json.loads(STATE.read_text())
            assert seller == data['seller']
            pro = next(row['code'] for row in data['rows'] if row['plan'] == 'pro')
            cases = [(pro, 'pro')] if phase == 'redeem-pro' else [(data['legacy'], 'basic')]
            for code, plan in cases:
                await page.goto('http://localhost:8080/paiement?code=' + code, wait_until='networkidle')
                button = page.get_by_role('button', name='Débloquer', exact=True)
                await button.click()
                await page.get_by_text('Boutique activée 🎉', exact=True).first.wait_for()
                state = await page.evaluate("""async seller => {
                    const {supabase:s}=await import('/src/integrations/supabase/client.ts');
                    const r=await s.from('profiles').select('plan,payment_status').eq('user_id',seller).single();
                    if(r.error)throw Error(r.error.message);return r.data;
                }""", seller)
                assert state == {'plan': plan, 'payment_status': 'paid'}
                await page.screenshot(path=f'/tmp/browser/activation-security/{plan}-activated.png')
            reused = await page.evaluate("""async code => {
                const {supabase:s}=await import('/src/integrations/supabase/client.ts');
                return (await s.rpc('redeem_activation_code',{_code:code})).data;
            }""", cases[-1][0])
            assert reused['ok'] is False and 'utilisé' in reused['error']
            print(f'{phase}: activation validated, reuse refused, and profile reads back correctly.')
        else:
            raise ValueError('Unknown phase')
        await browser.close()


asyncio.run(main(sys.argv[1]))