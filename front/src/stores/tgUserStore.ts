import { makeAutoObservable } from "mobx";

type TelegramUser = {
  id?: number;
  username?: string;
  first_name?: string;
};

type TelegramWebAppWindow = Window & {
  Telegram?: {
    WebApp?: {
      initDataUnsafe?: {
        user?: TelegramUser;
      };
    };
  };
};

class TgUserStore {
  user: TelegramUser | null = null;

  constructor() {
    makeAutoObservable(this);
    this.loadFromTelegram();
    if (typeof window !== "undefined") {
      window.addEventListener("load", this.loadFromTelegram);
    }
  }

  loadFromTelegram = () => {
    this.user = (window as TelegramWebAppWindow).Telegram?.WebApp?.initDataUnsafe?.user ?? null;
  };

  get displayName() {
    if (this.user?.username) return `@${this.user.username}`;
    if (this.user?.first_name) return this.user.first_name;
    return "Name";
  }
}

export default new TgUserStore();
