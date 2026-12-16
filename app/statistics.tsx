import { router } from 'expo-router';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Card, EmptyState, Screen, useTheme } from '../src/components/UI';
import { useAppStore } from '../src/store/AppStore';

export default function StatisticsScreen() {
  const { state } = useAppStore();
  const colors = useTheme();
  const financialItems = [...state.expenses, ...state.invoices, ...state.repairs];
  const totalAmount = financialItems.reduce((sum, item) => sum + (item.amount || 0), 0);
  const completed = state.tasks.filter((item) => item.status === 'Completada').length;
  const categories = financialItems.reduce<Record<string, number>>((acc, item) => {
    const key = item.category || 'Otros';
    acc[key] = (acc[key] || 0) + (item.amount || 0);
    return acc;
  }, {});
  return (
    <Screen title="Estadísticas" subtitle="Resumen real de los datos registrados">
      <TouchableOpacity onPress={() => router.back()}><Text style={{ color: colors.primary, fontWeight: '700' }}>← Volver</Text></TouchableOpacity>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Card><Text style={{ color: colors.muted }}>Importes totales</Text><Text style={{ color: colors.primary, fontSize: 20, fontWeight: '900' }}>{totalAmount.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</Text></Card>
        <Card><Text style={{ color: colors.muted }}>Tareas hechas</Text><Text style={{ color: colors.primary, fontSize: 24, fontWeight: '900' }}>{completed}</Text></Card>
      </View>
      {Object.keys(categories).length === 0
        ? <EmptyState title="Aún no hay estadísticas" text="Añade gastos, facturas o reparaciones y completa tareas para empezar." icon="stats-chart-outline" />
        : Object.entries(categories).map(([name, amount]) => (
          <Card key={name}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>{name}</Text>
              <Text style={{ color: colors.text, fontWeight: '900' }}>{amount.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</Text>
            </View>
          </Card>
        ))}
    </Screen>
  );
}
