export const COLORS = {
  brand: '#1A6B2E',
  brandDark: '#14532D',
  brandLight: '#E8F5E9',
  brandBorder: '#A5D6A7',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  white: '#FFFFFF',
  amberBg: '#FFFBEB',
  amberText: '#B45309',
  amberBorder: '#FDE68A',
  redBg: '#FEF2F2',
  redText: '#DC2626',
  redBorder: '#FECACA',
  blueBg: '#EFF6FF',
  blueText: '#1D4ED8',
  whatsapp: '#25D366',
} as const

export const DAYS_OF_WEEK = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
]

export const WHATSAPP_ARENA = '5581999096142'
export const APP_WEB_URL = 'https://academiadogol.vercel.app'

export function formatCurrency(value: number | string | null | undefined): string {
  const num = Number(value ?? 0)
  return `R$ ${num.toFixed(2).replace('.', ',')}`
}

export function formatDateBR(isoDate: string): string {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-')
  if (!y || !m || !d) return isoDate
  return `${d}/${m}/${y}`
}

export function formatReferenceMonth(ref: string): string {
  if (!ref) return ''
  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ]
  const parts = ref.split('-')
  if (parts.length < 2) return ref
  const year = parts[0]
  const monthIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1))
  return `${months[monthIdx]} / ${year}`
}

export function formatPhoneDisplay(phone: string): string {
  const d = phone.replace(/\D/g, '')
  if (d.length === 11) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  }
  if (d.length === 10) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  }
  return phone
}
