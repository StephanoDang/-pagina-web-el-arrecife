import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { CartProvider } from './context/CartProvider'
import AuthProvider from './context/AuthProvider'
import { supabase } from './config/supabaseClient'
import { menuCategories } from './data/menu'
import { configureMenuSource } from './data/menuStore'
import { fetchRemoteMenu } from './data/remote/menuRemote'
import { preloadPageFor } from './pages/lazyPages'

// Con credenciales, la carta se lee del servicio compartido; sin ellas sigue el modo local.
const client = supabase
if (client) configureMenuSource(() => fetchRemoteMenu(client, menuCategories))

// Si se entra directamente a una página descargada aparte, se espera a su código antes de
// pintar (una sola petición pequeña) para no mostrar «Cargando…» ni la espera extra de React.
void preloadPageFor(window.location.pathname).then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <CartProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </CartProvider>
    </BrowserRouter>
  </StrictMode>,
))
