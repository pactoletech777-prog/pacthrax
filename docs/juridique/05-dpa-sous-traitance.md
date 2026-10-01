# Accord de sous-traitance des données (DPA) — PACTHRAX STORE

_Dernière mise à jour : 3 septembre 2026_

Cet accord complète les CGU lorsque le Vendeur agit en qualité de **responsable de
traitement** des données de ses propres clients et que l'Éditeur de PACTHRAX STORE agit en
qualité de **sous-traitant** pour l'hébergement et le traitement technique de ces données.

## 1. Objet et durée

Traitement des données des clients du Vendeur (identité, téléphone, adresse de livraison,
commandes, avis) pour la fourniture du Service. Durée : celle du compte du Vendeur.

## 2. Nature et finalité du traitement

Collecte, enregistrement, structuration, conservation, consultation, transmission au
Vendeur (via WhatsApp et le tableau de bord), effacement.

## 3. Catégories de personnes concernées

Clients acheteurs, livreurs assignés, prospects ayant scanné un lien ou un QR code.

## 4. Obligations de l'Éditeur (sous-traitant)

L'Éditeur s'engage à :

1. traiter les données uniquement sur instruction documentée du Vendeur ;
2. garantir la confidentialité des personnes autorisées à accéder aux données ;
3. mettre en œuvre les mesures techniques et organisationnelles décrites en annexe ;
4. n'engager de sous-traitant ultérieur qu'avec information préalable du Vendeur ;
5. aider le Vendeur à répondre aux demandes d'exercice de droits ;
6. notifier toute violation de données au Vendeur sans délai injustifié et au plus tard
   sous 48 heures après en avoir pris connaissance ;
7. supprimer ou restituer les données à la fin du contrat, au choix du Vendeur ;
8. mettre à disposition les informations nécessaires pour démontrer sa conformité.

## 5. Obligations du Vendeur (responsable de traitement)

1. Disposer d'une base légale valable pour la collecte des données de ses clients ;
2. informer ses clients du traitement et de l'existence de PACTHRAX STORE comme sous-traitant ;
3. ne transmettre aucune donnée sensible (santé, opinions, biométrie) via le Service ;
4. documenter ses instructions et respecter la réglementation applicable.

## 6. Sous-traitants ultérieurs autorisés

| Sous-traitant | Rôle | Localisation |
|---|---|---|
| Supabase | Base de données, authentification, stockage, fonctions | UE / États-Unis |
| Lovable | Hébergement et diffusion de l'application | UE / États-Unis |

## 7. Transferts internationaux

Encadrés par des clauses contractuelles types ou un mécanisme équivalent reconnu.

## 8. Audit

Le Vendeur peut demander, une fois par an et avec un préavis de 30 jours, les
attestations et documentations de sécurité pertinentes.

## Annexe — Mesures techniques et organisationnelles

- Chiffrement TLS en transit et chiffrement au repos côté hébergeur.
- Politiques RLS actives sur l'ensemble des tables du schéma public, avec `GRANT` explicites.
- Séparation des rôles applicatifs (table `user_roles` dédiée, fonction `has_role` en
  `security definer` avec `search_path` figé).
- Accès livreur limité par jeton et restreint aux commandes assignées.
- Buckets de stockage non listables, upload centralisé et validé côté client et serveur.
- Journalisation des erreurs et supervision temps réel avec alertes administrateur.
- Désactivation des inscriptions anonymes, protection contre les mots de passe compromis.
- Analyse régulière des dépendances et correction des vulnérabilités identifiées.
- Sauvegardes gérées par l'hébergeur de base de données.
