# Modèle WhatsApp — Alerte de paiement SasPay

**État : brouillon prêt à soumettre, non soumis, non approuvé. Envoi désactivé.**

- Nom : `pacthrax_saspay_payment_pending_v1`
- Langue : français (`fr`)
- Catégorie demandée : `UTILITY` (Meta décide de la catégorie et de l’approbation).
- Format : trois variables positionnelles dans le corps du message.

## Texte à soumettre

```text
PACTHRAX STORE — Un paiement SasPay a été déclaré et attend votre vérification administrative.

Référence du paiement : {{1}}
Montant déclaré : {{2}}
Consultez la transaction dans votre espace administrateur : {{3}}

Cette alerte ne confirme pas la réception des fonds. Vérifiez le paiement dans SasPay avant de valider la transaction. L’abonnement et l’accès WhatsApp restent bloqués tant que la validation administrative n’a pas été effectuée.
```

## Exemples à fournir à Meta

| Variable | Contenu | Exemple fictif |
| --- | --- | --- |
| `{{1}}` | Référence déclarée | `SASPAY-EXEMPLE-001` |
| `{{2}}` | Montant et devise enregistrés | `2500 FCFA` |
| `{{3}}` | Lien de la transaction | `https://pocket-store-africa.lovable.app/admin?tab=transactions&tx=11111111-1111-4111-8111-111111111111` |

Le lien nécessite une connexion administrateur et cible l’onglet Transactions avec l’identifiant exact du paiement. Les exemples sont fictifs ; aucun numéro privé ne figure dans le modèle.

## Soumission ultérieure

Le corps de création est exporté sous `sasPayTemplateSubmission` dans `supabase/functions/notify-admin-payment-whatsapp/template.ts`. Après connexion de WhatsApp Business, il pourra être soumis avec `POST /message_templates` via le connecteur WhatsApp. Aucun appel de soumission n’a été effectué pendant cette préparation.

Lire ensuite `GET /message_templates` pour vérifier le statut réel, le nom, la langue et les composants. La revue Meta peut prendre jusqu’à 48 heures ; un modèle créé ou en attente n’est pas utilisable. Si Meta refuse le modèle, préparer une nouvelle version plutôt que prétendre qu’il est approuvé.

## Verrou d’envoi

La fonction ne contient aucun appel d’envoi et retourne toujours `sent: false`, `sendingEnabled: false` et `templateStatus: DRAFT_NOT_SUBMITTED`. Elle prépare trois paramètres dans le même ordre que les variables. Le destinataire demeure dans la configuration privée du serveur.

L’activation devra faire l’objet d’une demande distincte, après connexion WhatsApp Business et vérification du statut `APPROVED`. La soumission, l’approbation et l’envoi d’une alerte ne modifient jamais le statut du paiement ni les droits du vendeur.