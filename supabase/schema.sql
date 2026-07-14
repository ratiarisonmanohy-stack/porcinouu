-- ============================================
-- SCHEMA — Porcinouu (gestion financière)
-- Coller dans Supabase > SQL Editor > Run
-- Multi-utilisateur : chaque ligne appartient à un user_id (auth.uid()),
-- isolée via Row Level Security.
-- ============================================

-- Comptes financiers (espèces, banque, mobile money...)
create table comptes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nom text not null,
  type text default 'especes' check (type in ('especes', 'banque', 'mobile_money', 'autre')),
  solde_initial numeric default 0,
  created_at timestamptz default now()
);

-- Catégories de revenus/dépenses
create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nom text not null,
  type text not null check (type in ('revenu', 'depense')),
  icone text default '💰',
  couleur text default 'green',
  created_at timestamptz default now(),
  unique (user_id, nom, type)
);

-- Transactions (revenu / dépense / virement entre comptes)
create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  compte_id uuid references comptes(id) on delete cascade,
  compte_destination_id uuid references comptes(id) on delete cascade,
  categorie_id uuid references categories(id) on delete set null,
  type text not null check (type in ('revenu', 'depense', 'virement')),
  montant numeric not null,
  date date not null default current_date,
  libelle text,
  notes text,
  created_at timestamptz default now()
);

-- Budgets mensuels par catégorie
create table budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  categorie_id uuid not null references categories(id) on delete cascade,
  mois text not null, -- format 'YYYY-MM'
  montant_limite numeric not null,
  created_at timestamptz default now(),
  unique (user_id, categorie_id, mois)
);

-- Charges récurrentes (factures, abonnements)
create table charges_recurrentes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  libelle text not null,
  montant numeric not null,
  categorie_id uuid references categories(id) on delete set null,
  compte_id uuid references comptes(id) on delete set null,
  frequence text default 'mensuel' check (frequence in ('hebdo', 'mensuel', 'annuel')),
  prochaine_echeance date not null,
  actif boolean default true,
  created_at timestamptz default now()
);

-- Objectifs d'épargne
create table objectifs_epargne (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nom text not null,
  montant_cible numeric not null,
  montant_actuel numeric default 0,
  date_cible date,
  compte_id uuid references comptes(id) on delete set null,
  created_at timestamptz default now()
);

-- Activer RLS
alter table comptes enable row level security;
alter table categories enable row level security;
alter table transactions enable row level security;
alter table budgets enable row level security;
alter table charges_recurrentes enable row level security;
alter table objectifs_epargne enable row level security;

-- Isolation stricte : chaque utilisateur ne voit/modifie que ses propres données
create policy "own rows" on comptes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on budgets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on charges_recurrentes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on objectifs_epargne for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
