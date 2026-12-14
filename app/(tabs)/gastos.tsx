import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text, TouchableOpacity, View } from 'react-native';
import { Card, EmptyState, Screen, useTheme } from '../../src/components/UI';
import { useAppStore } from '../../src/store/AppStore';

export default function ExpensesScreen() {
  const { t, i18n } = useTranslation();
  const { state } = useAppStore();
  const colors = useTheme();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const month = new Date().toISOString().slice(0, 7);
  const expenses = state.expenses.filter((item) => item.date?.startsWith(month));
  const total = expenses.reduce((sum, item) => sum + (item.amount || 0), 0);
  return (
    <Screen title={t('gastos.title')} subtitle={t('gastos.subtitle')}>
      <Card>
        <Text style={{ color: colors.muted }}>{t('gastos.spentThisMonth')}</Text>
        <Text style={{ color: colors.primary, fontSize: 30, fontWeight: '900' }}>{total.toLocaleString(locale, { style: 'currency', currency: 'EUR' })}</Text>
      </Card>
      <TouchableOpacity onPress={() => router.push('/expenses')} style={{ backgroundColor: colors.primary, borderRadius: 14, padding: 14, alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>{t('gastos.registerMovement')}</Text>
      </TouchableOpacity>
      {expenses.length === 0
        ? <EmptyState title={t('gastos.emptyTitle')} text={t('gastos.emptyText')} icon="wallet-outline" />
        : expenses.map((item) => (
          <Card key={item.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}><Text style={{ color: colors.text, fontWeight: '800' }}>{item.title}</Text><Text style={{ color: colors.muted }}>{item.category}</Text></View>
              <Text style={{ color: colors.text, fontWeight: '900' }}>-{(item.amount || 0).toLocaleString(locale, { style: 'currency', currency: 'EUR' })}</Text>
            </View>
          </Card>
        ))}
    </Screen>
  );
}
