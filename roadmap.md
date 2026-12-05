# Roadmap
- [x] Graphe holographique 3D intégré dans /hologramme, accessible depuis l’accueil et le pied de page ; rotation, zoom, recentrage et navigation testés à 390, 749 et 1280 px, deux tests unitaires réussis.
- [x] Couverture personnalisable et message de bienvenue sur toutes les boutiques ; sauvegarde réelle et affichage public vérifiés sur téléphone, tablette et ordinateur, 10 tests réussis, données de couverture du compte dédié nettoyées.
- [x] Remplacement des photos après rupture de stock corrigé : brouillon conservé au rafraîchissement, sauvegarde bloquée pendant l’envoi ; 8 tests et parcours réel stock 0 → nouvelle photo → stock 5 → rechargement réussis, données dédiées nettoyées.
- [ ] Connecter WhatsApp Business et soumettre le modèle SasPay — connexion refusée dans cette session ; aucun envoi activé.
- [x] Optimiser le référencement local de l’accueil/contact et les balises des espaces privés ; sitemap vérifié, 27 tests ciblés réussis, contrôle mobile et session connectée (dashboard redirigé au paiement, administration refusée par les droits existants).
- [x] Page de contact publique : formulaire WhatsApp, liens accueil/pied de page et tests.
- [x] Stock produits : formulaire, tableau de bord, boutique publique
- [x] Refonte paiement PACTHRAX STORE : renommage et architecture PaymentProvider avec formulaire pays/agrégateur/moyen livrés.
- [x] Architecture de paiement extensible (agrégateurs, transactions à 6 états, accès WhatsApp lié au paiement validé)
- [x] Préparer l’alerte WhatsApp SasPay et tester lien, déclaration, transaction ciblée et blocage avant validation avec un compte dédié ; nettoyer les seules données de test.
- [x] Enregistrer le numéro de réception WhatsApp fourni dans la configuration privée du serveur.
- [ ] Activer l’envoi WhatsApp — reste désactivé ; attend connexion Business, modèle approuvé et demande distincte d’activation.
- [x] Préparer le modèle WhatsApp SasPay à soumettre : référence, montant, lien exact, exemples fictifs et verrou d’envoi désactivé.
- [x] Ancien nom retiré des sources et noms de fichiers ; QR renommé ; migration locale sans perte vérifiée (26 tests unitaires, 5 tests panier et parcours mobile avec ancien panier).

## Corrections de sécurité sélectionnées
- [x] Limites produits (concurrence incluse), LIVE, livraison et anciens liens livreur contrôlés côté serveur ; rôles privés avec accès admin préservé.
- [x] Lecture publique limitée aux produits publiés des boutiques actives ; catalogue propriétaire conservé après expiration.
- [x] Export de commandes neutralisé : 10 tests CSV et téléchargement réel depuis une commande visiteur vérifiés.
- [ ] Statistiques : préserver les commandes Basique ; décision sur l’accès aux données nécessaire.
- [x] Nouveaux codes cryptographiques de 24 caractères, anciens codes conservés, cinq tentatives par minute persistantes ; tests réels génération/activation/refus réussis et données dédiées nettoyées.
- [x] Publication des améliorations SEO locales, du sitemap et du contact demandée pour https://pacthrax.lovable.app ; achèvement du déploiement et indexation Google non confirmés.
- [x] Sept alertes résolues ; deux laissées actives en attente des décisions ci-dessus. Tests réels Basique/Pro/Business/expiration réussis, 20 tests unitaires ciblés, données et rôle admin du compte dédié nettoyés ; contrôles rapides sans nouvelle alerte.
