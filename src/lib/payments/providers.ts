/**
 * Architecture de paiement extensible (PaymentProvider).
 * Le catalogue des agrégateurs vit en base (table payment_providers, gérée par l'admin).
 * Aucune clé API côté client : les clés sont des secrets serveur, utilisées
 * uniquement par les fonctions backend (webhooks / initialisation).
 */
export type PaymentMethodType = 'mobile_money' | 'card' | 'other';
export type TxStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'EXPIRED' | 'REFUNDED';

export interface PaymentMethodDef {
  id: string;
  type: PaymentMethodType;
  label: string;
  countries: string[];
}

export interface PaymentProviderRow {
  id: string;
  label: string;
  countries: string[];
  methods: PaymentMethodDef[];
  is_enabled: boolean;
  mode: 'manual' | 'sandbox' | 'live';
  sort_order: number;
  /** Lien de paiement public de l'agrégateur (aucune clé). */
  payment_url?: string | null;
}

/** Interface que chaque agrégateur implémente côté serveur. */
export interface PaymentProvider {
  id: string;
  /** manual = l'utilisateur colle une référence, vérifiée par l'admin. redirect = page de paiement de l'agrégateur. */
  flow: 'manual' | 'redirect';
}

export const COUNTRIES: { code: string; label: string; flag: string }[] = [
  { code: 'BJ', label: 'Bénin', flag: '🇧🇯' },
  { code: 'CI', label: "Côte d'Ivoire", flag: '🇨🇮' },
  { code: 'SN', label: 'Sénégal', flag: '🇸🇳' },
  { code: 'TG', label: 'Togo', flag: '🇹🇬' },
  { code: 'BF', label: 'Burkina Faso', flag: '🇧🇫' },
  { code: 'ML', label: 'Mali', flag: '🇲🇱' },
  { code: 'NE', label: 'Niger', flag: '🇳🇪' },
  { code: 'CM', label: 'Cameroun', flag: '🇨🇲' },
];

export const METHOD_TYPE_LABEL: Record<PaymentMethodType, string> = {
  mobile_money: 'Mobile Money',
  card: 'Carte bancaire',
  other: 'Autre',
};

export const TX_STATUS_LABEL: Record<TxStatus, string> = {
  PENDING: 'En attente',
  SUCCESS: 'Validé',
  FAILED: 'Échoué',
  CANCELLED: 'Annulé',
  EXPIRED: 'Expiré',
  REFUNDED: 'Remboursé',
};

export const providersForCountry = (all: PaymentProviderRow[], country: string) =>
  all.filter((p) => p.is_enabled && p.countries.includes(country));

export const methodsFor = (p: PaymentProviderRow | undefined, country: string) =>
  (p?.methods ?? []).filter((m) => m.countries.includes(country));

/** Seul l'état SUCCESS ouvre l'accès. Un clic sur « payer » ne valide jamais rien. */
export const grantsAccess = (s: TxStatus) => s === 'SUCCESS';
