import { useRef } from 'react'
import type { RefObject, TouchEvent } from 'react'

// Cuánto hay que tirar (en px del dedo) más allá de la última foto para volver a la primera
const LOOP_PULL_PX = 70
// Resistencia: la foto se mueve solo una parte de lo que se mueve el dedo, hasta un tope
const RESISTANCE = 0.4
const MAX_SHIFT_PX = 56

const OUT_MS = 180
const IN_MS = 300
const CROSSFADE_MS = 300

interface Pull {
  startX: number
  startY: number
  atEnd: boolean // Empezó en la última foto
  dx: number // Lo que se ha tirado hacia la izquierda (negativo)
}

// Carrusel de fotos con scroll nativo, en bucle.
// Celular: en la última foto, seguir deslizando estira la foto como un elástico; al soltar pasado
// el umbral, vuelve a la primera con un fundido y la barra de progreso regresa al inicio.
// Computador: next/prev para las flechas; desde la última, "siguiente" vuelve a la primera igual.
// crossfadeTo cambia de foto con un fundido (para la foto de hover al pasar el mouse)
export function useCarouselLoop(thumbRef: RefObject<HTMLElement | null>) {
  const trackRef = useRef<HTMLDivElement>(null)
  // Imagen superpuesta para el fundido: copia la foto actual y se desvanece sobre la nueva
  const fadeRef = useRef<HTMLImageElement>(null)
  // La última foto pedida con fundido: si llega otra petición mientras carga, gana la nueva
  const fadeTargetRef = useRef<number | null>(null)
  const pullRef = useRef<Pull | null>(null)

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Vuelve a la primera foto: la actual sale hacia la izquierda desvaneciéndose, la primera entra
  // desde la derecha y la barra de progreso regresa animada. fromShift: dónde está la foto ahora
  const goToFirst = (fromShift = 0) => {
    const track = trackRef.current
    if (!track) return
    const thumb = thumbRef.current

    if (reduceMotion()) {
      track.style.transform = ''
      track.scrollLeft = 0
      return
    }

    // 1) Sale la foto actual
    track.style.transition = `transform ${OUT_MS}ms ease-in, opacity ${OUT_MS}ms ease-in`
    track.style.transform = `translateX(${fromShift - 24}px)`
    track.style.opacity = '0'

    window.setTimeout(() => {
      // 2) Salto a la primera sin animación; la barra de progreso regresa animada
      if (thumb) thumb.style.transition = `transform ${IN_MS + 100}ms cubic-bezier(0.2, 0.8, 0.2, 1)`
      track.style.transition = 'none'
      track.scrollLeft = 0
      track.style.transform = 'translateX(32px)'
      void track.offsetWidth // Aplica la posición inicial antes de animar la entrada

      // 3) Entra la primera desde la derecha
      track.style.transition = `transform ${IN_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity ${IN_MS}ms ease-out`
      track.style.transform = ''
      track.style.opacity = ''

      window.setTimeout(() => {
        if (thumb) thumb.style.transition = ''
      }, IN_MS + 150)
    }, OUT_MS)
  }

  // ─── Fundido a una foto (computador: la de hover al pasar el mouse, la principal al salir) ──
  const crossfadeTo = (index: number) => {
    const track = trackRef.current
    if (!track) return
    const left = index * track.clientWidth
    fadeTargetRef.current = index
    if (Math.abs(track.scrollLeft - left) < 2) return

    const currentIndex = Math.round(track.scrollLeft / track.clientWidth)
    const current = track.children[currentIndex]?.querySelector('img')
    const target = track.children[index]?.querySelector('img')

    const run = () => {
      if (fadeTargetRef.current !== index) return // Ya se pidió otra foto (ej: el mouse salió)
      const fade = fadeRef.current
      if (!fade || !current?.currentSrc || reduceMotion()) {
        track.scrollTo({ left })
        return
      }
      // La copia de la foto actual tapa el cambio y luego se desvanece
      fade.src = current.currentSrc
      fade.style.transition = 'none'
      fade.style.opacity = '1'
      track.scrollTo({ left })
      void fade.offsetWidth
      fade.style.transition = `opacity ${CROSSFADE_MS}ms ease`
      fade.style.opacity = '0'
    }

    // Si la foto nueva aún no ha descargado, se espera para no mostrar un recuadro vacío
    if (target && !target.complete) target.addEventListener('load', run, { once: true })
    else run()
  }

  // ─── Flechas (computador): también en bucle ─────────────────
  const edges = (track: HTMLDivElement) => {
    const max = track.scrollWidth - track.clientWidth
    return { atStart: track.scrollLeft <= 2, atEnd: track.scrollLeft >= max - 2, max }
  }

  const next = () => {
    const track = trackRef.current
    if (!track) return
    if (edges(track).atEnd) goToFirst()
    else track.scrollBy({ left: track.clientWidth, behavior: reduceMotion() ? 'auto' : 'smooth' })
  }

  // En la primera, la flecha de atrás lleva a la última
  const prev = () => {
    const track = trackRef.current
    if (!track) return
    const { atStart, max } = edges(track)
    const behavior = reduceMotion() ? 'auto' : 'smooth'
    if (atStart) track.scrollTo({ left: max, behavior })
    else track.scrollBy({ left: -track.clientWidth, behavior })
  }

  // ─── Gesto táctil ───────────────────────────────────────────
  const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const track = trackRef.current
    if (!track) return
    const max = track.scrollWidth - track.clientWidth
    pullRef.current = {
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      atEnd: max > 0 && track.scrollLeft >= max - 2,
      dx: 0,
    }
  }

  const onTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const pull = pullRef.current
    const track = trackRef.current
    if (!pull?.atEnd || !track) return

    const dx = e.touches[0].clientX - pull.startX
    const dy = e.touches[0].clientY - pull.startY
    // Solo hacia la izquierda y más horizontal que vertical (si no, es scroll de la página)
    if (dx >= 0 || Math.abs(dy) > Math.abs(dx)) {
      if (pull.dx !== 0) {
        pull.dx = 0
        track.style.transform = ''
      }
      return
    }

    pull.dx = dx
    const shift = Math.min(-dx * RESISTANCE, MAX_SHIFT_PX)
    track.style.transition = 'none'
    track.style.transform = `translateX(${-shift}px)`
  }

  const onTouchEnd = () => {
    const pull = pullRef.current
    pullRef.current = null
    const track = trackRef.current
    if (!pull?.atEnd || !track || pull.dx === 0) return

    // No alcanzó: la foto vuelve a su sitio
    if (-pull.dx < LOOP_PULL_PX) {
      track.style.transition = `transform ${IN_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)`
      track.style.transform = ''
      return
    }

    goToFirst(-MAX_SHIFT_PX)
  }

  return {
    trackRef,
    fadeRef,
    crossfadeTo,
    next,
    prev,
    handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: onTouchEnd },
  }
}
