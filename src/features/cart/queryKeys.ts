export const cartKeys = {
  all: ['cart'] as const,
  // Cada dueño tiene su propia entrada: al entrar o salir de la sesión cambia la clave
  // y el carrito se pide de nuevo (el del invitado o el de la cuenta)
  detail: (owner: string) => ['cart', owner] as const,
}

// Dueño del carrito para la clave de caché: el email de la sesión o "guest"
export function cartOwner(email: string | null | undefined): string {
  return email ?? 'guest'
}
