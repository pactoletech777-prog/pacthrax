import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { buildWhatsAppAlert } from './message.ts';
import { buildSasPayTemplateParameters, SASPAY_WHATSAPP_SENDING_ENABLED } from './template.ts';

const bodySchema = z.object({ transactionId: z.string().uuid() }).strict();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !anonKey || !serviceKey) return json({ error: 'Server configuration unavailable' }, 503);
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: 'Unauthorized' }, 401);
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Invalid transactionId' }, 400);
    const admin = createClient(url, serviceKey);
    const { data: tx, error } = await admin.from('payment_transactions')
      .select('id, amount, currency, product, reference, created_at, provider, status')
      .eq('id', parsed.data.transactionId).eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    if (!tx) return json({ error: 'Transaction not found' }, 404);
    if (tx.provider !== 'saspay' || tx.status !== 'PENDING') return json({ skipped: 'not_applicable' });
    const alert = buildWhatsAppAlert(tx, Deno.env.get('APP_PUBLIC_URL') ?? 'https://pocket-store-africa.lovable.app');
    // Server-only recipient. Never return the administrator's phone to a seller.
    const recipient = Deno.env.get('ADMIN_ALERT_WHATSAPP_NUMBER');
    const recipientConfigured = /^\+?[1-9]\d{7,14}$/.test(recipient ?? '');
    // Preparation only: automatic sending requires a linked WhatsApp Business
    // connection and a Meta-approved template for business-initiated alerts.
    const template = buildSasPayTemplateParameters(tx.reference, tx.amount, tx.currency, alert.link);
    return json({ prepared: true, sent: false, skipped: 'sending_disabled',
      sendingEnabled: SASPAY_WHATSAPP_SENDING_ENABLED, templateStatus: 'DRAFT_NOT_SUBMITTED',
      recipientConfigured, transactionId: tx.id, ...alert, template });
  } catch (error) {
    console.error('WhatsApp payment alert preparation failed', error instanceof Error ? error.message : 'Unknown error');
    return json({ error: 'Alert preparation failed' }, 500);
  }
});