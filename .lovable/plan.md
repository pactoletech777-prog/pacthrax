## Vague 2 — Parrainage viral (QR + liens trackés + récompenses)

Objectif: chaque vendeur dispose d'un lien et d'un QR code uniques. Quand un ami s'inscrit via ce lien, le parrain gagne des points convertibles en **jours Premium** ou en **boosts de visibilité** (mise en avant boutique).

### 1. Base de données (1 migration)

**Table `referrals`**
- `referrer_id` (user_id du parrain), `referred_id` (filleul, nullable jusqu'à inscription)
- `code` (text unique, 8 car. ex. `PL-A3F9K2`), `status` (`pending` | `signed_up` | `rewarded`)
- `clicks` (compteur), `signed_up_at`, `rewarded_at`

**Table `referral_rewards`** (historique)
- `user_id`, `kind` (`premium_days` | `visibility_boost`), `amount` (int), `source_referral_id`, `created_at`

**Ajouts à `profiles`**
- `referral_code` (text unique, généré au trigger `handle_new_user`)
- `referral_points` (int, défaut 0)
- `premium_until` (timestamptz, nullable) — remplace progressivement `is_premium` côté lecture (compat conservée)
- `visibility_boost_until` (timestamptz, nullable)

**Fonctions / triggers**
- `generate_referral_code()` — code court lisible, vérif unicité
- `handle_new_user` mis à jour: génère `referral_code`, et si `raw_user_meta_data->>'ref'` présent, crée la ligne `referrals` liée
- `claim_referral_reward(kind)` (SECURITY DEFINER): débite les points, crédite Premium (7 j / 50 pts) ou Boost visibilité (3 j / 30 pts), insère dans `referral_rewards`
- Trigger sur `referrals` → quand `status` passe à `signed_up`, +10 points au parrain

**RLS**: parrain voit ses propres referrals/rewards; insert publique sur `referrals` pour incrémenter `clicks` via RPC dédiée `track_referral_click(code)`.

### 2. Frontend

**Nouvelle page `/parrainage`** (`src/pages/Referral.tsx`)
- En-tête Cosmic Neon: points actuels, badge Premium restant
- Carte "Mon lien": URL `https://…/?ref=CODE` + bouton copier + bouton partager (`navigator.share`)
- Carte "Mon QR code": QR généré côté client (lib `qrcode` déjà légère ~15 Ko gz, sinon canvas maison) + bouton télécharger PNG
- Section "Récompenses": deux cartes claim
  - **7 jours Premium** — 50 pts
  - **Boost visibilité 3 jours** — 30 pts
- Historique: liste des filleuls (nom boutique masqué si non inscrit) + récompenses débloquées
- Mini classement top 5 parrains du mois (lecture publique anonymisée: business_name + nb filleuls)

**Hook `useReferral.tsx`**
- `useMyReferralStats()`, `useClaimReward()`, `useReferralLeaderboard()`

**Capture du code à l'inscription**
- `src/App.tsx`: au mount, si `?ref=CODE` dans l'URL → `localStorage.setItem('pacthrax_ref', code)` + appel RPC `track_referral_click(code)`
- `src/pages/Join.tsx` (signup): à la création du compte, passer `options.data.ref` = code stocké
- Trigger DB lie automatiquement parrain ↔ filleul

**Affichage Premium dynamique**
- `useProfile` expose `isPremiumActive = is_premium || premium_until > now()`
- Badge boutique "Premium" et "Boost" affichés via `premium_until` / `visibility_boost_until`
- Tri Shop: boutiques avec `visibility_boost_until` actif remontent en tête

**Entrée menu**
- Lien "Parrainage" dans le Dashboard vendeur (carte dédiée avec compteur points)

### 3. Détails techniques

- QR: import dynamique de `qrcode` (~15 Ko gz) pour rester light 2G/3G
- Aucun cookie tiers, tout en `localStorage` + RPC publique rate-limitée par IP (Supabase natif)
- Anti-fraude V1: 1 reward / filleul, filleul ≠ parrain, code expire si non utilisé sous 30 j
- Mode offline: page parrainage affiche dernière valeur cache React Query

### 4. Hors périmètre (Vague 3+)

- Paiement Mobile Money pour acheter du Premium
- Parrainage acheteur → vendeur (uniquement vendeur ↔ vendeur en V2)
- Notifications push web quand un filleul s'inscrit (toast in-app uniquement en V2)

### 5. Fichiers

**Créés**
- `supabase/migrations/<ts>_referrals.sql`
- `src/pages/Referral.tsx`
- `src/hooks/useReferral.tsx`
- `src/components/referral/ReferralCard.tsx`, `QrCodeCard.tsx`, `RewardClaimCard.tsx`, `ReferralLeaderboard.tsx`

**Modifiés**
- `src/App.tsx` (capture `?ref`, route `/parrainage`)
- `src/pages/Join.tsx` (passer ref au signup)
- `src/pages/Dashboard.tsx` (carte parrainage)
- `src/pages/Shop.tsx` (tri boost, badge boost)
- `src/hooks/useProfile.tsx` (helper `isPremiumActive`)
- `src/integrations/supabase/types.ts` (auto)

### 6. Dépendance
- `qrcode` (~15 Ko gz, lazy-loaded)

Valide pour que je lance la migration puis le code.
