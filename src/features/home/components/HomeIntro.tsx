import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { cloudinaryUrl } from '../../../utils/cloudinary'

// Solo en computador (mouse) y si el sistema no pidió reducir animaciones
const DESKTOP_QUERY = '(min-width: 768px) and (hover: hover) and (pointer: fine)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

// Duración total: lo bastante corta para no aburrir, sin que se pierdan las letras y el pez
const DURATION_MS = 3400
// Todos los efectos terminan al 90 % de la línea de tiempo original: se recorta ahí, para que
// la animación acabe justo cuando deja de cambiar (sin un tramo muerto al final)
const TIMELINE_END = 0.9
const WORD = 'TISORO'

// El logo del header cambia de la ballena al nombre al volver arriba (ver .brand-logo en
// index.css): ese regreso termina a los ~1,1 s. La vuelta a la foto espera a que acabe
const LOGO_THRESHOLD_PX = 30 // El mismo umbral de BrandLogo
const LOGO_SETTLE_MS = 1150
// La animación sale una vez por pestaña: ya vista, volver al inicio abre la página normal.
// sessionStorage dura mientras la pestaña esté abierta (también al recargar)
const INTRO_SEEN_KEY = 'tisoro:intro-seen'

function wasIntroSeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) === '1'
  } catch {
    return false // Sin acceso (ej: modo privado): sale siempre, como antes
  }
}

function markIntroSeen() {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, '1')
  } catch {
    // Sin acceso: no se recuerda
  }
}

// Pausa entre eventos de rueda que separa un gesto de scroll del siguiente
const GESTURE_GAP_MS = 200

// Colores de la animación
const INK: Rgb = [34, 60, 63] // Letras oscuras sobre el fondo claro
const WHITE: Rgb = [255, 255, 255]
const FISH_COLOR = '#7a9696'
const PHOTO_PLACEHOLDER = '#7a9696' // Mientras carga la foto

type Rgb = [number, number, number]

// ─── Utilidades de la curva ─────────────────────────────────
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
// Arranca rápido y frena suave: la respuesta al primer scroll se ve de inmediato
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], t))) as Rgb
const rgb = (c: Rgb) => `rgb(${c.join(',')})`

// ─── Media queries ──────────────────────────────────────────
function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

// ¿Dónde está el logo del header? Ahí terminan las letras
interface LogoTarget {
  x: number
  y: number
  fontSize: number
}

function measureLogo(): LogoTarget {
  const word = document.querySelector<HTMLElement>('[data-site-header] .brand-logo-word')
  if (!word) return { x: window.innerWidth / 2, y: 28, fontSize: 16 }
  const rect = word.getBoundingClientRect()
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    fontSize: parseFloat(getComputedStyle(word).fontSize) || 16,
  }
}

// Recorrido del pez entre las letras: avanza de izquierda a derecha ondulando
function fishPath(t: number): [number, number] {
  const smooth = t * t * (3 - 2 * t)
  const u = lerp(t, smooth, 0.35)
  return [lerp(-14, 114, u), Math.sin(u * Math.PI * 2.5 + 0.4) * 0.22 + Math.sin(u * Math.PI * 7) * 0.025]
}

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]') !== null

interface HomeIntroProps {
  imageUrl: string
}

// Animación de entrada: la foto ocupa toda la pantalla; con un scroll, la foto se desvanece,
// las letras de TISORO ondulan, pasa un pez entre ellas y suben hasta quedar como el logo del
// header. Al terminar se ve la página de inicio normal. Arriba del todo, un scroll hacia
// arriba la devuelve a la foto.
function HomeIntro({ imageUrl }: HomeIntroProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const reduceMotion = useMediaQuery(REDUCED_MOTION_QUERY)
  if (!isDesktop || reduceMotion) return null
  return <HomeIntroPlayer imageUrl={imageUrl} />
}

