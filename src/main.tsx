import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/montserrat'
import './index.css'
import { queryClient } from './api/queryClient'
import { AuthProvider } from './features/auth/context/AuthProvider'
import { CartUiProvider } from './features/cart/context/CartUiProvider'
import { router } from './routes/router'
import { loadAnalytics } from './config/analytics'

loadAnalytics()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartUiProvider>
          <RouterProvider router={router} />
        </CartUiProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)