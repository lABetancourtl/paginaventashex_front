// in: entra y se ve · out: se retira · null: no se ve
export type AddedPhase = 'in' | 'out' | null

// Las transiciones del aviso van en línea (llevan retrasos), así que motion-reduce no las alcanza
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const motion = (transition: string) => (REDUCED_MOTION ? 'none' : transition)

// light: relleno claro sobre fondo claro (barra de la tarjeta en computador)
// dark: relleno del color del footer (el header más oscuro), sobre el botón del color del header (hoja del celular)
// header: relleno del color del header, sobre un botón del color del footer (detalle de producto)
export type AddedTone = 'light' | 'dark' | 'header'

const TONES: Record<AddedTone, { fill: string; text: string; check: string; label: string }> = {
  light: { fill: 'bg-info-soft', text: 'text-ink', check: 'bg-header text-white', label: 'text-ink-muted' },
  dark: { fill: 'bg-footer', text: 'text-white', check: 'bg-white text-footer', label: 'text-white/75' },
  header: { fill: 'bg-header', text: 'text-white', check: 'bg-white text-header', label: 'text-white/75' },
}

interface AddedOverlayProps {
  phase: AddedPhase
  label: string // Talla · color agregados
  title?: string
  titleClass?: string
  checkClass?: string
  tone?: AddedTone
}

// ─── Aviso de "Agregado": relleno que barre el botón, check que se dibuja y texto ──
// Va dentro de un contenedor relative con overflow-hidden (la barra de la tarjeta o el botón de la hoja)
function AddedOverlay({
  phase,
  label,
  title = 'Agregado',
  titleClass = 'text-xs font-semibold',
  checkClass = 'size-[22px]',
  tone = 'light',
}: AddedOverlayProps) {
  const colors = TONES[tone]
  const shown = phase === 'in'
  // Al entrar, cada parte llega un poco después de la anterior; al salir, todo a la vez
  const delay = (seconds: number) => (shown ? `${seconds}s` : '0s')
  const ease = 'cubic-bezier(.2,.8,.2,1)'
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${colors.fill}`}
        style={{
          scale: shown ? '1 1' : '0 1',
          transformOrigin: shown ? 'left' : 'right',
          transition: motion('scale .42s cubic-bezier(.65,0,.35,1)'),
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-2.5 ${colors.text}`}
      >
        <span
          className={`flex shrink-0 items-center justify-center rounded-full ${colors.check} ${checkClass}`}
          style={{
            scale: shown ? '1' : '0',
            transition: motion(`scale .36s cubic-bezier(.34,1.56,.64,1) ${delay(0.3)}`),
          }}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M2.5 6.2 5 8.6l4.5-5"
              strokeDasharray="12"
              strokeDashoffset={shown ? 0 : 12}
              style={{
                transition: motion(`stroke-dashoffset .3s ease ${delay(0.42)}`),
              }}
            />
          </svg>
        </span>
        <span
          className="flex min-w-0 items-baseline gap-2 whitespace-nowrap"
          style={{
            opacity: shown ? 1 : 0,
            translate: shown ? '0' : '0 6px',
            transition: motion(`opacity .25s ease ${delay(0.42)}, translate .3s ${ease} ${delay(0.42)}`),
          }}
        >
          <span className={titleClass}>{title}</span>
          {label && <span className={`truncate text-[11px] font-medium ${colors.label}`}>{label}</span>}
        </span>
      </div>
    </>
  )
}

export default AddedOverlay
