import type {
  ArenaSettings,
  BookingItem,
  CustomerProfile,
  Field,
  FixedContractItem,
  FixedPaymentItem,
  PixData,
} from './types'

const API_BASE = (process.env.EXPO_PUBLIC_API_URL || 'https://academiadogol.vercel.app').replace(/\/$/, '')

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.error || `Erro na requisição (${res.status})`)
  }
  return data as T
}

export async function fetchFields(): Promise<{ fields: Field[]; settings: ArenaSettings }> {
  return apiFetch('/api/mobile/fields')
}

export async function fetchAvailability(
  fieldId: string,
  date: string
): Promise<{ fieldId: string; date: string; occupied: Array<{ start_time: string; end_time: string }> }> {
  return apiFetch(`/api/mobile/availability?fieldId=${encodeURIComponent(fieldId)}&date=${encodeURIComponent(date)}`)
}

export async function createMobileBooking(payload: {
  field_id: string
  date: string
  start_time: string
  duration_minutes: number
  booking_type: 'jogo' | 'festa'
  customer_name: string
  customer_phone: string
  customer_cpf: string
  customer_email?: string
}): Promise<{ booking: BookingItem; pix: PixData }> {
  return apiFetch('/api/mobile/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function fetchBookingDetails(
  id: string
): Promise<{ booking: BookingItem; isConfirmed: boolean; pix: PixData | null }> {
  return apiFetch(`/api/mobile/bookings/${encodeURIComponent(id)}`)
}

export async function cancelMobileBooking(
  id: string,
  phone?: string
): Promise<{ success: boolean; refunded: boolean; message: string }> {
  return apiFetch(`/api/mobile/bookings/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ phone }),
  })
}

export async function fetchCustomerPortal(phone: string): Promise<{
  customer: CustomerProfile | null
  bookings: BookingItem[]
  contracts: FixedContractItem[]
}> {
  return apiFetch(`/api/mobile/customer?phone=${encodeURIComponent(phone)}`)
}

export async function updateCustomerProfile(payload: {
  phone: string
  name: string
  email?: string
  cpf?: string
}): Promise<{ customer: CustomerProfile }> {
  return apiFetch('/api/mobile/customer', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function fetchMensalidadeDetails(id: string): Promise<{
  payment: FixedPaymentItem & { contract?: FixedContractItem }
  isPaid: boolean
  pix: PixData
}> {
  return apiFetch(`/api/mobile/mensalidade/${encodeURIComponent(id)}`)
}

export async function requestAccountDeletion(
  phone: string
): Promise<{ success: boolean; message: string }> {
  return apiFetch('/api/mobile/account/delete', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  })
}

export async function registerPushToken(payload: {
  token: string
  phone?: string
  platform: string
}): Promise<{ success: boolean }> {
  return apiFetch('/api/mobile/push-token', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
