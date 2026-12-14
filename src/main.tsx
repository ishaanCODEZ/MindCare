import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import './theme.css'
import './style.css'
import { AppRoutes, AppShellProviders } from './App'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppShellProviders>
        <AppRoutes />
      </AppShellProviders>
    </BrowserRouter>
  </React.StrictMode>
)
