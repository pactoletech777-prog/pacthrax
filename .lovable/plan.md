## Objectif
Rendre l’inscription robuste et compréhensible pour l’utilisateur, tout en supprimant les boucles d’appels inutiles quand Lovable Cloud est en pause.

Point important : une app ne peut pas créer de compte si le backend est réellement en pause. La correction définitive côté code consiste donc à détecter vite l’indisponibilité, arrêter les appels répétés, afficher un message clair, et proposer une reprise simple. La remise en route de l’instance Lovable Cloud doit être faite dans l’interface Cloud.

## Plan d’implémentation

1. **Ajouter un état global de disponibilité backend**
   - Créer une petite couche utilitaire côté frontend qui reconnaît les erreurs réseau/backend indisponible.
   - Mémoriser temporairement l’état “backend indisponible” pour éviter de relancer immédiatement des dizaines d’appels inutiles.
   - Prévoir une action “Réessayer” qui force un nouveau test.

2. **Sécuriser le chargement d’authentification initial**
   - Modifier `useAuth` pour gérer `getSession()` avec `try/catch`.
   - Éviter que l’application reste bloquée en chargement quand le backend ne répond pas.
   - Exposer un statut clair : disponible, indisponible, erreur temporaire.

3. **Améliorer l’inscription et la connexion**
   - Avant `signUp` / `signInWithPassword`, vérifier si le backend est marqué indisponible.
   - Si oui, ne pas lancer l’appel auth et afficher directement un message clair.
   - Garder le retry existant pour les vraies erreurs temporaires, mais arrêter après un nombre limité d’essais.
   - Message proposé : “Le service d’inscription est momentanément indisponible. Réactive Lovable Cloud ou réessaie dans quelques instants.”

4. **Ajouter un panneau d’erreur utilisateur clair**
   - Sur les écrans `Join` et `Login`, afficher un bloc visible quand le service est indisponible.
   - Inclure un bouton “Réessayer”.
   - Ne pas afficher de message technique.

5. **Réduire les appels en boucle visibles dans les logs**
   - Empêcher les tentatives répétées déclenchées par l’état auth initial quand le backend est hors ligne.
   - Nettoyer l’état local si nécessaire seulement côté app, sans toucher aux fichiers auto-générés.

## Validation prévue
- Tester les fonctions de détection d’erreurs avec `Failed to fetch`, timeout, 408, 429 et 5xx.
- Vérifier que l’écran d’inscription ne boucle plus quand le backend est indisponible.
- Confirmer que l’utilisateur voit un message clair et un bouton de relance.

## Action manuelle nécessaire
Pour que l’inscription fonctionne réellement, Lovable Cloud devra être réactivé depuis l’interface Cloud. Le code peut rendre l’échec propre et évitable, mais il ne peut pas réveiller une instance Cloud pausée depuis le navigateur de l’utilisateur.