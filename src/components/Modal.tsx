import { useEffect, useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { X } from 'lucide-react'

type ModalSize = 'default' | 'small' | 'fullscreen' | 'drawer'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  ariaLabel: string
  size?: ModalSize
  showCloseButton?: boolean
  topBar?: ReactNode // Barra superior, solo en celular
  className?: string // Clases extra del diálogo
  children: ReactNode
}

const dialogSizeClasses: Record<ModalSize, string> = {
  // Celular: pantalla completa · Computador: tarjeta grande centrada
  default: [
    'm-0 h-full max-h-none w-full max-w-none bg-surface max-md:bg-canvas',
    'md:m-auto md:h-fit md:min-h-[26rem] md:max-w-3xl md:border md:border-white/60',
    'md:supports-[backdrop-filter]:glass-light',
  ].join(' '),
  // Siempre una tarjeta pequeña centrada
  small: [
    'm-auto h-fit w-[calc(100%-2rem)] max-w-md border border-white/60 bg-surface',
    'supports-[backdrop-filter]:glass-light',
  ].join(' '),
  // Siempre pantalla completa
  fullscreen: 'm-0 h-full max-h-none w-full max-w-none bg-canvas',
  // Panel lateral desde la izquierda: deja a la derecha una franja con la página a la vista.
  // Entra y sale deslizándose (transition-discrete anima también la apertura y el cierre del <dialog>)
  drawer: [
    'm-0 mr-auto h-full max-h-none w-[min(85%,22rem)] max-w-none rounded-r-2xl bg-canvas shadow-[8px_0_30px_rgb(0_0_0/0.12)]',
    '-translate-x-full open:translate-x-0 starting:open:-translate-x-full',
    'transition-[translate,overlay,display] transition-discrete duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
    'motion-reduce:transition-none',
  ].join(' '),
}

// Fondo detrás del diálogo: difuminado en los centrados; en el panel lateral solo se oscurece
// un poco, para que la página se siga viendo en la franja de la derecha
const backdropClasses: Record<ModalSize, string> = {
  default: 'backdrop:bg-surface/40 backdrop:backdrop-blur-md',
  small: 'backdrop:bg-surface/40 backdrop:backdrop-blur-md',
  fullscreen: 'backdrop:bg-surface/40 backdrop:backdrop-blur-md',
  drawer: 'backdrop:bg-[rgb(20_20_18/0.42)]',
}

// Estructura interna: barra fija arriba y contenido con scroll debajo
const layoutClasses: Record<ModalSize, string> = {
  default: 'flex h-full flex-col md:block md:h-auto',
  small: '',
  fullscreen: 'flex h-full flex-col',
  drawer: 'flex h-full flex-col',
}

const contentSizeClasses: Record<ModalSize, string> = {
  default: 'relative flex-1 overflow-y-auto px-6 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-3 md:px-10 md:pb-10',
  small: 'relative px-6 pb-6 pt-3',
  fullscreen: 'relative flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]',
  drawer: 'relative flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]',
}

function Modal({
  isOpen,
  onClose,
  ariaLabel,
  size = 'default',
  showCloseButton = true,
  topBar,
  className = '',
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) {
      dialog.showModal()
    }
    if (!isOpen && dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  const handleClick = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target !== e.currentTarget) return

    const rect = e.currentTarget.getBoundingClientRect()
    const isInside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom

    if (!isInside) {
      onClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={handleClick}
      aria-label={ariaLabel}
      className={[
        'p-0 text-ink',
        backdropClasses[size],
        dialogSizeClasses[size],
        className,
      ].join(' ')}
    >
      <div className={layoutClasses[size]}>
        {/* Barra superior: solo en celular, fija mientras el contenido se desplaza */}
        {isOpen && topBar && <div className="shrink-0 md:hidden">{topBar}</div>}

        <div className={contentSizeClasses[size]}>
          {showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              // Si hay barra superior, en celular la ✕ ya está en ella
              className={`absolute right-3 top-3 p-2 text-ink-muted hover:text-ink ${
                topBar ? 'hidden md:block' : ''
              }`}
            >
              <X size={22} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}

          {isOpen && children}
        </div>
      </div>
    </dialog>
  )
}

export default Modal