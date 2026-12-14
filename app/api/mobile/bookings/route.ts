import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { getOccupiedSlots } from '@/app/(public)/actions'
import { getFieldPrice } from '@/lib/pricing'
import { getOrGenerateBookingPix } from '@/lib/asaas/client'
import type { FieldPackage } from '@/lib/supabase/types'
import { mobileJson, mobileOptions } from '@/lib/mobile/cors'

export async function OPTIONS() {
  return mobileOptions()
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '')
}

function isValidCPF(cpfRaw: string): boolean {
  const cpf = cpfRaw.replace(/\D/g, '')
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false

  let sum = 0
  for (let i = 0; i < 9; i++) sum += parseInt(cpf.charAt(i)) * (10 - i)
  let rev = 11 - (sum % 11)
  if (rev === 10 || rev === 11) rev = 0
  if (rev !== parseInt(cpf.charAt(9))) return false

  sum = 0
  for (let i = 0; i < 10; i++) sum += parseInt(cpf.charAt(i)) * (11 - i)
  rev = 11 - (sum % 11)
  if (rev === 10 || rev === 11) rev = 0
  return rev === parseInt(cpf.charAt(10))
}

function getBrazilNow() {
  const now = new Date()
  const brTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
  const y = brTime.getFullYear()
  const m = String(brTime.getMonth() + 1).padStart(2, '0')
  const d = String(brTime.getDate()).padStart(2, '0')
  const hh = String(brTime.getHours()).padStart(2, '0')
  const mm = String(brTime.getMinutes()).padStart(2, '0')
  return { todayStr: `${y}-${m}-${d}`, currentHHMM: `${hh}:${mm}` }
}

const createBookingBodySchema = z.object({
  field_id: z.string().uuid('Campo inválido'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida'),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, 'Horário inválido'),
  duration_minutes: z.coerce.number().int().min(30).max(480),
  booking_type: z.enum(['jogo', 'festa']).optional(),
  customer_name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres'),
  customer_phone: z.string().transform(normalizePhone).refine((v) => v.length >= 10 && v.length <= 13, 'WhatsApp inválido'),
  customer_cpf: z.string().transform((v) => v.replace(/\D/g, '')).refine((v) => isValidCPF(v), 'CPF inválido para emissão do PIX'),
  customer_email: z.string().trim().email('E-mail inválido').optional().or(z.literal('')),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = createBookingBodySchema.safeParse(body)
    if (!parsed.success) {
      return mobileJson({ error: parsed.error.issues[0].message }, 400)
    }

    const {
      field_id,
      date,
      start_time,
      duration_minutes,
      booking_type: reqType,
      customer_name,
      customer_phone,
      customer_cpf,
      customer_email,
    } = parsed.data

    const { todayStr, currentHHMM } = getBrazilNow()
    if (date < todayStr) {
      return mobileJson({ error: 'Não é possível realizar reservas para datas passadas.' }, 400)
    }
    if (date === todayStr && start_time <= currentHHMM) {
      return mobileJson({ error: 'Escolha um horário futuro para hoje.' }, 400)
    }

    const supabase = createAdminClient()

    const { data: field, error: fieldError } = await supabase
      .from('fields')
      .select('id, name, hourly_rate, deposit_type, deposit_value, is_active, packages')
      .eq('id', field_id)
      .single()

    if (fieldError || !field || !field.is_active) {
      return mobileJson({ error: 'Campo não encontrado ou indisponível.' }, 404)
    }

    const [hh, mm] = start_time.split(':').map(Number)
    const endMinutes = hh * 60 + mm + duration_minutes
    if (endMinutes > 24 * 60) {
      return mobileJson({ error: 'O horário de término não pode ultrapassar 00:00.' }, 400)
    }
    const end_time = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`

    const booking_type = reqType === 'festa' || duration_minutes >= 180 ? 'festa' : 'jogo'
    const packages: FieldPackage[] = (field as any).packages ?? []
    const matchedPkg =
      packages.find((p) => p.duration_minutes === duration_minutes && (p.category === booking_type || !p.category) && p.is_active !== false) ||
      packages.find((p) => p.duration_minutes === duration_minutes && p.is_active !== false)

    let total_amount: number
    let deposit_amount: number

    if (matchedPkg) {
      total_amount = Number(matchedPkg.total_price)
      deposit_amount =
        matchedPkg.deposit_price !== undefined && matchedPkg.deposit_price !== null
          ? Number(matchedPkg.deposit_price)
          : field.deposit_type === 'fixed'
            ? Number(field.deposit_value)
            : (total_amount * Number(field.deposit_value)) / 100
    } else {
      total_amount = getFieldPrice(field.name, duration_minutes, field.hourly_rate, packages)
      deposit_amount =
        field.deposit_type === 'fixed'
          ? Number(field.deposit_value)
          : (total_amount * Number(field.deposit_value)) / 100
    }

    const remaining_amount = Math.max(0, total_amount - deposit_amount)

    // Verifica conflito
    const occupied = await getOccupiedSlots(field_id, date)
    const conflict = occupied.some((slot) => slot.start_time < end_time && slot.end_time > start_time)
    if (conflict) {
      return mobileJson({ error: 'Este horário não está mais disponível. Escolha outro.' }, 409)
    }

    // Upsert cliente pelo WhatsApp
    let { data: customer, error: customerError } = await supabase
      .from('customers')
      .upsert(
        {
          phone: customer_phone,
          name: customer_name,
          cpf: customer_cpf,
          email: customer_email || null,
        },
        { onConflict: 'phone' }
      )
      .select('id, name, phone, email, cpf')
      .single()

    if (customerError && customerError.message?.includes('cpf')) {
      const retry = await supabase
        .from('customers')
        .upsert({ phone: customer_phone, name: customer_name, email: customer_email || null }, { onConflict: 'phone' })
        .select('id, name, phone, email')
        .single()
      customer = retry.data as any
      customerError = retry.error
    }

    if (customerError || !customer) {
      return mobileJson({ error: 'Erro ao salvar dados do cliente.' }, 500)
    }

    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .insert({
        field_id,
        customer_id: customer.id,
        date,
        start_time,
        end_time,
        duration_minutes,
        total_amount,
        deposit_amount,
        remaining_amount,
        status: 'pending',
        deposit_status: 'pending',
        notes: 'Origem: Aplicativo Mobile',
      })
      .select('*, field:fields(*), customer:customers(*)')
      .single()

    if (bookingError || !booking) {
      if (bookingError?.message?.includes('Conflito de horário')) {
        return mobileJson({ error: 'Este horário acabou de ser reservado. Escolha outro.' }, 409)
      }
      return mobileJson({ error: 'Erro ao criar reserva. Tente novamente.' }, 500)
    }

    // Dispara expiração no Inngest em background
    try {
      const { inngest } = await import('@/inngest/client')
      await inngest.send({
        name: 'booking.created',
        data: { bookingId: booking.id },
      })
    } catch (inngestErr) {
      console.error('[POST /api/mobile/bookings] Inngest erro:', inngestErr)
    }

    // Gera PIX via Asaas imediatamente
    const generated: any = await getOrGenerateBookingPix(booking as any)
    const pix = {
      pix_copy_paste: generated?.pixCopyPaste ?? '',
      pix_qr_code_url: generated?.pixQrCode ?? '',
      invoice_url: generated?.invoiceUrl ?? '',
      error: generated?.error,
    }

    return mobileJson({ booking, pix }, 201)
  } catch (err) {
    console.error('[POST /api/mobile/bookings] Erro:', err)
    return mobileJson({ error: 'Erro interno ao processar reserva.' }, 500)
  }
}
