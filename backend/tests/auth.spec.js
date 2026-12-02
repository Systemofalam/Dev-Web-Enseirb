import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { app } from '../index.js'
import { createUser, getRefreshToken } from '../database/database.js'
import { testDatabase } from '../database/test-client.js'

const accessSecret = 'test-access-secret'
const refreshSecret = 'test-refresh-secret'

describe('Routes d’authentification', () => {
  beforeEach(async () => {
    vi.stubEnv('JWT_SECRET', accessSecret)
    vi.stubEnv('JWT_REFRESH_SECRET', refreshSecret)
    await testDatabase.favorite.deleteMany()
    await testDatabase.user.deleteMany()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  afterAll(async () => {
    await testDatabase.$disconnect()
  })

  it('refuse une inscription sans adresse e-mail ni mot de passe', async () => {
    const response = await request(app).post('/auth/register').send({})

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('un email et un mot de passe sont requis')
  })

  it('refuse une inscription avec une adresse e-mail vide', async () => {
    const response = await request(app)
      .post('/auth/register')
      .send({ email: '   ', password: 'MotDePasse123!' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('un email et un mot de passe sont requis')
  })

  it('refuse une connexion sans adresse e-mail ni mot de passe', async () => {
    const response = await request(app).post('/auth/login').send({})

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('un email et un mot de passe sont requis')
  })

  it('refuse une connexion avec un mot de passe vide', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.org', password: '' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('un email et un mot de passe sont requis')
  })

  it('normalise l’adresse e-mail lors de l’inscription', async () => {
    const response = await request(app)
      .post('/auth/register')
      .send({ email: ' Alice@Example.org ', password: 'MotDePasse123!' })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({ message: 'bienvenue sur notre site alice' })
    await expect(
      testDatabase.user.findUnique({ where: { email: 'alice@example.org' } }),
    ).resolves.toMatchObject({ email: 'alice@example.org' })
  })

  it('refuse une inscription avec une adresse e-mail déjà utilisée', async () => {
    await createUser('alice@example.org', 'MotDePasse123!')

    const response = await request(app)
      .post('/auth/register')
      .send({ email: 'ALICE@example.org', password: 'AutreMotDePasse123!' })

    expect(response.status).toBe(409)
    expect(response.body.error).toBe('email déjà utilisé')
  })

  it('retourne une paire de tokens pour des identifiants valides', async () => {
    const userId = await createUser('alice@example.org', 'MotDePasse123!')
    const response = await request(app)
      .post('/auth/login')
      .send({ email: ' ALICE@example.org ', password: 'MotDePasse123!' })

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ message: 'Connexion réussie' })
    expect(response.body.accessToken).toEqual(expect.any(String))
    expect(response.body.refreshToken).toEqual(expect.any(String))
    await expect(getRefreshToken(userId)).resolves.toBe(response.body.refreshToken)

    const protectedResponse = await request(app)
      .get('/me/favorites')
      .set('Authorization', `Bearer ${response.body.accessToken}`)
    expect(protectedResponse.status).toBe(200)
  })

  it('refuse une connexion avec des identifiants invalides', async () => {
    await createUser('alice@example.org', 'MotDePasse123!')

    const response = await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.org', password: 'incorrect' })

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('email ou mot de passe incorrect')
  })

  it('fait tourner le refresh token et rejette le précédent', async () => {
    const userId = await createUser('alice@example.org', 'MotDePasse123!')
    const loginResponse = await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.org', password: 'MotDePasse123!' })
    const oldRefreshToken = loginResponse.body.refreshToken

    const refreshResponse = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: oldRefreshToken })

    expect(refreshResponse.status).toBe(200)
    expect(refreshResponse.body.accessToken).toEqual(expect.any(String))
    expect(refreshResponse.body.refreshToken).not.toBe(oldRefreshToken)
    await expect(getRefreshToken(userId)).resolves.toBe(refreshResponse.body.refreshToken)

    const replayResponse = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: oldRefreshToken })
    expect(replayResponse.status).toBe(401)
    expect(replayResponse.body.error).toBe('refresh token révoqué ou déjà utilisé')
  })

  it.each([
    [{}, 'refresh token manquant'],
    [{ refreshToken: 'invalid-token' }, 'refresh token invalide ou expiré'],
  ])('refuse un refresh token invalide : %o', async (body, error) => {
    const response = await request(app).post('/auth/refresh').send(body)

    expect(response.status).toBe(401)
    expect(response.body.error).toBe(error)
  })
})
