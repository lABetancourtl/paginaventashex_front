import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getShippingSettings, updateShippingSettings } from "../services/shippingService";
import { shippingKeys } from "../queryKeys";

// Cambia muy poco: se pide una vez y se reutiliza mientras se navega
const SHIPPING_STALE_MS = 10 * 60 * 1000;

export function useShippingSettings() {
  return useQuery({ queryKey: shippingKeys.settings, queryFn: getShippingSettings, staleTime: SHIPPING_STALE_MS });
}

// Monto para envío gratis: null si la tienda no lo ofrece (o mientras carga)
export function useFreeShippingThreshold(): number | null {
  return useShippingSettings().data?.freeShippingThreshold ?? null;
}

export function useUpdateShippingSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateShippingSettings,
    onSuccess: (saved) => queryClient.setQueryData(shippingKeys.settings, saved),
  });
}
