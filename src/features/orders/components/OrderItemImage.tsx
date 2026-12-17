import { ImageOff } from 'lucide-react'
import { cloudinaryUrl } from '../../../utils/cloudinary'

interface OrderItemImageProps {
  url: string | null
  className?: string
}

// Foto del producto comprado (misma proporción que en la bolsa)
function OrderItemImage({ url, className = 'w-14' }: OrderItemImageProps) {
  return (
    <span
      className={`flex aspect-[4/5] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-soft ${className}`}
    >
      {url ? (
        <img src={cloudinaryUrl(url, 200)} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <ImageOff size={18} strokeWidth={1.25} aria-hidden="true" className="text-ink-muted/50" />
      )}
    </span>
  )
}

export default OrderItemImage
