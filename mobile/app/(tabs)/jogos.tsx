import React, { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../../src/context/AuthContext'
import { cancelMobileBooking } from '../../src/api'
import { COLORS, DAYS_OF_WEEK, formatCurrency, formatDateBR } from '../../src/theme'

export default function MeusJogosScreen() {
  const router = useRouter()
  const { user, bookings, contracts, isSyncingData, signInWithPhone, refreshPortalData } = useAuth()
  const [phoneInput, setPhoneInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  const handleQuickLookup = async () => {
    const clean = phoneInput.replace(/\D/g, '')
    if (clean.length < 10) {
      Alert.alert('WhatsApp inválido', 'Digite seu DDD + número (ex: 81999096142).')
      return
    }
    setSubmitting(true)
    try {
      await signInWithPhone(clean)
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancelBooking = (bookingId: string) => {
    Alert.alert(
      'Cancelar Reserva',
      'Cancelamentos com mais de 48h de antecedência têm estorno automático do sinal PIX. Deseja continuar?',
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Sim, Cancelar',
          style: 'destructive',
          onPress: async () => {
            setCancellingId(bookingId)
            try {
              const res = await cancelMobileBooking(bookingId, user?.phone)
              Alert.alert('Reserva Cancelada', res.message)
              await refreshPortalData()
            } catch (err: any) {
              Alert.alert('Erro', err.message || 'Não foi possível cancelar a reserva.')
            } finally {
              setCancellingId(null)
            }
          },
        },
      ]
    )
  }

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'confirmed':
        return { label: 'Confirmada', bg: COLORS.brandLight, color: COLORS.brandDark }
      case 'pending':
        return { label: 'Aguardando PIX', bg: COLORS.amberBg, color: COLORS.amberText }
      case 'cancelled':
        return { label: 'Cancelada', bg: COLORS.redBg, color: COLORS.redText }
      case 'completed':
        return { label: 'Finalizada', bg: COLORS.blueBg, color: COLORS.blueText }
      default:
        return { label: status, bg: COLORS.border, color: COLORS.textSecondary }
    }
  }

  if (!user) {
    return (
      <ScrollView contentContainerStyle={styles.guestContainer}>
        <View style={styles.guestCard}>
          <View style={styles.iconCircle}>
            <Ionicons name="calendar" size={32} color={COLORS.brand} />
          </View>
          <Text style={styles.guestTitle}>Acompanhe seus Jogos</Text>
          <Text style={styles.guestSubtitle}>
            Digite seu WhatsApp para ver suas reservas avulsas, comprovantes PIX e horários fixos automaticamente.
          </Text>

          <TextInput
            value={phoneInput}
            onChangeText={setPhoneInput}
            placeholder="WhatsApp com DDD (ex: 81999096142)"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="phone-pad"
            style={styles.input}
          />

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleQuickLookup}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Entrar e Ver Meus Jogos</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    )
  }

  const activeContracts = contracts.filter((c) => c.is_active)

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isSyncingData}
          onRefresh={refreshPortalData}
          tintColor={COLORS.brand}
        />
      }
    >
      {/* Horários Fixos (resumo rápido) */}
      {activeContracts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Meus Horários Fixos (Mensalista)</Text>
          {activeContracts.map((contract) => (
            <TouchableOpacity
              key={contract.id}
              style={styles.fixedCard}
              onPress={() => router.push('/(tabs)/mensalidades')}
            >
              <View style={styles.rowBetween}>
                <View style={styles.fixedTag}>
                  <Text style={styles.fixedTagText}>FIXO SEMANAL</Text>
                </View>
                <Text style={styles.fixedPrice}>{formatCurrency(contract.monthly_amount)}/mês</Text>
              </View>
              <Text style={styles.fixedField}>{contract.field?.name || 'Campo'}</Text>
              <Text style={styles.fixedSchedule}>
                Todo(a) {DAYS_OF_WEEK[contract.day_of_week]} • {contract.start_time.slice(0, 5)} às{' '}
                {contract.end_time.slice(0, 5)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Reservas Avulsas */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reservas Avulsas ({bookings.length})</Text>
        {bookings.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="football-outline" size={32} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>Nenhuma reserva avulsa ainda</Text>
            <Text style={styles.emptySubtitle}>
              Escolha um campo na aba Início para agendar sua próxima pelada ou festa.
            </Text>
            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => router.push('/(tabs)')}
            >
              <Text style={styles.outlineBtnText}>Alugar Quadra Agora</Text>
            </TouchableOpacity>
          </View>
        ) : (
          bookings.map((b) => {
            const st = getStatusInfo(b.status)
            return (
              <View key={b.id} style={styles.bookingCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.bookingField}>{b.field?.name || 'Campo'}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                    <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                  </View>
                </View>

                <Text style={styles.bookingDate}>
                  {formatDateBR(b.date)} • {b.start_time.slice(0, 5)} às {b.end_time.slice(0, 5)} ({b.duration_minutes} min)
                </Text>

                <View style={styles.priceRow}>
                  <Text style={styles.metaText}>Total: {formatCurrency(b.total_amount)}</Text>
                  <Text style={styles.metaBold}>Sinal: {formatCurrency(b.deposit_amount)}</Text>
                </View>

                <View style={styles.actionsRow}>
                  {b.status === 'pending' && (
                    <TouchableOpacity
                      style={styles.payBtn}
                      onPress={() => router.push(`/pagamento/${b.id}`)}
                    >
                      <Ionicons name="qr-code" size={15} color={COLORS.white} />
                      <Text style={styles.payBtnText}>Pagar Sinal PIX</Text>
                    </TouchableOpacity>
                  )}

                  {(b.status === 'pending' || b.status === 'confirmed') && (
                    <TouchableOpacity
                      style={styles.cancelBtn}
                      onPress={() => handleCancelBooking(b.id)}
                      disabled={cancellingId === b.id}
                    >
                      {cancellingId === b.id ? (
                        <ActivityIndicator size="small" color={COLORS.redText} />
                      ) : (
                        <Text style={styles.cancelBtnText}>Cancelar</Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )
          })
        )}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 20, paddingBottom: 32 },
  guestContainer: { flexGrow: 1, justifyContent: 'center', padding: 20, backgroundColor: COLORS.bg },
  guestCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: { fontSize: 19, fontWeight: '900', color: COLORS.text, textAlign: 'center' },
  guestSubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
  input: {
    width: '100%',
    height: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.bg,
  },
  primaryBtn: {
    width: '100%',
    height: 46,
    borderRadius: 8,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 14, textTransform: 'uppercase' },
  section: { gap: 10 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fixedCard: {
    backgroundColor: COLORS.brand,
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fixedTag: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  fixedTagText: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  fixedPrice: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  fixedField: { color: COLORS.white, fontSize: 18, fontWeight: '900' },
  fixedSchedule: { color: '#E2E8F0', fontSize: 13, fontWeight: '600' },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  emptySubtitle: { fontSize: 12.5, color: COLORS.textSecondary, textAlign: 'center' },
  outlineBtn: {
    marginTop: 6,
    borderWidth: 1.5,
    borderColor: COLORS.brand,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  outlineBtnText: { color: COLORS.brand, fontWeight: '800', fontSize: 12, textTransform: 'uppercase' },
  bookingCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  bookingField: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  statusText: { fontSize: 10.5, fontWeight: '800', textTransform: 'uppercase' },
  bookingDate: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaText: { fontSize: 12.5, color: COLORS.textSecondary },
  metaBold: { fontSize: 12.5, fontWeight: '800', color: COLORS.brand },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  payBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.brand,
    paddingVertical: 9,
    borderRadius: 6,
  },
  payBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    backgroundColor: COLORS.redBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { color: COLORS.redText, fontSize: 12, fontWeight: '800' },
})
