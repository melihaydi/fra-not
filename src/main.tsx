import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './components/ui/ui.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext'
import { AppDataProvider } from './store/AppDataProvider'
import { NavigationProvider } from './store/NavigationProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <AppDataProvider>
        <NavigationProvider>
          <App />
        </NavigationProvider>
      </AppDataProvider>
    </AuthProvider>
  </StrictMode>,
)
