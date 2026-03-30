import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import '../src/styles/null.scss'
import '../src/styles/fonts.scss'

createRoot(document.getElementById('root')!).render(
    <App />
)
