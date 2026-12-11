import { useCallback, useRef, useState } from 'react'
import type { UIEvent } from 'react'

// Carrusel horizontal con scroll nativo y scroll-snap, donde cada elemento ocupa todo el ancho.
// Expone qué elemento está visible y cómo ir a uno (para miniaturas o indicadores)
export function useSnapCarousel<T extends HTMLElement = HTMLUListElement>() {
  const trackRef = useRef<T>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  // Destino de un salto con goTo: mientras el carrusel viaja hacia él, el índice activo
  // ya es el destino y no pasa por los elementos intermedios
  const targetRef = useRef<number | null>(null)

  const indexFromScroll = (track: T) =>
    track.clientWidth === 0 ? 0 : Math.round(track.scrollLeft / track.clientWidth)

  // Qué elemento está visible según el desplazamiento horizontal
  const onScroll = useCallback((e: UIEvent<T>) => {
    const track = e.currentTarget
    const target = targetRef.current
    if (target !== null) {
      // Llegó al destino: se vuelve a seguir el scroll normalmente
      if (Math.abs(track.scrollLeft - target * track.clientWidth) < 2) targetRef.current = null
      return
    }
    setActiveIndex(indexFromScroll(track))
  }, [])

  // Respaldo: si el viaje se interrumpe (el usuario desliza a mitad de camino), al terminar
  // el scroll el índice se toma de la posición real
  const onScrollEnd = useCallback((e: UIEvent<T>) => {
    targetRef.current = null
    setActiveIndex(indexFromScroll(e.currentTarget))
  }, [])

  // El usuario toma el control con el dedo: se cancela el salto en curso
  const onTouchStart = useCallback(() => {
    targetRef.current = null
  }, [])

  // Desplaza el carrusel hasta un elemento
  const goTo = useCallback((index: number) => {
    const track = trackRef.current
    if (!track) return

    targetRef.current = index
    setActiveIndex(index)

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollTo({
      left: index * track.clientWidth,
      behavior: reduceMotion ? 'auto' : 'smooth',
    })
  }, [])

  return { trackRef, activeIndex, goTo, handlers: { onScroll, onScrollEnd, onTouchStart } }
}
