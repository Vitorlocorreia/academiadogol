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
  Linking,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../../src/context/AuthContext'
import {
  COLORS,
  DAYS_OF_WEEK,
  WHATSAPP_ARENA,
  formatCurrency,
  formatPhoneDisplay,
  formatReferenceMonth,
} from '../../src/theme'

export default function MensalidadesScreen() {
  const router = useRouter()
  const { user, contracts, isSyncingData, signInWithPhone, refreshPortalData } = useAuth()
  const [phoneInput, setPhoneInput] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleLogin = async () => {
    const clean = phoneInput.replace(/\D/g, '')
    if (clean.length < 10) {
      Alert.alert('WhatsApp inválido', 'Digite o número com DDD cadastrado no contrato fixo.')
      return
    }
    setSubmitting(true)
    try {
      await signInWithPhone(clean)
    } finally {
      setSubmitting(false)
    }
  }

  const openWhatsAppMensalista = () => {
    const msg = encodeURIComponent(
      'Olá! Tenho interesse em fechar um horário fixo de mensalista na Academia do Gol. Quais horários estão disponíveis?'
    )
    Linking.openURL(`https://wa.me/${WHATSAPP_ARENA}?text=${msg}`)
  }

  if (!user) {
    return (
      <ScrollView contentContainerStyle={styles.guestContainer}>
        <View style={styles.guestCard}>
          <View style={styles.iconCircle}>
            <Ionicons name="shield-checkmark" size={32} color={COLORS.brand} />
          </View>
          <Text style={styles.guestTitle}>Área do Mensalista</Text>
          <Text style={styles.guestSubtitle}>
            Entre com o WhatsApp do 1º ou 2º organizador para acessar seu contrato fixo e pagar a mensalidade via PIX em 1 toque.
          </Text>

          <TextInput
            value={phoneInput}
            onChangeText={setPhoneInput}
            placeholder="WhatsApp com DDD (ex: 81987973893)"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="phone-pad"
            style={styles.input}
          />

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleLogin}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Acessar Minhas Mensalidades</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    )
  }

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
      {contracts.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="trophy-outline" size={40} color={COLORS.brand} />
          <Text style={styles.emptyTitle}>Você ainda não possui contrato fixo</Text>
          <Text style={styles.emptySubtitle}>
            Quer garantir o mesmo dia e horário toda semana para a sua turma com valor especial de mensalista?
          </Text>
          <TouchableOpacity style={styles.zapBtn} onPress={openWhatsAppMensalista}>
            <Ionicons name="logo-whatsapp" size={18} color={COLORS.white} />
            <Text style={styles.zapBtnText}>Solicitar Vaga de Mensalista</Text>
          </TouchableOpacity>
        </View>
      ) : (
        contracts.map((contract) => {
          const payments = [...(contract.payments ?? [])].sort((a, b) =>
            b.reference_month.localeCompare(a.reference_month)
          )

          return (
            <View key={contract.id} style={styles.contractWrapper}>
              {/* Header do Contrato */}
              <View style={styles.contractHeader}>
                <View style={styles.rowBetween}>
                  <View style={styles.activeBadge}>
                    <Text style={styles.activeBadgeText}>
                      {contract.is_active ? 'CONTRATO ATIVO' : 'FINALIZADO'}
                    </Text>
                  </View>
                  <Text style={styles.monthlyValue}>
                    {formatCurrency(contract.monthly_amount)}/mês
                  </Text>
                </View>

                <Text style={styles.contractField}>{contract.field?.name || 'Campo'}</Text>
                <Text style={styles.contractSchedule}>
                  Todo(a) {DAYS_OF_WEEK[contract.day_of_week]} • {contract.start_time.slice(0, 5)} às{' '}
                  {contract.end_time.slice(0, 5)} ({contract.duration_minutes} min)
                </Text>

                {/* Organizadores */}
                <View style={styles.orgBox}>
                  {contract.customer?.name && (
                    <Text style={styles.orgText}>
                      1º Org: {contract.customer.name} ({formatPhoneDisplay(contract.customer.phone)})
                    </Text>
                  )}
                  {contract.secondary_organizer_name && (
                    <Text style={styles.orgText}>
                      2º Org: {contract.secondary_organizer_name}
                      {contract.secondary_organizer_phone
                        ? ` (${formatPhoneDisplay(contract.secondary_organizer_phone)})`
                        : ''}
                    </Text>
                  )}
                </View>
              </View>

              {/* Lista de Mensalidades */}
              <View style={styles.paymentsBox}>
                <Text style={styles.paymentsTitle}>Mensalidades</Text>
                {payments.length === 0 ? (
                  <Text style={styles.noPaymentsText}>Nenhuma fatura gerada até o momento.</Text>
                ) : (
                  payments.map((p) => {
                    const isPaid = p.status === 'paid'
                    return (
                      <View key={p.id} style={styles.paymentRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.paymentMonth}>
                            {formatReferenceMonth(p.reference_month)}
                          </Text>
                          <Text style={styles.paymentAmount}>{formatCurrency(p.amount)}</Text>
                        </View>

                        {isPaid ? (
                          <View style={styles.paidBadge}>
                            <Ionicons name="checkmark-circle" size={15} color={COLORS.brandDark} />
                            <Text style={styles.paidBadgeText}>Pago</Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.payPixBtn}
                            onPress={() => router.push(`/mensalidade/${p.id}`)}
                          >
                            <Ionicons name="qr-code" size={14} color={COLORS.white} />
                            <Text style={styles.payPixBtnText}>Pagar PIX</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )
                  })
                )}
              </View>
            </View>
          )
        })
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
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
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
  zapBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.whatsapp,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 8,
  },
  zapBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 13 },
  contractWrapper: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  contractHeader: {
    backgroundColor: COLORS.brand,
    padding: 16,
    gap: 6,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  activeBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  activeBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  monthlyValue: { color: COLORS.white, fontSize: 14, fontWeight: '900' },
  contractField: { color: COLORS.white, fontSize: 20, fontWeight: '900' },
  contractSchedule: { color: '#E2E8F0', fontSize: 13, fontWeight: '600' },
  orgBox: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    gap: 2,
  },
  orgText: { color: '#F1F5F9', fontSize: 11.5, fontWeight: '600' },
  paymentsBox: { padding: 14, gap: 10 },
  paymentsTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  noPaymentsText: { fontSize: 13, color: COLORS.textMuted, fontStyle: 'italic' },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  paymentMonth: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  paymentAmount: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginTop: 2 },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.brandLight,
    borderColor: COLORS.brandBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  paidBadgeText: { color: COLORS.brandDark, fontSize: 12, fontWeight: '800' },
  payPixBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
  },
  payPixBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
})
