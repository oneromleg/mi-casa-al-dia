import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAppStore } from '../store/AppStore';
import { darkTheme, lightTheme } from '../theme';

export function useTheme() {
  const { theme } = useAppStore();
  return theme === 'dark' ? darkTheme : lightTheme;
}

export function Screen({ children, title, subtitle }: { children: React.ReactNode; title?: string; subtitle?: string }) {
  const colors = useTheme();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={styles.screen}>
      {title ? <Text style={[styles.title, { color: colors.text }]}>{title}</Text> : null}
      {subtitle ? <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text> : null}
      {children}
    </ScrollView>
  );
}

export function Card({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) {
  const colors = useTheme();
  const Component = onPress ? TouchableOpacity : View;
  return <Component onPress={onPress} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</Component>;
}

export function Field({ label, value, onChange, multiline, keyboardType, placeholder }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad'; placeholder?: string;
}) {
  const colors = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        keyboardType={keyboardType}
        style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
      />
    </View>
  );
}

export function PrimaryButton({ title, onPress }: { title: string; onPress: () => void }) {
  const colors = useTheme();
  return <TouchableOpacity onPress={onPress} style={[styles.primary, { backgroundColor: colors.primary }]}><Text style={styles.primaryText}>{title}</Text></TouchableOpacity>;
}

export function EmptyState({ title, text, icon = 'home-outline' }: { title: string; text: string; icon?: keyof typeof Ionicons.glyphMap }) {
  const colors = useTheme();
  return (
    <Card>
      <View style={styles.empty}>
        <Ionicons name={icon} size={38} color={colors.primary} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.emptyText, { color: colors.muted }]}>{text}</Text>
      </View>
    </Card>
  );
}

export function confirmDelete(onConfirm: () => void) {
  Alert.alert('Eliminar', 'Esta acción no se puede deshacer.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: onConfirm },
  ]);
}

const styles = StyleSheet.create({
  screen: { padding: 20, paddingBottom: 40, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', marginTop: 8 },
  subtitle: { fontSize: 14, marginBottom: 6 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 4 },
  field: { gap: 6, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48, fontSize: 16 },
  primary: { borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 6 },
  primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  empty: { alignItems: 'center', paddingVertical: 18, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  emptyText: { textAlign: 'center', lineHeight: 20 },
});
