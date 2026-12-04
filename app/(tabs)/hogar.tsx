import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Card, EmptyState, Screen, useTheme } from '../../src/components/UI';
import { useAppStore } from '../../src/store/AppStore';

export default function HogarScreen() {
  const { state } = useAppStore();
  const colors = useTheme();
  const sections = [
    ['Habitaciones', 'rooms', 'bed-outline', '/rooms'],
    ['Electrodomésticos', 'appliances', 'hardware-chip-outline', '/appliances'],
    ['Reparaciones', 'repairs', 'construct-outline', '/repairs'],
  ] as const;
  return (
    <Screen title="Mi hogar" subtitle="Organiza tu vivienda y sus elementos">
      {sections.map(([title, key, icon, route]) => (
        <Card key={key} onPress={() => router.push(route as any)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name={icon as any} size={28} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>{title}</Text>
              <Text style={{ color: colors.muted }}>{state[key].length} elementos</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </View>
        </Card>
      ))}
      {state.homes.length === 0
        ? <EmptyState title="Añade tu vivienda" text="Configura el nombre y la dirección de tu hogar." icon="home-outline" />
        : state.homes.map((home) => <Card key={home.id}><Text style={{ color: colors.text, fontWeight: '800' }}>{home.title}</Text><Text style={{ color: colors.muted }}>{home.description}</Text></Card>)}
    </Screen>
  );
}
