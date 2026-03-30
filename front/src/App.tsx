import Header from "./components/Header"
import GamePoints from "./components/GamePoints"
import Footer from "./components/Footer"
import tabStore from "./stores/tabStore.ts"
import Game from "./components/Game.tsx"

function App() {

  return (
    <div className='App'>
      <Header />
      <GamePoints />
      {tabStore.tab === 'Home' && <Game />}
      <Footer />
    </div>
  )
}

export default App
