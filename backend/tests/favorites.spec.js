import express from 'express'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import meRouter from '../favorite.js'
import { createUser } from '../database/database.js'
import { testDatabase } from '../database/test-client.js'

function createFavoritesApp(userId) {
  const app = express()
  app.use(express.json())
  if (userId) {
    app.use((req, res, next) => {
      req.user = { id: userId }
      next()
    })
  }
  app.use('/me', meRouter)
  return app
}

describe('Routes des favoris', () => {
  let userId
  let otherUserId

  beforeEach(async () => {
    await testDatabase.favorite.deleteMany()
    await testDatabase.user.deleteMany()
    userId = await createUser('alice@example.org', 'MotDePasse123!')
    otherUserId = await createUser('bob@example.org', 'MotDePasse123!')
  })

  afterAll(async () => {
    await testDatabase.$disconnect()
  })

  it('refuse de lister les favoris sans utilisateur authentifié', async () => {
    const response = await request(createFavoritesApp()).get('/me/favorites')

    expect(response.status).toBe(401)
  })

  it('refuse d’ajouter un favori sans utilisateur authentifié', async () => {
    const response = await request(createFavoritesApp())
      .post('/me/favorites')
      .send({ tmdbId: 550, type: 'movie', title: 'Fight Club' })

    expect(response.status).toBe(401)
  })

  it('retourne uniquement les favoris de l’utilisateur authentifié', async () => {
    await testDatabase.favorite.create({
      data: {
        userId,
        tmdbId: 550,
        type: 'movie',
        rating: 5,
        comment: '',
        title: 'Fight Club',
      },
    })
    await testDatabase.favorite.create({
      data: {
        userId: otherUserId,
        tmdbId: 680,
        type: 'movie',
        rating: 4,
        comment: '',
        title: 'Pulp Fiction',
      },
    })

    const response = await request(createFavoritesApp(userId)).get('/me/favorites')

    expect(response.status).toBe(200)
    expect(response.body).toHaveLength(1)
    expect(response.body[0].title).toBe('Fight Club')
  })

  it('ajoute un favori valide', async () => {
    const response = await request(createFavoritesApp(userId))
      .post('/me/favorites')
      .send({
        tmdbId: 550,
        type: 'movie',
        title: ' Fight Club ',
        poster: 'https://example.org/fight-club.jpg',
      })

    expect(response.status).toBe(201)
    expect(response.body.userId).toBe(userId)
    expect(response.body.title).toBe('Fight Club')
    expect(response.body.poster).toBe('https://example.org/fight-club.jpg')
  })

  it.each([
    [{ type: 'movie', title: 'Fight Club' }],
    [{ tmdbId: 550, type: 'unknown', title: 'Fight Club' }],
    [{ tmdbId: 550, type: 'movie', title: ' ' }],
    [{ tmdbId: 550, type: 'movie', title: 'Fight Club', rating: 6 }],
    [{ tmdbId: 550, type: 'movie', title: 'Fight Club', comment: 123 }],
    [{ tmdbId: 550, type: 'movie', title: 'Fight Club', poster: 123 }],
  ])('refuse un favori invalide : %o', async (favorite) => {
    const response = await request(createFavoritesApp(userId))
      .post('/me/favorites')
      .send(favorite)

    expect(response.status).toBe(400)
  })

  it('signale un conflit si le favori existe déjà', async () => {
    const favorite = {
      tmdbId: 550,
      type: 'movie',
      title: 'Fight Club',
    }

    await request(createFavoritesApp(userId)).post('/me/favorites').send(favorite)
    const response = await request(createFavoritesApp(userId))
      .post('/me/favorites')
      .send(favorite)

    expect(response.status).toBe(409)
  })

  it('supprime un favori appartenant à l’utilisateur authentifié', async () => {
    const favorite = await testDatabase.favorite.create({
      data: {
        userId,
        tmdbId: 550,
        type: 'movie',
        rating: 0,
        comment: '',
        title: 'Fight Club',
      },
    })

    const response = await request(createFavoritesApp(userId))
      .delete(`/me/favorites/${favorite.id}`)

    expect(response.status).toBe(204)
    await expect(
      testDatabase.favorite.findUnique({ where: { id: favorite.id } }),
    ).resolves.toBeNull()
  })

  it('ne supprime pas le favori d’un autre utilisateur', async () => {
    const favorite = await testDatabase.favorite.create({
      data: {
        userId: otherUserId,
        tmdbId: 550,
        type: 'movie',
        rating: 0,
        comment: '',
        title: 'Fight Club',
      },
    })

    const response = await request(createFavoritesApp(userId))
      .delete(`/me/favorites/${favorite.id}`)

    expect(response.status).toBe(404)
    await expect(
      testDatabase.favorite.findUnique({ where: { id: favorite.id } }),
    ).resolves.not.toBeNull()
  })

  it('retourne 404 lorsqu’un favori demandé n’existe pas', async () => {
    const response = await request(createFavoritesApp(userId)).delete('/me/favorites/999999')

    expect(response.status).toBe(404)
  })
})
