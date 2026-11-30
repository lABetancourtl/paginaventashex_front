import { ApiRequestError, apiDelete, apiGet, apiPost, apiPut } from '../../../api/client'
import { loadSession } from '../../auth/services/authStorage'
import type { Cart } from '../types'
import { clearCartToken, loadCartToken, saveCartToken } from './cartTokenStorage'

// El header X-Cart-Token lo agrega el interceptor de api/client cuando no hay sesión
export async function getCart(): Promise<Cart> {
  const cart = await apiGet<Cart>('/cart')
  // Invitado con token que el backend ya no reconoce (expiró o tiene mal formato):
  // responde un carrito vacío sin id. Se olvida el token; el próximo POST trae uno nuevo
  if (cart.id === 0 && !loadSession() && loadCartToken()) clearCartToken()
  return cart
}

// Si la variante ya está en el carrito, el backend SUMA la cantidad.
// A un invitado sin carrito válido le crea uno y devuelve su token nuevo
export async function addCartItem(variantId: number, quantity: number): Promise<void> {
  const data = await apiPost<{ guestToken: string | null } | null>('/cart/items', { variantId, quantity })
  if (data?.guestToken) saveCartToken(data.guestToken)
}

// Reemplaza la cantidad (1 a 100). Para quitar el item se usa removeCartItem
export async function updateCartItem(itemId: number, quantity: number): Promise<void> {
  await apiPut<boolean>(`/cart/items/${itemId}`, { quantity })
}

export async function removeCartItem(itemId: number): Promise<void> {
  await apiDelete<boolean>(`/cart/items/${itemId}`)
}

export async function clearCart(): Promise<void> {
  try {
    await apiDelete<boolean>('/cart')
  } catch (error) {
    // "No tienes un carrito activo" o invitado sin token: ya está vacío, es lo mismo que vaciarlo
    if (error instanceof ApiRequestError && error.status === 400) return
    throw error
  }
}

// Pasa el carrito del invitado a la cuenta recién autenticada.
// Devuelve el carrito ya fusionado, o null si no había nada que fusionar.
// El token se borra siempre, salga bien o mal
export async function mergeGuestCart(): Promise<Cart | null> {
  const token = loadCartToken()
  if (!token) return null
  try {
    return await apiPost<Cart>('/cart/merge', undefined, { headers: { 'X-Cart-Token': token } })
  } finally {
    clearCartToken()
  }
}
