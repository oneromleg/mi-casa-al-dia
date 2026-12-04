import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Switch, Text, TouchableOpacity, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Card, Field, PrimaryButton, Screen, confirmDelete, useTheme } from '../src/components/UI';
import { useAppStore } from '../src/store/AppStore';

export default function SettingsScreen() {
  const store = useAppStore();
  const colors = useTheme();
  const [name, setName] = useState(store.profileName);
  const [home, setHome] = useState(store.homeName);
  const save = () => {
    store.setProfileName(name.trim());
    store.setHomeName(home.trim());
    Alert.alert('Configuración guardada', 'Los datos se han actualizado.');
  };
  const toggleNotifications = async (active: boolean) => {
    try {
      await store.setNotificacionesActivas(active);
    } catch {
      Alert.alert('No se pudo guardar', 'No se pudo actualizar la preferencia de notificaciones.');
      return;
    }
    if (!active) {
      try {
        await Notifications.cancelAllScheduledNotificationsAsync();
      } catch {
        Alert.alert('Notificaciones desactivadas', 'No se pudieron cancelar todos los avisos pendientes.');
      }
    }
  };
  const exportData = () => {
    Alert.alert('Exportación disponible', 'Usa la copia de seguridad del dispositivo desde una versión con acceso al sistema de archivos.');
  };
  return (
    <Screen title="Ajustes" subtitle="Perfil, privacidad y preferencias">
      <TouchableOpacity onPress={() => router.back()}><Text style={{ color: colors.primary, fontWeight: '700' }}>← Volver</Text></TouchableOpacity>
      <Card>
        <Field label="Nombre" value={name} onChange={setName} placeholder="Tu nombre" />
        <Field label="Nombre del hogar" value={home} onChange={setHome} placeholder="Ej. Mi casa" />
        <PrimaryButton title="Guardar perfil" onPress={save} />
      </Card>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>Modo oscuro</Text>
          <Switch value={store.theme === 'dark'} onValueChange={(value) => store.setTheme(value ? 'dark' : 'light')} thumbColor={colors.primary} />
        </View>
      </Card>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>Notificaciones</Text>
          <Switch
            value={store.notificacionesActivas}
            disabled={!store.ready}
            onValueChange={(value) => void toggleNotifications(value)}
            thumbColor={colors.primary}
          />
        </View>
      </Card>
      <Card onPress={exportData}><Text style={{ color: colors.text, fontWeight: '700' }}>Exportar datos</Text></Card>
      <Card onPress={() => Alert.alert('Política de privacidad', 'Todos los datos se guardan localmente. Esta versión no comparte información con terceros ni utiliza credenciales bancarias.')}>
        <Text style={{ color: colors.text, fontWeight: '700' }}>Privacidad y permisos</Text>
      </Card>
      <Card onPress={() => Alert.alert('Mi Casa al Día', 'Versión 1.0.0\nAplicación local Android con React Native y Expo.')}>
        <Text style={{ color: colors.text, fontWeight: '700' }}>Información de la aplicación</Text>
      </Card>
      <Card onPress={() => confirmDelete(() => void store.clearAll())}>
        <Text style={{ color: colors.danger, fontWeight: '800' }}>Eliminar todos los datos</Text>
      </Card>
    </Screen>
  );
}
