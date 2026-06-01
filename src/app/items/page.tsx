'use client'

import Link from 'next/link'
import { useEffect, useState, useMemo, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Area, Item } from '@/lib/types'
import { AppShell } from '@/components/AppShell'
import { useToast } from '@/components/ToastProvider'
import { SkeletonCard } from '@/components/Skeleton'
import { exportItemsToCSV } from '@/lib/export'
import { colorFor } from '@/lib/colors'

type SortKey = 'date' | 'price-high' | 'price-low' | 'priority' | 'name'

function ItemsPageInner() {
  const sp = useSearchParams()
  const initialStatus = sp.get('status') || 'all'
  const { toast } = useToast()

  const [items, setItems] = useState<Item[]>([])
  const [areas, setAreas] = useState<Area[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState(initialStatus)
  const [sort, setSort] = useState<SortKey>('date')
  const [search, setSearch] = useState('')
  const [areaFilter, setAreaFilter] = useState('all')
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => { fetchData() }, [])
  useEffect(() => { setFilter(initialStatus) }, [initialStatus])

  async function fetchData() {
    const [i, a] = await Promise.all([
      supabase.from('items').select('*').order('created_at'),
      supabase.from('areas').select('*'),
    ])
    setItems(i.data || []); setAreas(a.data || []); setLoading(false)
  }

  async function updateStatus(id: string, status: Item['status']) {
    await supabase.from('items').update({ status }).eq('id', id)
    fetchData()
  }

  async function deleteItem(id: string, name: string) {
    if (!confirm(`Delete "${name}"?`)) return
    const { error } = await supabase.from('items').delete().eq('id', id)
    if (error) return toast(error.message, 'error')
    toast(`Deleted "${name}"`)
    fetchData()
  }

  async function bulkUpdateStatus(status: Item['status']) {
    if (selected.size === 0) return
    await supabase.from('items').update({ status }).in('id', Array.from(selected))
    toast(`${selected.size} items updated`)
    setSelected(new Set()); fetchData()
  }

  async function deleteItem(id: string, name: string) {
    if (!confirm(`Delete "${name}"?`)) return
    const { error } = await supabase.from('items').delete().eq('id', id)
    if (error) return toast(error.message, 'error')
    toast(`Deleted "${name}"`)
    fetchData()
  }

  async function bulkDelete() {
    if (selected.size === 0) return
    if (!confirm(`Delete ${selected.size} items?`)) return
    await supabase.from('items').delete().in('id', Array.from(selected))
    toast(`${selected.size} items deleted`)
    setSelected(new Set()); fetchData()
  }

  function toggleSelect(id: string) {
    setSelected(s => { const ns = new Set(s); ns.has(id) ? ns.delete(id) : ns.add(id); return ns })
  }

  const filtered = useMemo(() => {
    let arr = items
    if (filter !== 'all') arr = arr.filter(i => i.status === filter)
    if (areaFilter !== 'all') arr = arr.filter(i => i.area_id === areaFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      arr = arr.filter(i => i.name.toLowerCase().includes(q) || (i.notes || '').toLowerCase().includes(q))
    }
    const sorted = [...arr]
    switch (sort) {
      case 'price-high': sorted.sort((x, y) => y.quantity * y.unit_price - x.quantity * x.unit_price); break
      case 'price-low': sorted.sort((x, y) => x.quantity * x.unit_price - y.quantity * y.unit_price); break
      case 'priority': sorted.sort((x, y) => (x.priority === 'must-have' ? 0 : 1) - (y.priority === 'must-have' ? 0 : 1)); break
      case 'name': sorted.sort((x, y) => x.name.localeCompare(y.name)); break
      default: sorted.sort((x, y) => x.created_at.localeCompare(y.created_at))
    }
    return sorted
  }, [items, filter, areaFilter, search, sort])

  const getArea = (id: string) => areas.find(a => a.id === id)
  const totalCost = filtered.reduce((s, i) => s + i.quantity * i.unit_price, 0)

  const tabs = [
    { key: 'all', label: 'All', count: items.length },
    { key: 'to-buy', label: '🟠 To Buy', count: items.filter(i => i.status === 'to-buy').length },
    { key: 'ordered', label: '🟡 Ordered', count: items.filter(i => i.status === 'ordered').length },
    { key: 'delivered', label: '🟢 Delivered', count: items.filter(i => i.status === 'delivered').length },
    { key: 'set-up', label: '🔵 Set Up', count: items.filter(i => i.status === 'set-up').length },
  ]

  const statusColors: Record<string, string> = {
    'to-buy': 'border-orange-500/30 bg-orange-500/5',
    'ordered': 'border-amber-500/30 bg-amber-500/5',
    'delivered': 'border-emerald-500/30 bg-emerald-500/5',
    'set-up': 'border-sky-500/30 bg-sky-500/5',
  }

  return (
    <AppShell>
      <div className="flex justify-between items-end mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">All Items</h1>
          <p className="text-muted text-sm mt-1">{filtered.length} items · ₹{totalCost.toLocaleString()}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">⌕</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
              className="surface focus-ring rounded-xl pl-9 pr-3 py-2 text-sm w-48" />
          </div>
          <select value={areaFilter} onChange={e => setAreaFilter(e.target.value)} className="surface focus-ring rounded-xl px-3 py-2 text-sm">
            <option value="all">All Areas</option>
            {areas.map(a => <option key={a.id} value={a.id}>{a.icon} {a.name}</option>)}
          </select>
          <select value={sort} onChange={e => setSort(e.target.value as SortKey)} className="surface focus-ring rounded-xl px-3 py-2 text-sm">
            <option value="date">Date</option>
            <option value="price-high">Price ↓</option>
            <option value="price-low">Price ↑</option>
            <option value="priority">Priority</option>
            <option value="name">Name</option>
          </select>
          <button onClick={() => exportItemsToCSV(filtered, areas)}
            className="surface rounded-xl px-3 py-2 text-sm hover:scale-105 transition">⬇ CSV</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setFilter(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${filter === t.key ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md' : 'surface hover:scale-105'}`}>
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {/* Bulk bar */}
      {selected.size > 0 && (
        <div className="surface rounded-2xl p-3 mb-4 flex items-center gap-3 flex-wrap slide-in-right border-l-4 border-l-indigo-500">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <div className="flex gap-2 flex-wrap ml-auto">
            {(['to-buy', 'ordered', 'delivered', 'set-up'] as Item['status'][]).map(s => (
              <button key={s} onClick={() => bulkUpdateStatus(s)}
                className="text-xs surface rounded-lg px-3 py-1.5 hover:scale-105 transition capitalize">
                → {s.replace('-', ' ')}
              </button>
            ))}
            <button onClick={bulkDelete} className="text-xs rounded-lg px-3 py-1.5 bg-red-500/10 text-red-500 hover:bg-red-500/20 transition">🗑 Delete</button>
            <button onClick={() => setSelected(new Set())} className="text-xs text-muted px-3 py-1.5">Clear</button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(item => {
            const area = getArea(item.area_id)
            const c = area ? colorFor(area.id) : null
            const isSelected = selected.has(item.id)
            return (
              <div key={item.id} className={`rounded-2xl border-2 p-4 ${statusColors[item.status]} hover:shadow-md transition ${isSelected ? 'ring-2 ring-indigo-400' : ''}`}>
                <div className="flex items-start justify-between mb-2 gap-2">
                  <Link href={`/areas/${item.area_id}`} className={`text-xs surface border rounded-full px-2.5 py-0.5 hover:scale-105 transition ${c?.text}`}>
                    {area?.icon} {area?.name}
                  </Link>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(item.id)} className="accent-indigo-500" />
                    <button onClick={() => deleteItem(item.id, item.name)} title="Delete item"
                      className="w-6 h-6 rounded-full flex items-center justify-center text-red-500 hover:bg-red-500/15 transition text-sm leading-none">✕</button>
                  </div>
                </div>
                {item.image_url && <img src={item.image_url} alt={item.name} className="w-full h-32 object-cover rounded-lg mb-2" />}
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <h4 className="font-semibold">{item.name}</h4>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${item.priority === 'must-have' ? 'bg-red-500/10 text-red-500 border-red-500/30' : 'bg-slate-500/10 text-slate-500 border-slate-500/30'}`}>
                    {item.priority === 'must-have' ? 'Must' : 'Nice'}
                  </span>
                </div>
                <p className="text-sm font-bold mb-1">₹{(item.quantity * item.unit_price).toLocaleString()}
                  <span className="font-normal text-muted text-xs ml-1">({item.quantity} × ₹{item.unit_price.toLocaleString()})</span>
                </p>
                {item.notes && <p className="text-xs text-muted mb-2 truncate">📝 {item.notes}</p>}
                {item.shopping_link && <a href={item.shopping_link} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-500 hover:underline mb-2 inline-block">🔗 View Product</a>}
                <select value={item.status} onChange={e => updateStatus(item.id, e.target.value as Item['status'])}
                  className="text-xs surface rounded-lg px-2 py-1 font-medium mt-2 w-full">
                  <option value="to-buy">🟠 To Buy</option>
                  <option value="ordered">🟡 Ordered</option>
                  <option value="delivered">🟢 Delivered</option>
                  <option value="set-up">🔵 Set Up</option>
                </select>
              </div>
            )
          })}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-16 text-muted">
          <p className="text-5xl mb-3">📦</p>
          <p>No items match these filters</p>
        </div>
      )}
    </AppShell>
  )
}

export default function ItemsPage() {
  return <Suspense fallback={<AppShell><div className="text-muted">Loading...</div></AppShell>}><ItemsPageInner /></Suspense>
}
