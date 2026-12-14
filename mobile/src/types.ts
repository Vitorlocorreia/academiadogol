export type BookingCategory = 'jogo' | 'festa'

export interface FieldPackage {
  id: string
  category?: BookingCategory
  name: string
  duration_minutes: number
  total_price: number
  deposit_price: number
  is_active?: boolean
}

export interface Field {
  id: string
  name: string
  description: string | null
  photo_urls: string[]
  hourly_rate: number
  duration_options: number[]
  amenities: string[]
  deposit_type: 'fixed' | 'percentage'
  deposit_value: number
  is_active: boolean
  maps_url: string | null
  packages: FieldPackage[]
}

export interface ArenaSettings {
  open_time: string
  close_time: string
  days_of_week: number[]
  cancellation_hours: number
}

export interface CustomerProfile {
  id?: string
  name: string
  phone: string
  email?: string | null
  cpf?: string | null
}

export interface BookingItem {
  id: string
  field_id: string
  date: string
  start_time: string
  end_time: string
  duration_minutes: number
  total_amount: number
  deposit_amount: number
  remaining_amount: number
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
  deposit_status: 'pending' | 'paid' | 'refunded'
  field?: {
    id?: string
    name: string
    photo_urls?: string[]
  }
}

export interface FixedPaymentItem {
  id: string
  contract_id?: string
  reference_month: string
  amount: number
  status: 'pending' | 'paid' | 'overdue'
  paid_at?: string | null
  payment_method?: string | null
}

export interface FixedContractItem {
  id: string
  day_of_week: number
  start_time: string
  end_time: string
  duration_minutes: number
  monthly_amount: number
  is_active: boolean
  starts_at?: string | null
  ends_at?: string | null
  secondary_organizer_name?: string | null
  secondary_organizer_phone?: string | null
  customer?: {
    id?: string
    name: string
    phone: string
  }
  field?: {
    id?: string
    name: string
    photo_urls?: string[]
  }
  payments?: FixedPaymentItem[]
}

export interface PixData {
  pix_copy_paste?: string
  pix_qr_code_url?: string
  invoice_url?: string
  error?: string
}
