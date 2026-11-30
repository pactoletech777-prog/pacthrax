export const LOCAL_SEO = {
  title: 'PACTHRAX STORE — Boutique en ligne au Bénin et vente WhatsApp',
  description: 'Créez votre boutique en ligne au Bénin et en Afrique de l’Ouest avec PACTHRAX STORE : catalogue de produits, prix en FCFA et commandes via WhatsApp.',
  contactTitle: 'Contact PACTHRAX STORE — Assistance vendeurs au Bénin',
  contactDescription: 'Contactez PACTHRAX STORE sur WhatsApp : aide à la création de boutique au Bénin et en Afrique de l’Ouest, formules et paiement SasPay, sans inscription.',
};

const PRIVATE_PREFIXES = [
  '/dashboard', '/admin', '/paiement', '/profile', '/products', '/orders',
  '/drivers', '/driver', '/stats', '/mes-publicites', '/parrainage', '/setup',
  '/login', '/reset-password', '/cart',
];

export function isPrivateSeoPath(path: string): boolean {
  return PRIVATE_PREFIXES.some(prefix => path === prefix || path.startsWith(`${prefix}/`));
}

export function privatePageTitle(path: string): string {
  if (path === '/dashboard') return 'Tableau de bord vendeur — PACTHRAX STORE';
  if (path === '/admin' || path.startsWith('/admin/')) return 'Administration — PACTHRAX STORE';
  if (path === '/paiement' || path.startsWith('/paiement/')) return 'Paiement sécurisé — PACTHRAX STORE';
  return 'Espace vendeur — PACTHRAX STORE';
}