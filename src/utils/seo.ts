// Largo aproximado que muestran los buscadores en el resultado
const MAX_DESCRIPTION = 160

// Quita saltos de línea y espacios dobles, y recorta en una palabra completa
export function toMetaDescription(text: string, max = MAX_DESCRIPTION): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean

  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut}…`
}
