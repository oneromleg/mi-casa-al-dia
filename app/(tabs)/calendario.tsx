import { router } from 'expo-router';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Card, EmptyState, Screen, useTheme } from '../../src/components/UI';
import { useAppStore } from '../../src/store/AppStore';

export default function CalendarScreen() {
  const { state } = useAppStore();
  const colors = useTheme();
  return (
    <Screen title="Calendario" subtitle="Tus próximos vencimientos y eventos">
      <TouchableOpacity onPress={() => router.push('/calendar')} style={{ backgroundColor: colors.primary, borderRadius: 14, padding: 14, alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>Añadir evento</Text>
      </TouchableOpacity>
      {state.events.length === 0
        ? <EmptyState title="Sin eventos" text="Programa pagos, revisiones, tareas o citas." icon="calendar-outline" />
        : state.events.sort((a, b) => (a.date || '').localeCompare(b.date || '')).map((event) => (
          <Card key={event.id}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>{event.title}</Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>{event.date || 'Sin fecha'} · {event.category || 'Personal'}</Text>
          </Card>
        ))}
    </Screen>
  );
}
