import React, { useEffect, useState, useMemo, useCallback } from 'react'
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { fetchAvailability, fetchFields } from '../../src/api'
import type { ArenaSettings, BookingCategory, Field, FieldPackage } from '../../src/types'
import { COLORS, formatCurrency } from '../../src/theme'

function generateNext14Days() {
  const days: Array<{ iso: string; weekday: string; dayNum: string; monthShort: string }> = []
  const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
  const now = new Date()

  for (let i = 0; i < 14; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    days.push({
      iso: `${y}-${m}-${day}`,
      weekday: i === 0 ? 'Hoje' : weekdays[d.getDay()],
      dayNum: day,
      monthShort: months[d.getMonth()],
    })
  }
  return days
}

function generateTimeSlots(openTime: string, closeTime: string): string[] {
  const [oh, om] = openTime.split(':').map(Number)
  const [ch, cm] = closeTime.split(':').map(Number)
  const startMin = oh * 60 + om
  const endMin = ch === 0 && cm === 0 ? 24 * 60 : ch * 60 + cm
  const slots: string[] = []
  for (let m = startMin; m < endMin; m += 30) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0')
    const mm = String(m % 60).padStart(2, '0')
    slots.push(`${hh}:${mm}`)
  }
  return slots
}

function addMinutes(time: string, mins: number): string {
  const [h, m] = time.split(':').map(Number)
  const total = h * 60 + m + mins
  const hh = String(Math.floor(total / 60)).padStart(2, '0')
  const mm = String(total % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export default function FieldDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()

  const days = useMemo(() => generateNext14Days(), [])
  const [field, setField] = useState<Field | null>(null)
  const [settings, setSettings] = useState<ArenaSettings>({
    open_time: '08:00',
    close_time: '23:00',
    days_of_week: [0, 1, 2, 3, 4, 5, 6],
    cancellation_hours: 48,
  })
  const [loading, setLoading] = useState(true)

  const [category, setCategory] = useState<BookingCategory>('jogo')
  const [selectedPkg, setSelectedPkg] = useState<FieldPackage | null>(null)
  const [selectedDate, setSelectedDate] = useState(days[0].iso)
  const [occupied, setOccupied] = useState<Array<{ start_time: string; end_time: string }>>([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const res = await fetchFields()
        const found = res.fields.find((f) => f.id === id) || null
        setField(found)
        setSettings(res.settings)
        if (found) {
          const jogos = (found.packages || []).filter((p) => p.category !== 'festa')
          setSelectedPkg(jogos[0] || found.packages?.[0] || null)
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  const loadSlots = useCallback(async () => {
    if (!id || !selectedDate) return
    setLoadingSlots(true)
    setSelectedSlot(null)
    try {
      const res = await fetchAvailability(id, selectedDate)
      setOccupied(res.occupied ?? [])
    } catch {
      setOccupied([])
    } finally {
      setLoadingSlots(false)
    }
  }, [id, selectedDate])

  useEffect(() => {
    loadSlots()
  }, [loadSlots])

  const packagesForCategory = useMemo(() => {
    if (!field) return []
    return (field.packages || []).filter((p) =>
      category === 'festa' ? p.category === 'festa' : p.category !== 'festa'
    )
  }, [field, category])

  const handleCategoryChange = (cat: BookingCategory) => {
    setCategory(cat)
    const list = (field?.packages || []).filter((p) =>
      cat === 'festa' ? p.category === 'festa' : p.category !== 'festa'
    )
    setSelectedPkg(list[0] || null)
    setSelectedSlot(null)
  }

  const allSlots = useMemo(
    () => generateTimeSlots(settings.open_time, settings.close_time),
    [settings.open_time, settings.close_time]
  )

  const isSlotAvailable = (slot: string): boolean => {
    const duration = selectedPkg?.duration_minutes ?? 90
    const [h, m] = slot.split(':').map(Number)
    if (h * 60 + m + duration > 24 * 60) return false

    // Bloqueia horários já passados hoje
    if (selectedDate === days[0].iso) {
      const now = new Date()
      const currentMins = now.getHours() * 60 + now.getMinutes()
      if (h * 60 + m <= currentMins) return false
    }

    const endSlot = addMinutes(slot, duration)
    const normEnd = endSlot === '00:00' ? '24:00' : endSlot

    return !occupied.some((occ) => {
      const occEnd = occ.end_time === '00:00' ? '24:00' : occ.end_time
      return slot < occEnd && normEnd > occ.start_time
    })
  }

  const handleProceed = () => {
    if (!field || !selectedPkg || !selectedSlot) return
    router.push({
      pathname: '/reservar',
      params: {
        fieldId: field.id,
        fieldName: field.name,
        date: selectedDate,
        startTime: selectedSlot,
        durationMinutes: String(selectedPkg.duration_minutes),
        bookingType: category,
        packageName: selectedPkg.name,
        totalPrice: String(selectedPkg.total_price),
        depositPrice: String(selectedPkg.deposit_price),
      },
    })
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.brand} />
      </View>
    )
  }

  if (!field) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Campo não encontrado.</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Foto */}
        {field.photo_urls?.[0] ? (
          <Image source={{ uri: field.photo_urls[0] }} style={styles.heroImg} resizeMode="cover" />
        ) : (
          <View style={styles.heroFallback}>
            <Image
              source={require('../assets/images/icon.png')}
              style={styles.fallbackLogo}
              resizeMode="contain"
            />
            <Text style={styles.fallbackTitle}>{field.name.toUpperCase()}</Text>
          </View>
        )}

        <View style={styles.body}>
          <Text style={styles.title}>{field.name}</Text>
          {field.description ? <Text style={styles.desc}>{field.description}</Text> : null}

          {/* 1. Categoria */}
          <Text style={styles.stepTitle}>1. Tipo de Locação</Text>
          <View style={styles.catRow}>
            <TouchableOpacity
              style={[styles.catBtn, category === 'jogo' && styles.catBtnActive]}
              onPress={() => handleCategoryChange('jogo')}
            >
              <Text style={[styles.catBtnText, category === 'jogo' && styles.catBtnTextActive]}>
                ⚽ Aluguel de Quadra
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.catBtn, category === 'festa' && styles.catBtnActive]}
              onPress={() => handleCategoryChange('festa')}
            >
              <Text style={[styles.catBtnText, category === 'festa' && styles.catBtnTextActive]}>
                🎂 Festa / Evento
              </Text>
            </TouchableOpacity>
          </View>

          {/* 2. Pacote / Duração */}
          <Text style={styles.stepTitle}>2. Escolha o Pacote</Text>
          <View style={styles.pkgGrid}>
            {packagesForCategory.map((pkg) => {
              const active = selectedPkg?.id === pkg.id
              return (
                <TouchableOpacity
                  key={pkg.id}
                  style={[styles.pkgCard, active && styles.pkgCardActive]}
                  onPress={() => {
                    setSelectedPkg(pkg)
                    setSelectedSlot(null)
                  }}
                >
                  <Text style={[styles.pkgName, active && styles.pkgNameActive]}>{pkg.name}</Text>
                  <Text style={styles.pkgPrice}>{formatCurrency(pkg.total_price)}</Text>
                  <Text style={styles.pkgMeta}>
                    {pkg.duration_minutes} min • Sinal {formatCurrency(pkg.deposit_price)}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>

          {/* 3. Data */}
          <Text style={styles.stepTitle}>3. Escolha a Data</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysRow}>
            {days.map((d) => {
              const active = d.iso === selectedDate
              return (
                <TouchableOpacity
                  key={d.iso}
                  style={[styles.dayChip, active && styles.dayChipActive]}
                  onPress={() => setSelectedDate(d.iso)}
                >
                  <Text style={[styles.dayWeek, active && styles.dayTextActive]}>{d.weekday}</Text>
                  <Text style={[styles.dayNum, active && styles.dayTextActive]}>{d.dayNum}</Text>
                  <Text style={[styles.dayMonth, active && styles.dayTextActive]}>{d.monthShort}</Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>

          {/* 4. Horários */}
          <Text style={styles.stepTitle}>4. Horários Disponíveis</Text>
          {loadingSlots ? (
            <ActivityIndicator color={COLORS.brand} style={{ marginVertical: 16 }} />
          ) : (
            <View style={styles.slotsGrid}>
              {allSlots.map((slot) => {
                const available = isSlotAvailable(slot)
                const active = selectedSlot === slot
                return (
                  <TouchableOpacity
                    key={slot}
                    disabled={!available}
                    style={[
                      styles.slotChip,
                      !available && styles.slotDisabled,
                      active && styles.slotActive,
                    ]}
                    onPress={() => setSelectedSlot(slot)}
                  >
                    <Text
                      style={[
                        styles.slotText,
                        !available && styles.slotTextDisabled,
                        active && styles.slotTextActive,
                      ]}
                    >
                      {slot}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Barra inferior de confirmação */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomLabel}>Sinal PIX para reservar</Text>
          <Text style={styles.bottomPrice}>
            {formatCurrency(selectedPkg?.deposit_price ?? 150)}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.continueBtn, !selectedSlot && styles.continueBtnDisabled]}
          disabled={!selectedSlot}
          onPress={handleProceed}
        >
          <Text style={styles.continueBtnText}>
            {selectedSlot ? `Reservar ${selectedSlot}` : 'Escolha um horário'}
          </Text>
          <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: COLORS.textSecondary },
  scrollContent: { paddingBottom: 100 },
  heroImg: { width: '100%', height: 190, backgroundColor: '#CBD5E1' },
  heroFallback: {
    width: '100%',
    height: 170,
    backgroundColor: COLORS.brandDark,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fallbackLogo: { width: 68, height: 68 },
  fallbackTitle: { color: COLORS.white, fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  body: { padding: 16, gap: 12 },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.text },
  desc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  stepTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: COLORS.text,
    textTransform: 'uppercase',
    marginTop: 6,
  },
  catRow: { flexDirection: 'row', gap: 8 },
  catBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'center',
  },
  catBtnActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  catBtnText: { fontSize: 12.5, fontWeight: '800', color: COLORS.textSecondary },
  catBtnTextActive: { color: COLORS.white },
  pkgGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pkgCard: {
    width: '48.5%',
    backgroundColor: COLORS.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 3,
  },
  pkgCardActive: { backgroundColor: COLORS.brandLight, borderColor: COLORS.brand, borderWidth: 1.5 },
  pkgName: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  pkgNameActive: { color: COLORS.brandDark },
  pkgPrice: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  pkgMeta: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  daysRow: { gap: 8, paddingVertical: 2 },
  dayChip: {
    width: 64,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    gap: 2,
  },
  dayChipActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  dayWeek: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  dayNum: { fontSize: 17, fontWeight: '900', color: COLORS.text },
  dayMonth: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted },
  dayTextActive: { color: COLORS.white },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: {
    width: '23%',
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'center',
  },
  slotActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  slotDisabled: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0', opacity: 0.45 },
  slotText: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  slotTextActive: { color: COLORS.white },
  slotTextDisabled: { color: COLORS.textMuted, textDecorationLine: 'line-through' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomLabel: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '700' },
  bottomPrice: { fontSize: 18, fontWeight: '900', color: COLORS.brand },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 8,
  },
  continueBtnDisabled: { backgroundColor: COLORS.textMuted },
  continueBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 13.5 },
})
