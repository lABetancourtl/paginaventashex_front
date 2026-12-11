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
import MotionProvider from './components/motion/MotionProvider'

loadAnalytics()

// Etiquetas SEO que puso el backend en el HTML (ver index.html): desde aquí
// las maneja el componente Seo, así no quedan duplicadas al navegar
document.querySelectorAll('[data-seo]').forEach((element) => element.remove())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartUiProvider>
          <MotionProvider>
            <RouterProvider router={router} />
          </MotionProvider>
        </CartUiProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)