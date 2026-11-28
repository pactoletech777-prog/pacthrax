import { z } from 'zod';

// Public support contact; unrelated to the private payment-alert recipient.
export const SUPPORT_WHATSAPP = '2290140327373';
export const CONTACT_SUBJECTS = ['Créer ma boutique', 'Formules et paiement SasPay', 'Aide pour ma boutique', 'Autre demande'] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Indiquez votre nom (2 caractères minimum).').max(100, 'Votre nom est trop long.'),
  phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, 'Indiquez un numéro international valide, par exemple +2290140327373.'),
  subject: z.enum(CONTACT_SUBJECTS),
  message: z.string().trim().min(10, 'Précisez votre demande (10 caractères minimum).').max(1000, 'Votre message ne doit pas dépasser 1 000 caractères.'),
});

export function buildContactWhatsAppUrl(input: unknown) {
  const data = contactSchema.parse(input);
  const text = `Bonjour PACTHRAX STORE,\n\nNom : ${data.name}\nWhatsApp : ${data.phone}\nSujet : ${data.subject}\n\n${data.message}`;
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(text)}`;
}