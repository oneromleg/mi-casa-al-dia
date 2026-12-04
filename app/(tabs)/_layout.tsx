import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../../src/store/AppStore';
import { darkTheme, lightTheme } from '../../src/theme';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { theme } = useAppStore();
  const colors = theme === 'dark' ? darkTheme : lightTheme;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: colors.border,
          height: 68 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: ({ size, focused }) => <Ionicons name="home-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="hogar" options={{ title: 'Mi hogar', tabBarIcon: ({ size, focused }) => <Ionicons name="business-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="calendario" options={{ title: 'Calendario', tabBarIcon: ({ size, focused }) => <Ionicons name="calendar-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="gastos" options={{ title: 'Gastos', tabBarIcon: ({ size, focused }) => <Ionicons name="wallet-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
      <Tabs.Screen name="mas" options={{ title: 'Más', tabBarIcon: ({ size, focused }) => <Ionicons name="ellipsis-horizontal-outline" size={size} color={focused ? colors.primary : colors.muted} /> }} />
    </Tabs>
  );
}
