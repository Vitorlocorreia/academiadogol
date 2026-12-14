import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { BookingItem, CustomerProfile, FixedContractItem } from '../types'
import { fetchCustomerPortal, updateCustomerProfile } from '../api'
import { setupPushNotifications } from '../notifications'

const STORAGE_KEY = '@academiadogol:customer_session'

interface AuthContextValue {
  user: CustomerProfile | null
  bookings: BookingItem[]
  contracts: FixedContractItem[]
  isLoadingSession: boolean
  isSyncingData: boolean
  signInWithPhone: (phone: string, fallbackName?: string) => Promise<{ foundExisting: boolean }>
  saveProfile: (profile: CustomerProfile) => Promise<void>
  refreshPortalData: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CustomerProfile | null>(null)
  const [bookings, setBookings] = useState<BookingItem[]>([])
  const [contracts, setContracts] = useState<FixedContractItem[]>([])
  const [isLoadingSession, setIsLoadingSession] = useState(true)
  const [isSyncingData, setIsSyncingData] = useState(false)

  const syncByPhone = useCallback(async (phone: string, currentProfile?: CustomerProfile | null) => {
    const clean = phone.replace(/\D/g, '')
    if (clean.length < 8) return { foundExisting: false }

    setIsSyncingData(true)
    try {
      const data = await fetchCustomerPortal(clean)
      setBookings(data.bookings ?? [])
      setContracts(data.contracts ?? [])

      if (data.customer) {
        const merged: CustomerProfile = {
          id: data.customer.id,
          name: data.customer.name || currentProfile?.name || 'Cliente',
          phone: clean,
          email: data.customer.email ?? currentProfile?.email ?? '',
          cpf: data.customer.cpf ?? currentProfile?.cpf ?? '',
        }
        setUser(merged)
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
        return { foundExisting: true }
      }
      return { foundExisting: (data.contracts?.length ?? 0) > 0 || (data.bookings?.length ?? 0) > 0 }
    } catch (err) {
      console.warn('[AuthContext] Erro ao sincronizar portal:', err)
      return { foundExisting: false }
    } finally {
      setIsSyncingData(false)
    }
  }, [])

  useEffect(() => {
    async function restore() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as CustomerProfile
          if (parsed?.phone) {
            setUser(parsed)
            await syncByPhone(parsed.phone, parsed)
            setupPushNotifications(parsed.phone).catch(() => {})
          }
        }
      } catch {
        // ignora erro de leitura
      } finally {
        setIsLoadingSession(false)
      }
    }
    restore()
  }, [syncByPhone])

  const signInWithPhone = useCallback(
    async (phone: string, fallbackName?: string) => {
      const clean = phone.replace(/\D/g, '')
      const draft: CustomerProfile = {
        name: fallbackName?.trim() || 'Cliente',
        phone: clean,
      }
      setUser(draft)
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
      const res = await syncByPhone(clean, draft)
      setupPushNotifications(clean).catch(() => {})
      return res
    },
    [syncByPhone]
  )

  const saveProfile = useCallback(async (profile: CustomerProfile) => {
    const cleanPhone = profile.phone.replace(/\D/g, '')
    const res = await updateCustomerProfile({
      phone: cleanPhone,
      name: profile.name,
      email: profile.email || '',
      cpf: profile.cpf || '',
    })
    const saved = res.customer ?? { ...profile, phone: cleanPhone }
    setUser(saved)
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    setupPushNotifications(cleanPhone).catch(() => {})
  }, [])

  const refreshPortalData = useCallback(async () => {
    if (user?.phone) {
      await syncByPhone(user.phone, user)
    }
  }, [user, syncByPhone])

  const signOut = useCallback(async () => {
    setUser(null)
    setBookings([])
    setContracts([])
    await AsyncStorage.removeItem(STORAGE_KEY)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        bookings,
        contracts,
        isLoadingSession,
        isSyncingData,
        signInWithPhone,
        saveProfile,
        refreshPortalData,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return ctx
}
