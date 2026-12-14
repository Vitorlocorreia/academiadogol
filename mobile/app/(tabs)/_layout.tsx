import React from 'react'
import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../src/theme'

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.brand,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        headerStyle: {
          backgroundColor: COLORS.brand,
        },
        headerTintColor: COLORS.white,
        headerTitleStyle: {
          fontWeight: '800',
          fontSize: 17,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          headerTitle: 'Academia do Gol',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="football-outline" size={size} color={String(color || COLORS.textMuted)} />
          ),
        }}
      />
      <Tabs.Screen
        name="jogos"
        options={{
          title: 'Meus Jogos',
          headerTitle: 'Meus Jogos',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size} color={String(color || COLORS.textMuted)} />
          ),
        }}
      />
      <Tabs.Screen
        name="mensalidades"
        options={{
          title: 'Mensalidades',
          headerTitle: 'Área do Mensalista',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="card-outline" size={size} color={String(color || COLORS.textMuted)} />
          ),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          headerTitle: 'Minha Conta',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={String(color || COLORS.textMuted)} />
          ),
        }}
      />
    </Tabs>
  )
}
