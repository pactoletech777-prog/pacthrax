
# PayLink — Mini-boutique mobile pour vendeurs informels

## Vision
Application mobile-first permettant aux vendeurs informels d'Afrique de l'Ouest de créer une boutique en ligne en 2 minutes et recevoir des commandes via WhatsApp.

**Design** : Palette Violet & Or — premium, moderne, haut contraste pour écrans bas de gamme.
**Backend** : Lovable Cloud (Supabase intégré) avec auth par téléphone SMS.
**V1** : Produits illimités, monétisation ajoutée plus tard.

---

## Écrans & Navigation

### 1. Onboarding (3 étapes max)
- **Écran 1** : Bienvenue + illustration simple — "Crée ta boutique en 2 min"
- **Écran 2** : Inscription par numéro de téléphone + vérification SMS (OTP)
- **Écran 3** : Nom du business + numéro WhatsApp → boutique créée !

### 2. Tableau de bord vendeur (page d'accueil après connexion)
- Résumé : nombre de commandes reçues, produits les plus demandés, estimation revenus
- Boutons gros et clairs : "Ajouter un produit", "Voir ma boutique", "Partager mon lien"
- Liste des commandes récentes (nom client, produit, date)

### 3. Profil vendeur (éditable)
- Nom du business, photo/logo, description courte, numéro WhatsApp
- Lien unique affiché avec bouton copier + partager WhatsApp
- Catégorie d'activité (coiffure, vêtements, alimentation, etc.)

### 4. Gestion du catalogue
- Liste des produits avec photo miniature, nom, prix
- Formulaire d'ajout rapide : Photo + Nom + Prix (3 champs seulement, description optionnelle)
- Compression d'image automatique avant upload (WebP, max 200KB)
- Swipe pour modifier/supprimer un produit

### 5. Page publique vendeur (accessible sans compte via lien unique)
- Header : logo/photo, nom du business, description
- Grille de produits avec photos, noms, prix en FCFA
- Clic sur produit → détail + bouton "Commander via WhatsApp"
- Le bouton ouvre WhatsApp avec message pré-rempli : "Bonjour [vendeur], je souhaite commander [produit] à [prix] FCFA"
- Design optimisé chargement rapide, images lazy-loaded

### 6. Page de connexion
- Connexion par téléphone + OTP uniquement
- Pas d'email, pas de mot de passe

---

## Base de données

### Tables
- **profiles** : id, user_id, business_name, phone, whatsapp_number, description, logo_url, slug (lien unique), category, created_at
- **products** : id, seller_id, name, price, description, image_url, is_active, created_at
- **orders** : id, seller_id, product_id, customer_name, customer_phone, status, created_at (traçage quand un client clique "Commander")

### Storage
- Bucket `product-images` (public) pour les photos produits
- Bucket `seller-logos` (public) pour les logos vendeurs

---

## Logique fonctionnelle clé

- **Lien unique** : Généré à partir du nom du business (slugifié), vérification unicité
- **Bouton WhatsApp** : Construit l'URL `https://wa.me/[numero]?text=[message encodé]`
- **Tracking commandes** : Chaque clic sur "Commander" crée une entrée dans la table orders
- **Compression images** : Côté client avant upload, via canvas API → WebP, max 800px largeur
- **Lazy loading** : Images chargées uniquement quand visibles (Intersection Observer)

---

## Stratégie d'onboarding ultra simple

1. Le vendeur reçoit un lien WhatsApp d'un ami → arrive sur une landing page simple
2. "Inscris-toi en 30 secondes" → numéro de téléphone → OTP
3. Formulaire en 1 écran : nom du business + numéro WhatsApp
4. Ajout du premier produit guidé (photo + nom + prix)
5. "Ta boutique est prête ! Partage ce lien" → bouton partage WhatsApp direct
6. Le vendeur partage immédiatement son lien à ses clients existants sur WhatsApp

**Temps total : moins de 2 minutes de l'inscription au premier partage.**

---

## Optimisations performance
- Images compressées côté client avant upload
- Lazy loading sur toutes les images
- Skeleton loading pour le ressenti de rapidité
- Minimum de JavaScript, composants légers
- Police système (pas de Google Fonts à charger)
