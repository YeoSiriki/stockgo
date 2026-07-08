# StockGo

Application de gestion de stock et de ventes pour les boutiques et petits commerces, pensée pour le contexte ouest-africain (FCFA, documents administratifs français, connectivité variable).

## Le problème

Beaucoup de petites boutiques en Côte d'Ivoire gèrent encore leur stock et leurs ventes sur papier ou de tête. StockGo leur donne un outil complet — caisse, gestion de stock, dépenses, rapports — sans complexité inutile.

## Fonctionnalités

### Vente (Caisse)
- Catalogue produits avec photos, recherche et filtre par catégorie
- Scan de code-barres (lecteur physique ou saisie manuelle — les deux fonctionnent avec le même champ)
- Remise en pourcentage, paiement en espèces avec calcul automatique de la monnaie à rendre
- Reçu imprimable (format thermique 80mm) avec logo, adresse et numéro de compte contribuable de la boutique

### Gestion des produits
- Photo, catégorie, prix d'achat et de vente, stock, seuil d'alerte, stock maximum
- Unité, emplacement en rayon, référence interne, code-barres

### Bons de stock
Système complet de documents de gestion de stock, inspiré des pratiques comptables classiques :
- **Bon de réception** — enregistre ce qui arrive d'un fournisseur, avec les prix
- **Bon d'entrée en stock** — fait réellement entrer la marchandise en stock (peut référencer une réception)
- **Bon de sortie** — sortie de stock hors vente (perte, casse, échantillon...), motif libre
- **Bon de livraison** — livraison client, avec prix et montant en toutes lettres
- Chaque bon a un numéro séquentiel automatique, un format imprimable dédié, et peut être modifié ou supprimé (avec protection contre le stock négatif)
- **Fiche de stock** — historique complet par article, combinant tous les mouvements (réceptions, entrées, sorties, livraisons, ventes) avec solde et valorisation recalculés à chaque ligne

### Dépenses
- Suivi par catégorie, mode de paiement, fournisseur, avec pièce jointe
- Dépenses récurrentes (loyer, abonnements...) générées automatiquement chaque mois
- Budget mensuel global et budgets par catégorie, avec alertes de dépassement

### Statistiques et rapports
- Tableau de bord propriétaire : chiffre d'affaires, ventes, panier moyen, alertes de stock, meilleurs produits/vendeurs
- Tableau de bord vendeur : performance individuelle
- Rapport global : chiffre d'affaires, coût des marchandises vendues, marge brute, dépenses, bénéfice net, comparé à la période précédente

### Gestion d'équipe
- Comptes propriétaire et vendeurs, avec identifiants générés automatiquement
- Fournisseurs, avec historique des bons de réception associés

## Stack technique

**Backend** — NestJS, TypeORM, PostgreSQL, authentification JWT
**Frontend** — React, Vite, Recharts pour les graphiques, pdf.js pour la conversion PDF→image

Architecture multi-boutiques : chaque boutique voit uniquement ses propres données, isolées au niveau de chaque requête.

## Démarrage local

Prérequis : Node.js, PostgreSQL

```bash
# Backend
cd stockgo-projet
npm install
# configurer .env (voir .env.example)
npm run start:dev

# Frontend
cd stockgo-frontend
npm install
npm run dev
```

## Démo

*(lien vers la démo en ligne à ajouter ici une fois déployée)*

## Captures d'écran

*(à ajouter)*
