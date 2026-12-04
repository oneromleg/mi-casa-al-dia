import { router } from 'expo-router';
import React from 'react';
import { Alert, Text, TouchableOpacity } from 'react-native';
import { Card, Screen, useTheme } from '../src/components/UI';

export default function AssistantScreen() {
  const colors = useTheme();
  const options = [
    'Crear un calendario de limpieza',
    'Organizar una lista de compra',
    'Proponer un plan de mantenimiento',
    'Sugerir formas de ahorrar energía',
  ];
  return (
    <Screen title="Asistente del Hogar" subtitle="Integración opcional mediante backend seguro">
      <TouchableOpacity onPress={() => router.back()}><Text style={{ color: colors.primary, fontWeight: '700' }}>← Volver</Text></TouchableOpacity>
      <Card>
        <Text style={{ color: colors.text, lineHeight: 21 }}>El asistente con IA no está conectado. Esta versión prepara la interfaz sin incluir claves ni activar servicios de pago.</Text>
      </Card>
      {options.map((option) => (
        <Card key={option} onPress={() => Alert.alert('Asistente no conectado', 'Configura una función backend segura con tu proveedor de IA para activar esta opción.')}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{option}</Text>
        </Card>
      ))}
    </Screen>
  );
}
