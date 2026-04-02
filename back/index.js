require('dotenv').config()
const express = require('express');
const cors = require('cors');
const logger = require('./logger');
const cookieParser = require('cookie-parser')
const mongoose = require('mongoose');

const gameRouter = require('./components/game/game-router');

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5175';
const app = express()

app.use(express.json());
app.use(cookieParser());

app.use(cors({
    origin: [
        CLIENT_URL,
        'http://localhost:5173',
        'http://localhost:5174',
        'https://1jfqnl4w-5173.euw.devtunnels.ms',
    ],
    credentials: true
}));

app.use('/game', gameRouter);

const start = async () => {
    try {
        await mongoose.connect(process.env.DB_URL)

        app.listen(PORT, () => {
            logger.write(`Server started on PORT = ${PORT}`, 'SRV', '', false)            
        })

    } catch (e) {
        console.log(e);
    }
}

start()
