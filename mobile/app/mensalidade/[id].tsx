import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as Clipboard from 'expo-clipboard'
import { Ionicons } from '@expo/vector-icons'
import { fetchMensalidadeDetails } from '../../src/api'
import type { FixedContractItem, FixedPaymentItem, PixData } from '../../src/types'
import { COLORS, DAYS_OF_WEEK, formatCurrency, formatReferenceMonth } from '../../src/theme'
import { useAuth } from '../../src/context/AuthContext'

export default function MensalidadePixScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { refreshPortalData } = useAuth()

  const [payment, setPayment] = useState<(FixedPaymentItem & { contract?: FixedContractItem }) | null>(null)
  const [pix, setPix] = useState<PixData | null>(null)
  const [isPaid, setIsPaid] = useState(false)
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)
  const [copied, setCopied] = useState(false)

  const checkStatus = useCallback(async (silent = false) => {
    if (!id) return
    if (!silent) setChecking(true)
    try {
      const res = await fetchMensalidadeDetails(id)
      setPayment(res.payment)
      setPix(res.pix)
      if (res.isPaid) {
        setIsPaid(true)
        refreshPortalData().catch(() => {})
      }
    } catch (err: any) {
      if (!silent) Alert.alert('Erro', err.message || 'Falha ao consultar mensalidade.')
    } finally {
      setLoading(false)
      setChecking(false)
    }
  }, [id, refreshPortalData])

  useEffect(() => {
    checkStatus(true)
  }, [checkStatus])

  useEffect(() => {
    if (isPaid) return
    const timer = setInterval(() => {
      checkStatus(true)
    }, 5000)
    return () => clearInterval(timer)
  }, [isPaid, checkStatus])

  const handleCopy = async () => {
    if (!pix?.pix_copy_paste) return
    await Clipboard.setStringAsync(pix.pix_copy_paste)
    setCopied(true)
    setTimeout(() => setCopied(false), 3000)
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.brand} />
        <Text style={styles.loadingText}>Carregando fatura e PIX...</Text>
      </View>
    )
  }

  if (isPaid && payment) {
    return (
      <ScrollView contentContainerStyle={styles.successContainer}>
        <View style={styles.successCard}>
          <View style={styles.successCircle}>
            <Ionicons name="checkmark" size={44} color={COLORS.white} />
          </View>
          <Text style={styles.successTitle}>Mensalidade Quitada!</Text>
          <Text style={styles.successSubtitle}>
            Pagamento de {formatReferenceMonth(payment.reference_month)} confirmado automaticamente.
          </Text>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.replace('/(tabs)/mensalidades')}
          >
            <Text style={styles.primaryBtnText}>Voltar para Mensalidades</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    )
  }

  const qrUri = pix?.pix_qr_code_url
    ? pix.pix_qr_code_url.startsWith('data:')
      ? pix.pix_qr_code_url
      : `data:image/png;base64,${pix.pix_qr_code_url}`
    : null

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {payment && (
        <View style={styles.summaryCard}>
          <Text style={styles.monthLabel}>
            Mensalidade • {formatReferenceMonth(payment.reference_month)}
          </Text>
          <Text style={styles.fieldTitle}>{payment.contract?.field?.name || 'Campo'}</Text>
          {payment.contract && (
            <Text style={styles.dateText}>
              Todo(a) {DAYS_OF_WEEK[payment.contract.day_of_week]} • {payment.contract.start_time.slice(0, 5)} às{' '}
              {payment.contract.end_time.slice(0, 5)}
            </Text>
          )}
          <View style={styles.amountBadge}>
            <Text style={styles.amountLabel}>Valor da Mensalidade:</Text>
            <Text style={styles.amountValue}>{formatCurrency(payment.amount)}</Text>
          </View>
        </View>
      )}

      <View style={styles.pixCard}>
        <Text style={styles.pixHeading}>Pague via PIX com Baixa Automática</Text>
        <Text style={styles.pixSub}>
          Use o QR Code ou copie o código Copia e Cola abaixo no aplicativo do seu banco.
        </Text>

        {qrUri ? (
          <View style={styles.qrWrapper}>
            <Image source={{ uri: qrUri }} style={styles.qrImg} resizeMode="contain" />
          </View>
        ) : null}

        {pix?.pix_copy_paste ? (
          <>
            <View style={styles.codeBox}>
              <Text style={styles.codeText} numberOfLines={3}>
                {pix.pix_copy_paste}
              </Text>
            </View>

            <TouchableOpacity style={styles.primaryBtn} onPress={handleCopy}>
              <Ionicons name={copied ? 'checkmark-circle' : 'copy-outline'} size={18} color={COLORS.white} />
              <Text style={styles.primaryBtnText}>
                {copied ? 'Código PIX Copiado!' : 'Copiar Código PIX'}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <Text style={styles.errorText}>
            {pix?.error || 'Não foi possível gerar o código PIX no momento.'}
          </Text>
        )}

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => checkStatus(false)}
          disabled={checking}
        >
          {checking ? (
            <ActivityIndicator size="small" color={COLORS.brand} />
          ) : (
            <Text style={styles.secondaryBtnText}>Já paguei, verificar agora</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.autoCheckNote}>
          Verificação automática ativa: a tela atualiza sozinha assim que o PIX for compensado.
        </Text>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { fontSize: 13.5, color: COLORS.textSecondary, fontWeight: '600' },
  summaryCard: { backgroundColor: COLORS.brand, borderRadius: 12, padding: 16, gap: 5 },
  monthLabel: { color: '#BBF7D0', fontSize: 11.5, fontWeight: '800', textTransform: 'uppercase' },
  fieldTitle: { color: COLORS.white, fontSize: 20, fontWeight: '900' },
  dateText: { color: '#E2E8F0', fontSize: 13, fontWeight: '600' },
  amountBadge: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  amountLabel: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  amountValue: { color: COLORS.white, fontSize: 18, fontWeight: '900' },
  pixCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 12,
  },
  pixHeading: { fontSize: 15, fontWeight: '900', color: COLORS.text, textAlign: 'center' },
  pixSub: { fontSize: 12.5, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 18 },
  qrWrapper: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.brandBorder,
    backgroundColor: COLORS.white,
  },
  qrImg: { width: 200, height: 200 },
  codeBox: {
    width: '100%',
    backgroundColor: COLORS.bg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
  },
  codeText: { fontSize: 11.5, color: COLORS.textSecondary, fontFamily: 'monospace' },
  primaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: 8,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '900', textTransform: 'uppercase' },
  secondaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.brand, fontSize: 13, fontWeight: '800' },
  autoCheckNote: { fontSize: 11.5, color: COLORS.textMuted, textAlign: 'center' },
  errorText: { fontSize: 13, color: COLORS.redText, textAlign: 'center', fontWeight: '700' },
  successContainer: { flexGrow: 1, justifyContent: 'center', padding: 20, backgroundColor: COLORS.bg },
  successCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.brandBorder,
    alignItems: 'center',
    gap: 12,
  },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontSize: 22, fontWeight: '900', color: COLORS.brandDark },
  successSubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
})
