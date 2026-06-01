export interface Area {
  id: string
  name: string
  icon: string
  created_at: string
}

export interface Item {
  id: string
  area_id: string
  name: string
  quantity: number
  unit_price: number
  shopping_link: string | null
  image_url: string | null
  notes: string | null
  priority: 'must-have' | 'nice-to-have'
  status: 'to-buy' | 'ordered' | 'delivered' | 'set-up'
  created_at: string
}

export interface Budget {
  id: string
  total_budget: number
  created_at: string
}
