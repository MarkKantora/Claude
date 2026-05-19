export interface Location {
  id: number
  name: string
  description: string | null
  category: string | null
  lat: number
  lng: number
  image_url: string | null
  is_premium: boolean
  website_url: string | null
  created_at: string
}

export interface Profile {
  id: string
  email: string | null
  payment_status: 'inactive' | 'active'
  stripe_customer_id: string | null
  stripe_session_id: string | null
  paid_at: string | null
  created_at: string
}
