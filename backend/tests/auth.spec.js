import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { app } from '../index.js'

describe('Routes d’authentification', () => {
  it('refuse une inscription sans adresse e-mail ni mot de passe', async () => {
    const response = await request(app).post('/auth/register').send({})

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('email and password required')
  })

  it('refuse une inscription avec une adresse e-mail vide', async () => {
    const response = await request(app)
      .post('/auth/register')
      .send({ email: '   ', password: 'MotDePasse123!' })

    expect(response.status).toBe(400)
  })

  it('refuse une connexion sans adresse e-mail ni mot de passe', async () => {
    const response = await request(app).post('/auth/login').send({})

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('email and password required')
  })

  it('refuse une connexion avec un mot de passe vide', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.org', password: '' })

    expect(response.status).toBe(400)
  })
})
