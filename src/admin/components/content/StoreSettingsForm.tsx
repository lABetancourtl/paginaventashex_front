import { useState } from "react";
import type { FormEvent } from "react";
import AdminCard from "../AdminCard";
import AdminField from "../AdminField";
import { adminInputClass, adminPrimaryButtonClass } from "../../adminStyles";
import { useAdminToast } from "../../toast/toastContext";
import { useUpdateStoreSettings } from "../../../features/content/hooks/useContent";
import type { StoreSettings, UpdateStoreSettingsRequest } from "../../../features/content/types";

type TextField = keyof UpdateStoreSettingsRequest;

const CONTACT_FIELDS: { key: TextField; label: string; placeholder: string; hint?: string; type?: string }[] = [
  { key: "companyName", label: "Razón social", placeholder: "Tisoro S.A.S." },
  { key: "nit", label: "NIT", placeholder: "900.123.456-7" },
  {
    key: "whatsappNumber",
    label: "WhatsApp",
    placeholder: "573001234567",
    hint: "Solo números, con el indicativo del país (57 para Colombia).",
    type: "tel",
  },
  { key: "email", label: "Email de contacto", placeholder: "contacto@tisoro.com", type: "email" },
  { key: "address", label: "Dirección o ciudad", placeholder: "Armenia, Quindío, Colombia" },
];

const SOCIAL_FIELDS: { key: TextField; label: string }[] = [
  { key: "instagramUrl", label: "Instagram" },
  { key: "facebookUrl", label: "Facebook" },
  { key: "tikTokUrl", label: "TikTok" },
  { key: "youTubeUrl", label: "YouTube" },
  { key: "spotifyUrl", label: "Spotify" },
];

function toForm(settings: StoreSettings) {
  const { updatedAtUtc: _ignored, ...rest } = settings;
  return {
    text: Object.fromEntries(Object.entries(rest).map(([key, value]) => [key, value ?? ""])) as Record<
      TextField,
      string
    >,
  };
}

// Datos de contacto y redes del footer.
// El formulario se monta con los datos ya cargados (ver AdminContentPage)
function StoreSettingsForm({ settings }: { settings: StoreSettings }) {
  const toast = useAdminToast();
  const save = useUpdateStoreSettings();
  const [form, setForm] = useState(() => toForm(settings));

  const setText = (key: TextField, value: string) =>
    setForm((prev) => ({ ...prev, text: { ...prev.text, [key]: value } }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const request = Object.fromEntries(
      Object.entries(form.text).map(([key, value]) => [key, value.trim() || null]),
    ) as UpdateStoreSettingsRequest;
    save.mutate(request, {
      onSuccess: (saved) => {
        setForm(toForm(saved));
        toast({ tone: "success", message: "Configuración guardada. La tienda ya muestra los cambios." });
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4 xl:grid-cols-2">
      <AdminCard title="Contacto" description="Aparece en el footer de la tienda. Un campo vacío no se muestra.">
        <div className="space-y-4">
          {CONTACT_FIELDS.map(({ key, label, placeholder, hint, type = "text" }) => (
            <AdminField key={key} id={`settings-${key}`} label={label} hint={hint}>
              <input
                id={`settings-${key}`}
                type={type}
                value={form.text[key]}
                placeholder={placeholder}
                onChange={(e) =>
                  setText(key, key === "whatsappNumber" ? e.target.value.replace(/\D/g, "") : e.target.value)
                }
                className={adminInputClass}
              />
            </AdminField>
          ))}
        </div>
      </AdminCard>

      <AdminCard title="Redes sociales" description="Enlaces completos (https://...). Las vacías no se muestran.">
        <div className="space-y-4">
          {SOCIAL_FIELDS.map(({ key, label }) => (
            <AdminField key={key} id={`settings-${key}`} label={label}>
              <input
                id={`settings-${key}`}
                type="url"
                value={form.text[key]}
                placeholder="https://"
                onChange={(e) => setText(key, e.target.value)}
                className={adminInputClass}
              />
            </AdminField>
          ))}
        </div>
      </AdminCard>

      <div className="flex items-center justify-end gap-3 xl:col-span-2">
        {save.error && (
          <p role="alert" className="text-sm font-medium text-admin-danger">
            {save.error.message}
          </p>
        )}
        <button type="submit" disabled={save.isPending} className={adminPrimaryButtonClass}>
          {save.isPending ? "Guardando..." : "Guardar configuración"}
        </button>
      </div>
    </form>
  );
}

export default StoreSettingsForm;
