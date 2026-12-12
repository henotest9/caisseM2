# Plan de la PWA de caisse de promotion

## Objectif

Créer une PWA simple pour suivre les cotisations mensuelles de la promotion et le montant restant à verser.

## Décisions confirmées

- La devise locale est le **CDF**; les versements en dollars américains sont aussi acceptés.
- La contribution est **obligatoire pour chaque membre** et s’élève à **20 000 CDF par mois**. Elle peut être versée en plusieurs fois, par exemple **5 000 CDF par semaine** ou des versements journaliers.
- Il n’y a **pas de date limite fixe**.
- Le taux convenu est **1 USD = 2 300 CDF**. Pour chaque versement en USD, conserver le montant en USD et calculer sa valeur en CDF avec ce taux.
- Chaque nouveau dépôt précise le **mois concerné**. Les mois incomplets restent ouverts; les excédents sont reportés sur les mois suivants comme avance. Les anciens dépôts sans mois précisé conservent leur répartition historique automatique.
- Le versement comporte un **libellé/référence**. Les admins et CP peuvent corriger montant, devise, mois concerné et date du dépôt; chaque modification est horodatée et attribuée à son auteur.
- Le nom du membre est récupéré depuis la table `users`. Le reste à cotiser est calculé, pas stocké.
- Chaque dépôt indique aussi qui l’a enregistré et quand; la date réelle du dépôt reste distincte.
- Les responsables disposent d’un **tableau de bord partagé** pour suivre la promotion. Chaque membre voit sa progression, son historique personnel et l’onglet Cotisations; le récapitulatif de caisse est intégré à la vue d’ensemble.
- Le total de caisse affiché est le **total des cotisations encaissées**, sans déduction de dépenses ou retraits qui ne sont pas encore suivis; le filtre du mois ne change pas ce total général.
- Seuls l’**administrateur** et le **chef de promotion (CP)** peuvent enregistrer et modifier des versements.
- Le suivi des cotisations commence en **novembre 2026**, ou au mois d’inscription si le membre s’inscrit plus tard.
- Les dépenses ne font pas partie de cette première version et pourront être ajoutées plus tard.

## Première version (MVP)

- Gérer la liste des membres.
- Afficher le tableau de bord de la promotion aux admins et CP; afficher aux membres leur progression, leur historique personnel, l’onglet Cotisations et le récapitulatif de caisse dans la vue d’ensemble.
- Permettre à l’administrateur ou au CP d’enregistrer un versement : membre, date, mois concerné, montant, devise et référence; permettre de modifier les champs confirmés et conserver l’auteur/la date de modification.
- Cumuler les versements journaliers ou hebdomadaires vers les 20 000 CDF mensuels.
- Affecter chaque nouveau versement au mois choisi lors de l’enregistrement; reporter les excédents sur les mois suivants.
- Calculer le montant restant, sans le stocker dans une colonne.
- Ajouter les dépenses et les rapports dans une étape ultérieure.

## Étapes de réalisation

1. Règles de cotisation définies : montant mensuel, devises et accès.
2. Créer le projet avec **Next.js** et configurer **TypeScript**.
3. Installer et configurer **Tailwind CSS**.
4. Installer les dépendances nécessaires aux fonctionnalités retenues (base de données, authentification, formulaires et tests).
5. Dessiner les écrans principaux et les faire valider par quelques étudiants.
6. Développer la PWA, les rôles d’accès et le suivi des cotisations.
7. Tester avec un mois de données et comparer les résultats aux versements réels.
8. Corriger les problèmes, puis ouvrir l’accès à toute la promotion.
9. Prévoir des sauvegardes régulières et partager un relevé de caisse périodique.

## Principes de confiance et de sécurité

- Ne pas enregistrer de mots de passe ou coordonnées bancaires des membres.
- Limiter l’accès aux cotisations selon le rôle de chacun.
- Ne pas modifier ou supprimer silencieusement un versement.
- Conserver les montants et devises reçus, ainsi que le taux utilisé pour toute conversion.
- Ajouter les dépenses dans une étape ultérieure, après validation des règles par la promotion.
