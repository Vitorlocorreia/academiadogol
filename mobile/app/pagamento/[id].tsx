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
import { fetchBookingDetails } from '../../src/api'
import type { BookingItem, PixData } from '../../src/types'
import { COLORS, formatCurrency, formatDateBR } from '../../src/theme'
import { useAuth } from '../../src/context/AuthContext'

export default function PagamentoPixScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { refreshPortalData } = useAuth()

  const [booking, setBooking] = useState<BookingItem | null>(null)
  const [pix, setPix] = useState<PixData | null>(null)
  const [isConfirmed, setIsConfirmed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)
  const [copied, setCopied] = useState(false)

  const checkStatus = useCallback(async (silent = false) => {
    if (!id) return
    if (!silent) setChecking(true)
    try {
      const res = await fetchBookingDetails(id)
      setBooking(res.booking)
      setPix(res.pix)
      if (res.isConfirmed) {
        setIsConfirmed(true)
        refreshPortalData().catch(() => {})
      }
    } catch (err: any) {
      if (!silent) Alert.alert('Erro', err.message || 'Falha ao consultar pagamento.')
    } finally {
      setLoading(false)
      setChecking(false)
    }
  }, [id, refreshPortalData])

  useEffect(() => {
    checkStatus(true)
  }, [checkStatus])

  // Polling automático a cada 5 segundos enquanto pendente
  useEffect(() => {
    if (isConfirmed) return
    const timer = setInterval(() => {
      checkStatus(true)
    }, 5000)
    return () => clearInterval(timer)
  }, [isConfirmed, checkStatus])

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
        <Text style={styles.loadingText}>Gerando QR Code PIX...</Text>
      </View>
    )
  }

  if (isConfirmed && booking) {
    return (
      <ScrollView contentContainerStyle={styles.successContainer}>
        <View style={styles.successCard}>
          <View style={styles.successCircle}>
            <Ionicons name="checkmark" size={44} color={COLORS.white} />
          </View>
          <Text style={styles.successTitle}>Reserva Confirmada!</Text>
          <Text style={styles.successSubtitle}>
            Seu pagamento PIX foi identificado automaticamente. Bom jogo!
          </Text>

          <View style={styles.infoBox}>
            <Text style={styles.infoLine}>Campo: {booking.field?.name}</Text>
            <Text style={styles.infoLine}>
              Data: {formatDateBR(booking.date)} • {booking.start_time.slice(0, 5)} às {booking.end_time.slice(0, 5)}
            </Text>
            <Text style={styles.infoLine}>Sinal Pago: {formatCurrency(booking.deposit_amount)}</Text>
            <Text style={styles.infoLine}>
              Restante no dia: {formatCurrency(booking.remaining_amount)}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.replace('/(tabs)/jogos')}
          >
            <Text style={styles.primaryBtnText}>Ir para Meus Jogos</Text>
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
      {booking && (
        <View style={styles.summaryCard}>
          <Text style={styles.fieldTitle}>{booking.field?.name}</Text>
          <Text style={styles.dateText}>
            {formatDateBR(booking.date)} • {booking.start_time.slice(0, 5)} às {booking.end_time.slice(0, 5)}
          </Text>
          <View style={styles.amountBadge}>
            <Text style={styles.amountLabel}>Sinal PIX:</Text>
            <Text style={styles.amountValue}>{formatCurrency(booking.deposit_amount)}</Text>
          </View>
        </View>
      )}

      <View style={styles.pixCard}>
        <Text style={styles.pixHeading}>Pague via PIX com Confirmação Automática</Text>
        <Text style={styles.pixSub}>
          Escaneie o QR Code ou copie o código abaixo e pague no aplicativo do seu banco.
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
            {pix?.error || 'Código PIX indisponível no momento. Tente atualizar.'}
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
          Verificação automática ativa: esta tela confirma assim que o PIX cair.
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
  summaryCard: {
    backgroundColor: COLORS.brand,
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  fieldTitle: { color: COLORS.white, fontSize: 19, fontWeight: '900' },
  dateText: { color: '#E2E8F0', fontSize: 13, fontWeight: '700' },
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
  infoBox: {
    width: '100%',
    backgroundColor: COLORS.brandLight,
    borderRadius: 8,
    padding: 12,
    gap: 4,
  },
  infoLine: { fontSize: 13, fontWeight: '700', color: COLORS.brandDark },
})
