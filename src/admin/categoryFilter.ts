import type { AdminCategoryNode } from '../features/catalog/types'

// "1,4,7" de la URL → [1, 4, 7]
export function parseCategoryIds(value: string | null): number[] {
  return (value ?? '').split(',').map(Number).filter((id) => Number.isInteger(id) && id > 0)
}

// Aplica el clic de una casilla con cascada:
// - marcar o desmarcar una principal marca o desmarca todas sus subcategorías
// - con todas las subcategorías marcadas, la principal se marca sola; si falta una, se desmarca
export function toggleCategorySelection(tree: AdminCategoryNode[], prev: number[], next: number[]): number[] {
  const before = new Set(prev)
  const after = new Set(next)
  const toggled = [...after].find((id) => !before.has(id)) ?? [...before].find((id) => !after.has(id))
  if (toggled === undefined) return next

  const checked = after.has(toggled)
  const result = new Set(prev)

  const root = tree.find((node) => node.id === toggled)
  if (root) {
    for (const id of [root.id, ...root.children.map((child) => child.id)]) {
      if (checked) result.add(id)
      else result.delete(id)
    }
    return [...result]
  }

  const parent = tree.find((node) => node.children.some((child) => child.id === toggled))
  if (checked) result.add(toggled)
  else result.delete(toggled)
  if (parent) {
    const allChildren = parent.children.every((child) => result.has(child.id))
    if (allChildren) result.add(parent.id)
    else result.delete(parent.id)
  }
  return [...result]
}

// Ids a enviar a la API: una principal marcada siempre incluye a sus subcategorías
export function expandCategoryIds(tree: AdminCategoryNode[], ids: number[]): number[] {
  const result = new Set<number>()
  for (const id of ids) {
    result.add(id)
    tree.find((root) => root.id === id)?.children.forEach((child) => result.add(child.id))
  }
  return [...result]
}

// Nombres para el botón: una principal completa cuenta como una sola
export function summarizeCategories(tree: AdminCategoryNode[], ids: number[]): string[] {
  const selected = new Set(ids)
  const names: string[] = []
  for (const root of tree) {
    if (selected.has(root.id)) {
      names.push(root.name)
      continue
    }
    for (const child of root.children) {
      if (selected.has(child.id)) names.push(child.name)
    }
  }
  return names
}
