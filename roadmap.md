# Roadmap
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
- [ ] Appliquer les limites produits, LIVE et livraison côté serveur ; limiter l’inspection des rôles.
- [ ] Restreindre la lecture publique aux produits publiés de boutiques actives.
- [ ] Neutraliser les formules dans les exports de commandes et tester.
- [ ] Statistiques : préserver les commandes Basique ; décision sur l’accès aux données nécessaire.
- [ ] Codes d’activation renforcés : attendre l’accord sur le nouveau format sans invalider les anciens codes.
- [ ] Vérifier les protections et actualiser uniquement les neuf alertes sélectionnées.
