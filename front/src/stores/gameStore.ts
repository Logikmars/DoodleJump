import { makeAutoObservable } from "mobx";

type StartPayload = {
  telegramId?: number;
  username?: string;
  firstName?: string;
};

type FinishPayload = {
  score: number;
  durationMs: number;
  maxHeight: number;
  staleScoreDetected: boolean;
};

class gameStore {
  score = 0;
  sessionId: string | null = null;
  sessionStartedAtMs: number | null = null;
  isSendingResult = false;
  readonly apiBaseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

  constructor() {
    makeAutoObservable(this);
  }

  setScore(score: number) {
    this.score = score;
  }

  async startGameSession(payload: StartPayload) {
    this.sessionStartedAtMs = Date.now();

    try {
      const response = await fetch(`${this.apiBaseUrl}/game/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          user: {
            telegramId: payload.telegramId,
            username: payload.username,
            firstName: payload.firstName,
          },
          meta: {
            platform: "web",
            clientVersion: "1.0.0",
          },
        }),
      });

      if (!response.ok) {
        return;
      }

      const data = (await response.json()) as { sessionId?: string };
      this.sessionId = data.sessionId ?? null;
    } catch {
      this.sessionId = null;
    }
  }

  async finishGameSession(payload: FinishPayload) {
    if (!this.sessionId || this.isSendingResult) {
      return;
    }

    this.isSendingResult = true;

    try {
      await fetch(`${this.apiBaseUrl}/game/finish`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          sessionId: this.sessionId,
          score: payload.score,
          durationMs: payload.durationMs,
          maxHeight: payload.maxHeight,
          checks: {
            staleScoreDetected: payload.staleScoreDetected,
          },
        }),
      });
    } catch {
      // Ignore network errors on finish submit.
    } finally {
      this.isSendingResult = false;
      this.sessionId = null;
      this.sessionStartedAtMs = null;
    }
  }
}

export default new gameStore();