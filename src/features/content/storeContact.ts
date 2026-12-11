import type { IconType } from 'react-icons'
import { FaFacebook, FaInstagram, FaSpotify, FaTiktok, FaWhatsapp, FaYoutube } from 'react-icons/fa6'
import type { StoreSettings } from './types'

export interface SocialLink {
  label: string
  href: string
  icon: IconType
}

// Enlace de WhatsApp a partir del número con indicativo (573001234567)
export const whatsappHref = (number: string) => `https://wa.me/${number}`

// "573001234567" → "300 123 4567" (sin el indicativo de Colombia, agrupado para leerlo fácil)
export function formatWhatsapp(number: string): string {
  const local = number.startsWith('57') && number.length === 12 ? number.slice(2) : number
  return local.length === 10 ? `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}` : local
}

// Redes del footer: solo las que tienen enlace en la configuración
export function buildSocialLinks(settings: StoreSettings): SocialLink[] {
  const candidates: [string, string | null, IconType][] = [
    ['WhatsApp', settings.whatsappNumber ? whatsappHref(settings.whatsappNumber) : null, FaWhatsapp],
    ['Facebook', settings.facebookUrl, FaFacebook],
    ['Instagram', settings.instagramUrl, FaInstagram],
    ['Spotify', settings.spotifyUrl, FaSpotify],
    ['TikTok', settings.tikTokUrl, FaTiktok],
    ['YouTube', settings.youTubeUrl, FaYoutube],
  ]
  return candidates
    .filter((candidate): candidate is [string, string, IconType] => candidate[1] !== null)
    .map(([label, href, icon]) => ({ label, href, icon }))
}
