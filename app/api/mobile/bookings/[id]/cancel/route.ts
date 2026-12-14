import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { refundAsaasPayment } from '@/lib/asaas/client'
import { mobileJson, mobileOptions } from '@/lib/mobile/cors'

export async function OPTIONS() {
  return mobileOptions()
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await req.json().catch(() => ({}))
    const requestPhone = String(body.phone || '').replace(/\D/g, '')

    const supabase = createAdminClient()

    const [{ data: booking, error }, { data: settings }] = await Promise.all([
      supabase
        .from('bookings')
        .select('*, customer:customers(phone)')
        .eq('id', id)
        .single(),
      supabase.from('settings').select('cancellation_hours').limit(1).single(),
    ])

    if (error || !booking) {
      return mobileJson({ error: 'Reserva não encontrada.' }, 404)
    }

    const ownerPhone = String((booking as any).customer?.phone || '').replace(/\D/g, '')
    if (requestPhone && ownerPhone && requestPhone !== ownerPhone) {
      return mobileJson({ error: 'Telefone não corresponde ao titular da reserva.' }, 403)
    }

    if (booking.status === 'cancelled') {
      return mobileJson({ error: 'Esta reserva já está cancelada.' }, 400)
    }

    if (booking.status === 'completed') {
      return mobileJson({ error: 'Não é possível cancelar uma reserva já finalizada.' }, 400)
    }

    const cancellationHours = settings?.cancellation_hours ?? 48
    const bookingDateTime = new Date(`${booking.date}T${booking.start_time.slice(0, 5)}:00-03:00`)
    const hoursUntil = (bookingDateTime.getTime() - Date.now()) / (1000 * 60 * 60)

    let refunded = false
    let refundMessage = ''
    let nextDepositStatus = booking.deposit_status

    if (booking.deposit_status === 'paid' && hoursUntil >= cancellationHours) {
      if (booking.asaas_charge_id) {
        const res = await refundAsaasPayment({
          chargeId: booking.asaas_charge_id,
          value: Number(booking.deposit_amount),
          description: `Cancelamento pelo App com mais de ${cancellationHours}h de antecedência`,
        })
        if (res.success) {
          refunded = true
          nextDepositStatus = 'refunded'
          refundMessage = 'Sinal PIX estornado automaticamente para sua conta.'
        } else {
          refundMessage = 'Reserva cancelada. Caso o estorno não apareça em instantes, contate nossa recepção no WhatsApp.'
        }
      }
    } else if (booking.deposit_status === 'paid') {
      refundMessage = `Reserva cancelada com menos de ${cancellationHours}h de antecedência. Conforme política da arena, o sinal fica retido.`
    }

    const { error: updateErr } = await supabase
      .from('bookings')
      .update({
        status: 'cancelled',
        deposit_status: nextDepositStatus,
      })
      .eq('id', id)

    if (updateErr) {
      return mobileJson({ error: 'Erro ao cancelar reserva.' }, 500)
    }

    return mobileJson({
      success: true,
      refunded,
      message: refundMessage || 'Reserva cancelada com sucesso.',
    })
  } catch (err) {
    console.error('[POST /api/mobile/bookings/[id]/cancel] Erro:', err)
    return mobileJson({ error: 'Erro interno ao cancelar reserva.' }, 500)
  }
}
