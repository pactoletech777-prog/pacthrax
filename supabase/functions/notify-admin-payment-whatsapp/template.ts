// Submission draft only. Meta must approve this exact name/language before use.
export const SASPAY_WHATSAPP_SENDING_ENABLED = false;

export const sasPayTemplateSubmission = {
  name: 'pacthrax_saspay_payment_pending_v1',
  language: 'fr',
  category: 'UTILITY',
  parameter_format: 'POSITIONAL',
  components: [
    {
      type: 'BODY',
      text: 'PACTHRAX STORE — Un paiement SasPay a été déclaré et attend votre vérification administrative.\n\nRéférence du paiement : {{1}}\nMontant déclaré : {{2}}\nConsultez la transaction dans votre espace administrateur : {{3}}\n\nCette alerte ne confirme pas la réception des fonds. Vérifiez le paiement dans SasPay avant de valider la transaction. L’abonnement et l’accès WhatsApp restent bloqués tant que la validation administrative n’a pas été effectuée.',
      example: {
        body_text: [[
          'SASPAY-EXEMPLE-001',
          '2500 FCFA',
          'https://pocket-store-africa.lovable.app/admin?tab=transactions&tx=11111111-1111-4111-8111-111111111111',
        ]],
      },
    },
  ],
} as const;

// Only runtime parameters are prepared; this helper neither sends nor validates.
export function buildSasPayTemplateParameters(reference: string | null, amount: number, currency: string, link: string) {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Invalid payment amount');
  const target = new URL(link);
  if (target.protocol !== 'https:') throw new Error('HTTPS transaction URL required');
  return {
    name: sasPayTemplateSubmission.name,
    language: { code: sasPayTemplateSubmission.language },
    components: [{
      type: 'body',
      parameters: [
        { type: 'text', text: reference?.trim() || 'Non renseignée' },
        { type: 'text', text: `${amount} ${currency}` },
        { type: 'text', text: link },
      ],
    }],
  };
}