import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Card, Screen, useTheme } from '../../src/components/UI';

export default function MoreScreen() {
  const colors = useTheme();
  const items = [
    ['Facturas', 'receipt-outline', '/invoices'],
    ['Documentos', 'document-text-outline', '/documents'],
    ['Electrodomésticos', 'hardware-chip-outline', '/appliances'],
    ['Tareas', 'checkbox-outline', '/tasks'],
    ['Compras', 'cart-outline', '/shopping'],
    ['Garantías', 'shield-checkmark-outline', '/guarantees'],
    ['Reparaciones', 'construct-outline', '/repairs'],
    ['Estadísticas', 'stats-chart-outline', '/statistics'],
    ['Buscador', 'search-outline', '/search'],
    ['Asistente del Hogar', 'sparkles-outline', '/assistant'],
    ['Ajustes', 'settings-outline', '/settings'],
  ] as const;
  return (
    <Screen title="Más" subtitle="Todas las herramientas del hogar">
      {items.map(([title, icon, route]) => (
        <Card key={title} onPress={() => router.push(route as any)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name={icon as any} size={24} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', flex: 1 }}>{title}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
