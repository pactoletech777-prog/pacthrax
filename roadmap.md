# Roadmap
- [x] Page de contact publique : formulaire WhatsApp, liens accueil/pied de page et tests.
- [x] Stock produits : formulaire, tableau de bord, boutique publique
- [ ] Refonte paiement PACTHRAX STORE (renommage PACTHRAX STORE → PACTHRAX STORE, abstraction PaymentProvider, formulaire pays/agrégateur/moyen) — voir document fourni
- [x] Architecture de paiement extensible (agrégateurs, transactions à 6 états, accès WhatsApp lié au paiement validé)
- [x] Préparer l’alerte WhatsApp SasPay et tester lien, déclaration, transaction ciblée et blocage avant validation avec un compte dédié ; nettoyer les seules données de test.
- [x] Enregistrer le numéro de réception WhatsApp fourni dans la configuration privée du serveur.
- [ ] Activer l’envoi WhatsApp — attend connexion WhatsApp Business et modèle approuvé.
- [x] Préparer le modèle WhatsApp SasPay à soumettre : référence, montant, lien exact, exemples fictifs et verrou d’envoi désactivé.
