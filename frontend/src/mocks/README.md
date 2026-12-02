# Fixtures TMDB (mock)

Données de test utilisées quand `VITE_USE_MOCKS=true`. Elles suivent la forme brute de TMDB
et sont normalisées par `src/services/catalog.ts`.

- Les fichiers ont été écrits à la main comme exemples : ils ne sont pas une capture de l'API.
- Pour les remplacer par de vraies réponses, lancer `npm run fetch:tmdb` avec `TMDB_API_KEY` défini
  (voir `scripts/fetch-tmdb-fixtures.mjs`). Ne jamais mettre la clé dans un fichier versionné.
