import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import '../i18n';
import { AppStoreProvider, useAppStore } from '../src/store/AppStore';
import { supabase } from '../src/src/lib/supabase';
import { syncDueDateNotifications, DueItem } from '../src/services/dueDateNotifications';

function NavigationRoot() {
  const { theme } = useAppStore();

  useEffect(() => {
    let active = true;

    async function checkAndSync() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session || !active) return;

        const { data, error } = await supabase
          .from('invoices')
          .select('id, title, date, due_date, amount, status');

        if (!error && data && active) {
          const dueItems: DueItem[] = data.map((item: any) => ({
            id: item.id,
            title: item.title,
            dueDate: item.due_date || item.date,
            fallbackDate: item.date,
            amount: item.amount,
            isPaid: item.status === 'Pagada' || item.status === 'paid',
          }));
          await syncDueDateNotifications(dueItems);
        }
      } catch (err) {
        console.log('Error syncing due date notifications from Supabase:', err);
      }
    }

    void checkAndSync();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

export default function RootLayout() {
  return (
    <AppStoreProvider>
      <NavigationRoot />
    </AppStoreProvider>
  );
}

