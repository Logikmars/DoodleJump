import { makeAutoObservable } from "mobx";

class gameStore {
  
  score = 0;

  constructor() {
    makeAutoObservable(this);
  }

  setScore(score: number) {
    this.score = score;
  }
}

export default new gameStore();