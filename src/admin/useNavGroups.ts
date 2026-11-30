import { useState } from 'react'
import { useLocation } from 'react-router'

// Grupos del menú con subitems (ej: Inventario): se abren y cierran al presionarlos.
// Mientras el admin no los toque, quedan abiertos solo si está dentro de esa sección
export function useNavGroups() {
  const { pathname } = useLocation()
  const [manual, setManual] = useState<Record<string, boolean>>({})

  const inSection = (to: string) => pathname === to || pathname.startsWith(`${to}/`)
  const isOpen = (to: string) => manual[to] ?? inSection(to)
  const toggle = (to: string) => setManual((prev) => ({ ...prev, [to]: !isOpen(to) }))

  return { isOpen, toggle, inSection }
}
