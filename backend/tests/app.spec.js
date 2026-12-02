import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { app } from '../index.js'

describe('API SeenFlix', () => {
  it('expose la route de recherche de médias', async () => {
    const response = await request(app).get('/media/search')

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Paramètre q requis')
  })

  it('expose les routes des favoris protégées', async () => {
    const response = await request(app).get('/me/favorites')

    expect(response.status).toBe(401)
    expect(response.body.error).toBe('Authentification requise')
  })

  it('renvoie une réponse 404 pour une route inconnue', async () => {
    const response = await request(app).get('/route-inconnue')

    expect(response.status).toBe(404)
  })
})
