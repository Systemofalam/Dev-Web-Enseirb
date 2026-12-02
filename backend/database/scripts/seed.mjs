// Remplit la base avec le compte de démo exigé par le sujet.
// Lancement : npm run seed (depuis backend/database)
// Idempotent : on peut le relancer autant de fois qu'on veut, sans doublons.
import { createUser, createFavorite, login } from '../database.js'

const DEMO_EMAIL = 'alice@example.org'
const DEMO_PASSWORD = 'Passw0rd!'

// Vraies œuvres TMDB (identifiants et affiches récupérés via /media/search)
const DEMO_FAVORITES = [
  {
    tmdbId: 27205,
    type: 'movie',
    title: 'Inception',
    poster: 'https://image.tmdb.org/t/p/w500/aej3LRUga5rhgkmRP6XMFw3ejbl.jpg',
    rating: 5,
    comment: 'Un film qui se regarde plusieurs fois.',
  },
  {
    tmdbId: 1396,
    type: 'tv',
    title: 'Breaking Bad',
    poster: 'https://image.tmdb.org/t/p/w500/hVVxgGZFR3JaXmkstnG1IR9Qbt6.jpg',
    rating: 4,
    comment: '',
  },
  {
    tmdbId: 157336,
    type: 'movie',
    title: 'Interstellar',
    poster: 'https://image.tmdb.org/t/p/w500/1pnigkWWy8W032o9TKDneBa3eVK.jpg',
    rating: 0,
    comment: '',
  },
]

// 1. Le compte : createUser renvoie false si l'email existe déjà
let userId = await createUser(DEMO_EMAIL, DEMO_PASSWORD)
if (userId) {
  console.log(`Compte de démo créé : ${DEMO_EMAIL} / ${DEMO_PASSWORD}`)
} else {
  // déjà présent : on récupère son id en se connectant
  const result = await login(DEMO_EMAIL, DEMO_PASSWORD)
  if (!result.success) {
    throw new Error(`${DEMO_EMAIL} existe déjà avec un autre mot de passe : lancez npm run db:reset`)
  }
  userId = result.userId
  console.log(`Compte de démo déjà présent : ${DEMO_EMAIL}`)
}

// 2. Les favoris : P2002 = déjà en favori (contrainte unique), on passe au suivant
for (const fav of DEMO_FAVORITES) {
  try {
    await createFavorite(userId, fav.tmdbId, fav.type, fav.rating, fav.comment, fav.title, fav.poster)
    console.log(`  + ${fav.title}`)
  } catch (err) {
    if (err.code !== 'P2002') throw err
    console.log(`  = ${fav.title} (déjà en favori)`)
  }
}