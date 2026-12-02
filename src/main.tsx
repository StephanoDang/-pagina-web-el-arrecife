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

// Con credenciales, la carta se lee del servicio compartido; sin ellas sigue el modo local.
const client = supabase
if (client) configureMenuSource(() => fetchRemoteMenu(client, menuCategories))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <CartProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </CartProvider>
    </BrowserRouter>
  </StrictMode>,
)
