import type { AdminCategoryNode } from '../../features/catalog/types'
import { summarizeCategories, toggleCategorySelection } from '../categoryFilter'
import AdminMultiSelect from './inventory/AdminMultiSelect'

interface CategoryMultiSelectProps {
  tree: AdminCategoryNode[]
  value: number[]
  onChange: (ids: number[]) => void
}

// Filtro de categorías con casillas: la principal marca y desmarca sus subcategorías
function CategoryMultiSelect({ tree, value, onChange }: CategoryMultiSelectProps) {
  const options = tree.flatMap((root) => [
    { value: root.id, label: root.name, level: 0 as const },
    ...root.children.map((child) => ({ value: child.id, label: child.name, level: 1 as const })),
  ])
  const names = summarizeCategories(tree, value)

  return (
    <AdminMultiSelect
      label="Categorías"
      options={options}
      value={value}
      onChange={(next) => onChange(next.length === 0 ? [] : toggleCategorySelection(tree, value, next))}
      displayLabel={names.length === 1 ? names[0] : undefined}
      displayCount={names.length}
      emptyText="No hay categorías"
    />
  )
}

export default CategoryMultiSelect
