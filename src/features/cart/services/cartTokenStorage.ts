// Token del carrito de invitado (un GUID que genera el backend).
// Solo se usa sin sesión: con sesión el carrito se identifica por el JWT
const STORAGE_KEY = 'cartToken'

export function loadCartToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function saveCartToken(token: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, token)
  } catch {
    // Sin almacenamiento el carrito dura lo que dure la pestaña
  }
}

export function clearCartToken(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nada que borrar
  }
}
