import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { mobileJson, mobileOptions } from '@/lib/mobile/cors'

export async function OPTIONS() {
  return mobileOptions()
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const token = String(body.token || '').trim()
    const phone = String(body.phone || '').replace(/\D/g, '')
    const platform = String(body.platform || 'unknown')

    if (!token) {
      return mobileJson({ error: 'Token de notificação obrigatório.' }, 400)
    }

    const supabase = createAdminClient()

    // Tenta salvar na tabela mobile_push_tokens (se já criada) sem quebrar o app caso ainda não exista
    const { error } = await supabase
      .from('mobile_push_tokens')
      .upsert(
        {
          expo_push_token: token,
          customer_phone: phone || null,
          platform,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'expo_push_token' }
      )

    if (error && !error.message?.includes('does not exist')) {
      console.warn('[POST /api/mobile/push-token] Aviso:', error.message)
    }

    return mobileJson({ success: true })
  } catch (err) {
    console.error('[POST /api/mobile/push-token] Erro:', err)
    return mobileJson({ error: 'Erro ao registrar token de notificação.' }, 500)
  }
}
