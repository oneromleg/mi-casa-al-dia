import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import React from 'react';
import { useEffect } from 'react';
import '../i18n';
import { AppStoreProvider, useAppStore } from '../src/store/AppStore';

function NavigationRoot() {
  const { theme } = useAppStore();
  useEffect(() => {
    void Notifications.requestPermissionsAsync();
  }, []);
  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

export default function RootLayout() {
  return <AppStoreProvider><NavigationRoot /></AppStoreProvider>;
}
