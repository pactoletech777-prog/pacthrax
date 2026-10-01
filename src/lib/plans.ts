/**
 * Formules d'abonnement PACTHRAX STORE.
 * Une seule source de vérité pour les prix, durées et fonctionnalités.
 */

export type PlanId = 'basic' | 'pro' | 'business';

export type FeatureKey =
  | 'shop'
  | 'orders'
  | 'qr'
  | 'share_basic'
  | 'share_all'
  | 'stats'
  | 'drivers'
  | 'referral'
  | 'tiktok_live'
  | 'stories'
  | 'own_ads'
  | 'boost';

export interface PlanDef {
  id: PlanId;
  label: string;
  amount: number;
  days: number;
  tagline: string;
  productLimit: number | null; // null = illimité
  features: FeatureKey[];
  highlights: string[];
  limits: string[];
}

export const PLAN_ORDER: PlanId[] = ['basic', 'pro', 'business'];

export const PLANS: Record<PlanId, PlanDef> = {
  basic: {
    id: 'basic',
    label: 'Basique',
    amount: 800,
    days: 7,
    tagline: 'Pour tester et vendre vite',
    productLimit: 10,
    features: ['shop', 'orders', 'qr', 'share_basic'],
    highlights: [
      'Boutique en ligne + lien PACTHRAX STORE',
      "Jusqu'à 10 produits",
      'Commandes WhatsApp',
      'QR code de la boutique',
      'Partage WhatsApp & Telegram',
    ],
    limits: ['Pas de statistiques', 'Pas de livreurs', 'Pas de parrainage'],
  },
  pro: {
    id: 'pro',
    label: 'Pro',
    amount: 2500,
    days: 30,
    tagline: 'Pour vendre tous les jours',
    productLimit: null,
    features: [
      'shop', 'orders', 'qr', 'share_basic', 'share_all',
      'stats', 'drivers', 'referral', 'tiktok_live', 'stories',
    ],
    highlights: [
      'Tout le Basique',
      'Produits illimités',
      'Statistiques de ventes',
      'Gestion des livreurs',
      'Parrainage & récompenses',
      'Badge LIVE TikTok + stories',
      'Partage sur tous les réseaux',
    ],
    limits: ['Pas de bannière publicitaire'],
  },
  business: {
    id: 'business',
    label: 'Business',
    amount: 3500,
    days: 30,
    tagline: 'Pour être vu partout',
    productLimit: null,
    features: [
      'shop', 'orders', 'qr', 'share_basic', 'share_all',
      'stats', 'drivers', 'referral', 'tiktok_live', 'stories',
      'own_ads', 'boost',
    ],
    highlights: [
      'Tout le Pro',
      'Tes bannières publicitaires dans l\'app',
      'Mise en avant de ta boutique',
      'Vidéos promo (portrait ou paysage)',
    ],
    limits: [],
  },
};

export const CURRENCY = 'FCFA';

export function planDef(plan: PlanId | null | undefined): PlanDef | null {
  return plan ? PLANS[plan] ?? null : null;
}

export function planHas(plan: PlanId | null | undefined, feature: FeatureKey): boolean {
  const def = planDef(plan);
  return !!def && def.features.includes(feature);
}

export function productLimitOf(plan: PlanId | null | undefined): number | null {
  const def = planDef(plan);
  return def ? def.productLimit : 0;
}

export function formatAmount(n: number) {
  return `${n.toLocaleString('fr-FR')} ${CURRENCY}`;
}

export function daysLeft(expiresAt?: string | null): number | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  return Math.ceil(ms / 86_400_000);
}

export function expiryLabel(expiresAt?: string | null): string {
  const d = daysLeft(expiresAt);
  if (d === null) return '';
  if (d < 0) return 'Expiré';
  if (d === 0) return "Expire aujourd'hui";
  if (d === 1) return 'Expire demain';
  return `${d} jours restants`;
}

/** Message d'accroche affiché quand une fonctionnalité est verrouillée. */
export const FEATURE_LABELS: Record<FeatureKey, string> = {
  shop: 'Boutique en ligne',
  orders: 'Commandes',
  qr: 'QR code boutique',
  share_basic: 'Partage WhatsApp & Telegram',
  share_all: 'Partage tous réseaux',
  stats: 'Statistiques',
  drivers: 'Livreurs',
  referral: 'Parrainage',
  tiktok_live: 'Badge LIVE TikTok',
  stories: 'Stories produit',
  own_ads: 'Bannières publicitaires',
  boost: 'Mise en avant',
};

/** Première formule qui débloque la fonctionnalité. */
export function minPlanFor(feature: FeatureKey): PlanId {
  return PLAN_ORDER.find((p) => PLANS[p].features.includes(feature)) ?? 'business';
}
