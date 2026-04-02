const { Schema, model } = require('mongoose');

const gameSchema = new Schema({
    user: {
        telegramId: {
            type: Number,
            index: true,
            required: false
        },
        username: {
            type: String,
            trim: true,
            lowercase: true,
            required: false
        },
        firstName: {
            type: String,
            trim: true,
            required: false
        }
    },
    status: {
        type: String,
        enum: ['started', 'finished', 'rejected'],
        default: 'started',
        index: true
    },
    startedAt: {
        type: Date,
        default: Date.now,
        required: true
    },
    finishedAt: {
        type: Date,
        required: false
    },
    durationMs: {
        type: Number,
        min: 0,
        required: false
    },
    score: {
        type: Number,
        min: 0,
        default: 0,
        index: true
    },
    maxHeight: {
        type: Number,
        min: 0,
        required: false
    },
    antiCheat: {
        isValid: {
            type: Boolean,
            default: false,
            index: true
        },
        riskScore: {
            type: Number,
            min: 0,
            max: 100,
            default: 0
        },
        reasons: {
            type: [String],
            default: []
        },
        checks: {
            scorePerSecond: {
                type: Number,
                min: 0,
                required: false
            },
            impossibleMovementDetected: {
                type: Boolean,
                default: false
            },
            staleScoreDetected: {
                type: Boolean,
                default: false
            }
        }
    },
    meta: {
        clientVersion: {
            type: String,
            trim: true,
            required: false
        },
        platform: {
            type: String,
            trim: true,
            required: false
        },
        ip: {
            type: String,
            trim: true,
            required: false
        },
        userAgent: {
            type: String,
            trim: true,
            required: false
        }
    }
}, { timestamps: true });

gameSchema.index({ status: 1, score: -1, createdAt: -1 });
gameSchema.index({ 'user.telegramId': 1, createdAt: -1 });

module.exports = model('Game', gameSchema);