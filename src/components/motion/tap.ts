// Respuesta al presionar un botón principal: se hunde un poco y vuelve con un resorte corto.
// Se usa con whileTap en <m.button>. Con "reducir movimiento", motion no aplica la escala
export const TAP_PRESS = { scale: 0.97 }
export const TAP_TRANSITION = { type: 'spring', stiffness: 600, damping: 30 } as const
