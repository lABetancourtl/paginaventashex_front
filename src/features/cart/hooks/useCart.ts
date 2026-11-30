import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/hooks/useAuth'
import { cartKeys, cartOwner } from '../queryKeys'
import { addCartItem, clearCart, getCart, removeCartItem, updateCartItem } from '../services/cartService'
import type { Cart } from '../types'

// Clave del carrito de quien está navegando (cuenta o invitado)
function useCartKey() {
  const { session } = useAuth()
  return cartKeys.detail(cartOwner(session?.email))
}

// El carrito vive en el backend: con sesión se identifica por el JWT y sin sesión
// por el token de invitado. Un invitado sin token recibe un carrito vacío
export function useCart() {
  const queryKey = useCartKey()
  return useQuery({ queryKey, queryFn: getCart })
}

// Unidades en total (para el contador del ícono)
export function useCartCount(): number {
  const { data } = useCart()
  return data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0
}

// Las escrituras no devuelven el carrito: siempre se vuelve a pedir.
// Tras un error también: si el token de invitado expiró, getCart lo olvida
function useRefetchCart() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: cartKeys.all })
}

export function useAddToCart() {
  const refetch = useRefetchCart()
  return useMutation({
    mutationFn: ({ variantId, quantity }: { variantId: number; quantity: number }) => addCartItem(variantId, quantity),
    onSuccess: refetch,
  })
}

// Cambio optimista: se ve al instante y vuelve atrás si el backend responde con error.
// Solo cambia la cantidad; subtotal y total llegan del backend al recargar
export function useUpdateCartItem() {
  const queryClient = useQueryClient()
  const queryKey = useCartKey()
  return useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) => updateCartItem(itemId, quantity),
    onMutate: async ({ itemId, quantity }) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<Cart>(queryKey)
      if (previous) {
        queryClient.setQueryData<Cart>(queryKey, {
          ...previous,
          items: previous.items.map((item) => (item.id === itemId ? { ...item, quantity } : item)),
        })
      }
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: cartKeys.all }),
  })
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient()
  const queryKey = useCartKey()
  return useMutation({
    mutationFn: (itemId: number) => removeCartItem(itemId),
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<Cart>(queryKey)
      if (previous) {
        queryClient.setQueryData<Cart>(queryKey, {
          ...previous,
          items: previous.items.filter((item) => item.id !== itemId),
        })
      }
      return { previous }
    },
    onError: (_error, _itemId, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: cartKeys.all }),
  })
}

export function useClearCart() {
  const refetch = useRefetchCart()
  return useMutation({
    mutationFn: clearCart,
    onSuccess: refetch,
  })
}
