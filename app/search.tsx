import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { Card, EmptyState, Field, Screen, useTheme } from '../src/components/UI';
import { useAppStore } from '../src/store/AppStore';

export default function SearchScreen() {
  const { state } = useAppStore();
  const colors = useTheme();
  const [query, setQuery] = useState('');
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return Object.entries(state).flatMap(([collection, items]) =>
      items.filter((item) => `${item.title} ${item.category || ''} ${item.description || ''}`.toLowerCase().includes(needle))
        .map((item) => ({ ...item, collection }))
    );
  }, [query, state]);
  return (
    <Screen title="Buscador" subtitle="Encuentra información de todo el hogar">
      <TouchableOpacity onPress={() => router.back()}><Text style={{ color: colors.primary, fontWeight: '700' }}>← Volver</Text></TouchableOpacity>
      <Field label="Buscar" value={query} onChange={setQuery} placeholder="Nombre, categoría o nota" />
      {query.trim() && results.length === 0 ? <EmptyState title="Sin resultados" text="Prueba con otro término." icon="search-outline" /> : null}
      {results.map((item) => (
        <Card key={`${item.collection}-${item.id}`}>
          <Text style={{ color: colors.text, fontWeight: '800' }}>{item.title}</Text>
          <Text style={{ color: colors.muted, marginTop: 4 }}>{item.collection} · {item.category || 'Sin categoría'}</Text>
        </Card>
      ))}
    </Screen>
  );
}
