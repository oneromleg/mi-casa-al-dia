import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, EmptyState, Screen, useTheme } from '../../src/components/UI';
import { useAppStore } from '../../src/store/AppStore';

import { AdBanner } from '../../src/components/AdBanner';
export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const { state, profileName, homeName } = useAppStore();
  const colors = useTheme();
  const pending = [...state.tasks.filter((x) => x.status !== 'Completada'), ...state.invoices.filter((x) => x.status !== 'Pagada')];
  pending.sort((a, b) => (a.priority === 'Alta' ? -1 : 1));
  const total = [...state.expenses, ...state.invoices, ...state.repairs]
    .reduce((sum, item) => sum + (item.amount || 0), 0);
  const actions = [
    ['home.actions.invoice', 'receipt-outline', '/invoices'],
    ['home.actions.document', 'document-text-outline', '/documents'],
    ['home.actions.appliance', 'hardware-chip-outline', '/appliances'],
    ['home.actions.task', 'checkbox-outline', '/tasks'],
    ['home.actions.expense', 'wallet-outline', '/gastos'],
    ['home.actions.reminder', 'notifications-outline', '/calendar'],
  ] as const;
  const locale = i18n.resolvedLanguage ?? i18n.language;

  return (
    <Screen title={t(profileName ? 'home.greetingWithName' : 'home.greeting', { name: profileName })} subtitle={homeName || t('home.defaultHome')}>
      <Text style={{ color: colors.muted, marginBottom: 4 }}>{new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {actions.map(([title, icon, route]) => (
          <TouchableOpacity key={title} onPress={() => router.push(route as any)} style={{ width: '31.5%', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, alignItems: 'center', padding: 12, gap: 6 }}>
            <Ionicons name={icon as any} size={24} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 12, textAlign: 'center', fontWeight: '700' }}>{t(title)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Card>
        <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800', marginBottom: 8 }}>{t('home.monthSummary')}</Text>
        <Text style={{ color: colors.primary, fontSize: 26, fontWeight: '900' }}>{total.toLocaleString(locale, { style: 'currency', currency: 'EUR' })}</Text>
        <Text style={{ color: colors.muted }}>{t('home.registeredExpenses')}</Text>
      </Card>

      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 8 }}>{t('home.pendingHeading')}</Text>
      {pending.length === 0
        ? <EmptyState title={t('home.allUpToDate')} text={t('home.noPending')} icon="checkmark-done-outline" />
        : pending.slice(0, 6).map((item) => (
          <Card key={item.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{item.title}</Text>
                <Text style={{ color: colors.muted, marginTop: 3 }}>{item.category || item.status || t('home.pending')}{item.date ? ` · ${item.date}` : ''}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </View>
          </Card>
        ))}

      <AdBanner />
    </Screen>
  );
}
