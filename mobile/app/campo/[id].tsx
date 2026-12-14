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
  const startMin = (oh || 0) * 60 + (om || 0)
  let endMin = (ch || 0) * 60 + (cm || 0)
  // Se o fechamento for meia-noite ou madrugada (ex: 00:00 ou 00:30), gera até 24:00
  if (endMin <= startMin) {
    endMin = 24 * 60
  }
  const slots: string[] = []
  for (let m = startMin; m <= endMin; m += 30) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0')
    const mm = String(m % 60).padStart(2, '0')
    slots.push(`${hh}:${mm}`)
  }
  return slots
}

function displayTime(slot: string | null | undefined): string {
  if (!slot) return ''
  return slot === '24:00' ? '00:00' : slot
}

function toMins(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function minsToHHMM(mins: number): string {
  const hh = String(Math.floor(mins / 60)).padStart(2, '0')
  const mm = String(mins % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

function isRangeAvailable(
  start: string,
  end: string,
  occupied: Array<{ start_time: string; end_time: string }>
): boolean {
  const normEnd = end === '00:00' || end === '24:00' ? '24:00' : end
  return !occupied.some((occ) => {
    const occEnd = occ.end_time === '00:00' || occ.end_time === '24:00' ? '24:00' : occ.end_time
    return start < occEnd && normEnd > occ.start_time
  })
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
  // Pacote pré-selecionado só é usado em Festa (ou null para período livre)
  const [selectedFestaPkg, setSelectedFestaPkg] = useState<FieldPackage | null>(null)
  const [selectedDate, setSelectedDate] = useState(days[0].iso)
  const [occupied, setOccupied] = useState<Array<{ start_time: string; end_time: string }>>([])
  const [loadingSlots, setLoadingSlots] = useState(false)

  const [startSlot, setStartSlot] = useState<string | null>(null)
  const [endSlot, setEndSlot] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const res = await fetchFields()
        const found = res.fields.find((f) => f.id === id) || null
        setField(found)
        setSettings(res.settings)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  const loadSlots = useCallback(async () => {
    if (!id || !selectedDate) return
    setLoadingSlots(true)
    setStartSlot(null)
    setEndSlot(null)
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

  const festaPackages = useMemo(() => {
    if (!field) return []
    return (field.packages || []).filter((p) => p.category === 'festa')
  }, [field])

  const handleCategoryChange = (cat: BookingCategory) => {
    setCategory(cat)
    setSelectedFestaPkg(cat === 'festa' ? festaPackages[0] || null : null)
    setStartSlot(null)
    setEndSlot(null)
  }

  const handleSelectFestaPkg = (pkg: FieldPackage | null) => {
    setSelectedFestaPkg(pkg)
    if (pkg && startSlot) {
      const targetEndMins = toMins(startSlot) + pkg.duration_minutes
      if (targetEndMins <= 24 * 60) {
        const targetEnd = minsToHHMM(targetEndMins)
        if (isRangeAvailable(startSlot, targetEnd, occupied)) {
          setEndSlot(targetEnd)
          return
        }
      }
      setEndSlot(null)
    } else if (!pkg) {
      setEndSlot(null)
    }
  }

  const allSlots = useMemo(
    () => generateTimeSlots(settings.open_time, settings.close_time),
    [settings.open_time, settings.close_time]
  )

  const isPastSlotToday = (slot: string) => {
    if (selectedDate !== days[0].iso) return false
    const now = new Date()
    const currentMins = now.getHours() * 60 + now.getMinutes()
    return toMins(slot) <= currentMins
  }

  const handleSlotPress = (slot: string) => {
    // Se for Festa com pacote fixo escolhido e ainda não escolheu início (ou já concluiu um período)
    if (category === 'festa' && selectedFestaPkg && (!startSlot || endSlot)) {
      const targetEndMins = toMins(slot) + selectedFestaPkg.duration_minutes
      if (targetEndMins <= 24 * 60) {
        const targetEnd = minsToHHMM(targetEndMins)
        if (isRangeAvailable(slot, targetEnd, occupied)) {
          setStartSlot(slot)
          setEndSlot(targetEnd)
          return
        }
      }
      // Se o pacote não couber inteiro, deixa o usuário escolher o fim manualmente
      setStartSlot(slot)
      setEndSlot(null)
      return
    }

    // Se já escolheu início e ainda falta escolher o fim
    if (startSlot && !endSlot) {
      if (slot === startSlot) {
        setStartSlot(null)
        setEndSlot(null)
        return
      }
      if (toMins(slot) > toMins(startSlot) && isRangeAvailable(startSlot, slot, occupied)) {
        setEndSlot(slot)
      } else {
        setStartSlot(slot)
        setEndSlot(null)
      }
      return
    }

    // Inicia nova seleção
    setStartSlot(slot)
    setEndSlot(null)
  }

  // Cálculo dinâmico de duração e valores
  const duration = startSlot && endSlot ? toMins(endSlot) - toMins(startSlot) : 0
  const isFesta = category === 'festa' || duration >= 180

  const matchedPkg = useMemo(() => {
    if (!field || duration <= 0) return null
    return (
      field.packages.find(
        (p) =>
          p.duration_minutes === duration &&
          (p.category === (isFesta ? 'festa' : 'jogo') || !p.category)
      ) ||
      (category === 'festa' ? selectedFestaPkg : null)
    )
  }, [field, duration, isFesta, category, selectedFestaPkg])

  const totalPrice = useMemo(() => {
    if (!field) return 0
    if (matchedPkg && matchedPkg.duration_minutes === duration) {
      return Number(matchedPkg.total_price)
    }
    if (duration > 0) {
      return Math.round((Number(field.hourly_rate || 200) * duration) / 60)
    }
    if (category === 'festa' && selectedFestaPkg) {
      return Number(selectedFestaPkg.total_price)
    }
    return Number(field.hourly_rate || 0)
  }, [field, matchedPkg, duration, category, selectedFestaPkg])

  const depositPrice = useMemo(() => {
    if (!field) return 150
    if (matchedPkg && matchedPkg.deposit_price !== undefined) {
      return Number(matchedPkg.deposit_price)
    }
    if (field.deposit_type === 'fixed') {
      return Number(field.deposit_value || 150)
    }
    return Math.round((totalPrice * Number(field.deposit_value || 50)) / 100)
  }, [field, matchedPkg, totalPrice])

  const selectionValid = Boolean(startSlot && endSlot && duration >= 30)

  const handleProceed = () => {
    if (!field || !selectionValid || !startSlot || !endSlot) return
    router.push({
      pathname: '/reservar',
      params: {
        fieldId: field.id,
        fieldName: field.name,
        date: selectedDate,
        startTime: displayTime(startSlot),
        durationMinutes: String(duration),
        bookingType: isFesta ? 'festa' : 'jogo',
        packageName:
          matchedPkg?.name ||
          (isFesta ? `Festa ${duration / 60}h` : `Aluguel ${duration} min`),
        totalPrice: String(totalPrice),
        depositPrice: String(depositPrice),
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
              source={require('../../assets/images/icon.png')}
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

          {/* 2. Pacote apenas para Festa (com opção de período livre) */}
          {category === 'festa' && (
            <View style={styles.festaSection}>
              <Text style={styles.stepTitle}>2. Duração da Festa (ou selecione livre na grade)</Text>
              <View style={styles.pkgGrid}>
                {festaPackages.map((pkg) => {
                  const active = selectedFestaPkg?.id === pkg.id
                  return (
                    <TouchableOpacity
                      key={pkg.id}
                      style={[styles.pkgCard, active && styles.pkgCardActive]}
                      onPress={() => handleSelectFestaPkg(pkg)}
                    >
                      <Text style={[styles.pkgName, active && styles.pkgNameActive]}>{pkg.name}</Text>
                      <Text style={styles.pkgPrice}>{formatCurrency(pkg.total_price)}</Text>
                      <Text style={styles.pkgMeta}>
                        {pkg.duration_minutes / 60}h • Sinal {formatCurrency(pkg.deposit_price)}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
                <TouchableOpacity
                  style={[styles.pkgCard, selectedFestaPkg === null && styles.pkgCardActive]}
                  onPress={() => handleSelectFestaPkg(null)}
                >
                  <Text
                    style={[
                      styles.pkgName,
                      selectedFestaPkg === null && styles.pkgNameActive,
                    ]}
                  >
                    Período Livre
                  </Text>
                  <Text style={styles.pkgPrice}>Início → Fim</Text>
                  <Text style={styles.pkgMeta}>Escolha qualquer horário abaixo</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Data */}
          <Text style={styles.stepTitle}>
            {category === 'festa' ? '3. Escolha a Data' : '2. Escolha a Data'}
          </Text>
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

          {/* Grade de Horários (Início -> Fim) */}
          <View style={styles.slotsHeaderRow}>
            <Text style={styles.stepTitle}>
              {category === 'festa' ? '4. Horário de Início e Fim' : '3. Horário de Início e Fim'}
            </Text>
            {startSlot && (
              <TouchableOpacity
                onPress={() => {
                  setStartSlot(null)
                  setEndSlot(null)
                }}
              >
                <Text style={styles.clearText}>Limpar horário</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.helperText}>
            {!startSlot
              ? category === 'festa' && selectedFestaPkg
                ? `Toque no horário de INÍCIO (${selectedFestaPkg.name}) ou escolha livremente.`
                : '1º Passo: Toque no horário de INÍCIO desejado'
              : !endSlot
              ? `2º Passo: Agora toque no horário de FIM (após ${displayTime(startSlot)})`
              : `Período selecionado: ${displayTime(startSlot)} → ${displayTime(endSlot)} (${duration} min)`}
          </Text>

          {loadingSlots ? (
            <ActivityIndicator color={COLORS.brand} style={{ marginVertical: 16 }} />
          ) : (
            <View style={styles.slotsGrid}>
              {allSlots.map((slot, idx) => {
                const isLastSlot = idx === allSlots.length - 1
                const isOccupied = occupied.some(
                  (occ) =>
                    occ.start_time <= slot &&
                    (occ.end_time === '00:00' || occ.end_time === '24:00' ? '24:00' : occ.end_time) > slot
                )
                const isPast = isPastSlotToday(slot)
                const canBeEndSlot = Boolean(
                  startSlot &&
                    !endSlot &&
                    toMins(slot) > toMins(startSlot) &&
                    isRangeAvailable(startSlot, slot, occupied)
                )
                const disabled =
                  isPast ||
                  (!canBeEndSlot && isOccupied) ||
                  (isLastSlot && !startSlot)

                const isStart = slot === startSlot
                const isEnd = slot === endSlot
                const isBetween = Boolean(
                  startSlot &&
                    endSlot &&
                    toMins(slot) > toMins(startSlot) &&
                    toMins(slot) < toMins(endSlot)
                )

                return (
                  <TouchableOpacity
                    key={slot}
                    disabled={disabled}
                    style={[
                      styles.slotChip,
                      disabled && styles.slotDisabled,
                      canBeEndSlot && !isEnd && styles.slotEndCandidate,
                      isBetween && styles.slotBetween,
                      (isStart || isEnd) && styles.slotActive,
                    ]}
                    onPress={() => !disabled && handleSlotPress(slot)}
                  >
                    <Text
                      style={[
                        styles.slotText,
                        disabled && styles.slotTextDisabled,
                        (canBeEndSlot || isBetween) && styles.slotTextCandidate,
                        (isStart || isEnd) && styles.slotTextActive,
                      ]}
                    >
                      {displayTime(slot)}
                    </Text>
                    {isStart && <Text style={styles.slotBadgeTag}>início</Text>}
                    {isEnd && <Text style={styles.slotBadgeTag}>fim</Text>}
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Barra inferior */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomLabel}>
            {selectionValid
              ? `Total ${formatCurrency(totalPrice)} • Sinal PIX`
              : 'Selecione início e fim'}
          </Text>
          <Text style={styles.bottomPrice}>
            {selectionValid ? formatCurrency(depositPrice) : '—'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.continueBtn, !selectionValid && styles.continueBtnDisabled]}
          disabled={!selectionValid}
          onPress={handleProceed}
        >
          <Text style={styles.continueBtnText}>
            {selectionValid ? `Reservar ${displayTime(startSlot)}→${displayTime(endSlot)}` : 'Escolha o período'}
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
  heroImg: { width: '100%', height: 180, backgroundColor: '#CBD5E1' },
  heroFallback: {
    width: '100%',
    height: 160,
    backgroundColor: COLORS.brandDark,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fallbackLogo: { width: 64, height: 64 },
  fallbackTitle: { color: COLORS.white, fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  body: { padding: 16, gap: 12 },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.text },
  desc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  stepTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: COLORS.text,
    textTransform: 'uppercase',
    marginTop: 4,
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
  festaSection: { gap: 8 },
  pkgGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pkgCard: {
    width: '48.5%',
    backgroundColor: COLORS.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 11,
    gap: 3,
  },
  pkgCardActive: { backgroundColor: COLORS.brandLight, borderColor: COLORS.brand, borderWidth: 1.5 },
  pkgName: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  pkgNameActive: { color: COLORS.brandDark },
  pkgPrice: { fontSize: 15, fontWeight: '900', color: COLORS.text },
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
  slotsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  clearText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.brand,
    textDecorationLine: 'underline',
  },
  helperText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brandDark,
  },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: {
    width: '23%',
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  slotBetween: { backgroundColor: COLORS.brandLight, borderColor: COLORS.brandBorder },
  slotEndCandidate: {
    backgroundColor: COLORS.brandLight,
    borderColor: COLORS.brand,
    borderStyle: 'dashed',
  },
  slotDisabled: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0', opacity: 0.45 },
  slotText: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  slotTextActive: { color: COLORS.white },
  slotTextCandidate: { color: COLORS.brandDark },
  slotTextDisabled: { color: COLORS.textMuted, textDecorationLine: 'line-through' },
  slotBadgeTag: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.white,
    textTransform: 'uppercase',
    marginTop: 1,
  },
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  continueBtnDisabled: { backgroundColor: COLORS.textMuted },
  continueBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 13 },
})
