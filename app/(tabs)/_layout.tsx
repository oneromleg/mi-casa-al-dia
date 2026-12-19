import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../../src/store/AppStore';
import { darkTheme, lightTheme } from '../../src/theme';

export default function TabsLayout() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { theme } = useAppStore();
  const colors = theme === 'dark' ? darkTheme : lightTheme;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 10 },
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: colors.border,
          height: 68 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.inicio'), tabBarIcon: ({ size, focused }) => <Ionicons name="home-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="hogar" options={{ title: t('tabs.miHogar'), tabBarIcon: ({ size, focused }) => <Ionicons name="business-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="calendario" options={{ title: t('tabs.calendario'), tabBarIcon: ({ size, focused }) => <Ionicons name="calendar-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="gastos" options={{ title: t('tabs.gastos'), tabBarIcon: ({ size, focused }) => <Ionicons name="wallet-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="statistics" options={{ title: t('tabs.estadisticas'), tabBarIcon: ({ size, focused }) => <Ionicons name="bar-chart-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="assistant" options={{ title: t('tabs.asistente'), tabBarHideOnKeyboard: true, tabBarIcon: ({ size, focused }) => <Ionicons name="chatbubbles-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="mas" options={{ title: t('tabs.mas'), tabBarIcon: ({ size, focused }) => <Ionicons name="ellipsis-horizontal-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
    </Tabs>
  );
}
