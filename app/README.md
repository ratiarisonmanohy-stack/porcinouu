# Porcinouu — Gestion financière personnelle

PWA de gestion financière personnelle/familiale : comptes, transactions, budgets par catégorie, charges récurrentes et objectifs d'épargne. Chaque utilisateur a ses propres comptes et données, isolés via Supabase Auth + Row Level Security.

## Stack

React 19 + Vite + Tailwind CSS v4 + Supabase (PostgreSQL + Auth) + vite-plugin-pwa

## Mise en route

1. **Créer un projet Supabase** sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, coller et exécuter le contenu de `../supabase/schema.sql`.
3. Dans **Authentication > Providers**, vérifier que l'authentification par **Email** est activée (par défaut). Pour un usage familial simple sans confirmation email, vous pouvez désactiver "Confirm email" dans **Authentication > Settings**.
4. Copier `.env.example` vers `.env` et renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (visibles dans **Project Settings > API**).
5. Installer les dépendances et lancer le serveur :

   ```bash
   npm install
   npm run dev
   ```

6. Ouvrir l'app, créer un compte (inscription), puis se connecter. Le tableau de bord crée automatiquement un jeu de catégories par défaut au premier chargement.

## Scripts

- `npm run dev` — serveur de développement
- `npm run build` — build de production
- `npm run lint` — oxlint
- `npm run preview` — prévisualiser le build

## Modules

- **Tableau de bord** — solde total, revenus/dépenses du mois, répartition des dépenses par catégorie
- **Transactions** — revenus, dépenses, virements entre comptes, filtres par date/compte/catégorie
- **Budgets** — budget mensuel par catégorie avec suivi de dépassement
- **Charges récurrentes** — factures/abonnements avec échéance et génération de transaction en un clic
- **Objectifs d'épargne** — objectif chiffré avec suivi de progression
- **Comptes** — espèces, banque, mobile money, avec solde calculé automatiquement
- **Catégories** — personnalisables (icône, couleur)
