import { createAdminClient } from '@/lib/supabase/admin'
import { getFieldPackages } from '@/lib/pricing'
import { mobileJson, mobileOptions } from '@/lib/mobile/cors'

export async function OPTIONS() {
  return mobileOptions()
}

export async function GET() {
  try {
    const supabase = createAdminClient()

    const [{ data: fields, error: fieldsError }, { data: settings }] = await Promise.all([
      supabase
        .from('fields')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true }),
      supabase
        .from('settings')
        .select('open_time, close_time, days_of_week, cancellation_hours')
        .limit(1)
        .single(),
    ])

    if (fieldsError) {
      return mobileJson({ error: 'Erro ao buscar campos.' }, 500)
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://academiadogol.vercel.app'

    const normalizedFields = (fields ?? []).map((field) => {
      const resolvedPackages = getFieldPackages(field).filter((p) => p.is_active !== false)
      const resolvedPhotos = (field.photo_urls ?? []).map((url: string) =>
        url.startsWith('http') ? url : `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`
      )

      return {
        ...field,
        photo_urls: resolvedPhotos,
        packages: resolvedPackages,
      }
    })

    return mobileJson({
      fields: normalizedFields,
      settings: {
        open_time: settings?.open_time?.slice(0, 5) ?? '08:00',
        close_time: settings?.close_time?.slice(0, 5) ?? '23:00',
        days_of_week: settings?.days_of_week ?? [0, 1, 2, 3, 4, 5, 6],
        cancellation_hours: settings?.cancellation_hours ?? 48,
      },
    })
  } catch (err) {
    console.error('[GET /api/mobile/fields] Erro:', err)
    return mobileJson({ error: 'Erro interno ao carregar campos.' }, 500)
  }
}
