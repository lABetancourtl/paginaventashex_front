interface AdminUploadProgressProps {
  percent: number // 0 a 100
  label?: string // Para lectores de pantalla
  className?: string
}

// Barra de progreso de una subida. Al llegar al 100 % el archivo ya salió del navegador, pero el
// servidor aún lo procesa (Cloudinary): la barra late hasta que termina
function AdminUploadProgress({ percent, label = 'Progreso de la subida', className = '' }: AdminUploadProgressProps) {
  const value = Math.min(100, Math.max(0, Math.round(percent)))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={`h-1 overflow-hidden rounded-full bg-admin-active ${className}`}
    >
      <div
        className={`h-full rounded-full bg-admin-accent transition-[width] duration-200 ${value === 100 ? 'animate-pulse' : ''}`}
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

export default AdminUploadProgress
