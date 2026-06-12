
## Objectif

Créer un espace publicitaire dédié, réservé à l'administrateur, pour gérer **bannières images** et **vidéos YouTube/Vimeo**, chacune marquée portrait ou paysage. Diffusion sur la page d'accueil et les boutiques publiques `/shop/:slug`.

## 1. Base de données

Nouvelle table `ads` (la table `banners` actuelle reste en place pour ne rien casser ; l'onglet Bannières dans /admin continue de fonctionner).

```sql
CREATE TYPE public.ad_kind AS ENUM ('image', 'video');
CREATE TYPE public.ad_orientation AS ENUM ('portrait', 'landscape');
CREATE TYPE public.ad_placement AS ENUM ('home', 'shop', 'both');

CREATE TABLE public.ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  kind ad_kind NOT NULL,
  orientation ad_orientation NOT NULL,
  placement ad_placement NOT NULL DEFAULT 'both',
  media_url text NOT NULL,         -- URL image (bucket banners) OU URL YouTube/Vimeo
  link_url text,                   -- lien externe au clic (images)
  is_active boolean DEFAULT true,
  priority int DEFAULT 0,          -- tri d'affichage
  created_at timestamptz DEFAULT now()
);
```

GRANT + RLS :
- `SELECT` public (anon + authenticated) si `is_active = true` → lecture côté Accueil/Boutique sans auth.
- `INSERT/UPDATE/DELETE` réservés à `has_role(auth.uid(), 'admin')`.
- Bucket image réutilisé : `banners` (déjà public).

## 2. Nouvelle page admin `/admin/ads`

Route protégée + check `useIsAdmin`. Accès via un bouton **« Régie publicitaire »** ajouté en haut de `/admin` (l'onglet Bannières existant reste).

Contenu :
- **Formulaire de création** :
  - Titre (optionnel)
  - Type : Image / Vidéo (radio)
  - Orientation : Portrait / Paysage (radio)
  - Emplacement : Accueil / Boutiques / Les deux
  - Si Image : upload (bucket `banners`) + lien externe optionnel
  - Si Vidéo : champ URL YouTube ou Vimeo (validation + extraction de l'ID)
  - Priorité (number)
- **Liste des publicités** existantes : aperçu (miniature image ou thumbnail YouTube/Vimeo), badges (type, orientation, emplacement), toggle actif, suppression.

## 3. Affichage côté utilisateur

Nouveau composant `<AdSlot placement="home" | "shop" />` :
- Récupère les pubs actives via un hook `useAds(placement)`.
- Détecte l'orientation du viewport (`useMediaQuery('(orientation: portrait)')`) et filtre les pubs correspondant à l'orientation (fallback : montre tout si rien ne matche).
- Carrousel autoplay (réutilise `embla-carousel-react` déjà dans le projet, comme `BannerCarousel`).
- Pour les vidéos : iframe lazy YouTube/Vimeo avec `loading="lazy"` et ratio adapté (9:16 portrait, 16:9 paysage). Pas d'autoplay son (mute + playsinline).

Intégration :
- **`src/pages/Index.tsx`** : `<AdSlot placement="home" />` en section dédiée.
- **`src/pages/Shop.tsx`** : `<AdSlot placement="shop" />` sous l'en-tête boutique.

## 4. Détails techniques

- Utils `parseVideoEmbed(url)` : reconnaît `youtube.com/watch?v=`, `youtu.be/`, `vimeo.com/` → renvoie `{ provider, id, embedUrl }`.
- Hooks `useAds`, `useAdminAds`, `useCreateAd`, `useToggleAd`, `useDeleteAd` calqués sur `useBanners.tsx`.
- Optimisation 2G/3G : iframes vidéo en lazy + `srcdoc` placeholder cliquable (chargement réel uniquement au tap), images en `loading="lazy"`.
- Tri : `priority DESC, created_at DESC`.

## Fichiers

**Créés**
- `supabase/migrations/<timestamp>_create_ads.sql`
- `src/hooks/useAds.tsx`
- `src/lib/video-embed.ts`
- `src/components/AdSlot.tsx`
- `src/pages/AdminAds.tsx`

**Modifiés**
- `src/App.tsx` (route `/admin/ads`)
- `src/pages/Admin.tsx` (bouton vers `/admin/ads`)
- `src/pages/Index.tsx` (intégration `AdSlot`)
- `src/pages/Shop.tsx` (intégration `AdSlot`)

## Hors périmètre

- Pas d'upload de fichiers vidéo (YouTube/Vimeo uniquement, choix validé).
- Pas de ciblage géographique ou par utilisateur.
- Pas de statistiques de clics/impressions (peut venir plus tard).
