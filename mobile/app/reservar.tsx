import React, { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Switch,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../src/context/AuthContext'
import { createMobileBooking } from '../src/api'
import { COLORS, formatCurrency, formatDateBR } from '../src/theme'

export default function ReservarScreen() {
  const params = useLocalSearchParams<{
    fieldId: string
    fieldName: string
    date: string
    startTime: string
    durationMinutes: string
    bookingType: 'jogo' | 'festa'
    packageName: string
    totalPrice: string
    depositPrice: string
  }>()

  const router = useRouter()
  const { user, signInWithPhone } = useAuth()

  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [cpf, setCpf] = useState(user?.cpf || '')
  const [email, setEmail] = useState(user?.email || '')
  const [rememberMe, setRememberMe] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const handleConfirm = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Nome obrigatório', 'Informe seu nome completo.')
      return
    }
    const cleanPhone = phone.replace(/\D/g, '')
    if (cleanPhone.length < 10) {
      Alert.alert('WhatsApp inválido', 'Informe seu WhatsApp com DDD (ex: 81999096142).')
      return
    }
    const cleanCpf = cpf.replace(/\D/g, '')
    if (cleanCpf.length !== 11) {
      Alert.alert('CPF inválido', 'Informe os 11 dígitos do seu CPF para emissão do PIX.')
      return
    }

    setSubmitting(true)
    try {
      const res = await createMobileBooking({
        field_id: params.fieldId,
        date: params.date,
        start_time: params.startTime,
        duration_minutes: Number(params.durationMinutes || 90),
        booking_type: params.bookingType === 'festa' ? 'festa' : 'jogo',
        customer_name: name.trim(),
        customer_phone: cleanPhone,
        customer_cpf: cleanCpf,
        customer_email: email.trim() || undefined,
      })

      // Salva sessão local opcionalmente para agilizar próximas reservas
      if (rememberMe && !user) {
        await signInWithPhone(cleanPhone, name.trim()).catch(() => {})
      }

      router.replace(`/pagamento/${res.booking.id}`)
    } catch (err: any) {
      Alert.alert('Não foi possível reservar', err.message || 'Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Resumo */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Resumo da Reserva</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Campo</Text>
          <Text style={styles.summaryValue}>{params.fieldName}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Pacote</Text>
          <Text style={styles.summaryValue}>
            {params.packageName} ({params.durationMinutes} min)
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Data e Horário</Text>
          <Text style={styles.summaryValue}>
            {formatDateBR(params.date)} às {params.startTime}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Valor Total</Text>
          <Text style={styles.summaryValue}>{formatCurrency(params.totalPrice)}</Text>
        </View>
        <View style={[styles.summaryRow, styles.sinalRow]}>
          <Text style={styles.sinalLabel}>Sinal PIX (pague agora)</Text>
          <Text style={styles.sinalValue}>{formatCurrency(params.depositPrice)}</Text>
        </View>
      </View>

      {/* Formulário Expresso */}
      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Seus Dados (Aluguel Rápido)</Text>
        <Text style={styles.formSubtitle}>
          Não precisa criar senha. Usamos seu CPF apenas para gerar a cobrança PIX oficial.
        </Text>

        <View style={styles.group}>
          <Text style={styles.label}>Nome Completo *</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ex: João da Silva"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>WhatsApp com DDD *</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="Ex: 81999096142"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="phone-pad"
            style={styles.input}
          />
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>CPF (11 dígitos) *</Text>
          <TextInput
            value={cpf}
            onChangeText={setCpf}
            placeholder="000.000.000-00"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="numeric"
            maxLength={14}
            style={styles.input}
          />
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>E-mail (opcional para comprovante)</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="seu@email.com"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />
        </View>

        {!user && (
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Salvar meus dados neste celular para próximas reservas</Text>
            <Switch
              value={rememberMe}
              onValueChange={setRememberMe}
              trackColor={{ false: '#CBD5E1', true: COLORS.brandBorder }}
              thumbColor={rememberMe ? COLORS.brand : '#94A3B8'}
            />
          </View>
        )}

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleConfirm}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="qr-code" size={18} color={COLORS.white} />
              <Text style={styles.submitBtnText}>Gerar PIX do Sinal</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14, paddingBottom: 36 },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  summaryTitle: { fontSize: 14, fontWeight: '900', color: COLORS.brand, textTransform: 'uppercase', marginBottom: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  summaryValue: { fontSize: 13, color: COLORS.text, fontWeight: '800' },
  sinalRow: { marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  sinalLabel: { fontSize: 14, fontWeight: '900', color: COLORS.brand },
  sinalValue: { fontSize: 18, fontWeight: '900', color: COLORS.brand },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  formTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  formSubtitle: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
  group: { gap: 5 },
  label: { fontSize: 11, fontWeight: '800', color: COLORS.textSecondary, textTransform: 'uppercase' },
  input: {
    height: 45,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.bg,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
  },
  switchText: { flex: 1, fontSize: 12.5, color: COLORS.textSecondary, fontWeight: '600' },
  submitBtn: {
    marginTop: 6,
    height: 50,
    borderRadius: 8,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: { color: COLORS.white, fontSize: 14.5, fontWeight: '900', textTransform: 'uppercase' },
})
