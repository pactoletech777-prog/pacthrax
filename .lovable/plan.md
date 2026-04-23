

## Remplacer Orbitron par Space Grotesk

Je vais remplacer la police Orbitron (utilisée pour les titres h1-h6) par **Space Grotesk**, une police géométrique moderne, très lisible sur mobile et qui conserve l'esprit futuriste/tech de l'application.

### Modifications

**1. `index.html`** — Mettre à jour le lien Google Fonts
- Retirer `Orbitron`
- Ajouter `Space Grotesk` (graisses 400, 500, 600, 700)

**2. `src/index.css`** — Mettre à jour la règle des titres
- Remplacer `font-family: 'Orbitron', ...` par `font-family: 'Space Grotesk', 'Montserrat', sans-serif` pour h1-h6
- Garder `letter-spacing: 0.02em` pour préserver l'aspect aéré

**3. `tailwind.config.ts`** — Mettre à jour le token `font-display`
- Remplacer `display: ['Orbitron', 'Montserrat', 'sans-serif']` par `display: ['Space Grotesk', 'Montserrat', 'sans-serif']`

### Résultat
Tous les titres de l'application (Dashboard, Shop, Drivers, etc.) adopteront automatiquement Space Grotesk, tout en conservant Montserrat pour le corps de texte et l'identité néon violet/or.

