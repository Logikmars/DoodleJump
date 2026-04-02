const gameService = require('./game-service');

class gameController {
    async start(req, res, next) {
        try {
            const payload = req.body;
            const game = await gameService.start(payload, {
                ip: req.ip,
                userAgent: req.get('user-agent') || ''
            });

            return res.status(201).json({ sessionId: game._id.toString() });
        } catch (e) {
            next(e);
        }
    }
    
    async finish(req, res, next) {
        try {
            const result = await gameService.finish(req.body);

            if (result?.error) {
                return res.status(result.statusCode || 400).json({ message: result.error });
            }

            return res.json({
                ok: true,
                status: result.game.status,
                antiCheat: result.game.antiCheat
            });
        } catch (e) {
            next(e);
        }
    }
}

module.exports = new gameController();