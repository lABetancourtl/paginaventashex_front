import Counter from './reactbits/Counter'

// Números que cambian rodando sus dígitos (React Bits · Counter), con los ajustes de la tienda:
// - Por defecto sin animación al aparecer: solo se mueve cuando el valor cambia, así no distrae.
//   Con intro, los dígitos dan una vuelta UNA vez al entrar en pantalla (indicadores del admin)
// - Hereda el tamaño, peso y color del texto que lo rodea
// - Sin desenfoque de movimiento (más liviano); corto y con poco rebote
// - Con "reducir movimiento", Counter cambia el número sin rodar
// Los lectores de pantalla leen el valor completo, no los dígitos sueltos

const COP_FORMAT: Intl.NumberFormatOptions = { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }

interface RollingNumberProps {
  value: number
  currency?: boolean // Formato de pesos: 32300 → "$ 32.300"
  intro?: boolean
  className?: string
}

function RollingNumber({ value, currency = false, intro = false, className }: RollingNumberProps) {
  return (
    <Counter
      value={value}
      locale="es-CO"
      format={currency ? COP_FORMAT : undefined}
      intro={intro}
      fontSize="1em"
      motionBlur={false}
      duration={0.5}
      bounce={0.1}
      fade={0.15}
      className={className}
    />
  )
}

export default RollingNumber
