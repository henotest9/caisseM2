# Caisse de promotion

Application web de gestion de la caisse de promotion, créée avec Next.js, TypeScript et Tailwind CSS.

## Démarrer en développement

```bash
npm run dev
```

Ouvrir http://localhost:3000 dans le navigateur.

## Connexion Supabase

Renseigner `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` dans `.env.local` avec les valeurs du projet Supabase. Le fichier `.env.local` est ignoré par Git. La clé `anon` est publique; ne jamais mettre une clé `service_role` ou secrète avec le préfixe `NEXT_PUBLIC_`. Active les règles RLS sur les tables avant d’y stocker les données de la caisse.

### Authentification, rôles et tableau de bord

1. La migration `20261210170000_create_users.sql` conserve la table `users` et son déclencheur existants. Si les trois migrations précédentes sont déjà exécutées, lancer seulement `20261210185800_approbation_comptes.sql` dans le SQL Editor de Supabase. Sinon, exécuter dans l’ordre : `users`, `creer_caisse`, `gestion_roles`, `approbation_comptes`. Appliquer ensuite `20261212195500_double_approbation_cotisations.sql`.
2. Dans le tableau de bord Supabase, ouvrir **Authentication → Sign In / Providers → Email** et désactiver **Confirm email**. La création du compte ouvre une session temporaire; l’application la ferme et redirige vers `/attente`.
3. Les nouveaux comptes ont le rôle `membre` et ne peuvent pas accéder aux cotisations ni à l’annuaire avant l’approbation. Un admin approuvé valide les demandes sur `/admin`.
4. Pour initialiser le premier administrateur, utiliser le SQL Editor avec l’adresse de confiance, par exemple : `update public.users set role = 'admin', approuve = true where email = 'adresse@exemple.com';`. Le rôle `cp` correspond au chef de promotion; cet admin pourra ensuite approuver les autres comptes dans `/admin`.

La première version suit uniquement les cotisations. Chaque dépôt conserve le membre, le montant, la devise et la date réelle; le nom est récupéré depuis `users`. L’identité du responsable et l’heure d’enregistrement assurent la traçabilité. Le reste à cotiser est calculé automatiquement, sans colonne dédiée. Les versements règlent d’abord le mois le plus ancien; tout excédent devient une avance. Le suivi commence en novembre 2026 pour tous les membres, quel que soit le mois de création de leur compte. Les dépenses seront ajoutées plus tard.

Seuls les comptes approuvés peuvent consulter les versements et l’annuaire. Seuls `admin` et `cp` approuvés peuvent modifier les noms et enregistrer des dépôts. L’admin approuvé peut ouvrir `/admin` pour approuver les demandes et gérer les rôles; le dernier admin et son propre rôle sont protégés.

Chaque nouveau dépôt est signé à l’enregistrement par le responsable, puis doit être approuvé depuis le compte du membre concerné. Les dépôts ne sont inclus dans les soldes et les statistiques qu’après les deux signatures. Toute modification du montant, de la devise ou des dates invalide les signatures. La migration de double approbation supprime volontairement toutes les cotisations déjà enregistrées; sauvegarde-les avant de l’exécuter si tu veux les conserver.

### Installer l’application (PWA)

Déployer le site en HTTPS pour permettre l’installation. Sur Android ou ordinateur, utiliser l’option **Installer l’application** du navigateur; sur iPhone/iPad, ouvrir le site dans Safari puis choisir **Partager → Sur l’écran d’accueil**. Le service worker met en cache les ressources statiques et affiche une page hors connexion, mais ne conserve pas les sessions, les cotisations ou les données Supabase. L’application nécessite une connexion internet pour consulter ou enregistrer des versements.

## Vérifier et compiler

```bash
npm run lint
npm run build
```

La page d’accueil se trouve dans `src/app/page.tsx`; la mise en page et les métadonnées sont dans `src/app/layout.tsx`.
