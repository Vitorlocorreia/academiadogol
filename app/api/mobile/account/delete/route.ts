import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { mobileJson, mobileOptions } from '@/lib/mobile/cors'

export async function OPTIONS() {
  return mobileOptions()
}

/**
 * Endpoint obrigatório pelas políticas da Apple App Store (Guideline 5.1.1(v))
 * e Google Play Store para exclusão / anonimização de conta do usuário pelo app.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const cleanPhone = String(body.phone || '').replace(/\D/g, '')

    if (cleanPhone.length < 10) {
      return mobileJson({ error: 'Número de telefone inválido.' }, 400)
    }

    const supabase = createAdminClient()

    const { data: customer } = await supabase
      .from('customers')
      .select('id')
      .eq('phone', cleanPhone)
      .single()

    if (!customer) {
      return mobileJson({
        success: true,
        message: 'Conta removida do aplicativo com sucesso.',
      })
    }

    // Verifica se existem contratos fixos ativos antes de anonimizar
    const { data: activeContracts } = await supabase
      .from('fixed_contracts')
      .select('id')
      .eq('customer_id', customer.id)
      .eq('is_active', true)

    if (activeContracts && activeContracts.length > 0) {
      return mobileJson(
        {
          error:
            'Você possui contrato(s) fixo(s) ativo(s). Para excluir sua conta definitivamente, encerre primeiro o contrato junto à recepção no WhatsApp (81) 99909-6142.',
        },
        409
      )
    }

    // Anonimiza dados pessoais preservando integridade fiscal/histórica de reservas passadas
    const anonymizedPhone = `del_${customer.id.slice(0, 8)}_${Date.now()}`
    const { error: updateErr } = await supabase
      .from('customers')
      .update({
        name: 'Usuário Removido',
        phone: anonymizedPhone,
        email: null,
        cpf: null,
        birth_date: null,
      })
      .eq('id', customer.id)

    if (updateErr) {
      return mobileJson({ error: 'Erro ao excluir dados da conta.' }, 500)
    }

    return mobileJson({
      success: true,
      message: 'Seus dados pessoais foram excluídos e anonimizados com sucesso.',
    })
  } catch (err) {
    console.error('[POST /api/mobile/account/delete] Erro:', err)
    return mobileJson({ error: 'Erro interno ao processar exclusão de conta.' }, 500)
  }
}