function HomeIntroPlayer({ imageUrl }: HomeIntroProps) {
  // p: avance de la animación (0 = foto, 1 = página normal)
  // Empieza terminada si la página ya bajó o si la animación ya se vio en esta pestaña
  const [p, setP] = useState(() => (window.scrollY > 4 || wasIntroSeen() ? 1 : 0))
  const [dir, setDir] = useState<1 | -1>(1)
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight })
  const [logo, setLogo] = useState<LogoTarget>(measureLogo)
  const [photoLoaded, setPhotoLoaded] = useState(false)

  const pRef = useRef(p)
  const animRef = useRef<number | null>(null)
  const lockUntilRef = useRef(0)
  const logoSettleAtRef = useRef(0) // Hasta cuándo dura el regreso del logo del header
  const gestureStartRef = useRef(0) // Cuándo empezó el gesto de scroll actual (rueda o trackpad)

  const visible = p < 1

  // Primera medida del logo con el header ya montado
  useLayoutEffect(() => {
    setLogo(measureLogo())
  }, [])

  // ─── Reproducir hacia adelante o hacia atrás ──────────────
  useEffect(() => {
    const setProgress = (value: number) => {
      pRef.current = value
      setP(value)
      // Terminada (o saltada moviendo la página): ya cuenta como vista
      if (value >= 1) markIntroSeen()
    }

    const play = (direction: 1 | -1) => {
      if (animRef.current !== null) return
      const from = pRef.current
      const to = direction > 0 ? 1 : 0
      if (from === to) return

      setLogo(measureLogo())
      setDir(direction)
      const duration = DURATION_MS // Igual en ambos sentidos
      const start = performance.now()

      const step = (now: number) => {
        const t = clamp01((now - start) / duration)
        // Avance lineal en ambos sentidos (cada tramo trae su propia curva): responde en el
        // primer cuadro y la vuelta es la misma animación al revés, con el mismo ritmo
        setProgress(from + (to - from) * t)
        if (t < 1) {
          animRef.current = requestAnimationFrame(step)
        } else {
          animRef.current = null
          // Al terminar hacia adelante el scroll queda libre al instante. Al volver a la foto se
          // ignora medio segundo, para que la inercia del trackpad no la relance
          lockUntilRef.current = direction < 0 ? performance.now() + 500 : 0
        }
      }
      animRef.current = requestAnimationFrame(step)
    }

    // Clic izquierdo: con la foto quieta arriba del todo, inicia la animación (como un scroll).
    // Durante la animación no hace nada: la animación sigue hasta el final
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || animRef.current !== null) return
      // Los clics en enlaces y botones (ej: el header) hacen lo suyo, no inician la animación
      const target = e.target instanceof Element ? e.target : null
      if (target?.closest('a, button, input, select, textarea, label, [role="button"]')) return
      if (window.scrollY < 4 && pRef.current < 1) play(1)
    }

    // Intención de bajar (1) o subir (-1): solo cuenta arriba del todo
    // gestureStart: cuándo empezó el gesto que produce este evento
    const intent = (direction: 1 | -1, e: Event, gestureStart: number) => {
      if (animRef.current !== null) {
        if (e.cancelable) e.preventDefault()
        return
      }
      if (window.scrollY >= 4) return
      if (performance.now() < lockUntilRef.current) {
        if (e.cancelable) e.preventDefault()
        return
      }
      if (direction > 0 && pRef.current < 1) {
        if (e.cancelable) e.preventDefault()
        play(1)
      } else if (direction < 0 && pRef.current > 0) {
        if (e.cancelable) e.preventDefault()
        // Solo cuenta un gesto que empezó después de que el logo del header volvió al nombre:
        // el scroll que siguió de antes (o su inercia) se ignora, no queda en espera
        if (gestureStart >= logoSettleAtRef.current) play(-1)
      }
    }

    // Eventos de rueda seguidos (sin una pausa de GESTURE_GAP_MS) son el mismo gesto
    let lastWheelAt = 0
    const onWheel = (e: WheelEvent) => {
      const now = performance.now()
      if (now - lastWheelAt > GESTURE_GAP_MS) gestureStartRef.current = now
      lastWheelAt = now
      if (Math.abs(e.deltaY) > 2) intent(e.deltaY > 0 ? 1 : -1, e, gestureStartRef.current)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isEditable(e.target)) return
      const down = ['ArrowDown', 'PageDown', ' '].includes(e.key)
      const up = ['ArrowUp', 'PageUp'].includes(e.key)
      if (!down && !up) return
      // Cada pulsación es un gesto nuevo; mantener la tecla sigue siendo el mismo
      if (!e.repeat) gestureStartRef.current = performance.now()
      intent(down ? 1 : -1, e, gestureStartRef.current)
    }
    // La barra de scroll sigue visible (sin overflow: hidden, que dejaría su espacio en blanco).
    // Si la página se mueve igual (ej: arrastrando la barra o al restaurar el scroll al volver):
    // durante la animación se devuelve arriba; con la foto quieta, se salta la animación
    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      // Cruzó el umbral del logo hacia arriba: empieza el regreso de la ballena al nombre
      if (lastY > LOGO_THRESHOLD_PX && y <= LOGO_THRESHOLD_PX) {
        logoSettleAtRef.current = performance.now() + LOGO_SETTLE_MS
      }
      lastY = y
      if (y <= 4 || pRef.current >= 1) return
      if (animRef.current !== null) window.scrollTo(0, 0)
      else setProgress(1)
    }
    const onResize = () => {
      setSize({ w: window.innerWidth, h: window.innerHeight })
      setLogo(measureLogo())
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    window.addEventListener('click', onClick)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('click', onClick)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      if (animRef.current !== null) cancelAnimationFrame(animRef.current)
      animRef.current = null
    }
  }, [])

  // ─── Valores de cada cuadro ───────────────────────────────
  const { w, h } = size
  const t = p * TIMELINE_END // Posición en la línea de tiempo de los efectos
  const seg = (a: number, b: number) => clamp01((t - a) / (b - a))

  // Los primeros efectos empiezan en p = 0: el primer scroll se nota al instante
  const out = easeOutCubic(seg(0, 0.38)) // Las letras suben al centro
  const fly = easeInOutCubic(seg(0.6, 0.88)) // Las letras vuelan al logo
  const wobble = easeOutCubic(seg(0, 0.3)) * (1 - easeInOutCubic(seg(0.56, 0.76)))
  const navIn = easeInOutCubic(seg(0.78, 0.9)) // Vuelve el fondo del header

  const fontSize = Math.min(w * 0.2, h * 0.32)
  const markX = lerp(w / 2, logo.x, fly)
  const markY = lerp(lerp(h * 0.74, h * 0.46, out), logo.y, fly)
  const markScale = lerp(1, logo.fontSize / fontSize, fly)

  const letterColor = rgb(mixRgb(mixRgb(WHITE, INK, easeInOutCubic(seg(0.04, 0.24))), WHITE, navIn))
  const letterShadow = seg(0.04, 0.24) < 0.5 ? '0 4px 40px rgba(14,32,34,.25)' : 'none'

  const fishT = seg(0.06, 0.6)
  const [fishX, fishY] = fishPath(fishT)
  const [fishX2, fishY2] = fishPath(Math.min(1, fishT + 0.01))
  const fishAngle = (Math.atan2(fishY2 - fishY, (fishX2 - fishX) * 0.038 + 1e-6) * 180) / Math.PI
  const fishOpacity = fishT > 0 && fishT < 1 ? Math.min(1, Math.min(fishT, 1 - fishT) * 10) : 0
  const fishTail = 0.72 + 0.28 * Math.sin(fishT * Math.PI * 26)

  const photoOpacity = 1 - easeInOutCubic(seg(0.02, 0.42))
  const photoScale = lerp(1.04, 1.14, easeOutCubic(seg(0, 0.45)))
  const photoBlur = 14 * easeOutCubic(seg(0, 0.4))
  const hintOpacity = 1 - seg(0, 0.05)
  // La capa clara se desvanece al final y deja ver la página de inicio
  const sheetOpacity = 1 - navIn

  // Header de la tienda: transparente sobre la foto; el texto pasa a oscuro y vuelve a blanco
  const navColor = rgb(mixRgb(mixRgb(WHITE, INK, easeInOutCubic(seg(0.25, 0.45))), WHITE, navIn))

  // ─── Estado en <html>: header transparente y logo oculto ───
  useLayoutEffect(() => {
    const html = document.documentElement
    if (!visible) return
    html.setAttribute('data-home-intro', '')
    return () => {
      html.removeAttribute('data-home-intro')
      html.style.removeProperty('--home-intro-nav')
      html.style.removeProperty('--home-intro-nav-color')
    }
  }, [visible])

  useLayoutEffect(() => {
    if (!visible) return
    const html = document.documentElement
    html.style.setProperty('--home-intro-nav', String(navIn))
    html.style.setProperty('--home-intro-nav-color', navColor)
  }, [visible, navIn, navColor])

  if (!visible) return null

  return (
    <>
      {/* Foto y fondo claro: debajo del header */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-20 overflow-hidden bg-canvas"
        style={{ opacity: sheetOpacity, pointerEvents: sheetOpacity > 0.5 ? 'auto' : 'none' }}
      >
        <div className="absolute inset-0" style={{ opacity: photoOpacity, background: PHOTO_PLACEHOLDER }}>
          <img
            src={cloudinaryUrl(imageUrl, 2400)}
            alt=""
            fetchPriority="high"
            decoding="async"
            onLoad={() => setPhotoLoaded(true)}
            className="absolute inset-0 size-full object-cover transition-opacity duration-500"
            style={{
              opacity: photoLoaded ? 1 : 0,
              objectPosition: '42% 40%',
              transformOrigin: '45% 45%',
              transform: `scale(${photoScale})`,
              filter: photoBlur > 0.05 ? `blur(${photoBlur}px)` : undefined,
            }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,32,34,.28)_0%,rgba(14,32,34,0)_22%,rgba(14,32,34,0)_55%,rgba(14,32,34,.38)_100%)]" />
        </div>

        {/* Abajo al centro, con flechas que bajan y suben levemente */}
        <div
          className="absolute bottom-[30px] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-xs font-medium tracking-[.14em] text-white"
          style={{ opacity: hintOpacity }}
        >
          {/* El padding compensa el espacio que el tracking deja tras la última letra */}
          <span className="pl-[.14em]">DESLIZA</span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-[18px] animate-scroll-hint"
          >
            <path d="M6 7l6 6 6-6" />
            <path d="M6 13l6 6 6-6" opacity={0.5} />
          </svg>
        </div>
      </div>

      {/* Letras y pez: encima del header, para terminar justo sobre el logo */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        <div
          className="absolute left-0 top-0 flex whitespace-nowrap leading-none"
          style={{
            gap: `${lerp(0.01, 0.05, fly)}em`,
            fontSize,
            fontWeight: Math.round(lerp(700, 800, fly)),
            color: letterColor,
            textShadow: letterShadow,
            transformOrigin: '50% 50%',
            transform: `translate(${markX}px, ${markY}px) translate(-50%, -50%) scale(${markScale})`,
            willChange: 'transform',
          }}
        >
          {WORD.split('').map((ch, i) => (
            <span
              key={i}
              className="relative z-[1] inline-block"
              style={{
                transform: `translate(${Math.sin(t * 4 + i * 1.3) * 0.05 * wobble}em, ${
                  Math.sin(t * 7 + i * 0.8) * 0.16 * wobble
                }em) rotate(${Math.cos(t * 7 + i * 0.8) * 4 * wobble}deg)`,
              }}
            >
              {ch}
            </span>
          ))}

          {/* Pez: nada entre las letras, siempre por detrás de ellas */}
          <div
            className="absolute top-1/2 h-[.22em] w-[.42em]"
            style={{
              left: `${fishX}%`,
              zIndex: 0,
              opacity: fishOpacity,
              transform: `translate(-50%, -50%) translateY(${fishY}em) scaleX(${dir}) rotate(${
                dir * Math.max(-28, Math.min(28, fishAngle))
              }deg) scale(.9)`,
              // Un poco difuminado y más oscuro: se lee como si estuviera al fondo
              filter: 'blur(.4px) brightness(.92)',
            }}
          >
            <div
              className="absolute right-0 top-0 h-full w-[78%]"
              style={{ borderRadius: '50% 60% 60% 50% / 50%', background: FISH_COLOR }}
            />
            <div
              className="absolute left-0 top-[15%] h-[70%] w-[30%]"
              style={{
                background: FISH_COLOR,
                clipPath: 'polygon(0 0, 100% 50%, 0 100%)',
                transformOrigin: '100% 50%',
                transform: `scaleY(${fishTail})`,
              }}
            />
            <div className="absolute right-[16%] top-[34%] aspect-square w-[7%] rounded-full bg-white" />
          </div>
        </div>
      </div>
    </>
  )
}

export default HomeIntro
