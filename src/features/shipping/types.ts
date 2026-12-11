// GET /api/shipping/settings: reglas de envío de la tienda
export interface ShippingSettings {
  freeShippingThreshold: number | null; // null = sin envío gratis
  updatedAtUtc: string;
}

export type UpdateShippingSettingsRequest = Omit<ShippingSettings, "updatedAtUtc">;
