import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text, TouchableOpacity } from 'react-native';
import { useAppStore } from '../../src/store/AppStore';
import { Card, EmptyState, Screen, useTheme } from '../../src/components/UI';
import { AdBanner } from '../../src/components/AdBanner';
import { BANNER_CALENDAR } from '../../src/config/ads';

export default function CalendarScreen() {
  const { t } = useTranslation();
  const { state } = useAppStore();
  const colors = useTheme();
  return (
    <Screen title={t('calendario.title')} subtitle={t('calendario.subtitle')}>
      <TouchableOpacity onPress={() => router.push('/calendar')} style={{ backgroundColor: colors.primary, borderRadius: 14, padding: 14, alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>{t('calendario.addEvent')}</Text>
      </TouchableOpacity>
      {state.events.length === 0
        ? <EmptyState title={t('calendario.emptyTitle')} text={t('calendario.emptyText')} icon="calendar-outline" />
        : state.events.sort((a, b) => (a.date || '').localeCompare(b.date || '')).map((event) => (
          <Card key={event.id}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>{event.title}</Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>{event.date || t('calendario.noDate')} · {event.category || t('calendario.personal')}</Text>
          </Card>
        ))}
      <AdBanner unitId={BANNER_CALENDAR} />
    </Screen>
  );
}

