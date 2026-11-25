// Barra horizontal proporcional al máximo de la lista
function ViewsBar({ value, max, tone = 'accent' }: { value: number; max: number; tone?: 'accent' | 'danger' }) {
  const width = max > 0 ? Math.max((value / max) * 100, 2) : 0
  return (
    <div className="h-2 w-full rounded-full bg-admin-bg" aria-hidden="true">
      <div
        className={`h-2 rounded-full ${tone === 'danger' ? 'bg-admin-danger' : 'bg-admin-accent'}`}
        style={{ width: `${width}%` }}
      />
    </div>
  )
}

export default ViewsBar
