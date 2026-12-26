import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { normalizeDate } from '../utils/date';

export type CollectionName =
  | 'homes' | 'rooms' | 'appliances' | 'invoices' | 'documents'
  | 'expenses' | 'tasks' | 'repairs' | 'shopping' | 'guarantees'
  | 'events';

export type Item = {
  id: string;
  title: string;
  category?: string;
  amount?: number;
  date?: string;
  dueDate?: string | null;
  description?: string;
  status?: string;
  priority?: string;
  completed?: boolean;
  photoUri?: string;
  qrContent?: string;
  attachmentUri?: string;
  attachmentName?: string;
  attachmentMimeType?: string;
};

type AppState = Record<CollectionName, Item[]>;
type StoreContextValue = {
  state: AppState;
  ready: boolean;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  notificacionesActivas: boolean;
  setNotificacionesActivas: (value: boolean) => Promise<void>;
  profileName: string;
  setProfileName: (name: string) => void;
  homeName: string;
  setHomeName: (name: string) => void;
  add: (collection: CollectionName, item: Omit<Item, 'id'>) => Promise<void>;
  update: (collection: CollectionName, id: string, patch: Partial<Item>) => Promise<void>;
  remove: (collection: CollectionName, id: string) => Promise<void>;
  clearAll: () => Promise<void>;
};

const emptyState: AppState = {
  homes: [], rooms: [], appliances: [], invoices: [], documents: [],
  expenses: [], tasks: [], repairs: [], shopping: [], guarantees: [], events: [],
};

const StoreContext = createContext<StoreContextValue | null>(null);

function normalizeItemDate<T extends { date?: string }>(item: T): T {
  if (!item.date) return { ...item, date: undefined };
  const date = normalizeDate(item.date);
  if (!date) throw new Error('La fecha debe ser válida y tener el formato AAAA-MM-DD.');
  return { ...item, date };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(emptyState);
  const [ready, setReady] = useState(false);
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');
  const [notificacionesActivas, setNotificacionesActivasState] = useState(true);
  const [profileName, setProfileNameState] = useState('');
  const [homeName, setHomeNameState] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('@micasaaldia/data');
        if (raw) {
          const restoredState: AppState = { ...emptyState, ...JSON.parse(raw).state };
          let changed = false;
          let invalidDates = 0;
          for (const collection of Object.keys(emptyState) as CollectionName[]) {
            restoredState[collection] = restoredState[collection].map((item) => {
              if (!item.date) return item;
              const date = normalizeDate(item.date);
              if (!date) {
                changed = true;
                invalidDates += 1;
                return { ...item, date: undefined };
              }
              if (date === item.date) return item;
              changed = true;
              return { ...item, date };
            });
          }
          setState(restoredState);
          if (changed) await AsyncStorage.setItem('@micasaaldia/data', JSON.stringify({ state: restoredState }));
          if (invalidDates > 0) {
            Alert.alert('Fechas antiguas no válidas', `${invalidDates} fecha(s) no se pudieron corregir con seguridad. Vuelve a introducirlas en los registros correspondientes.`);
          }
        }
        const saved = await AsyncStorage.getItem('@micasaaldia/preferences');
        if (saved) {
          const preferences = JSON.parse(saved);
          setThemeState(preferences.theme === 'dark' ? 'dark' : 'light');
          setNotificacionesActivasState(preferences.notificacionesActivas !== false);
          setProfileNameState(preferences.profileName || '');
          setHomeNameState(preferences.homeName || '');
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const persist = React.useCallback(async (next: AppState) => {
    setState(next);
    await AsyncStorage.setItem('@micasaaldia/data', JSON.stringify({ state: next }));
  }, []);

  const persistPreferences = React.useCallback(async (preferences: Record<string, string | boolean>) => {
    await AsyncStorage.setItem('@micasaaldia/preferences', JSON.stringify(preferences));
  }, []);

  const add = React.useCallback(async (collection: CollectionName, item: Omit<Item, 'id'>) => {
    const next = { ...state, [collection]: [{ ...normalizeItemDate(item), id: `${Date.now()}-${Math.random().toString(36).slice(2)}` }, ...state[collection]] };
    await persist(next);
  }, [state, persist]);
  const update = React.useCallback(async (collection: CollectionName, id: string, patch: Partial<Item>) => {
    const next = { ...state, [collection]: state[collection].map((item) => item.id === id ? normalizeItemDate({ ...item, ...patch }) : item) };
    await persist(next);
  }, [state, persist]);
  const remove = React.useCallback(async (collection: CollectionName, id: string) => {
    const next = { ...state, [collection]: state[collection].filter((item) => item.id !== id) };
    await persist(next);
  }, [state, persist]);
  const clearAll = React.useCallback(async () => {
    await AsyncStorage.removeItem('@micasaaldia/data');
    await AsyncStorage.removeItem('@micasaaldia/preferences');
    setState(emptyState);
    setThemeState('light');
    setNotificacionesActivasState(true);
    setProfileNameState('');
    setHomeNameState('');
  }, [setState, setThemeState, setNotificacionesActivasState, setProfileNameState, setHomeNameState]);
  const setTheme = React.useCallback((value: 'light' | 'dark') => {
    setThemeState(value);
    void persistPreferences({ theme: value, notificacionesActivas, profileName, homeName });
  }, [notificacionesActivas, profileName, homeName, persistPreferences]);
  const setProfileName = React.useCallback((value: string) => {
    setProfileNameState(value);
    void persistPreferences({ theme, notificacionesActivas, profileName: value, homeName });
  }, [theme, notificacionesActivas, homeName, persistPreferences]);
  const setHomeName = React.useCallback((value: string) => {
    setHomeNameState(value);
    void persistPreferences({ theme, notificacionesActivas, profileName, homeName: value });
  }, [theme, notificacionesActivas, profileName, persistPreferences]);
  const setNotificacionesActivas = React.useCallback(async (value: boolean) => {
    await persistPreferences({ theme, notificacionesActivas: value, profileName, homeName });
    setNotificacionesActivasState(value);
  }, [theme, profileName, homeName, persistPreferences]);

  const value = useMemo(() => ({
    state, ready, theme, setTheme, notificacionesActivas, setNotificacionesActivas,
    profileName, setProfileName, homeName, setHomeName, add, update, remove, clearAll,
  }), [state, ready, theme, notificacionesActivas, profileName, homeName, add, remove, setHomeName, setNotificacionesActivas, setProfileName, setTheme, update, clearAll]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAppStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useAppStore must be used inside AppStoreProvider');
  return context;
}
