"""Real-backend regressions using a fresh agent-test session only.

Run phases pending/basic/pro/expired/downgraded/token-denied/business after preparing that
plan on the dedicated account through the authorized database write tool.
Remove only this seller's fixtures through that same tool after the checks.
Snapshots and fixture identifiers are stored under /tmp/browser, never tokens.
"""
import asyncio
import json
import os
import sys
import uuid
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

STATE = Path('/tmp/browser/selected-security/fixtures.json')

async def api(page, table, operation, payload=None, filters=None):
    return await page.evaluate('''async ({table,operation,payload,filters}) => {
      const {supabase:c} = await import('/src/integrations/supabase/client.ts');
      let q = c.from(table);
      if (operation === 'insert') q = q.insert(payload);
      else if (operation === 'update') q = q.update(payload);
      else if (operation === 'delete') q = q.delete();
      else q = q.select('*');
      for (const [key,value] of Object.entries(filters || {})) q = q.eq(key,value);
      const {data,error} = await q;
      return {data,code:error?.code || null};
    }''', dict(table=table, operation=operation, payload=payload, filters=filters))

async def main(phase):
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={'width':360,'height':615}, accept_downloads=True)
        page = await context.new_page()
        await page.goto('http://localhost:8080/profile', wait_until='domcontentloaded')
        identity = await page.evaluate('''async () => {
          const {supabase} = await import('/src/integrations/supabase/client.ts');
          const {data} = await supabase.auth.getUser();
          return data.user ? {id:data.user.id,email:data.user.email} : null;
        }''')
        assert identity and identity['email'].startswith('agent-test+'), 'Session dédiée requise'
        seller = str(uuid.UUID(identity['id']))
        state = json.loads(STATE.read_text()) if STATE.exists() else {'seller':seller}
        assert state['seller'] == seller, 'Les fixtures doivent appartenir à cette session dédiée'
        anonymous = await browser.new_context()
        visitor = await anonymous.new_page()
        await visitor.goto('http://localhost:8080/', wait_until='domcontentloaded')
        def product(index, active=True):
            return dict(id=str(uuid.uuid4()), seller_id=seller, name=f'Produit sécurité {index}', price=2500, stock=3, is_active=active)
        try:
            if phase == 'pending':
                assert (await api(page,'products','select',filters={'seller_id':seller}))['data'] == []
                assert (await api(page,'products','insert',product(0)))['code'] == '42501'
                print('Produits refusés sans formule active.')
            elif phase == 'basic':
                products=[product(i,i != 0) for i in range(9)]
                for item in products:
                    assert (await api(page,'products','insert',item))['code'] is None
                attempts=[product(9),product(10)]
                results=await asyncio.gather(*(api(page,'products','insert',item) for item in attempts))
                assert sorted(str(r['code']) for r in results) == ['23514','None'], [r['code'] for r in results]
                assert (await api(page,'products','insert',product(11)))['code'] == '23514'
                public=await api(visitor,'products','select',filters={'seller_id':seller})
                assert public['code'] is None and len(public['data']) == 9
                assert all(row['is_active'] for row in public['data'])
                state['driver']=dict(id=str(uuid.uuid4()),seller_id=seller,name='Livreur test',phone='+2290100000000',zone='Test',vehicle_type='moto')
                state['zone']=dict(id=str(uuid.uuid4()),seller_id=seller,zone_name='Zone test',base_fee=500,per_km_fee=100,max_distance_km=10)
                state['product_id']=products[1]['id']
                STATE.parent.mkdir(parents=True,exist_ok=True)
                STATE.write_text(json.dumps(state))
                assert (await api(page,'drivers','insert',state['driver']))['code'] == '42501'
                assert (await api(page,'delivery_zones','insert',state['zone']))['code'] == '42501'
                assert (await api(page,'profiles','update',{'tiktok_is_live':True},{'user_id':seller}))['code'] == '42501'
                staff=os.environ.get('SECURITY_TEST_ADMIN_ID','')
                assert staff, 'Identifiant de comparaison nécessaire'
                staff=str(uuid.UUID(staff))
                roles=await page.evaluate('''async ({seller,staff}) => {
                  const {supabase:c}=await import('/src/integrations/supabase/client.ts');
                  const own=await c.rpc('has_role',{_user_id:seller,_role:'user'});
                  const other=await c.rpc('has_role',{_user_id:staff,_role:'admin'});
                  return {own:own.data,other:other.data,errors:!!own.error || !!other.error};
                }''',dict(seller=seller,staff=staff))
                assert roles == dict(own=True,other=False,errors=False), roles
                order=dict(id=str(uuid.uuid4()),seller_id=seller,product_id=state['product_id'],customer_name='=HYPERLINK("https://example.test")',customer_phone='+2290100000000')
                assert (await api(visitor,'orders','insert',order))['code'] is None
                await page.goto('http://localhost:8080/orders',wait_until='domcontentloaded')
                await page.get_by_text(order['customer_name'],exact=True).wait_for()
                async with page.expect_download() as download_info:
                    await page.get_by_title('Exporter CSV',exact=True).click()
                download=await download_info.value
                csv=Path(await download.path()).read_text(encoding='utf-8-sig')
                assert '"\'=HYPERLINK(""https://example.test"")"' in csv
                assert '"\'+2290100000000"' in csv
                await page.screenshot(path=str(STATE.parent/'orders_export.png'))
                print('Basique : limite de dix produits (concurrence incluse), catalogue filtré, livraison et LIVE refusés, rôles protégés, commande publique et export neutralisé vérifiés.')
            elif phase == 'pro':
                assert (await api(page,'products','insert',product(12)))['code'] is None
                assert (await api(page,'drivers','insert',state['driver']))['code'] is None
                assert (await api(page,'delivery_zones','insert',state['zone']))['code'] is None
                assert (await api(page,'profiles','update',{'tiktok_is_live':True},{'user_id':seller}))['code'] is None
                assert len((await api(page,'drivers','select',filters={'seller_id':seller}))['data']) == 1
                assert (await api(page,'drivers','update',{'zone':'Autre zone'},{'id':state['driver']['id']}))['code'] is None
                assert (await api(page,'delivery_zones','update',{'base_fee':600},{'id':state['zone']['id']}))['code'] is None
                assert len((await api(visitor,'delivery_zones','select',filters={'seller_id':seller}))['data']) == 1
                assert (await api(visitor,'public_shops','select',filters={'user_id':seller}))['data'][0]['tiktok_is_live'] is True
                print('Pro : onzième produit, LIVE et création/lecture/modification de la livraison autorisés.')
            elif phase == 'expired':
                assert (await api(visitor,'products','select',filters={'seller_id':seller}))['data'] == []
                assert (await api(visitor,'delivery_zones','select',filters={'seller_id':seller}))['data'] == []
                shop=(await api(visitor,'public_shops','select',filters={'user_id':seller}))['data'][0]
                assert shop['tiktok_is_live'] is False and shop['subscription_active'] is False
                assert (await api(page,'products','insert',product(13)))['code'] == '42501'
                assert (await api(page,'drivers','select',filters={'seller_id':seller}))['data'] == []
                assert len((await api(page,'products','select',filters={'seller_id':seller}))['data']) == 11
                print('Expiration : produits publics, zones et LIVE masqués ; aucun nouvel ajout ; catalogue propriétaire conservé.')
            elif phase == 'downgraded':
                staff=str(uuid.UUID(os.environ['SECURITY_TEST_ADMIN_ID']))
                assert (await api(page,'profiles','update',{'user_id':staff,'tiktok_is_live':True},{'user_id':seller}))['code'] == '42501'
                assert (await api(visitor,'public_shops','select',filters={'user_id':seller}))['data'][0]['tiktok_is_live'] is False
                assert (await api(page,'drivers','update',{'zone':'Tentative'},{'id':state['driver']['id']}))['code'] is None
                # Denied UPDATE/DELETE can return no error and affect zero rows.
                assert (await api(page,'drivers','select',filters={'seller_id':seller}))['data'] == []
                assert (await api(page,'delivery_zones','insert',{**state['zone'],'id':str(uuid.uuid4())}))['code'] == '42501'
                print('Retour Basique : changement simultané de propriétaire/LIVE refusé ; gestion livraison inaccessible.')
            elif phase == 'business':
                driver=(await api(page,'drivers','select',filters={'id':state['driver']['id']}))['data'][0]
                assert driver['zone'] == 'Autre zone'
                orders=(await api(page,'orders','select',filters={'seller_id':seller}))['data']
                order_id=orders[0]['id']
                assert (await api(page,'orders','update',{'driver_id':driver['id']},{'id':order_id}))['code'] is None
                token_checks=await visitor.evaluate('''async ({token,driverId,orderId}) => {
                  const {supabase:c}=await import('/src/integrations/supabase/client.ts');
                  const profile=await c.rpc('driver_get_profile',{_token:token});
                  const id=await c.rpc('get_driver_id_by_token',{_token:token});
                  const list=await c.rpc('driver_list_orders',{_token:token});
                  const update=await c.rpc('driver_update_order_status',{_token:token,_order_id:orderId,_status:'delivered'});
                  return {profile:profile.data?.length,idDenied:!!id.error,orders:list.data?.length,errors:!!profile.error || !!list.error || !!update.error};
                }''',dict(token=driver['access_token'],driverId=driver['id'],orderId=order_id))
                assert token_checks == dict(profile=1,idDenied=True,orders=1,errors=False), token_checks
                assert (await api(page,'orders','select',filters={'id':order_id}))['data'][0]['status'] == 'delivered'
                assert (await api(page,'orders','update',{'driver_id':None},{'id':order_id}))['code'] is None
                assert (await api(page,'drivers','delete',filters={'id':state['driver']['id']}))['code'] is None
                assert (await api(page,'delivery_zones','delete',filters={'id':state['zone']['id']}))['code'] is None
                assert (await api(page,'drivers','select',filters={'seller_id':seller}))['data'] == []
                assert (await api(page,'delivery_zones','select',filters={'seller_id':seller}))['data'] == []
                print('Business : lien livreur, commandes et livraison vérifiés ; modifications Basique sans effet ; suppression autorisée.')
            elif phase == 'token-denied':
                # Only the dedicated test account receives a temporary admin role
                # to retrieve its own token, never someone else's driver token.
                driver=(await api(page,'drivers','select',filters={'id':state['driver']['id']}))['data'][0]
                orders=(await api(page,'orders','select',filters={'seller_id':seller}))['data']
                results=await visitor.evaluate('''async ({token,orderId}) => {
                  const {supabase:c}=await import('/src/integrations/supabase/client.ts');
                  const profile=await c.rpc('driver_get_profile',{_token:token});
                  const id=await c.rpc('get_driver_id_by_token',{_token:token});
                  const list=await c.rpc('driver_list_orders',{_token:token});
                  const update=await c.rpc('driver_update_order_status',{_token:token,_order_id:orderId,_status:'delivered'});
                  return {profile:profile.data,idDenied:!!id.error,orders:list.data,updateDenied:!!update.error,errors:!!profile.error || !!list.error};
                }''',dict(token=driver['access_token'],orderId=orders[0]['id']))
                assert results == dict(profile=[],idDenied=True,orders=[],updateDenied=True,errors=False), results
                staff=str(uuid.UUID(os.environ['SECURITY_TEST_ADMIN_ID']))
                admin=await page.evaluate('''async staff => {
                  const {supabase:c}=await import('/src/integrations/supabase/client.ts');
                  const {data,error}=await c.rpc('has_role',{_user_id:staff,_role:'admin'});
                  return {allowed:data,error:!!error};
                }''',staff)
                assert admin == dict(allowed=True,error=False), admin
                print('Anciens liens livreur refusés sous Basique ; inspection des rôles réservée à l’administrateur confirmée.')
            else:
                raise ValueError('Phase inconnue')
        finally:
            await browser.close()

if __name__ == '__main__':
    asyncio.run(main(sys.argv[1]))
