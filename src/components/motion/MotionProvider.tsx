import type { ReactNode } from 'react'
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react'

// Configuración global de las microinteracciones (Framer Motion / motion):
// - reducedMotion="user": si el sistema pide menos movimiento, motion quita los desplazamientos
//   y escalas y deja solo los cambios de opacidad
// - LazyMotion + domAnimation: carga solo las funciones que usamos (entradas, salidas, toques),
//   no las de arrastre ni layout. Con "strict", usar <motion.*> en vez de <m.*> da error,
//   para que nadie cargue el paquete completo sin querer
function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  )
}

export default MotionProvider
