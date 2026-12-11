import { useState } from "react";
import type { FormEvent } from "react";
import { Truck } from "lucide-react";
import AdminCard from "../AdminCard";
import AdminField, { AdminInputGroup } from "../AdminField";
import AdminSwitch from "../AdminSwitch";
import { adminInputClass, adminPrimaryButtonClass } from "../../adminStyles";
import { useAdminToast } from "../../toast/toastContext";
import { useUpdateShippingSettings } from "../../../features/shipping/hooks/useShipping";
import type { ShippingSettings } from "../../../features/shipping/types";
import { formatCOP } from "../../../utils/formatters";

// "150000" ⇄ "150.000" mientras se escribe el monto
const formatAmount = (value: string) => (value ? Number(value).toLocaleString("es-CO") : "");
const onlyDigits = (value: string) => value.replace(/\D/g, "").slice(0, 10);

function toForm(settings: ShippingSettings) {
  const threshold = settings.freeShippingThreshold;
  return { enabled: threshold !== null, amount: threshold !== null ? String(Math.round(threshold)) : "" };
}

// Muestra cómo ve el cliente la barra en la bolsa, con una compra de ejemplo al 60 %
function BagPreview({ threshold }: { threshold: number }) {
  const sample = Math.round((threshold * 0.6) / 100) * 100;
  return (
    <div className="rounded-xl border border-admin-line bg-admin-hover/60 p-4">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-admin-muted">
        Así se ve en la bolsa (compra de {formatCOP(sample)})
      </p>
      <p className="flex items-center gap-2 text-sm text-admin-text">
        <Truck size={16} aria-hidden="true" className="shrink-0 text-admin-muted" />
        <span>
          Te faltan <strong>{formatCOP(threshold - sample)}</strong> para el envío gratis
        </span>
      </p>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-admin-line">
        <div className="h-full w-3/5 rounded-full bg-admin-accent" />
      </div>
    </div>
  );
}

// Envío gratis: activar o no y desde qué monto. El formulario se monta con los datos ya cargados
function FreeShippingForm({ settings }: { settings: ShippingSettings }) {
  const toast = useAdminToast();
  const save = useUpdateShippingSettings();
  const [form, setForm] = useState(() => toForm(settings));

  const amount = Number(form.amount);
  const error =
    form.enabled && (!form.amount || amount <= 0) ? "Escribe el monto desde el que el envío es gratis." : undefined;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (error) return;
    save.mutate(
      { freeShippingThreshold: form.enabled ? amount : null },
      {
        onSuccess: (saved) => {
          setForm(toForm(saved));
          toast({
            tone: "success",
            message: saved.freeShippingThreshold
              ? `Envío gratis desde ${formatCOP(saved.freeShippingThreshold)}. La bolsa ya lo muestra.`
              : "Envío gratis desactivado. La bolsa ya no muestra la barra.",
          });
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <AdminCard
        title="Envío gratis"
        description="La bolsa de compras muestra cuánto le falta al cliente para llegar a este monto."
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
          <div className="space-y-4">
            <label className="flex items-center gap-3 text-sm text-admin-text">
              <AdminSwitch
                checked={form.enabled}
                label="Ofrecer envío gratis"
                onChange={() => setForm((prev) => ({ ...prev, enabled: !prev.enabled }))}
              />
              Ofrecer envío gratis
            </label>
            {form.enabled && (
              <div className="max-w-72">
                <AdminField id="free-shipping" label="Desde una compra de" required error={error}>
                  <AdminInputGroup prefix="$" suffix="COP">
                    <input
                      id="free-shipping"
                      inputMode="numeric"
                      value={formatAmount(form.amount)}
                      onChange={(e) => setForm((prev) => ({ ...prev, amount: onlyDigits(e.target.value) }))}
                      aria-invalid={error ? true : undefined}
                      className={`${adminInputClass} pl-7 pr-14 tabular-nums`}
                    />
                  </AdminInputGroup>
                </AdminField>
              </div>
            )}
          </div>
          {form.enabled && amount > 0 ? (
            <BagPreview threshold={amount} />
          ) : (
            <p className="rounded-xl border border-dashed border-admin-line p-4 text-sm text-admin-muted">
              Sin envío gratis, la bolsa no muestra la barra.
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-3 border-t border-admin-line pt-4">
          {save.error && (
            <p role="alert" className="text-sm font-medium text-admin-danger">
              {save.error.message}
            </p>
          )}
          <button type="submit" disabled={save.isPending} className={adminPrimaryButtonClass}>
            {save.isPending ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </AdminCard>
    </form>
  );
}

export default FreeShippingForm;
