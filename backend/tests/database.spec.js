import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import {
  createFavorite,
  createUser,
  deleteFavoriteById,
  getFavoritesByUserId,
  login,
} from '../database/database.js'
import { testDatabase } from '../database/test-client.js'

describe('Base de données', () => {
  beforeEach(async () => {
    await testDatabase.favorite.deleteMany()
    await testDatabase.user.deleteMany()
  })

  afterAll(async () => {
    await testDatabase.$disconnect()
  })

  it('crée un utilisateur avec un mot de passe hashé', async () => {
    const userId = await createUser('alice@example.org', 'MotDePasse123!')
    const user = await testDatabase.user.findUnique({ where: { id: userId } })

    expect(userId).toBeGreaterThan(0)
    expect(user.passwordHash).not.toBe('MotDePasse123!')
    await expect(login('alice@example.org', 'MotDePasse123!')).resolves.toMatchObject({
      success: true,
    })
  })

  it('refuse de créer un second utilisateur avec la même adresse', async () => {
    await createUser('alice@example.org', 'MotDePasse123!')

    await expect(createUser('alice@example.org', 'AutreMotDePasse123!')).resolves.toBe(false)
  })

  it('accepte les bons identifiants de connexion', async () => {
    const userId = await createUser('alice@example.org', 'MotDePasse123!')

    await expect(login('alice@example.org', 'MotDePasse123!')).resolves.toEqual({
      success: true,
      msg: 'Connexion réussie',
      userId,
    })
  })

  it('refuse un mauvais mot de passe ou une adresse inconnue', async () => {
    await createUser('alice@example.org', 'MotDePasse123!')

    await expect(login('alice@example.org', 'incorrect')).resolves.toMatchObject({
      success: false,
    })
    await expect(login('inconnu@example.org', 'MotDePasse123!')).resolves.toMatchObject({
      success: false,
    })
  })

  it('crée un favori et ne retourne que ceux de son utilisateur', async () => {
    const aliceId = await createUser('alice@example.org', 'MotDePasse123!')
    const bobId = await createUser('bob@example.org', 'MotDePasse123!')

    const favorite = await createFavorite(
      aliceId,
      550,
      'movie',
      5,
      'Excellent film',
      'Fight Club',
      'https://example.org/fight-club.jpg',
    )
    await createFavorite(bobId, 550, 'movie', 4, '', 'Fight Club', null)

    await expect(getFavoritesByUserId(aliceId)).resolves.toEqual([favorite])
  })

  it('empêche les doublons pour un utilisateur et une œuvre', async () => {
    const userId = await createUser('alice@example.org', 'MotDePasse123!')
    const favorite = [
      userId,
      550,
      'movie',
      5,
      '',
      'Fight Club',
      null,
    ]
    await createFavorite(...favorite)

    await expect(createFavorite(...favorite)).rejects.toMatchObject({ code: 'P2002' })
  })

  it('supprime uniquement un favori appartenant à l’utilisateur indiqué', async () => {
    const aliceId = await createUser('alice@example.org', 'MotDePasse123!')
    const bobId = await createUser('bob@example.org', 'MotDePasse123!')
    const favorite = await createFavorite(aliceId, 550, 'movie', 0, '', 'Fight Club', null)

    await expect(deleteFavoriteById(bobId, favorite.id)).resolves.toEqual({ count: 0 })
    await expect(deleteFavoriteById(aliceId, favorite.id)).resolves.toEqual({ count: 1 })
  })
})
