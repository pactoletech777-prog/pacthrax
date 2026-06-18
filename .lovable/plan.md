ns# PayLink — Vague 1 : Expérience acheteur next-gen + polish "Cosmic Neon"

Objectif : rendre la boutique publique (`/shop/:slug`) incontournable pour l'acheteur, sans casser l'existant ni alourdir sur 2G/3G. On garde le style Violet/Or et on l'évolue.

Livré en une seule vague. Les autres axes (IA vendeur, viralité, logistique temps réel) seront proposés ensuite.

## 1. Recherche & découverte

- Barre de recherche **vocale** dans la boutique (Web Speech API, fallback silencieux si non supporté). Pas de backend.
- **Scan code-barre / QR** via la caméra (lib `@zxing/browser`, lazy-loadée uniquement au clic) pour retrouver un produit par référence ou ouvrir une boutique.
- Filtres rapides (catégorie, prix, dispo) en chips horizontales scrollables.
- Tri (nouveautés, prix ↑/↓, mieux notés).

## 2. Panier multi-vendeurs

- Nouveau `useCart` (Zustand + localStorage, déjà compatible offline). Items = `{ productId, sellerId, qty, price, snapshot }`.
- Bouton "Ajouter au panier" sur chaque carte produit, en plus de "Commander direct WhatsApp".
- Page `/cart` regroupée **par vendeur** : un récapitulatif + un bouton de commande social par vendeur (réutilise `social-links.ts`).
- Badge panier flottant (compteur) visible sur `/shop/:slug` et `/`.

## 3. Avis & notes produits

- Table `reviews` : `id, product_id, shop_id, author_name, author_phone_hash, rating (1-5), comment, created_at`.
- RLS : insert public (rate-limit applicatif simple par localStorage + hash téléphone), select public, update/delete réservé propriétaire de la boutique.
- Affichage : moyenne + nombre d'avis sur la carte produit, détail dans la fiche produit (modal/sheet).
- Formulaire compact (étoiles + commentaire court + prénom + téléphone optionnel).

## 4. Stories produit partageables

- Bouton "Partager" sur chaque produit → génère un visuel 9:16 (canvas) avec photo, prix, nom boutique, QR vers `/shop/:slug?p=<id>` → `navigator.share` si dispo, sinon téléchargement PNG.
- Idéal WhatsApp Status / TikTok / Instagram.

## 5. Fiche produit enrichie (Sheet)

- Click produit → Sheet plein écran (au lieu de modale actuelle) avec : galerie swipe, prix, stock, description, avis, boutons "Ajouter au panier" + "Commander maintenant" (sociaux).
- Lazy-load des images, blur placeholder, format WebP conservé.

## 6. Polish Cosmic Neon (design)

Évolution du système existant, **pas** de refonte de tokens :

- Halos `--glow-primary` plus marqués sur CTA et cartes au hover.
- Micro-interactions : `animate-fade-in` / `hover-scale` / `story-link` déjà dispos → appliqués systématiquement sur cartes, chips, boutons sociaux.
- Glassmorphism renforcé sur header boutique (déjà `.glass-card`) + sticky search bar.
- Skeletons néon (shimmer violet) pendant le chargement produits.
- Empty states illustrés (SVG inline, < 2 Ko) au lieu du texte sec.
- Confettis légers (CSS, sans lib) à l'ajout panier.

## 7. Performance & offline (non-négociable)

- Toutes les nouvelles libs (`@zxing/browser`, canvas stories) chargées en **dynamic import** au premier usage.
- Pas de polices ajoutées (Montserrat / Space Grotesk système déjà en place).
- Images d'avis : non supportées en V1 (texte uniquement) pour rester léger.
- `useCart` persiste en `localStorage`, fonctionne offline. Synchronisation des avis via la file offline existante.

## Détails techniques

### Fichiers créés
- `src/hooks/useCart.tsx` — store Zustand, sélecteurs par vendeur.
- `src/hooks/useReviews.tsx` — React Query CRUD avis.
- `src/hooks/useVoiceSearch.tsx` — wrapper Web Speech API.
- `src/components/cart/CartButton.tsx`, `CartDrawer.tsx`, `CartSellerGroup.tsx`.
- `src/components/product/ProductSheet.tsx`, `ProductRating.tsx`, `ReviewForm.tsx`, `ReviewList.tsx`.
- `src/components/shop/ShopSearchBar.tsx` (vocal + scan), `ShopFilters.tsx`.
- `src/components/share/StoryShareDialog.tsx` (génération canvas 9:16).
- `src/pages/Cart.tsx` (route `/cart`).
- `supabase/migrations/<ts>_reviews.sql` (table + RLS + GRANT).

### Fichiers modifiés
- `src/pages/Shop.tsx` — nouvelle barre de recherche, filtres, tri, ProductSheet, bouton panier, story share, intégration avis.
- `src/pages/Index.tsx` — bouton panier flottant si items présents.
- `src/App.tsx` — route `/cart`.
- `src/integrations/supabase/types.ts` — ajout type `reviews`.

### Schéma SQL (résumé)

```sql
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  shop_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  author_phone_hash text,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
grant select, insert on public.reviews to anon, authenticated;
grant update, delete on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
-- policies: select public, insert public, update/delete par owner de la boutique via has_role/owner check
create index on public.reviews(product_id);
```

### Dépendances ajoutées
- `zustand` (panier, léger ~3 Ko gz)
- `@zxing/browser` (scan, lazy import uniquement)

## Hors périmètre Vague 1
- Paiement Mobile Money (Vague suivante).
- IA vendeur, parrainage/QR boutique, carte live livreur → vagues suivantes.
- Notifications push web (nécessite SW dédié, à planifier séparément).

## Après validation
Une fois cette vague livrée et testée, je proposerai la Vague 2 (IA vendeur ou viralité, au choix).
