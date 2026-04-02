import Header from "./components/Header"
import tabStore from "./stores/tabStore.ts"
import Game from "./components/Game.tsx"

import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';

function App() {

  return (
    <div className='App'>
      <Analytics />
      <SpeedInsights />

      <Header />
      {/* <GamePoints /> */}
      {tabStore.tab === 'Home' && <Game />}
      {/* <Footer /> */}
    </div>
  )
}

export default App
