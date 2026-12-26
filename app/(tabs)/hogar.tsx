import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { Card, EmptyState, Screen, useTheme } from '../../src/components/UI';
import { useAppStore } from '../../src/store/AppStore';
import { AdBanner } from '../../src/components/AdBanner';
import { BANNER_HOME_TAB } from '../../src/config/ads';

export default function HogarScreen() {
  const { t } = useTranslation();
  const { state } = useAppStore();
  const colors = useTheme();
  const sections = [
    ['hogar.rooms', 'rooms', 'bed-outline', '/rooms'],
    ['hogar.appliances', 'appliances', 'hardware-chip-outline', '/appliances'],
    ['hogar.repairs', 'repairs', 'construct-outline', '/repairs'],
  ] as const;
  return (
    <Screen title={t('hogar.title')} subtitle={t('hogar.subtitle')}>
      {sections.map(([title, key, icon, route]) => (
        <Card key={key} onPress={() => router.push(route as any)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name={icon as any} size={28} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>{t(title)}</Text>
              <Text style={{ color: colors.muted }}>{t('hogar.itemsCount', { count: state[key].length })}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </View>
        </Card>
      ))}
      {state.homes.length === 0
        ? <EmptyState title={t('hogar.emptyTitle')} text={t('hogar.emptyText')} icon="home-outline" />
        : state.homes.map((home) => <Card key={home.id}><Text style={{ color: colors.text, fontWeight: '800' }}>{home.title}</Text><Text style={{ color: colors.muted }}>{home.description}</Text></Card>)}
      <AdBanner unitId={BANNER_HOME_TAB} />
    </Screen>
  );
}

