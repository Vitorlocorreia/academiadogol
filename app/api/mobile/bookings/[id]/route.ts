import { NextRequest } from 'next/server'
import { getBookingById, checkBookingStatusAction } from '@/app/(public)/actions'
import { getOrGenerateBookingPix } from '@/lib/asaas/client'
import { mobileJson, mobileOptions } from '@/lib/mobile/cors'

export async function OPTIONS() {
  return mobileOptions()
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const booking = await getBookingById(id)

    if (!booking) {
      return mobileJson({ error: 'Reserva não encontrada.' }, 404)
    }

    // Verifica atualização de status no Asaas se ainda pendente
    let liveStatus: {
      isConfirmed: boolean
      status: string
      depositStatus?: string
    } = {
      isConfirmed: booking.status === 'confirmed' || booking.status === 'completed',
      status: booking.status,
      depositStatus: booking.deposit_status,
    }

    if (booking.status === 'pending') {
      const checked = await checkBookingStatusAction(id)
      liveStatus = {
        isConfirmed: checked.isConfirmed,
        status: checked.status,
        depositStatus: checked.depositStatus ?? booking.deposit_status,
      }
    }

    const updatedBooking = {
      ...booking,
      status: liveStatus.status,
      deposit_status: liveStatus.depositStatus,
    }

    let pix = null
    if (updatedBooking.status === 'pending') {
      const generated: any = await getOrGenerateBookingPix(updatedBooking as any)
      pix = {
        pix_copy_paste: generated?.pixCopyPaste ?? '',
        pix_qr_code_url: generated?.pixQrCode ?? '',
        invoice_url: generated?.invoiceUrl ?? '',
        error: generated?.error,
      }
    }

    return mobileJson({
      booking: updatedBooking,
      isConfirmed: liveStatus.isConfirmed,
      pix,
    })
  } catch (err) {
    console.error('[GET /api/mobile/bookings/[id]] Erro:', err)
    return mobileJson({ error: 'Erro ao consultar reserva.' }, 500)
  }
}
