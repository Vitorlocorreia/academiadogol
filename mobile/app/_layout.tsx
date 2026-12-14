import React from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { AuthProvider } from '../src/context/AuthContext'
import { COLORS } from '../src/theme'

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.brand },
          headerTintColor: COLORS.white,
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: COLORS.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="campo/[id]"
          options={{ title: 'Escolher Horário', headerBackTitle: 'Voltar' }}
        />
        <Stack.Screen
          name="reservar"
          options={{ title: 'Finalizar Reserva', headerBackTitle: 'Voltar' }}
        />
        <Stack.Screen
          name="pagamento/[id]"
          options={{ title: 'Pagamento PIX', headerBackTitle: 'Voltar' }}
        />
        <Stack.Screen
          name="mensalidade/[id]"
          options={{ title: 'Pagar Mensalidade', headerBackTitle: 'Voltar' }}
        />
      </Stack>
    </AuthProvider>
  )
}
