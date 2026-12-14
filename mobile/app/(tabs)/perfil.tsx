import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../../src/context/AuthContext'
import { requestAccountDeletion } from '../../src/api'
import { APP_WEB_URL, COLORS, WHATSAPP_ARENA } from '../../src/theme'

export default function PerfilScreen() {
  const { user, signInWithPhone, saveProfile, signOut } = useAuth()

  const [phone, setPhone] = useState(user?.phone || '')
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [cpf, setCpf] = useState(user?.cpf || '')
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (user) {
      setPhone(user.phone || '')
      setName(user.name || '')
      setEmail(user.email || '')
      setCpf(user.cpf || '')
    }
  }, [user])

  const handleLogin = async () => {
    const clean = phone.replace(/\D/g, '')
    if (clean.length < 10) {
      Alert.alert('WhatsApp inválido', 'Digite seu número com DDD (ex: 81999096142).')
      return
    }
    setLoading(true)
    try {
      const res = await signInWithPhone(clean, name)
      Alert.alert(
        'Conectado!',
        res.foundExisting
          ? 'Encontramos seu cadastro e sincronizamos seus jogos e mensalidades.'
          : 'Sessão iniciada! Você pode completar seus dados abaixo para reservas mais rápidas.'
      )
    } catch (err: any) {
      Alert.alert('Erro', err.message || 'Falha ao conectar.')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    const cleanPhone = phone.replace(/\D/g, '')
    if (cleanPhone.length < 10 || name.trim().length < 2) {
      Alert.alert('Dados incompletos', 'Informe seu nome e um WhatsApp válido.')
      return
    }
    setLoading(true)
    try {
      await saveProfile({
        phone: cleanPhone,
        name: name.trim(),
        email: email.trim(),
        cpf: cpf.replace(/\D/g, ''),
      })
      Alert.alert('Perfil Salvo', 'Seus dados foram atualizados com sucesso.')
    } catch (err: any) {
      Alert.alert('Erro', err.message || 'Não foi possível salvar.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAccount = () => {
    if (!user?.phone) return
    Alert.alert(
      'Excluir Minha Conta',
      'Tem certeza? Seus dados pessoais serão anonimizados e removidos do aplicativo. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir Definitivamente',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true)
            try {
              const res = await requestAccountDeletion(user.phone)
              await signOut()
              setPhone('')
              setName('')
              setEmail('')
              setCpf('')
              Alert.alert('Conta Excluída', res.message)
            } catch (err: any) {
              Alert.alert('Não foi possível excluir', err.message || 'Tente novamente.')
            } finally {
              setDeleting(false)
            }
          },
        },
      ]
    )
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Card de Conta */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="person-circle" size={40} color={COLORS.brand} />
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>
              {user ? user.name : 'Entrar ou Salvar Dados'}
            </Text>
            <Text style={styles.cardSubtitle}>
              {user
                ? 'Conta conectada • Reservas em 1 toque ativadas'
                : 'Opcional: salve seus dados para agilizar reservas e ver mensalidades'}
            </Text>
          </View>
        </View>

        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>WhatsApp (com DDD) *</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              editable={!user}
              placeholder="81999096142"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="phone-pad"
              style={[styles.input, user && styles.inputDisabled]}
            />
          </View>

          {user && (
            <>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Nome Completo *</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Seu nome"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>CPF (para emissão rápida de PIX)</Text>
                <TextInput
                  value={cpf}
                  onChangeText={setCpf}
                  placeholder="000.000.000-00"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>E-mail (opcional)</Text>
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
            </>
          )}

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={user ? handleSave : handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.primaryBtnText}>
                {user ? 'Salvar Alterações' : 'Entrar com WhatsApp'}
              </Text>
            )}
          </TouchableOpacity>

          {user && (
            <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
              <Ionicons name="log-out-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.logoutBtnText}>Sair desta conta</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Atendimento & Links Legais (Obrigatórios App Store / Google Play) */}
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Atendimento & Documentos</Text>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Linking.openURL(`https://wa.me/${WHATSAPP_ARENA}`)}
        >
          <Ionicons name="logo-whatsapp" size={20} color={COLORS.whatsapp} />
          <Text style={styles.menuItemText}>Falar com a Academia do Gol no WhatsApp</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Linking.openURL(`${APP_WEB_URL}/privacidade`)}
        >
          <Ionicons name="document-text-outline" size={20} color={COLORS.brand} />
          <Text style={styles.menuItemText}>Política de Privacidade (LGPD)</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Linking.openURL(`${APP_WEB_URL}/termos`)}
        >
          <Ionicons name="shield-outline" size={20} color={COLORS.brand} />
          <Text style={styles.menuItemText}>Termos de Uso e Cancelamento (48h)</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Exclusão de Conta (Obrigatório Apple App Store & Google Play) */}
      {user && (
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDeleteAccount}
          disabled={deleting}
        >
          {deleting ? (
            <ActivityIndicator color={COLORS.redText} />
          ) : (
            <>
              <Ionicons name="trash-outline" size={16} color={COLORS.redText} />
              <Text style={styles.deleteBtnText}>Excluir minha conta</Text>
            </>
          )}
        </TouchableOpacity>
      )}

      <Text style={styles.versionText}>Academia do Gol • Versão 1.0.0</Text>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 16, paddingBottom: 36 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: '900', color: COLORS.text },
  cardSubtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  form: { gap: 12 },
  fieldGroup: { gap: 5 },
  label: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  input: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.bg,
  },
  inputDisabled: {
    backgroundColor: '#F1F5F9',
    color: COLORS.textSecondary,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 8,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 14, textTransform: 'uppercase' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  logoutBtnText: { color: COLORS.textSecondary, fontWeight: '700', fontSize: 13 },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  menuItemText: { flex: 1, fontSize: 13.5, fontWeight: '600', color: COLORS.text },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    backgroundColor: COLORS.redBg,
  },
  deleteBtnText: { color: COLORS.redText, fontWeight: '800', fontSize: 13 },
  versionText: {
    textAlign: 'center',
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 4,
  },
})
