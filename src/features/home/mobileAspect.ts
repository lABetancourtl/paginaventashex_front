// Formatos de la versión para celular de un banner. El backend recorta la imagen al formato
// elegido y lo deja escrito en la URL (ar_4:5 o ar_9:16): de ahí lo lee la tienda
export type MobileAspect = '4:5' | '9:16'

const RATIOS: Record<MobileAspect, number> = { '4:5': 4 / 5, '9:16': 9 / 16 }

// Las imágenes subidas antes de admitir 9:16 no traen otro formato: son 4:5
export function mobileAspectOf(url: string): MobileAspect {
  return url.includes('ar_9:16') ? '9:16' : '4:5'
}

// Mide la imagen y elige el formato más cercano (lo que sobre lo recorta Cloudinary)
export async function detectMobileAspect(file: File): Promise<MobileAspect> {
  try {
    const bitmap = await createImageBitmap(file)
    const ratio = bitmap.width / bitmap.height
    bitmap.close()
    return Math.abs(ratio - RATIOS['9:16']) < Math.abs(ratio - RATIOS['4:5']) ? '9:16' : '4:5'
  } catch {
    return '4:5' // No se pudo leer: el formato de siempre
  }
}
