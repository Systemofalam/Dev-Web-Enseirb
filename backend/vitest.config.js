import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

process.env.DATABASE_URL = `file:${fileURLToPath(new URL('./tests/seenflix-test.db', import.meta.url))}`
const databaseSource = fileURLToPath(new URL('./database/database.js', import.meta.url))

export default defineConfig({
  test: {
    include: ['tests/**/*.spec.js'],
    environment: 'node',
    fileParallelism: false,
    globalSetup: ['./tests/global-setup.js'],
    server: {
      deps: {
        inline: [databaseSource],
      },
    },
    coverage: {
      allowExternal: true,
      include: ['index.js', 'favorite.js', databaseSource],
      exclude: ['tests/**'],
    },
  },
})
