import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getOrGenerateContractPix } from '@/lib/asaas/client'
import { checkContractPaymentPublicAction } from '@/app/(public)/actions'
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
    const supabase = createAdminClient()

    const { data: payment, error } = await supabase
      .from('fixed_payments')
      .select(`
        id,
        contract_id,
        reference_month,
        amount,
        status,
        payment_method,
        paid_at,
        asaas_charge_id,
        pix_copy_paste,
        pix_qr_code_url,
        invoice_url,
        contract:fixed_contracts(
          id,
          day_of_week,
          start_time,
          end_time,
          duration_minutes,
          secondary_organizer_name,
          secondary_organizer_phone,
          customer:customers(id, name, phone, email, cpf),
          field:fields(id, name, photo_urls)
        )
      `)
      .eq('id', id)
      .single()

    if (error || !payment) {
      return mobileJson({ error: 'Mensalidade não encontrada.' }, 404)
    }

    // Verifica no Asaas se já foi paga
    let isPaid = payment.status === 'paid'
    let paidAt = payment.paid_at

    if (!isPaid && payment.asaas_charge_id) {
      const check = await checkContractPaymentPublicAction(id)
      if (check.isPaid) {
        isPaid = true
        paidAt = check.paidAt ?? new Date().toISOString()
      }
    }

    let pix = {
      pix_copy_paste: payment.pix_copy_paste ?? '',
      pix_qr_code_url: payment.pix_qr_code_url ?? '',
      invoice_url: payment.invoice_url ?? '',
      error: undefined as string | undefined,
    }

    if (!isPaid) {
      const generated: any = await getOrGenerateContractPix(payment as any)
      pix = {
        pix_copy_paste: generated.pixCopyPaste ?? generated.pix_copy_paste ?? '',
        pix_qr_code_url: generated.pixQrCode ?? generated.pix_qr_code_url ?? '',
        invoice_url: generated.invoiceUrl ?? generated.invoice_url ?? '',
        error: generated.error,
      }
    }

    return mobileJson({
      payment: {
        ...payment,
        status: isPaid ? 'paid' : payment.status,
        paid_at: paidAt,
      },
      isPaid,
      pix,
    })
  } catch (err) {
    console.error('[GET /api/mobile/mensalidade/[id]] Erro:', err)
    return mobileJson({ error: 'Erro ao carregar mensalidade.' }, 500)
  }
}
