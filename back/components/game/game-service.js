require('dotenv').config();
const gameModel = require('./game-model');

class gameService {
    async start(payload, requestMeta) {
        const game = await gameModel.create({
            user: payload?.user || {},
            meta: {
                ...(payload?.meta || {}),
                ip: requestMeta?.ip,
                userAgent: requestMeta?.userAgent
            },
            status: 'started',
            antiCheat: {
                isValid: false,
                riskScore: 0,
                reasons: [],
                checks: {}
            }
        });

        return game;
    }

    async finish(payload) {
        const { sessionId, score, durationMs, maxHeight, checks } = payload || {};

        if (!sessionId) {
            return { error: 'session_id_required', statusCode: 400 };
        }

        const game = await gameModel.findById(sessionId);
        if (!game) {
            return { error: 'session_not_found', statusCode: 404 };
        }

        if (game.status !== 'started') {
            return { error: 'session_already_closed', statusCode: 409 };
        }

        const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
        const safeDurationMs = Number.isFinite(durationMs) ? Math.max(0, Math.floor(durationMs)) : 0;
        const safeMaxHeight = Number.isFinite(maxHeight) ? Math.max(0, Math.floor(maxHeight)) : safeScore;
        const scorePerSecond = safeDurationMs > 0 ? safeScore / (safeDurationMs / 1000) : safeScore;
        const staleScoreDetected = Boolean(checks?.staleScoreDetected);

        const reasons = [];
        let riskScore = 0;
        let isValid = true;

        if (safeDurationMs < 1500 && safeScore > 150) {
            reasons.push('score_too_fast');
            riskScore += 60;
            isValid = false;
        }

        if (scorePerSecond > 380) {
            reasons.push('score_per_second_too_high');
            riskScore += 70;
            isValid = false;
        }

        if (staleScoreDetected) {
            reasons.push('stale_score_detected');
            riskScore += 25;
        }

        game.score = safeScore;
        game.maxHeight = safeMaxHeight;
        game.durationMs = safeDurationMs;
        game.finishedAt = new Date();
        game.antiCheat = {
            isValid,
            riskScore: Math.min(100, riskScore),
            reasons,
            checks: {
                scorePerSecond,
                impossibleMovementDetected: false,
                staleScoreDetected
            }
        };
        game.status = isValid ? 'finished' : 'rejected';

        await game.save();
        return { game };
    }
}

module.exports = new gameService();