import express from "express"
import {
    createFavorite,
    getFavoritesByUserId,
} from './database/database.js'

const app = express();
const meRouter = express.Router();


app.use('/me', meRouter);

meRouter.post('/favorites', (req, res) => {

});