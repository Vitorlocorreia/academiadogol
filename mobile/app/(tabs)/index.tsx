import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { fetchFields } from '../../src/api'
import type { Field } from '../../src/types'
import { COLORS, formatCurrency } from '../../src/theme'
import { useAuth } from '../../src/context/AuthContext'

export default function HomeFieldsScreen() {
  const router = useRouter()
  const { user } = useAuth()
  const [fields, setFields] = useState<Field[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    try {
      setError('')
      const res = await fetchFields()
      setFields(res.fields ?? [])
    } catch (err: any) {
      setError(err.message || 'Não foi possível carregar os campos.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filtered = fields.filter((f) =>
    f.name.toLowerCase().includes(search.trim().toLowerCase())
  )

  const getStartingPrice = (field: Field) => {
    const jogoPkgs = (field.packages || []).filter((p) => p.category !== 'festa')
    if (jogoPkgs.length > 0) {
      return Math.min(...jogoPkgs.map((p) => Number(p.total_price)))
    }
    return Number(field.hourly_rate || 0)
  }

  return (
    <View style={styles.container}>
      {/* Banner superior */}
      <View style={styles.heroBanner}>
        <View style={styles.heroTopRow}>
          <View style={styles.badgeQuick}>
            <Ionicons name="flash" size={13} color={COLORS.brand} />
            <Text style={styles.badgeQuickText}>ALUGUEL RÁPIDO • SEM LOGIN</Text>
          </View>
          {user && (
            <Text style={styles.greetingText} numberOfLines={1}>
              Olá, {user.name.split(' ')[0]}
            </Text>
          )}
        </View>
        <Text style={styles.heroTitle}>Escolha seu campo e reserve em segundos</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar unidade (ex: Janga, Candeias...)"
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.brand} />
          <Text style={styles.loadingText}>Carregando campos disponíveis...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={44} color={COLORS.textMuted} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
            <Text style={styles.retryBtnText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true)
                loadData()
              }}
              tintColor={COLORS.brand}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>Nenhum campo encontrado.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const photo = item.photo_urls?.[0]
            const startingPrice = getStartingPrice(item)
            return (
              <TouchableOpacity
                activeOpacity={0.9}
                style={styles.card}
                onPress={() => router.push(`/campo/${item.id}`)}
              >
                {photo ? (
                  <Image source={{ uri: photo }} style={styles.cardImage} resizeMode="cover" />
                ) : (
                  <View style={styles.cardImageFallback}>
                    <Image
                      source={require('../../assets/images/icon.png')}
                      style={styles.fallbackLogo}
                      resizeMode="contain"
                    />
                    <Text style={styles.fallbackTitle}>{item.name.toUpperCase()}</Text>
                  </View>
                )}

                <View style={styles.cardBody}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.fieldName}>{item.name}</Text>
                    <View style={styles.pricePill}>
                      <Text style={styles.priceLabel}>a partir de</Text>
                      <Text style={styles.priceValue}>{formatCurrency(startingPrice)}</Text>
                    </View>
                  </View>

                  {item.description ? (
                    <Text style={styles.fieldDesc} numberOfLines={2}>
                      {item.description}
                    </Text>
                  ) : null}

                  {item.amenities && item.amenities.length > 0 && (
                    <View style={styles.amenitiesRow}>
                      {item.amenities.slice(0, 3).map((am) => (
                        <View key={am} style={styles.amenityTag}>
                          <Text style={styles.amenityText}>{am}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  <View style={styles.cardFooter}>
                    <View style={styles.sinalBadge}>
                      <Ionicons name="qr-code-outline" size={14} color={COLORS.brand} />
                      <Text style={styles.sinalText}>Sinal PIX R$ 150</Text>
                    </View>

                    <View style={styles.ctaBtn}>
                      <Text style={styles.ctaBtnText}>Ver Horários</Text>
                      <Ionicons name="arrow-forward" size={14} color={COLORS.white} />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  heroBanner: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badgeQuick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.white,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  badgeQuickText: {
    color: COLORS.brand,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  greetingText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
    maxWidth: 130,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
  },
  listContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  cardImage: {
    width: '100%',
    height: 155,
    backgroundColor: '#E2E8F0',
  },
  cardImageFallback: {
    width: '100%',
    height: 145,
    backgroundColor: COLORS.brandDark,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  fallbackLogo: {
    width: 64,
    height: 64,
  },
  fallbackTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
  cardBody: {
    padding: 14,
    gap: 8,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  fieldName: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
    flex: 1,
  },
  pricePill: {
    alignItems: 'flex-end',
  },
  priceLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.brand,
  },
  fieldDesc: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  amenitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  amenityTag: {
    backgroundColor: COLORS.brandLight,
    borderColor: COLORS.brandBorder,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  amenityText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.brandDark,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  sinalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sinalText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
  },
  ctaBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    color: COLORS.redText,
    textAlign: 'center',
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  retryBtn: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 6,
  },
  retryBtnText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 13,
  },
})
