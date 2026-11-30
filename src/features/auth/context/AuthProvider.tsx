import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AuthContext } from './AuthContext'
import { clearSession, loadSession, saveSession } from '../services/authStorage'
import { setUnauthorizedHandler } from '../../../api/client'
import type { AuthSession } from '../types'
import { cartKeys, cartOwner } from '../../cart/queryKeys'
import { getCart, mergeGuestCart } from '../../cart/services/cartService'
import { loadCartToken } from '../../cart/services/cartTokenStorage'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<AuthSession | null>(() => loadSession())
  const [isLoginOpen, setIsLoginOpen] = useState(false)

  const login = (newSession: AuthSession) => {
    queryClient.clear() // NUEVO: sin datos de una sesión anterior
    saveSession(newSession)

    // Si navegaba como invitado con bolsa, sus productos pasan a la cuenta.
    // Se pide ANTES de cambiar la sesión: el carrito del header se engancha a esta
    // misma petición en vez de pedir el carrito de la cuenta sin fusionar
    if (loadCartToken()) {
      void queryClient.prefetchQuery({
        queryKey: cartKeys.detail(cartOwner(newSession.email)),
        queryFn: async () => {
          try {
            const merged = await mergeGuestCart()
            if (merged) return merged
          } catch {
            // Si la fusión falla, el usuario igual entra con el carrito de su cuenta
          }
          return getCart()
        },
      })
    }

    setSession(newSession)
    setIsLoginOpen(false)
  }

  const logout = () => {
    clearSession()
    setSession(null)
    queryClient.clear() // NUEVO: borra los datos del usuario
  }

  const openLogin = () => setIsLoginOpen(true)
  const closeLogin = () => setIsLoginOpen(false)

  // Cierra la sesión automáticamente cuando el token expira
  useEffect(() => {
    if (!session) return

    const msLeft = new Date(session.expiracion).getTime() - Date.now()

    const timer = setTimeout(() => {
      clearSession()
      setSession(null)
      queryClient.clear()
    }, msLeft)

    return () => clearTimeout(timer)
  }, [session, queryClient])

  // Qué hacer cuando el backend responde 401 a una petición con token
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
      setSession(null)
      queryClient.clear()
      setIsLoginOpen(true)
    })

    return () => setUnauthorizedHandler(null)
  }, [queryClient])

  const value = {
    session,
    isAuthenticated: session !== null,
    login,
    logout,
    isLoginOpen,
    openLogin,
    closeLogin,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}