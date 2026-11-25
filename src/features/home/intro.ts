// Animación de entrada de la página de inicio (solo computador).
// Su foto se guarda en una sección reservada: un estante de productos con este título (la base
// de datos no deja títulos en los banners) que, en vez de productos, lleva una sola imagen en
// sus medios. El backend solo le permite una imagen. La tienda no la muestra como bloque.
export const HOME_INTRO_TITLE = '__intro__'

export function isHomeIntroSection(section: { type: string; title: string | null }): boolean {
  return section.type === 'Products' && section.title === HOME_INTRO_TITLE
}
