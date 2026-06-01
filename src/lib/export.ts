import { Area, Item } from './types'

export function exportItemsToCSV(items: Item[], areas: Area[], filename = 'bnb-items.csv') {
  const areaMap = new Map(areas.map(a => [a.id, a.name]))
  const headers = ['Area', 'Item', 'Quantity', 'Unit Price', 'Total', 'Priority', 'Status', 'Shopping Link', 'Notes']
  const rows = items.map(i => [
    areaMap.get(i.area_id) || '',
    i.name,
    String(i.quantity),
    String(i.unit_price),
    String(i.quantity * i.unit_price),
    i.priority,
    i.status,
    i.shopping_link || '',
    i.notes || '',
  ])

  const csv = [headers, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
