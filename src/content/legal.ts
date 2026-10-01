export type LegalBlock =
  | { type: 'h2'; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] };

export interface LegalDoc {
  slug: string;
  path: string;
  navLabel: string;
  title: string;
  metaTitle: string;
  description: string;
  updatedAt: string;
  blocks: LegalBlock[];
}

const UPDATED = '3 septembre 2026';

export const LEGAL_DOCS: LegalDoc[] = [
  {
    slug: 'mentions-legales',
    path: '/mentions-legales',
    navLabel: 'Mentions légales',
    title: 'Mentions légales',
    metaTitle: 'Mentions légales — PACTHRAX STORE',
    description:
      "Éditeur, hébergement, propriété intellectuelle et signalement de contenus sur la plateforme PACTHRAX STORE.",
    updatedAt: UPDATED,
    blocks: [
      { type: 'h2', text: '1. Éditeur du service' },
      {
        type: 'p',
        text: "Le service PACTHRAX STORE est édité par Pactole Tech, dont les coordonnées complètes (forme juridique, siège social, RCCM, IFU, capital social) sont communiquées sur simple demande à l'adresse de contact ci-dessous.",
      },
      { type: 'ul', items: ['Nom commercial : PACTHRAX STORE', 'Directeur de la publication : le représentant légal de l\'éditeur', 'Contact : support@pacthrax.store'] },
      { type: 'h2', text: '2. Hébergement' },
      {
        type: 'p',
        text: "L'application est hébergée par Lovable (hébergement web) et son backend (base de données, authentification, stockage de fichiers, fonctions serveur) par Supabase. Les données sont hébergées dans des centres de données situés dans l'Union européenne et/ou aux États-Unis.",
      },
      { type: 'h2', text: '3. Propriété intellectuelle' },
      {
        type: 'p',
        text: "Le code source, les interfaces, le logo, la charte graphique et les bases de données de PACTHRAX STORE sont protégés par le droit de la propriété intellectuelle et demeurent la propriété exclusive de l'éditeur. Toute reproduction ou extraction non autorisée est interdite.",
      },
      { type: 'h2', text: '4. Contenus publiés par les vendeurs' },
      {
        type: 'p',
        text: "Les fiches produits, images, prix, vidéos et liens publiés relèvent de la seule responsabilité des vendeurs. L'éditeur agit en qualité d'hébergeur technique pour ces contenus et intervient sur signalement.",
      },
      { type: 'h2', text: '5. Signalement d’un contenu illicite' },
      {
        type: 'p',
        text: "Tout contenu illicite peut être signalé à support@pacthrax.store en précisant l'adresse de la boutique concernée, la description du contenu et le motif du signalement. Tout signalement est traité sous 72 heures ouvrées.",
      },
      { type: 'h2', text: '6. Droit applicable' },
      {
        type: 'p',
        text: "Les présentes mentions sont régies par le droit béninois. Tout litige relève des juridictions compétentes du lieu d'établissement de l'éditeur.",
      },
    ],
  },
  {
    slug: 'cgu',
    path: '/cgu',
    navLabel: 'CGU',
    title: "Conditions Générales d'Utilisation",
    metaTitle: "CGU — Conditions d'utilisation PACTHRAX STORE",
    description:
      "Règles d'accès et d'utilisation de PACTHRAX STORE : compte vendeur, contenus autorisés, parrainage, modération et responsabilité.",
    updatedAt: UPDATED,
    blocks: [
      { type: 'h2', text: 'Article 1 — Objet' },
      {
        type: 'p',
        text: "Les présentes conditions définissent l'accès et l'utilisation de PACTHRAX STORE, plateforme permettant à un vendeur de créer une boutique en ligne, de publier des produits, de générer un lien public unique et un QR code, puis de recevoir des commandes via WhatsApp. L'utilisation du service implique leur acceptation pleine et entière.",
      },
      { type: 'h2', text: 'Article 2 — Définitions' },
      {
        type: 'ul',
        items: [
          "Vendeur : utilisateur disposant d'un compte et d'une boutique.",
          'Client : visiteur consultant une boutique publique et passant commande.',
          'Livreur : utilisateur disposant d’un accès restreint aux commandes qui lui sont assignées.',
          "Administrateur : personnel de l'éditeur disposant d'un accès de gestion.",
        ],
      },
      { type: 'h2', text: 'Article 3 — Accès au service' },
      {
        type: 'p',
        text: "Le service est accessible via un navigateur web moderne et peut être installé comme application mobile (PWA). La création d'un compte requiert une adresse e-mail valide, un mot de passe et un numéro WhatsApp au format international. L'accès aux fonctionnalités vendeur est conditionné au paiement des frais d'activation ou à l'utilisation d'un code d'activation valide.",
      },
      { type: 'h2', text: 'Article 4 — Compte et sécurité' },
      {
        type: 'p',
        text: "Le vendeur est seul responsable de la confidentialité de ses identifiants et de toute activité réalisée depuis son compte. Toute suspicion d'accès non autorisé doit être signalée sans délai. L'éditeur met en œuvre le chiffrement en transit, un contrôle d'accès par rôles, la journalisation des erreurs et la protection contre les mots de passe compromis. Les inscriptions anonymes ou automatisées sont interdites.",
      },
      { type: 'h2', text: 'Article 5 — Obligations du vendeur' },
      {
        type: 'ul',
        items: [
          'Publier des informations exactes (identité, numéro WhatsApp, prix, disponibilité).',
          'Ne proposer que des biens et services licites.',
          'Respecter les droits des tiers (marques, images, droits d’auteur).',
          'Honorer les commandes acceptées et assurer le service après-vente.',
          'Respecter la réglementation applicable à son activité.',
          'Ne pas détourner le système de parrainage (auto-parrainage, comptes multiples, clics artificiels).',
        ],
      },
      { type: 'h2', text: 'Article 6 — Contenus interdits' },
      {
        type: 'p',
        text: "Sont notamment interdits : produits contrefaits, stupéfiants, armes, espèces protégées, contenus pornographiques, haineux, discriminatoires ou violents, données personnelles de tiers, dispositifs frauduleux, schémas pyramidaux et services financiers non autorisés.",
      },
      { type: 'h2', text: 'Article 7 — Rôle de l’éditeur' },
      {
        type: 'p',
        text: "PACTHRAX STORE est un outil technique de mise en relation. L'éditeur n'est pas partie au contrat de vente conclu entre le vendeur et le client, n'encaisse pas le prix des produits vendus et ne garantit ni la qualité, ni la conformité, ni la livraison des produits proposés.",
      },
      { type: 'h2', text: 'Article 8 — Programme de parrainage' },
      {
        type: 'p',
        text: "Chaque vendeur dispose d'un lien de parrainage unique et d'un QR code. Les récompenses sont attribuées selon les conditions affichées dans l'application, uniquement pour des filleuls réels, validés et payants. En cas de fraude avérée, les récompenses peuvent être annulées et le compte suspendu.",
      },
      { type: 'h2', text: 'Article 9 — Modération et sanctions' },
      {
        type: 'p',
        text: "En cas de manquement, l'éditeur peut, de manière proportionnée, demander une mise en conformité, retirer un contenu, suspendre la boutique ou résilier le compte. Sauf urgence ou illicéité manifeste, le vendeur est informé préalablement et peut présenter ses observations.",
      },
      { type: 'h2', text: 'Article 10 — Disponibilité et responsabilité' },
      {
        type: 'p',
        text: "Le service est fourni en l'état, sans garantie de disponibilité continue ; un mode hors ligne et une file de synchronisation sont proposés à titre de confort. La responsabilité de l'éditeur ne peut être engagée pour les dommages indirects et reste plafonnée aux sommes versées par le vendeur au cours des douze derniers mois.",
      },
      { type: 'h2', text: 'Article 11 — Propriété intellectuelle' },
      {
        type: 'p',
        text: "Le vendeur bénéficie d'un droit d'usage personnel, non exclusif et non cessible du service. Il conserve la propriété de ses contenus et concède à l'éditeur une licence gratuite et non exclusive d'affichage et d'adaptation technique, strictement nécessaire au fonctionnement et à la promotion du service.",
      },
      { type: 'h2', text: 'Article 12 — Données personnelles' },
      {
        type: 'p',
        text: "Le traitement des données personnelles est décrit dans la Politique de confidentialité accessible depuis le pied de page.",
      },
      { type: 'h2', text: 'Article 13 — Modification, résiliation et litiges' },
      {
        type: 'p',
        text: "L'éditeur peut modifier les présentes conditions ; les modifications substantielles sont notifiées au moins 15 jours avant leur entrée en vigueur. Le vendeur peut supprimer son compte à tout moment. Les présentes sont régies par le droit béninois ; à défaut de règlement amiable sous 30 jours, le litige est porté devant les juridictions compétentes.",
      },
    ],
  },
  {
    slug: 'confidentialite',
    path: '/confidentialite',
    navLabel: 'Confidentialité',
    title: 'Politique de confidentialité',
    metaTitle: 'Politique de confidentialité — PACTHRAX STORE',
    description:
      "Données collectées, finalités, durées de conservation, sous-traitants, sécurité et exercice de vos droits sur PACTHRAX STORE.",
    updatedAt: UPDATED,
    blocks: [
      { type: 'h2', text: '1. Responsable de traitement' },
      {
        type: 'p',
        text: "PACTHRAX STORE, édité par Pactole Tech. Contact vie privée : support@pacthrax.store.",
      },
      { type: 'h2', text: '2. Données collectées' },
      {
        type: 'ul',
        items: [
          "Vendeurs : nom de la boutique, nom du responsable, e-mail, numéro WhatsApp au format international, liens sociaux, statut de paiement et référence Mobile Money, contenus publiés.",
          'Clients : nom, numéro de téléphone, adresse ou zone de livraison, contenu du panier et de la commande, avis produits.',
          "Livreurs : nom, téléphone, zone d'intervention, jeton d'accès au tableau de bord, commandes assignées.",
          "Données techniques : journaux d'erreurs, horodatages et informations de session, à des fins de sécurité et de supervision.",
        ],
      },
      { type: 'h2', text: '3. Ce que nous ne collectons pas' },
      {
        type: 'p',
        text: "Aucun numéro de carte bancaire, aucun code PIN Mobile Money et aucun mot de passe en clair. Les mots de passe sont stockés sous forme de condensats par le fournisseur d'authentification.",
      },
      { type: 'h2', text: '4. Bases légales' },
      {
        type: 'p',
        text: "Exécution du contrat (compte, boutique, commandes), intérêt légitime (sécurité, prévention de la fraude, amélioration du service) et obligations légales (comptabilité).",
      },
      { type: 'h2', text: '5. Destinataires et sous-traitants' },
      {
        type: 'ul',
        items: [
          "Supabase : base de données, authentification, stockage de fichiers, fonctions serveur.",
          "Lovable : hébergement et diffusion de l'application.",
          "WhatsApp, Telegram, TikTok, Instagram, Facebook : uniquement lorsque l'utilisateur clique sur un lien de partage ou de commande.",
        ],
      },
      {
        type: 'p',
        text: "Aucune donnée n'est vendue ni louée à des tiers. Certains sous-traitants peuvent traiter des données dans l'Union européenne ou aux États-Unis, sous couvert de clauses contractuelles types ou d'un mécanisme équivalent.",
      },
      { type: 'h2', text: '6. Durées de conservation' },
      {
        type: 'ul',
        items: [
          'Compte vendeur et boutique : durée du compte, puis 12 mois.',
          'Commandes : 5 ans (obligations comptables).',
          "Journaux d'erreurs et de sécurité : 12 mois.",
          'Codes d’activation utilisés : 24 mois.',
          'Avis produits : durée de publication du produit.',
          'Données de parrainage : 24 mois après attribution de la récompense.',
        ],
      },
      { type: 'h2', text: '7. Vos droits' },
      {
        type: 'p',
        text: "Vous disposez des droits d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité. Écrivez à support@pacthrax.store : une réponse vous est apportée sous 30 jours. Vous pouvez également saisir l'autorité de protection des données compétente.",
      },
      { type: 'h2', text: '8. Sécurité' },
      {
        type: 'p',
        text: "Chiffrement TLS en transit, chiffrement au repos côté hébergeur, politiques de sécurité au niveau des lignes sur l'ensemble des tables, contrôle d'accès par rôles, fonctions privilégiées restreintes, jetons livreur à portée limitée, buckets de stockage non listables, journalisation temps réel des erreurs avec alertes, protection contre les mots de passe compromis et désactivation des inscriptions anonymes.",
      },
      { type: 'h2', text: '9. Cookies et stockage local' },
      {
        type: 'p',
        text: "PACTHRAX STORE n'utilise ni cookie publicitaire ni traceur tiers. Le stockage local du navigateur sert uniquement à la session d'authentification, au panier, au mode hors ligne et aux préférences d'affichage : ces usages sont strictement nécessaires au fonctionnement du service.",
      },
      { type: 'h2', text: '10. Mineurs et violations de données' },
      {
        type: 'p',
        text: "Le service n'est pas destiné aux personnes de moins de 18 ans. En cas de violation de données susceptible d'engendrer un risque, l'autorité compétente est notifiée sous 72 heures et les personnes concernées sont informées lorsque le risque est élevé.",
      },
    ],
  },
  {
    slug: 'cgv',
    path: '/cgv',
    navLabel: 'CGV',
    title: 'Conditions Générales de Vente',
    metaTitle: 'CGV — Activation de boutique PACTHRAX STORE',
    description:
      "Frais d'activation de 3 000 FCFA, paiement Mobile Money, codes d'activation, remboursement et service client PACTHRAX STORE.",
    updatedAt: UPDATED,
    blocks: [
      { type: 'h2', text: 'Préambule' },
      {
        type: 'p',
        text: "Les présentes conditions régissent la relation entre l'éditeur de PACTHRAX STORE et le vendeur au titre des frais d'activation du service. Elles ne régissent pas les ventes réalisées par le vendeur auprès de ses propres clients.",
      },
      { type: 'h2', text: 'Article 1 — Offre et prix' },
      {
        type: 'p',
        text: "L'accès aux fonctionnalités vendeur (boutique publique, gestion des produits, lien PACTHRAX STORE, QR code, tableau de bord, statistiques, parrainage, livraison) est soumis au paiement de frais d'activation de 3 000 FCFA, réglés une seule fois à l'ouverture de la boutique. Le montant applicable est celui affiché dans l'application au moment du paiement.",
      },
      { type: 'h2', text: 'Article 2 — Moyens de paiement' },
      {
        type: 'p',
        text: "Le paiement s'effectue par Mobile Money sur le compte indiqué dans l'application. Le vendeur transmet la référence de la transaction ; l'activation intervient après validation par un administrateur, en principe sous 24 heures ouvrées. Le vendeur peut également saisir un code d'activation à 8 chiffres, à usage unique, personnel, non cessible et non monnayable.",
      },
      { type: 'h2', text: 'Article 3 — Prise d’effet' },
      {
        type: 'p',
        text: "Le service est activé dès la validation du paiement ou du code. Une page de confirmation ainsi que le lien public de la boutique sont alors fournis au vendeur.",
      },
      { type: 'h2', text: 'Article 4 — Rétractation et remboursement' },
      {
        type: 'p',
        text: "Le service étant un contenu numérique fourni immédiatement, le vendeur renonce à son droit de rétractation dès l'activation effective. Un remboursement intégral peut être demandé sous 30 jours en cas de double paiement, de paiement non suivi d'activation, ou d'indisponibilité du service imputable à l'éditeur pendant plus de 7 jours consécutifs.",
      },
      { type: 'h2', text: 'Article 5 — Facturation et tarifs' },
      {
        type: 'p',
        text: "Une confirmation de paiement est disponible dans l'application ; une facture nominative peut être demandée. Toute évolution tarifaire est communiquée au moins 30 jours à l'avance et ne s'applique pas rétroactivement aux activations déjà réglées.",
      },
      { type: 'h2', text: 'Article 6 — Suspension et service client' },
      {
        type: 'p',
        text: "En cas de fraude au paiement, d'usage abusif des codes d'activation ou de violation des conditions d'utilisation, la boutique peut être suspendue sans remboursement. Service client : support@pacthrax.store, délai de réponse cible de 48 heures ouvrées.",
      },
      { type: 'h2', text: 'Article 7 — Droit applicable' },
      {
        type: 'p',
        text: "Droit béninois. Une résolution amiable est recherchée préalablement à toute action devant les juridictions compétentes.",
      },
    ],
  },
];

export const getLegalDoc = (slug?: string) => LEGAL_DOCS.find((d) => d.slug === slug);
