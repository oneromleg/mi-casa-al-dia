import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { Card, Screen, useTheme } from '../../src/components/UI';

export default function MoreScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const items = [
    ['mas.invoices', 'receipt-outline', '/invoices'],
    ['mas.documents', 'document-text-outline', '/documents'],
    ['mas.appliances', 'hardware-chip-outline', '/appliances'],
    ['mas.tasks', 'checkbox-outline', '/tasks'],
    ['mas.shopping', 'cart-outline', '/shopping'],
    ['mas.guarantees', 'shield-checkmark-outline', '/guarantees'],
    ['mas.repairs', 'construct-outline', '/repairs'],
    ['mas.statistics', 'stats-chart-outline', '/statistics'],
    ['mas.search', 'search-outline', '/search'],
    ['mas.homeAssistant', 'sparkles-outline', '/assistant'],
    ['mas.settings', 'settings-outline', '/settings'],
  ] as const;
  return (
    <Screen title={t('mas.title')} subtitle={t('mas.subtitle')}>
      {items.map(([title, icon, route]) => (
        <Card key={title} onPress={() => router.push(route as any)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name={icon as any} size={24} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', flex: 1 }}>{t(title)}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
