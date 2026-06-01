'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Budget, Item } from '@/lib/types'
import { AppShell } from '@/components/AppShell'
import { useToast } from '@/components/ToastProvider'
import { Skeleton } from '@/components/Skeleton'

export default function BudgetPage() {
  const { toast } = useToast()
  const [budget, setBudget] = useState<Budget | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [editing, setEditing] = useState(false)
  const [newBudget, setNewBudget] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    const [b, i] = await Promise.all([
      supabase.from('budget').select('*').limit(1).single(),
      supabase.from('items').select('*'),
    ])
    setBudget(b.data)
    setNewBudget(b.data?.total_budget || 0)
    setItems(i.data || [])
    setLoading(false)
  }

  async function updateBudget(e: React.FormEvent) {
    e.preventDefault()
    if (budget) await supabase.from('budget').update({ total_budget: newBudget }).eq('id', budget.id)
    else await supabase.from('budget').insert({ total_budget: newBudget })
    toast('Budget updated')
    setEditing(false); fetchData()
  }

  const totalSpent = items.reduce((s, i) => s + i.quantity * i.unit_price, 0)
  const totalBudget = budget?.total_budget || 0
  const remaining = totalBudget - totalSpent
  const percentUsed = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0

  const mustHave = items.filter(i => i.priority === 'must-have').reduce((s, i) => s + i.quantity * i.unit_price, 0)
  const niceToHave = items.filter(i => i.priority === 'nice-to-have').reduce((s, i) => s + i.quantity * i.unit_price, 0)

  const statusBreakdown = [
    { label: 'To Buy', color: 'bg-orange-500', amount: items.filter(i => i.status === 'to-buy').reduce((s, i) => s + i.quantity * i.unit_price, 0) },
    { label: 'Ordered', color: 'bg-amber-500', amount: items.filter(i => i.status === 'ordered').reduce((s, i) => s + i.quantity * i.unit_price, 0) },
    { label: 'Delivered', color: 'bg-emerald-500', amount: items.filter(i => i.status === 'delivered').reduce((s, i) => s + i.quantity * i.unit_price, 0) },
    { label: 'Set Up', color: 'bg-sky-500', amount: items.filter(i => i.status === 'set-up').reduce((s, i) => s + i.quantity * i.unit_price, 0) },
  ]

  if (loading) return <AppShell><div className="space-y-4"><Skeleton className="h-40 w-full" /><Skeleton className="h-40 w-full" /></div></AppShell>

  return (
    <AppShell>
      <h1 className="text-3xl font-bold tracking-tight mb-2">Budget Tracker</h1>
      <p className="text-muted text-sm mb-8">Monitor your spending and stay on track</p>

      <div className="surface rounded-2xl p-8 mb-8 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-60 h-60 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-500/20 blur-3xl" />
        <div className="relative">
          <div className="flex justify-between items-start mb-6 flex-wrap gap-4">
            <div>
              <p className="text-xs text-muted uppercase tracking-wider font-medium mb-2">Total Budget</p>
              {editing ? (
                <form onSubmit={updateBudget} className="flex gap-2 items-center">
                  <span className="text-3xl font-bold">₹</span>
                  <input type="number" value={newBudget} onChange={e => setNewBudget(Number(e.target.value))}
                    className="surface focus-ring rounded-xl px-4 py-2 w-48 text-3xl font-bold" min={0} autoFocus />
                  <button type="submit" className="bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-600">Save</button>
                  <button type="button" onClick={() => setEditing(false)} className="text-muted text-sm">Cancel</button>
                </form>
              ) : (
                <div className="flex items-baseline gap-3">
                  <p className="text-4xl font-bold">₹{totalBudget.toLocaleString()}</p>
                  <button onClick={() => setEditing(true)} className="text-sm text-indigo-500 hover:underline">Edit</button>
                </div>
              )}
            </div>
            <div className={`px-5 py-3 rounded-xl ${remaining < 0 ? 'bg-red-500/10' : 'bg-emerald-500/10'}`}>
              <p className="text-xs text-muted">Remaining</p>
              <p className={`text-2xl font-bold ${remaining < 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                {remaining < 0 ? '-' : ''}₹{Math.abs(remaining).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex justify-between text-sm mb-2">
            <span className="text-muted">₹{totalSpent.toLocaleString()} spent</span>
            <span className="text-muted">{percentUsed.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-[color:var(--border)] rounded-full h-3 overflow-hidden">
            <div className={`h-3 rounded-full transition-all duration-700 ${percentUsed > 90 ? 'bg-red-500' : percentUsed > 70 ? 'bg-amber-500' : 'bg-gradient-to-r from-indigo-500 to-purple-500'}`}
              style={{ width: `${Math.min(percentUsed, 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="surface rounded-2xl p-6">
          <h3 className="font-semibold mb-4 text-sm">By Priority</h3>
          <div className="space-y-4">
            {[
              { label: 'Must Have', value: mustHave, color: 'bg-red-500' },
              { label: 'Nice to Have', value: niceToHave, color: 'bg-slate-400' },
            ].map(p => (
              <div key={p.label}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-muted">{p.label}</span>
                  <span className="font-semibold">₹{p.value.toLocaleString()}</span>
                </div>
                <div className="w-full bg-[color:var(--border)] rounded-full h-2">
                  <div className={`h-2 rounded-full ${p.color} transition-all duration-700`} style={{ width: `${totalSpent > 0 ? (p.value / totalSpent) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="surface rounded-2xl p-6">
          <h3 className="font-semibold mb-4 text-sm">By Status</h3>
          <div className="space-y-4">
            {statusBreakdown.map(s => (
              <div key={s.label}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-muted">{s.label}</span>
                  <span className="font-semibold">₹{s.amount.toLocaleString()}</span>
                </div>
                <div className="w-full bg-[color:var(--border)] rounded-full h-2">
                  <div className={`h-2 rounded-full ${s.color} transition-all duration-700`} style={{ width: `${totalSpent > 0 ? (s.amount / totalSpent) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="surface rounded-2xl p-6 border-l-4 border-l-indigo-500">
        <h3 className="font-semibold mb-3 text-sm">💡 Summary</h3>
        <ul className="text-sm text-muted space-y-1.5">
          <li>• Total items across all areas: <strong className="text-[color:var(--text)]">{items.length}</strong></li>
          <li>• Items still to buy: <strong className="text-[color:var(--text)]">{items.filter(i => i.status === 'to-buy').length}</strong></li>
          <li>• Estimated total cost: <strong className="text-[color:var(--text)]">₹{totalSpent.toLocaleString()}</strong></li>
          <li>• {remaining >= 0 ? `You're within budget with ₹${remaining.toLocaleString()} to spare` : `You're ₹${Math.abs(remaining).toLocaleString()} over budget`}</li>
        </ul>
      </div>
    </AppShell>
  )
}
