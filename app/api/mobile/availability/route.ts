import { NextRequest } from 'next/server'
import { getOccupiedSlots } from '@/app/(public)/actions'
import { mobileJson, mobileOptions } from '@/lib/mobile/cors'

export async function OPTIONS() {
  return mobileOptions()
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const fieldId = searchParams.get('fieldId')
    const date = searchParams.get('date')

    if (!fieldId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return mobileJson({ error: 'Parâmetros fieldId e date (YYYY-MM-DD) são obrigatórios.' }, 400)
    }

    const occupied = await getOccupiedSlots(fieldId, date)
    return mobileJson({ fieldId, date, occupied })
  } catch (err) {
    console.error('[GET /api/mobile/availability] Erro:', err)
    return mobileJson({ error: 'Erro ao consultar disponibilidade.' }, 500)
  }
}
