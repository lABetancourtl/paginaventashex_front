import { apiGet, apiPut } from "../../../api/client";
import type { ShippingSettings, UpdateShippingSettingsRequest } from "../types";

export function getShippingSettings(): Promise<ShippingSettings> {
  return apiGet<ShippingSettings>("/shipping/settings");
}

export function updateShippingSettings(request: UpdateShippingSettingsRequest): Promise<ShippingSettings> {
  return apiPut<ShippingSettings>("/admin/shipping/settings", request);
}
