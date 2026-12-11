import AdminPageHeader from "../components/AdminPageHeader";
import FreeShippingForm from "../components/shipping/FreeShippingForm";
import { adminPanelClass } from "../adminStyles";
import { useShippingSettings } from "../../features/shipping/hooks/useShipping";
import { SITE_NAME } from "../../config/site";

// Pedidos → Envíos: reglas de envío de la tienda (hoy, el envío gratis)
function AdminShippingPage() {
  const settings = useShippingSettings();

  return (
    <>
      <title>{`Envíos | Admin ${SITE_NAME}`}</title>
      <AdminPageHeader title="Envíos" description="Reglas de envío que ven los clientes al comprar." />

      {settings.isPending ? (
        <div aria-busy="true" aria-label="Cargando" className={`${adminPanelClass} h-56 animate-pulse`} />
      ) : settings.error ? (
        <p className={`${adminPanelClass} p-6 text-sm text-admin-danger`}>{settings.error.message}</p>
      ) : (
        <FreeShippingForm key={settings.data.updatedAtUtc} settings={settings.data} />
      )}
    </>
  );
}

export default AdminShippingPage;
