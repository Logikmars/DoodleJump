import { makeAutoObservable } from "mobx";

class tabStore {
  
  tab = 'Home';

  constructor() {
    makeAutoObservable(this);
  }

  setTab(tab: string) {
    this.tab = tab;
  }
}

export default new tabStore();