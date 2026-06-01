'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Area, Item } from '@/lib/types'
import { AppShell } from '@/components/AppShell'
import { useToast } from '@/components/ToastProvider'
import { InlineEdit } from '@/components/InlineEdit'
import { Skeleton } from '@/components/Skeleton'
import { colorFor } from '@/lib/colors'
import { exportItemsToCSV } from '@/lib/export'
import { fetchPreviewImage } from '@/lib/preview'

type SortKey = 'date' | 'price-high' | 'price-low' | 'priority' | 'name'

const STATUSES: Item['status'][] = ['to-buy', 'ordered', 'delivered', 'set-up']
const STATUS_META: Record<Item['status'], { label: string; icon: string; bg: string; border: string; text: string }> = {
  'to-buy':     { label: 'To Buy',    icon: '🟠', bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-600 dark:text-orange-300' },
  'ordered':   { label: 'Ordered',   icon: '🟡', bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-600 dark:text-amber-300' },
  'delivered': { label: 'Delivered', icon: '🟢', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-600 dark:text-emerald-300' },
  'set-up':    { label: 'Set Up',    icon: '🔵', bg: 'bg-sky-500/10', border: 'border-sky-500/30', text: 'text-sky-600 dark:text-sky-300' },
}

export default function AreaDetailPage() {
  const params = useParams()
  const areaId = params.id as string
  const { toast } = useToast()

  const [area, setArea] = useState<Area | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [sort, setSort] = useState<SortKey>('date')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [dragOver, setDragOver] = useState<Item['status'] | null>(null)

  const [form, setForm] = useState<{ name: string; quantity: number; unit_price: number; shopping_link: string; image_url: string; notes: string; priority: 'must-have' | 'nice-to-have' }>({
    name: '', quantity: 1, unit_price: 0, shopping_link: '', image_url: '', notes: '', priority: 'must-have',
  })
  const [fetchingPreview, setFetchingPreview] = useState(false)

  async function autoFetchImage() {
    if (!form.shopping_link) return toast('Add a shopping link first', 'info')
    setFetchingPreview(true)
    const img = await fetchPreviewImage(form.shopping_link)
    setFetchingPreview(false)
    if (img) { setForm(f => ({ ...f, image_url: img })); toast('Image fetched ✓') }
    else toast('Could not fetch image', 'error')
  }

  useEffect(() => { fetchData() }, [areaId])

  async function fetchData() {
    const [a, i] = await Promise.all([
      supabase.from('areas').select('*').eq('id', areaId).single(),
      supabase.from('items').select('*').eq('area_id', areaId).order('created_at'),
    ])
    setArea(a.data); setItems(i.data || []); setLoading(false)
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    // Auto-fetch image if shopping link is provided but image_url is empty
    let finalForm = { ...form }
    if (form.shopping_link && !form.image_url) {
      const img = await fetchPreviewImage(form.shopping_link)
      if (img) finalForm.image_url = img
    }
    const { error } = await supabase.from('items').insert({ ...finalForm, area_id: areaId })
    if (error) return toast(error.message, 'error')
    toast(`Added "${form.name}"`)
    setForm({ name: '', quantity: 1, unit_price: 0, shopping_link: '', image_url: '', notes: '', priority: 'must-have' })
    setShowForm(false); fetchData()
  }

  async function updateField(id: string, field: keyof Item, value: string | number) {
    await supabase.from('items').update({ [field]: value }).eq('id', id)
    fetchData()
  }

  async function updateStatus(id: string, status: Item['status']) {
    await supabase.from('items').update({ status }).eq('id', id)
    fetchData()
  }

  async function deleteItem(id: string, name: string) {
    if (!confirm(`Delete "${name}"?`)) return
    await supabase.from('items').delete().eq('id', id)
    toast(`Deleted "${name}"`, 'info'); fetchData()
  }

  async function bulkUpdateStatus(status: Item['status']) {
    if (selected.size === 0) return
    await supabase.from('items').update({ status }).in('id', Array.from(selected))
    toast(`${selected.size} items marked as ${STATUS_META[status].label}`)
    setSelected(new Set()); fetchData()
  }

  async function bulkDelete() {
    if (selected.size === 0) return
    if (!confirm(`Delete ${selected.size} items?`)) return
    await supabase.from('items').delete().in('id', Array.from(selected))
    toast(`Deleted ${selected.size} items`, 'info')
    setSelected(new Set()); fetchData()
  }

  function toggleSelect(id: string) {
    setSelected(s => { const ns = new Set(s); ns.has(id) ? ns.delete(id) : ns.add(id); return ns })
  }

  function sortItems(arr: Item[]) {
    const a = [...arr]
    switch (sort) {
      case 'price-high': return a.sort((x, y) => y.quantity * y.unit_price - x.quantity * x.unit_price)
      case 'price-low': return a.sort((x, y) => x.quantity * x.unit_price - y.quantity * y.unit_price)
      case 'priority': return a.sort((x, y) => (x.priority === 'must-have' ? 0 : 1) - (y.priority === 'must-have' ? 0 : 1))
      case 'name': return a.sort((x, y) => x.name.localeCompare(y.name))
      default: return a.sort((x, y) => x.created_at.localeCompare(y.created_at))
    }
  }

  const totalCost = items.reduce((s, i) => s + i.quantity * i.unit_price, 0)
  const c = area ? colorFor(area.id) : null

  if (loading) return <AppShell><Skeleton className="h-16 w-64 mb-6" /><Skeleton className="h-40 w-full" /></AppShell>
  if (!area) return <AppShell><p className="text-center py-12 text-muted">Area not found</p></AppShell>

  return (
    <AppShell>
      <Link href="/areas" className="text-sm text-muted hover:text-indigo-500 transition mb-3 inline-block">← Back to Areas</Link>

      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl ${c?.bg} border-2 ${c?.border} flex items-center justify-center text-3xl`}>{area.icon}</div>
          <div>
            <h1 className="text-2xl font-bold">{area.name}</h1>
            <p className="text-sm text-muted">{items.length} items · ₹{totalCost.toLocaleString()} total</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <select value={sort} onChange={e => setSort(e.target.value as SortKey)}
            className="surface focus-ring rounded-xl px-3 py-2 text-sm">
            <option value="date">Sort: Date added</option>
            <option value="price-high">Price: High → Low</option>
            <option value="price-low">Price: Low → High</option>
            <option value="priority">Priority</option>
            <option value="name">Name (A-Z)</option>
          </select>
          <button onClick={() => exportItemsToCSV(items, [area], `${area.name}-items.csv`)}
            className="surface rounded-xl px-3 py-2 text-sm hover:scale-105 transition">⬇ CSV</button>
          <button onClick={() => setShowForm(!showForm)}
            className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-5 py-2 rounded-xl hover:shadow-lg transition font-medium text-sm">
            {showForm ? 'Cancel' : '+ Add Item'}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={addItem} className="surface rounded-2xl p-6 mb-6 fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" placeholder="Item name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
              className="surface focus-ring rounded-xl px-4 py-2.5 text-sm" />
            <input type="url" placeholder="Shopping link" value={form.shopping_link} onChange={e => setForm({ ...form, shopping_link: e.target.value })}
              className="surface focus-ring rounded-xl px-4 py-2.5 text-sm" />
            <input type="number" min={1} placeholder="Quantity" value={form.quantity || ''} onChange={e => setForm({ ...form, quantity: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="surface focus-ring rounded-xl px-4 py-2.5 text-sm" />
            <input type="number" min={0} placeholder="Unit price (₹)" value={form.unit_price || ''} onChange={e => setForm({ ...form, unit_price: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="surface focus-ring rounded-xl px-4 py-2.5 text-sm" />
            <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as 'must-have' | 'nice-to-have' })}
              className="surface focus-ring rounded-xl px-4 py-2.5 text-sm">
              <option value="must-have">🔴 Must Have</option>
              <option value="nice-to-have">⚪ Nice to Have</option>
            </select>
            <input type="url" placeholder="Image URL (optional)" value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })}
              className="surface focus-ring rounded-xl px-4 py-2.5 text-sm" />
            <input type="text" placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
              className="surface focus-ring rounded-xl px-4 py-2.5 text-sm md:col-span-2" />
          </div>
          {form.image_url && (
            <img src={form.image_url} alt="preview" className="mt-4 w-32 h-32 object-cover rounded-xl border"
              onError={() => { setForm(f => ({ ...f, image_url: '' })); toast('Image failed to load', 'error') }} />
          )}
          <div className="mt-4 flex gap-2 flex-wrap">
            <button type="submit" className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-6 py-2 rounded-xl text-sm font-medium hover:shadow-lg transition">
              Save Item
            </button>
            <button type="button" onClick={autoFetchImage} disabled={fetchingPreview}
              className="surface rounded-xl px-4 py-2 text-sm hover:scale-105 transition disabled:opacity-50">
              {fetchingPreview ? '⏳ Fetching...' : '🖼 Fetch image from link'}
            </button>
          </div>
        </form>
      )}

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="surface rounded-2xl p-3 mb-4 flex items-center gap-3 flex-wrap slide-in-right border-l-4 border-l-indigo-500">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <div className="flex gap-2 flex-wrap ml-auto">
            {STATUSES.map(s => (
              <button key={s} onClick={() => bulkUpdateStatus(s)}
                className="text-xs surface rounded-lg px-3 py-1.5 hover:scale-105 transition">
                Move to {STATUS_META[s].label}
              </button>
            ))}
            <button onClick={bulkDelete} className="text-xs bg-red-500/10 text-red-500 rounded-lg px-3 py-1.5 hover:bg-red-500/20 transition">Delete</button>
            <button onClick={() => setSelected(new Set())} className="text-xs text-muted px-3 py-1.5">Clear</button>
          </div>
        </div>
      )}

      {/* Kanban */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {STATUSES.map(status => {
          const meta = STATUS_META[status]
          const colItems = sortItems(items.filter(i => i.status === status))
          const colTotal = colItems.reduce((s, i) => s + i.quantity * i.unit_price, 0)
          return (
            <div key={status}
              onDragOver={e => { e.preventDefault(); setDragOver(status) }}
              onDragLeave={() => setDragOver(null)}
              onDrop={e => {
                e.preventDefault()
                const id = e.dataTransfer.getData('text/plain')
                if (id) updateStatus(id, status)
                setDragOver(null)
              }}
              className={`rounded-2xl border-2 ${meta.border} ${meta.bg} p-3 min-h-[200px] transition ${dragOver === status ? 'ring-2 ring-indigo-400' : ''}`}>
              <div className="flex items-center justify-between mb-3 px-1">
                <h3 className={`text-sm font-bold ${meta.text}`}>{meta.icon} {meta.label}</h3>
                <span className="text-xs text-muted">{colItems.length} · ₹{colTotal.toLocaleString()}</span>
              </div>
              <div className="space-y-2">
                {colItems.map(item => {
                  const isSelected = selected.has(item.id)
                  return (
                    <div key={item.id}
                      draggable
                      onDragStart={e => { e.dataTransfer.setData('text/plain', item.id) }}
                      className={`surface rounded-xl p-3 cursor-grab active:cursor-grabbing hover:shadow-md transition ${isSelected ? 'ring-2 ring-indigo-400' : ''}`}>
                      <div className="flex items-start gap-2 mb-2">
                        <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(item.id)}
                          className="mt-1 accent-indigo-500" onClick={e => e.stopPropagation()} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-1 flex-wrap">
                            <InlineEdit value={item.name} onSave={v => updateField(item.id, 'name', v)} className="font-semibold text-sm" />
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full border shrink-0 ${item.priority === 'must-have' ? 'bg-red-500/10 text-red-500 border-red-500/30' : 'bg-slate-500/10 text-slate-500 border-slate-500/30'}`}>
                              {item.priority === 'must-have' ? 'Must' : 'Nice'}
                            </span>
                          </div>
                          {item.image_url && (
                            <img src={item.image_url} alt={item.name} className="w-full h-24 object-cover rounded-lg mt-2" />
                          )}
                          <div className="text-xs text-muted mt-1 flex items-center gap-1">
                            <InlineEdit value={item.quantity} onSave={v => updateField(item.id, 'quantity', Number(v) || 1)} type="number" className="font-medium" />
                            <span>×</span>
                            <InlineEdit value={item.unit_price} onSave={v => updateField(item.id, 'unit_price', Number(v) || 0)} type="number" prefix="₹" className="font-medium" />
                          </div>
                          <p className="text-sm font-bold mt-1">₹{(item.quantity * item.unit_price).toLocaleString()}</p>
                          {item.notes && <p className="text-xs text-muted mt-1 truncate">📝 {item.notes}</p>}
                          {item.shopping_link && (
                            <a href={item.shopping_link} target="_blank" rel="noopener noreferrer"
                              className="text-xs text-indigo-500 hover:underline mt-1 inline-block">🔗 View</a>
                          )}
                        </div>
                        <button onClick={() => deleteItem(item.id, item.name)}
                          className="text-xs text-muted hover:text-red-500 transition">×</button>
                      </div>
                    </div>
                  )
                })}
                {colItems.length === 0 && (
                  <p className="text-xs text-muted text-center py-4">Drag items here</p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {items.length === 0 && (
        <div className="text-center py-12 text-muted">
          <p className="text-5xl mb-3">📦</p>
          <p>No items yet. Click &quot;+ Add Item&quot; to start!</p>
        </div>
      )}
    </AppShell>
  )
}
