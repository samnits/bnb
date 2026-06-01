'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Area, Item } from '@/lib/types'
import { AppShell } from '@/components/AppShell'
import { ProgressRing } from '@/components/ProgressRing'
import { SkeletonCard } from '@/components/Skeleton'
import { useToast } from '@/components/ToastProvider'
import { colorFor } from '@/lib/colors'

const DEFAULT_AREAS = [
  { name: 'Living Room', icon: '🛋️' },
  { name: 'Bedroom 1', icon: '🛏️' },
  { name: 'Bedroom 2', icon: '🛏️' },
  { name: 'Kitchen', icon: '🍳' },
  { name: 'Bathroom', icon: '🛁' },
  { name: 'Outdoor / Balcony', icon: '🌳' },
  { name: 'Safety & Compliance', icon: '🔒' },
  { name: 'Welcome Kit', icon: '🎁' },
  { name: 'Cleaning Supplies', icon: '🧹' },
  { name: 'Lighting & Decor', icon: '💡' },
]

export default function AreasPage() {
  const { toast } = useToast()
  const [areas, setAreas] = useState<Area[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [newName, setNewName] = useState('')
  const [newIcon, setNewIcon] = useState('🏠')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    const [a, i] = await Promise.all([
      supabase.from('areas').select('*').order('created_at'),
      supabase.from('items').select('*'),
    ])
    setAreas(a.data || [])
    setItems(i.data || [])
    setLoading(false)
  }

  async function addArea(e: React.FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    const { error } = await supabase.from('areas').insert({ name: newName.trim(), icon: newIcon })
    if (error) return toast(error.message, 'error')
    toast(`Area "${newName}" added`)
    setNewName(''); setNewIcon('🏠'); fetchAll()
  }

  async function addPreset(preset: { name: string; icon: string }) {
    if (areas.some(a => a.name === preset.name)) return toast(`"${preset.name}" already exists`, 'info')
    const { error } = await supabase.from('areas').insert({ name: preset.name, icon: preset.icon })
    if (error) return toast(error.message, 'error')
    toast(`${preset.icon} ${preset.name} added`)
    fetchAll()
  }

  async function addAllPresets() {
    const existing = areas.map(a => a.name)
    const toAdd = DEFAULT_AREAS.filter(p => !existing.includes(p.name))
    if (toAdd.length === 0) return toast('All preset areas exist', 'info')
    const { error } = await supabase.from('areas').insert(toAdd)
    if (error) return toast(error.message, 'error')
    toast(`Added ${toAdd.length} areas`)
    fetchAll()
  }

  async function deleteArea(id: string, name: string) {
    if (!confirm(`Delete "${name}" and all its items?`)) return
    await supabase.from('areas').delete().eq('id', id)
    toast(`Deleted "${name}"`, 'info')
    fetchAll()
  }

  const icons = ['🏠', '🛋️', '🛏️', '🍳', '🛁', '🌳', '🧹', '🎁', '🔒', '💡', '🪑', '🚿', '🏊', '🅿️', '📺']
  const filteredAreas = search.trim() ? areas.filter(a => a.name.toLowerCase().includes(search.toLowerCase())) : areas

  return (
    <AppShell>
      <div className="flex justify-between items-end mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Areas</h1>
          <p className="text-muted text-sm mt-1">Organize items by room or section</p>
        </div>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">⌕</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search areas..."
            className="surface focus-ring rounded-xl pl-10 pr-4 py-2.5 text-sm w-64" />
        </div>
      </div>

      {/* Add custom */}
      <div className="surface rounded-2xl p-6 mb-6">
        <h3 className="font-medium mb-4 text-sm">Add Custom Area</h3>
        <form onSubmit={addArea} className="flex gap-3 items-end flex-wrap">
          <div>
            <label className="block text-xs text-muted mb-1">Icon</label>
            <select value={newIcon} onChange={e => setNewIcon(e.target.value)}
              className="surface focus-ring rounded-xl px-3 py-2.5 text-lg">
              {icons.map(icon => <option key={icon} value={icon}>{icon}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-muted mb-1">Name</label>
            <input type="text" value={newName} onChange={e => setNewName(e.target.value)}
              placeholder="e.g., Garage, Pool Area..."
              className="w-full surface focus-ring rounded-xl px-4 py-2.5 text-sm" />
          </div>
          <button type="submit" className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-6 py-2.5 rounded-xl hover:shadow-lg transition font-medium text-sm">
            + Add
          </button>
        </form>
      </div>

      {/* Quick presets */}
      <div className="surface rounded-2xl p-6 mb-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-sm">Quick Add Presets</h3>
          <button onClick={addAllPresets} className="text-xs bg-indigo-500/10 text-indigo-500 px-3 py-1.5 rounded-lg hover:bg-indigo-500/20 transition font-medium">
            Add All Missing
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {DEFAULT_AREAS.map(p => {
            const exists = areas.some(a => a.name === p.name)
            return (
              <button key={p.name} onClick={() => !exists && addPreset(p)} disabled={exists}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition ${exists ? 'bg-[color:var(--border)] text-muted cursor-not-allowed' : 'surface hover:scale-105 hover:border-indigo-400'}`}>
                {p.icon} {p.name} {exists && '✓'}
              </button>
            )
          })}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAreas.map(area => {
            const areaItems = items.filter(i => i.area_id === area.id)
            const total = areaItems.reduce((s, i) => s + i.quantity * i.unit_price, 0)
            const done = areaItems.filter(i => i.status === 'delivered' || i.status === 'set-up').length
            const progress = areaItems.length > 0 ? (done / areaItems.length) * 100 : 0
            const c = colorFor(area.id)
            return (
              <div key={area.id} className={`relative rounded-2xl p-5 border-2 ${c.bg} ${c.border} group hover:shadow-xl transition-all`}>
                <Link href={`/areas/${area.id}`} className="block">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-11 h-11 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center text-2xl shrink-0`}>{area.icon}</div>
                      <div className="min-w-0">
                        <h3 className="font-semibold truncate">{area.name}</h3>
                        <p className={`text-xs ${c.text}`}>{areaItems.length} items</p>
                      </div>
                    </div>
                    <ProgressRing progress={progress} size={48} color={c.ring} />
                  </div>
                  <div className="flex justify-between items-end pt-2">
                    <span className="text-xs text-muted">{done}/{areaItems.length} done</span>
                    <span className="font-semibold text-sm">₹{total.toLocaleString()}</span>
                  </div>
                </Link>
                <button onClick={() => deleteArea(area.id, area.name)}
                  className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 text-xs text-red-500 hover:bg-red-500/10 rounded-md px-1.5 py-0.5 transition">
                  🗑
                </button>
              </div>
            )
          })}
          {filteredAreas.length === 0 && (
            <div className="col-span-full text-center py-12 text-muted">
              <p className="text-4xl mb-3">🔍</p>
              <p>No areas match your search</p>
            </div>
          )}
        </div>
      )}
    </AppShell>
  )
}
