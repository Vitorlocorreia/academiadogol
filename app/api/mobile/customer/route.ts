import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { mobileJson, mobileOptions } from '@/lib/mobile/cors'

export async function OPTIONS() {
  return mobileOptions()
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '')
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const rawPhone = (searchParams.get('phone') || '').trim()
    const cleanPhone = normalizePhone(rawPhone)

    if (cleanPhone.length < 8) {
      return mobileJson({ error: 'Informe um número de WhatsApp válido.' }, 400)
    }

    const supabase = createAdminClient()
    const phoneCandidates = Array.from(new Set([cleanPhone, rawPhone].filter(Boolean)))

    // Busca cliente principal
    const { data: customers } = await supabase
      .from('customers')
      .select('id, name, phone, email, cpf')
      .in('phone', phoneCandidates)

    const customerIds = (customers ?? []).map((c) => c.id)
    const primaryCustomer = customers?.[0] ?? null

    // Busca reservas avulsas
    const bookingsPromise =
      customerIds.length > 0
        ? supabase
            .from('bookings')
            .select('*, field:fields(id, name, photo_urls)')
            .in('customer_id', customerIds)
            .order('date', { ascending: false })
            .limit(20)
        : Promise.resolve({ data: [] as any[] })

    // Busca contratos onde é titular OU 2º organizador
    const primaryContractsPromise =
      customerIds.length > 0
        ? supabase
            .from('fixed_contracts')
            .select(`
              id,
              day_of_week,
              start_time,
              end_time,
              duration_minutes,
              monthly_amount,
              is_active,
              starts_at,
              ends_at,
              secondary_organizer_name,
              secondary_organizer_phone,
              customer:customers(id, name, phone),
              field:fields(id, name, photo_urls),
              payments:fixed_payments(
                id,
                reference_month,
                amount,
                status,
                paid_at,
                payment_method
              )
            `)
            .in('customer_id', customerIds)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] as any[] })

    const secondaryContractsPromise = supabase
      .from('fixed_contracts')
      .select(`
        id,
        day_of_week,
        start_time,
        end_time,
        duration_minutes,
        monthly_amount,
        is_active,
        starts_at,
        ends_at,
        secondary_organizer_name,
        secondary_organizer_phone,
        customer:customers(id, name, phone),
        field:fields(id, name, photo_urls),
        payments:fixed_payments(
          id,
          reference_month,
          amount,
          status,
          paid_at,
          payment_method
        )
      `)
      .in('secondary_organizer_phone', phoneCandidates)
      .order('created_at', { ascending: false })

    const [bookingsRes, primaryContractsRes, secondaryContractsRes] = await Promise.all([
      bookingsPromise,
      primaryContractsPromise,
      secondaryContractsPromise,
    ])

    // Mescla contratos sem duplicar
    const contractsMap = new Map<string, any>()
    for (const c of [...(primaryContractsRes.data ?? []), ...(secondaryContractsRes.data ?? [])]) {
      if (c && c.id) contractsMap.set(c.id, c)
    }
    const contracts = Array.from(contractsMap.values())

    return mobileJson({
      customer: primaryCustomer,
      bookings: bookingsRes.data ?? [],
      contracts,
    })
  } catch (err) {
    console.error('[GET /api/mobile/customer] Erro:', err)
    return mobileJson({ error: 'Erro ao consultar dados do cliente.' }, 500)
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const cleanPhone = normalizePhone(String(body.phone || ''))
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim()
    const cpf = String(body.cpf || '').replace(/\D/g, '')

    if (cleanPhone.length < 10) {
      return mobileJson({ error: 'WhatsApp inválido.' }, 400)
    }
    if (name.length < 2) {
      return mobileJson({ error: 'Nome deve ter ao menos 2 caracteres.' }, 400)
    }

    const supabase = createAdminClient()
    const payload: Record<string, any> = {
      phone: cleanPhone,
      name,
      email: email || null,
    }
    if (cpf.length === 11) {
      payload.cpf = cpf
    }

    const { data, error } = await supabase
      .from('customers')
      .upsert(payload, { onConflict: 'phone' })
      .select('id, name, phone, email, cpf')
      .single()

    if (error) {
      return mobileJson({ error: 'Não foi possível salvar o perfil.' }, 500)
    }

    return mobileJson({ customer: data })
  } catch (err) {
    console.error('[PUT /api/mobile/customer] Erro:', err)
    return mobileJson({ error: 'Erro interno ao atualizar perfil.' }, 500)
  }
}
