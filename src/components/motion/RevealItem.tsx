import { m } from 'motion/react'
import type { HTMLMotionProps } from 'motion/react'

// Desfase máximo entre tarjetas de una misma fila (4 columnas en computador)
const COLUMNS = 4
const STAGGER_S = 0.05

// Acepta los mismos atributos que un <li> (ej: data-* para anclas)
interface RevealItemProps extends Omit<HTMLMotionProps<'li'>, 'initial' | 'whileInView' | 'viewport' | 'transition'> {
  index: number // Posición en la grilla: solo se usa para escalonar dentro de la fila
}

// Elemento de lista que aparece con un fundido corto la PRIMERA vez que entra en pantalla.
// - once: al volver a pasar por él con el scroll ya no se anima de nuevo
// - El escalonado es por columna, no por posición: la tarjeta 20 no espera a las 19 anteriores
// - Con "reducir movimiento" solo queda el fundido (ver MotionProvider)
function RevealItem({ index, ...props }: RevealItemProps) {
  return (
    <m.li
      {...props}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, delay: (index % COLUMNS) * STAGGER_S }}
    />
  )
}

export default RevealItem
