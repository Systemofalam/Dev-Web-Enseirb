export function setTestEnvironment(): void {
  process.env.NODE_ENV = "test";
  process.env.DATABASE_URL = "file:./test.db";
  process.env.JWT_ACCESS_SECRET = "test-only-access-secret-not-for-production";
  process.env.TMDB_API_KEY = "test-tmdb-api-key";
  process.env.TMDB_LANGUAGE = "fr-FR";
}
