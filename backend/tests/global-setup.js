import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export default function setup() {
  const databaseDirectory = fileURLToPath(new URL('../database/', import.meta.url))
  const commands = [
    ['generate'],
    ['db', 'push'],
  ]

  for (const arguments_ of commands) {
    const result = spawnSync('npx', ['--no-install', 'prisma', ...arguments_], {
      cwd: databaseDirectory,
      env: process.env,
      stdio: 'inherit',
      shell: process.platform === 'win32', // sous Windows, npx est un .cmd : il faut passer par le shell
    })

    if (result.error) {
      throw result.error
    }

    if (result.status !== 0) {
      throw new Error('Impossible de préparer la base SQLite des tests')
    }
  }
}
