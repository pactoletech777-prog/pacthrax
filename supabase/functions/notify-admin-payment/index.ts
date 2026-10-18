// Alerte admin pour chaque paiement SasPay soumis à validation.
// Destinataire : secret serveur ADMIN_ALERT_EMAIL. Envoi : désactivé tant que
// ADMIN_ALERTS_ENABLED !== "true" (domaine d'envoi non configuré).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const APP_URL = Deno.env.get("APP_PUBLIC_URL") ?? "https://pocket-store-africa.lovable.app";

const esc = (s: unknown) => String(s ?? "—").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function buildEmail(tx: Record<string, any>) {
  const link = `${APP_URL}/admin?tab=transactions&tx=${tx.id}`;
  const subject = `[PACTHRAX STORE] Paiement SasPay à valider · ${tx.amount} ${tx.currency}`;
  const rows: [string, unknown][] = [
    ["Montant", `${tx.amount} ${tx.currency}`], ["Formule", tx.product], ["Moyen", tx.method],
    ["Référence", tx.reference], ["Numéro payeur", tx.payer_phone],
    ["Date", new Date(tx.created_at).toLocaleString("fr-FR")], ["ID", tx.id],
  ];
  const text = `Nouveau paiement SasPay en attente.\n${rows.map(([k, v]) => `${k} : ${v ?? "—"}`).join("\n")}\n\nValider : ${link}`;
  const html = `<div style="font-family:Arial,sans-serif;background:#fff;padding:20px">
<h2 style="color:#6d28d9">PACTHRAX STORE — paiement SasPay à valider</h2>
<table>${rows.map(([k, v]) => `<tr><td style="color:#666;padding:4px 12px 4px 0">${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join("")}</table>
<p><a href="${link}" style="display:inline-block;background:#6d28d9;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Ouvrir la transaction</a></p>
<p style="color:#666;font-size:12px">Le paiement reste EN ATTENTE tant qu'un administrateur ne l'a pas validé.</p></div>`;
  return { subject, text, html, link };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const url = Deno.env.get("SUPABASE_URL")!;
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: "unauthorized" }, 401);
    const { transactionId } = await req.json();
    if (typeof transactionId !== "string") return json({ error: "bad request" }, 400);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: tx } = await admin.from("payment_transactions").select("*")
      .eq("id", transactionId).eq("user_id", user.id).maybeSingle();
    if (!tx || tx.provider !== "saspay" || tx.status !== "PENDING") return json({ skipped: "not_applicable" });

    const email = buildEmail(tx);
    const recipient = Deno.env.get("ADMIN_ALERT_EMAIL");
    const enabled = Deno.env.get("ADMIN_ALERTS_ENABLED") === "true";
    if (!enabled || !recipient) {
      console.log("admin alert prepared (sending disabled)", { tx: tx.id, link: email.link, hasRecipient: !!recipient });
      return json({ skipped: "sending_disabled", link: email.link });
    }
    // Branché quand le domaine d'envoi sera vérifié (send-transactional-email).
    const { error } = await admin.functions.invoke("send-transactional-email", {
      body: { templateName: "admin-payment-alert", recipientEmail: recipient, idempotencyKey: `admin-payment-alert-${tx.id}`, templateData: { ...tx, link: email.link } },
    });
    if (error) throw error;
    return json({ sent: true });
  } catch (e) {
    console.error(e);
    return json({ error: "internal" }, 500);
  }
});
