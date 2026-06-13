# Correction vidéo + liens de vente multi-réseaux

## Problème identifié pour la vidéo

La pub vidéo en base est marquée **`orientation: landscape`**, mais le composant `AdSlot` filtre les pubs selon l'orientation du viewport (téléphone en portrait → ne garde que les pubs portrait). Comme une image portrait existe déjà, le fallback ne se déclenche pas et la vidéo paysage est **masquée à jamais sur mobile**.

Le bon comportement (validé en amont : « une seule orientation par pub » = choisie par l'admin) est de **toujours afficher chaque pub avec son propre ratio**, sans filtre viewport.

## 1. Fix AdSlot (`src/components/AdSlot.tsx`)

- Supprimer la détection `matchMedia('(orientation: portrait)')` et le filtre `wantedOrientation`.
- Afficher **toutes** les pubs actives du placement, dans l'ordre `priority DESC`.
- Le ratio (`aspect-[9/16]` pour portrait, `aspect-video` pour paysage) est appliqué **par slide** (sur l'élément qui porte l'image/iframe) au lieu d'un ratio global du conteneur.
- Hauteur max raisonnable sur mobile pour le portrait (`max-h-[70vh]`).
- Carrousel autoplay conservé (5 s), pause si une vidéo est en lecture.

## 2. Liens de vente multi-réseaux

### Schéma : étendre `profiles`

Migration ajoutant des colonnes texte nullables :

- `tiktok_url`
- `instagram_url`
- `facebook_url`
- `facebook_marketplace_url`
- `messenger_url`
- `telegram_url`

Aucune politique RLS à modifier (les policies existantes de `profiles` couvrent déjà ces colonnes). Pas de GRANT supplémentaire.

### Saisie côté vendeur (`src/pages/Profile.tsx`)

Nouvelle section **« Réseaux & ventes »** avec un champ par réseau, sous le champ WhatsApp existant. Placeholders explicites (`https://www.tiktok.com/@votreboutique`, `https://www.instagram.com/...`, `https://www.facebook.com/marketplace/item/...`, etc.). Aide courte : *« Le bouton apparaîtra automatiquement sur votre boutique. »*

### Helper `src/lib/social-links.ts`

Fonctions pures pour :

- normaliser l'URL saisie (ajout `https://` si manquant, suppression d'espaces) ;
- construire les liens DM/contact directs avec message pré-rempli quand la plateforme le permet :
  - **WhatsApp** : `https://wa.me/<phone>?text=<msg>` (déjà en place, conservé)
  - **Telegram** : `https://t.me/<user>?text=<msg>` si username, sinon URL brute
  - **Messenger** : `https://m.me/<page>` (pas de pré-remplissage supporté → on copie le message dans le presse-papier au clic)
  - **Instagram** : lien profil + copie du message au presse-papier (l'API DM n'autorise pas le texte pré-rempli sur le web)
  - **TikTok** : lien profil + copie du message
  - **Facebook Marketplace** : URL fournie par le vendeur (page boutique ou annonce produit) + copie du message
- exposer `getSellerSocialLinks(profile)` qui renvoie un tableau `{ platform, label, href, color, icon, copyMessage? }` filtré sur les champs renseignés.

### Affichage public (`src/pages/Shop.tsx`)

1. **Header boutique** : sous le numéro WhatsApp, ajouter une rangée d'icônes circulaires (Lucide `Music2` pour TikTok, `Instagram`, `Facebook`, `Send` pour Telegram, `MessageCircleMore` pour Messenger, `Store` pour Marketplace) → ouvre l'URL en `target="_blank"`.
2. **Dialog de commande** : sous le bouton vert WhatsApp existant, afficher les boutons « Commander via TikTok / Instagram / Messenger / Telegram / Marketplace » uniquement pour les réseaux configurés. Au clic :
   - si la plateforme accepte le texte pré-rempli → ouvre directement l'URL avec message ;
   - sinon → copie le message structuré dans le presse-papier (toast *« Message copié, collez-le dans le chat »*) puis ouvre l'URL.
3. Le message commande reste celui déjà construit (produit, prix, livraison, nom & téléphone client, infos vendeur).

### Tokens & couleurs

Les couleurs de marque (rose Instagram, bleu FB, noir TikTok, etc.) restent **uniquement** sur les icônes/avatars sociaux (cas d'usage légitime de couleurs de marque). Le reste de l'UI utilise les tokens du design system.

## Fichiers

**Créés**
- `supabase/migrations/<timestamp>_add_social_links_to_profiles.sql`
- `src/lib/social-links.ts`

**Modifiés**
- `src/components/AdSlot.tsx` (fix orientation)
- `src/pages/Profile.tsx` (champs réseaux)
- `src/pages/Shop.tsx` (boutons sociaux header + dialog)
- `src/hooks/useProfile.tsx` (types des nouveaux champs si besoin)

## Hors périmètre

- Pas de scraping/OAuth des plateformes (impossible côté front sans backend dédié).
- Pas de publication automatique sur TikTok/Instagram/Facebook (nécessiterait des connecteurs OAuth et la validation App Review de chaque plateforme).
- Pas de stats de clics par réseau (peut venir ensuite).
