import { router } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Card, Screen, useTheme } from '../src/components/UI';
import { supabase } from '../src/src/lib/supabase';

export default function AssistantScreen() {
  const colors = useTheme();
  const [isLoading, setIsLoading] = React.useState(false);
  const [result, setResult] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const options = [
    { label: 'Crear un calendario de limpieza', prompt: 'Crea un calendario semanal de limpieza para un piso de 2 habitaciones.' },
    { label: 'Organizar una lista de compra', prompt: 'Genera una lista de compra semanal para una familia de 4 personas.' },
    { label: 'Proponer un plan de mantenimiento', prompt: 'Propón un plan de mantenimiento mensual para una casa.' },
    { label: 'Sugerir formas de ahorrar energía', prompt: 'Dame 5 consejos prácticos para ahorrar energía en casa.' },
  ];

  const handleAskAI = async (userPrompt: string) => {
    if (isLoading) return;
    setIsLoading(true);
    setResult(null);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase.functions.invoke('generate-home-helper', {
        body: { prompt: userPrompt },
      });
      if (error) {
        console.error('generate-home-helper failed:', error);
        setErrorMessage('No pudimos generar una respuesta. Inténtalo de nuevo.');
        return;
      }
      if (typeof data?.result !== 'string') {
        console.error('generate-home-helper returned no result:', data);
        setErrorMessage('La respuesta recibida no es válida. Inténtalo de nuevo.');
        return;
      }
      setResult(data.result);
    } catch (error) {
      console.error('Could not reach generate-home-helper:', error);
      setErrorMessage('No se pudo conectar con el asistente. Inténtalo de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen title="Asistente del Hogar" subtitle="Integración opcional mediante backend seguro">
      <TouchableOpacity onPress={() => router.back()}><Text style={{ color: colors.primary, fontWeight: '700' }}>← Volver</Text></TouchableOpacity>
      {options.map(({ label, prompt }) => (
        <Card key={label} onPress={() => handleAskAI(prompt)}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{label}</Text>
        </Card>
      ))}
      {isLoading ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={{ color: colors.text }}>El asistente está preparando tu respuesta…</Text>
          </View>
        </Card>
      ) : null}
      {errorMessage ? <Card><Text style={{ color: '#B42318', lineHeight: 21 }}>{errorMessage}</Text></Card> : null}
      {result ? <Card><Text style={{ color: colors.text, lineHeight: 22 }}>{result}</Text></Card> : null}
    </Screen>
  );
}
