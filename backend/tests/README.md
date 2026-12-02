# Tests backend et base SQLite dédiée

Les tests backend utilisent Vitest. Les tests qui vérifient les opérations Prisma travaillent sur `backend/tests/seenflix-test.db`, une base distincte de la base de développement. La configuration Vitest impose cette base aux tests, même si `DATABASE_URL` pointe vers une autre base.

## Préparer l’environnement

Depuis la racine du dépôt :

```bash
cd backend/database
npm install
npx prisma generate
cd ..
npm install
```

Il faut une version de Node compatible avec Prisma 7 et les dépendances du projet.

## Créer et synchroniser la base de test

Depuis `backend`, lancez :

```bash
npm test
```

Avant chaque lancement, le script génère le client Prisma et synchronise le schéma de la base dédiée avec `prisma db push`. Le fichier est créé automatiquement s’il n’existe pas. Les tests vident également les tables nécessaires entre les cas et ne touchent pas à la base de développement.

La CI applique séparément les migrations avec `prisma migrate deploy` afin de vérifier qu’elles fonctionnent sur une base vierge.

Pour exécuter les tests en mode surveillance :

```bash
npm run test:watch
```

Pour obtenir un rapport de couverture :

```bash
npm run test:coverage
```

## Réinitialiser la base de test

Arrêtez les tests, puis supprimez uniquement le fichier `backend/tests/seenflix-test.db`. La prochaine commande `npm test` le recréera à partir du schéma Prisma.

Sous macOS ou Linux :

```bash
rm tests/seenflix-test.db
```

Sous PowerShell :

```powershell
Remove-Item tests/seenflix-test.db
```

Ne remplacez pas ce chemin par celui de `backend/database/dev.db` : ce dernier contient la base locale de développement.

## Ce que couvrent les tests

- `database.spec.js` vérifie les fonctions d’accès aux utilisateurs, mots de passe et favoris avec SQLite.
- `favorites.spec.js` teste les routes des favoris avec une base SQLite et un utilisateur simulé dans la requête.
- `auth.spec.js` vérifie la validation, la normalisation des e-mails, l’inscription, la connexion, la protection des routes et la rotation des refresh tokens.
- `media.spec.js` vérifie la validation de la recherche, la transformation des résultats, le cache et les erreurs TMDB sans requête réseau réelle.
- `app.spec.js` vérifie que les routes principales sont montées sur l’application Express.

Les tests des favoris simulent `req.user` afin de tester ces routes indépendamment de la vérification JWT. `auth.spec.js` vérifie séparément l’authentification JWT et les tokens émis par les routes d’authentification.
