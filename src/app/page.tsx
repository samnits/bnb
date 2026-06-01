'use client'

import Link from 'next/link'
import { useEffect, useState, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { Area, Item, Budget } from '@/lib/types'
import { AppShell } from '@/components/AppShell'
import { ProgressRing } from '@/components/ProgressRing'
import { SkeletonCard } from '@/components/Skeleton'
import { colorFor } from '@/lib/colors'
import { useToast } from '@/components/ToastProvider'
import { fetchPreviewImage } from '@/lib/preview'

export default function Dashboard() {
  const { toast } = useToast()
  const [areas, setAreas] = useState<Area[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [budget, setBudget] = useState<Budget | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [fetchingPreview, setFetchingPreview] = useState(false)
  const [form, setForm] = useState<{ area_id: string; name: string; quantity: number; unit_price: number; shopping_link: string; image_url: string; notes: string; priority: 'must-have' | 'nice-to-have' }>({
    area_id: '', name: '', quantity: 1, unit_price: 0, shopping_link: '', image_url: '', notes: '', priority: 'must-have',
  })

  async function fetchData() {
    const [areasRes, itemsRes, budgetRes] = await Promise.all([
      supabase.from('areas').select('*'),
      supabase.from('items').select('*'),
      supabase.from('budget').select('*').limit(1).single(),
    ])
    setAreas(areasRes.data || [])
    setItems(itemsRes.data || [])
    setBudget(budgetRes.data)
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [])

  async function autoFetchImage() {
    if (!form.shopping_link) return toast('Add a shopping link first', 'info')
    setFetchingPreview(true)
    const img = await fetchPreviewImage(form.shopping_link)
    setFetchingPreview(false)
    if (img) { setForm(f => ({ ...f, image_url: img })); toast('Image fetched ✓') }
    else toast('Could not fetch image', 'error')
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim() || !form.area_id) return toast('Name and area required', 'error')
    let finalForm = { ...form }
    if (form.shopping_link && !form.image_url) {
      const img = await fetchPreviewImage(form.shopping_link)
      if (img) finalForm.image_url = img
    }
    const { error } = await supabase.from('items').insert(finalForm)
    if (error) return toast(error.message, 'error')
    toast(`Added "${form.name}"`)
    setForm({ area_id: '', name: '', quantity: 1, unit_price: 0, shopping_link: '', image_url: '', notes: '', priority: 'must-have' })
    setShowAdd(false); fetchData()
  }

  const totalSpent = items.reduce((s, i) => s + i.quantity * i.unit_price, 0)
  const totalBudget = budget?.total_budget || 0
  const percentUsed = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0
  const remaining = totalBudget - totalSpent

  const filteredItems = useMemo(() => {
    if (!search.trim()) return items
    const q = search.toLowerCase()
    return items.filter(i => i.name.toLowerCase().includes(q) || (i.notes || '').toLowerCase().includes(q))
  }, [items, search])

  const matchingAreaIds = new Set(filteredItems.map(i => i.area_id))
  const visibleAreas = search.trim() ? areas.filter(a => matchingAreaIds.has(a.id) || a.name.toLowerCase().includes(search.toLowerCase())) : areas

  const stats = [
    { label: 'Areas', value: areas.length, accent: 'text-indigo-500', href: '/areas' },
    { label: 'To Buy', value: items.filter(i => i.status === 'to-buy').length, accent: 'text-orange-500', href: '/items?status=to-buy' },
    { label: 'Ordered', value: items.filter(i => i.status === 'ordered').length, accent: 'text-amber-500', href: '/items?status=ordered' },
    { label: 'Done', value: items.filter(i => i.status === 'delivered' || i.status === 'set-up').length, accent: 'text-emerald-500', href: '/items?status=delivered' },
  ]

  return (
    <AppShell>
      <div className="flex justify-between items-end mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome back 👋</h1>
          <p className="text-muted text-sm mt-1">Here&apos;s an overview of your Airbnb setup</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">⌕</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items, areas..."
              className="surface focus-ring rounded-xl pl-10 pr-4 py-2.5 text-sm w-72" />
          </div>
          <button onClick={() => setShowAdd(true)}
            className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:shadow-lg transition whitespace-nowrap">
            + Add Item
          </button>
        </div>
      </div>

      <div className="surface rounded-2xl p-6 mb-8 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-500/20 blur-3xl" />
        <div className="relative">
          <div className="flex justify-between items-start mb-5">
            <div>
              <p className="text-xs text-muted uppercase tracking-wider font-medium">Budget Overview</p>
              <p className="text-3xl font-bold mt-1">₹{totalSpent.toLocaleString()} <span className="text-base text-muted font-normal">of ₹{totalBudget.toLocaleString()}</span></p>
            </div>
            <Link href="/budget" className="text-xs surface rounded-lg px-3 py-1.5 hover:scale-105 transition">Manage →</Link>
          </div>
          <div className="w-full bg-[color:var(--border)] rounded-full h-2.5 overflow-hidden">
            <div className={`h-2.5 rounded-full transition-all duration-700 ${percentUsed > 90 ? 'bg-red-500' : percentUsed > 70 ? 'bg-amber-500' : 'bg-gradient-to-r from-indigo-500 to-purple-500'}`}
              style={{ width: `${Math.min(percentUsed, 100)}%` }} />
          </div>
          <div className="flex justify-between mt-2 text-xs text-muted">
            <span>{percentUsed.toFixed(1)}% used</span>
            <span className={remaining < 0 ? 'text-red-500 font-medium' : ''}>
              {remaining < 0 ? `⚠ Over by ₹${Math.abs(remaining).toLocaleString()}` : `₹${remaining.toLocaleString()} remaining`}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {stats.map(s => (
          <Link key={s.label} href={s.href} className="surface rounded-2xl p-5 hover:shadow-lg hover:-translate-y-0.5 transition-all">
            <p className={`text-3xl font-bold ${s.accent}`}>{s.value}</p>
            <p className="text-sm text-muted mt-1">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Your Areas</h2>
        <Link href="/areas" className="text-sm text-indigo-500 hover:underline">Manage all →</Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleAreas.map(area => {
            const areaItems = items.filter(i => i.area_id === area.id)
            const areaTotal = areaItems.reduce((s, i) => s + i.quantity * i.unit_price, 0)
            const completed = areaItems.filter(i => i.status === 'delivered' || i.status === 'set-up').length
            const progress = areaItems.length > 0 ? (completed / areaItems.length) * 100 : 0
            const c = colorFor(area.id)
            return (
              <Link key={area.id} href={`/areas/${area.id}`}
                className={`relative rounded-2xl p-5 border-2 ${c.bg} ${c.border} hover:shadow-xl hover:-translate-y-0.5 transition-all overflow-hidden`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-11 h-11 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center text-2xl shrink-0`}>
                      {area.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold truncate">{area.name}</h3>
                      <p className={`text-xs ${c.text}`}>{areaItems.length} items</p>
                    </div>
                  </div>
                  <ProgressRing progress={progress} size={48} color={c.ring} />
                </div>
                <div className="flex justify-between items-end pt-2">
                  <span className="text-xs text-muted">{completed}/{areaItems.length} done</span>
                  <span className="font-semibold text-sm">₹{areaTotal.toLocaleString()}</span>
                </div>
              </Link>
            )
          })}
          <Link href="/areas"
            className="rounded-2xl border-2 border-dashed border-[color:var(--border)] p-5 flex flex-col items-center justify-center hover:border-indigo-400 hover:bg-indigo-500/5 transition min-h-[140px]">
            <span className="text-3xl mb-2">+</span>
            <span className="text-sm text-muted font-medium">Add Area</span>
          </Link>
        </div>
      )}

      {search.trim() && filteredItems.length > 0 && (
        <div className="mt-8">
          <h3 className="text-sm font-semibold text-muted mb-3">Matching items ({filteredItems.length})</h3>
          <div className="surface rounded-2xl divide-y divide-[color:var(--border)]">
            {filteredItems.slice(0, 10).map(i => {
              const area = areas.find(a => a.id === i.area_id)
              return (
                <Link key={i.id} href={`/areas/${i.area_id}`} className="flex items-center gap-3 p-3 hover:bg-[color:var(--border)]/40 transition">
                  <span className="text-lg">{area?.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{i.name}</p>
                    <p className="text-xs text-muted">{area?.name}</p>
                  </div>
                  <span className="text-sm font-semibold">₹{(i.quantity * i.unit_price).toLocaleString()}</span>
                </Link>
              )
            })}
          </div>
        </div>
      )}

      {showAdd && (
        <div onClick={() => setShowAdd(false)} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 fade-in">
          <form onClick={e => e.stopPropagation()} onSubmit={addItem}
            className="surface rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Quick Add Item</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="text-2xl text-muted hover:text-red-500">×</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select required value={form.area_id} onChange={e => setForm({ ...form, area_id: e.target.value })}
                className="surface focus-ring rounded-xl px-4 py-2.5 text-sm md:col-span-2">
                <option value="">Select area...</option>
                {areas.map(a => <option key={a.id} value={a.id}>{a.icon} {a.name}</option>)}
              </select>
              <input required placeholder="Item name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="surface focus-ring rounded-xl px-4 py-2.5 text-sm md:col-span-2" />
              <input type="number" min="1" placeholder="Quantity" value={form.quantity || ''} onChange={e => setForm({ ...form, quantity: e.target.value === '' ? 0 : Number(e.target.value) })}
                className="surface focus-ring rounded-xl px-4 py-2.5 text-sm" />
              <input type="number" min="0" placeholder="Unit price" value={form.unit_price || ''} onChange={e => setForm({ ...form, unit_price: e.target.value === '' ? 0 : Number(e.target.value) })}
                className="surface focus-ring rounded-xl px-4 py-2.5 text-sm" />
              <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as 'must-have' | 'nice-to-have' })}
                className="surface focus-ring rounded-xl px-4 py-2.5 text-sm">
                <option value="must-have">Must have</option>
                <option value="nice-to-have">Nice to have</option>
              </select>
              <input type="url" placeholder="Shopping link" value={form.shopping_link} onChange={e => setForm({ ...form, shopping_link: e.target.value })}
                className="surface focus-ring rounded-xl px-4 py-2.5 text-sm" />
              <input type="url" placeholder="Image URL (optional)" value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })}
                className="surface focus-ring rounded-xl px-4 py-2.5 text-sm md:col-span-2" />
              <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                className="surface focus-ring rounded-xl px-4 py-2.5 text-sm md:col-span-2" />
            </div>
            {form.image_url && (
              <img src={form.image_url} alt="preview" className="mt-3 w-28 h-28 object-cover rounded-xl border"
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
              <button type="button" onClick={() => setShowAdd(false)} className="text-sm text-muted px-4 py-2">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  )
}
