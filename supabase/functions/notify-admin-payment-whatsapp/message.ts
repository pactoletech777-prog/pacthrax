export interface SasPayAlertTransaction {
  id: string;
  amount: number;
  currency: string;
  product: string;
  reference: string | null;
  created_at: string;
}

export function buildWhatsAppAlert(tx: SasPayAlertTransaction, appUrl: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tx.id)) {
    throw new Error('Invalid transaction ID');
  }
  const origin = new URL(appUrl);
  if (origin.protocol !== 'https:') throw new Error('HTTPS app URL required');
  const target = new URL('/admin', origin.origin);
  target.searchParams.set('tab', 'transactions');
  target.searchParams.set('tx', tx.id);
  const link = target.toString();
  const text = [
    'PACTHRAX STORE — Paiement SasPay à vérifier',
    `Montant : ${tx.amount} ${tx.currency}`,
    `Formule : ${tx.product}`,
    `Référence : ${tx.reference ?? '—'}`,
    `Date : ${tx.created_at}`,
    `Transaction : ${tx.id}`,
    `Vérifier dans l’administration : ${link}`,
    'Le paiement reste en attente jusqu’à votre validation administrative.',
  ].join('\n');
  return { link, text };
}