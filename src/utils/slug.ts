// "Trabaja con Nosotros!" → "trabaja-con-nosotros": minúsculas, sin tildes ni símbolos, con guiones.
// Coincide con lo que valida el backend: ^[a-z0-9]+(-[a-z0-9]+)*$
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // Quita tildes (á → a, ñ → n)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
}
