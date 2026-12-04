import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { pedirPermisosNotificaciones, programarNotificacion } from '../src/notificaciones';
import { Card, EmptyState, Field, PrimaryButton, confirmDelete, Screen, useTheme } from '../src/components/UI';
import { CollectionName, Item, useAppStore } from '../src/store/AppStore';

const names: Record<string, { title: string; collection: CollectionName; categories: string[]; amount?: boolean }> = {
  homes: { title: 'Viviendas', collection: 'homes', categories: ['Casa', 'Piso', 'Local'] },
  rooms: { title: 'Habitaciones', collection: 'rooms', categories: ['Cocina', 'Salón', 'Dormitorio', 'Baño', 'Garaje', 'Jardín', 'Terraza', 'Trastero', 'Otros'] },
  appliances: { title: 'Electrodomésticos', collection: 'appliances', categories: ['Frigoríficos', 'Lavadoras', 'Lavavajillas', 'Hornos', 'Microondas', 'Televisores', 'Aires acondicionados', 'Calefacción', 'Ordenadores', 'Pequeños electrodomésticos', 'Otros'] },
  invoices: { title: 'Facturas', collection: 'invoices', categories: ['Electricidad', 'Agua', 'Gas', 'Internet', 'Telefonía', 'Comunidad', 'Seguros', 'Hipoteca o alquiler', 'Otros servicios'], amount: true },
  documents: { title: 'Documentos', collection: 'documents', categories: ['Facturas', 'Garantías', 'Contratos', 'Seguros', 'Manuales', 'Presupuestos', 'Vivienda', 'Reparaciones', 'Otros'] },
  expenses: { title: 'Gastos', collection: 'expenses', categories: ['Gasto', 'Ingreso', 'Compra', 'Factura', 'Pago', 'Reparación', 'Mantenimiento', 'Otro'], amount: true },
  tasks: { title: 'Tareas', collection: 'tasks', categories: ['Limpieza', 'Cocina', 'Lavandería', 'Jardín', 'Orden', 'Mantenimiento', 'Reparaciones', 'Otras'] },
  repairs: { title: 'Reparaciones', collection: 'repairs', categories: ['Fontanería', 'Electricidad', 'Calefacción', 'Aire acondicionado', 'Caldera', 'Electrodomésticos', 'Otras'], amount: true },
  shopping: { title: 'Lista de la compra', collection: 'shopping', categories: ['Alimentación', 'Limpieza', 'Higiene', 'Mascotas', 'Jardín', 'Hogar', 'Otros'], amount: true },
  guarantees: { title: 'Garantías y vencimientos', collection: 'guarantees', categories: ['Electrodoméstico', 'Seguro', 'Contrato', 'Revisión', 'Documentación', 'Suscripción', 'Otro'] },
  calendar: { title: 'Calendario y recordatorios', collection: 'events', categories: ['Pago', 'Revisión', 'Limpieza', 'Reparación', 'Cita', 'Mantenimiento', 'Vencimiento', 'Tarea', 'Personal'] },
};

function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const eventDate = new Date(year, month, day);

  if (eventDate.getFullYear() !== year || eventDate.getMonth() !== month || eventDate.getDate() !== day) {
    return null;
  }

  return eventDate;
}

export default function CollectionScreen() {
  const { collection } = useLocalSearchParams<{ collection: string }>();
  const config = names[collection || ''] || names.tasks;
  const { state, ready, notificacionesActivas, add, update, remove } = useAppStore();
  const colors = useTheme();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(config.categories[0]);
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState(config.collection === 'tasks' ? 'Pendiente' : 'Pagada');
  const [priority, setPriority] = useState('Media');

  const reset = () => {
    setTitle(''); setCategory(config.categories[0]); setDescription(''); setDate('');
    setAmount(''); setStatus(config.collection === 'tasks' ? 'Pendiente' : 'Pagada'); setPriority('Media'); setEditing(null); setShowForm(false);
  };
  const openEdit = (item: Item) => {
    setEditing(item); setTitle(item.title); setCategory(item.category || config.categories[0]);
    setDescription(item.description || ''); setDate(item.date || ''); setAmount(item.amount?.toString() || '');
    setStatus(item.status || 'Pendiente'); setPriority(item.priority || 'Media'); setShowForm(true);
  };
  const save = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      Alert.alert('Dato necesario', 'Introduce un nombre.');
      return;
    }
    const enteredDate = date.trim();
    const eventDate = config.collection === 'events' && enteredDate ? parseDateOnly(enteredDate) : undefined;
    if (config.collection === 'events' && enteredDate && !eventDate) {
      Alert.alert('Fecha inválida', 'Introduce una fecha válida en formato AAAA-MM-DD.');
      return;
    }
    const shouldRemindForExpense = config.collection === 'expenses' && (category === 'Factura' || category === 'Pago');
    if (shouldRemindForExpense && !enteredDate) {
      Alert.alert('Fecha necesaria', 'Añade una fecha para programar el recordatorio.');
      return;
    }
    const expenseDate = shouldRemindForExpense && enteredDate ? parseDateOnly(enteredDate) : undefined;
    if (shouldRemindForExpense && enteredDate && !expenseDate) {
      Alert.alert('Fecha inválida', 'Introduce una fecha válida en formato AAAA-MM-DD.');
      return;
    }
    const shouldRemindForCollection = ['appliances', 'rooms', 'repairs', 'homes'].includes(config.collection);
    const collectionDate = shouldRemindForCollection && enteredDate ? parseDateOnly(enteredDate) : undefined;
    if (shouldRemindForCollection && enteredDate && !collectionDate) {
      Alert.alert('Fecha inválida', 'Introduce una fecha válida en formato AAAA-MM-DD.');
      return;
    }
    if (config.amount && amount && Number.isNaN(Number(amount))) {
      Alert.alert('Importe inválido', 'Introduce un número válido.');
      return;
    }
    const patch = {
      title: cleanTitle, category, description: description.trim(), date: date.trim(),
      amount: config.amount && amount ? Number(amount) : undefined, status, priority,
    };
    if (editing) await update(config.collection, editing.id, patch);
    else await add(config.collection, patch);
    reset();
    if (expenseDate) expenseDate.setDate(expenseDate.getDate() - 3);
    let notification = eventDate
      ? { title: 'Recordatorio', body: `Hoy tienes: ${cleanTitle}`, date: eventDate }
      : expenseDate
        ? { title: 'Factura pendiente', body: `Recuerda pagar: ${cleanTitle}`, date: expenseDate }
        : undefined;
    if (collectionDate) {
      collectionDate.setHours(9, 0, 0, 0);
      if (config.collection === 'appliances') {
        collectionDate.setDate(collectionDate.getDate() - 30);
        notification = {
          title: 'Garantía próxima',
          body: `La garantía de ${cleanTitle} vence en 30 días.`,
          date: collectionDate,
        };
      } else if (config.collection === 'homes' || config.collection === 'rooms') {
        notification = {
          title: 'Recordatorio del hogar',
          body: `Recordatorio del hogar: ${cleanTitle}`,
          date: collectionDate,
        };
      } else {
        notification = {
          title: 'Recordatorio de reparación',
          body: `Hoy tienes: ${cleanTitle}`,
          date: collectionDate,
        };
      }
    }
    if (notification && ready && notificacionesActivas) {
      try {
        if (await pedirPermisosNotificaciones()) {
          await programarNotificacion(notification.title, notification.body, notification.date);
        }
      } catch {
        Alert.alert('Registro guardado', 'No se pudo programar el recordatorio.');
      }
    }
  };
  const attach = async (kind: 'photo' | 'document') => {
    try {
      const result = kind === 'photo'
        ? await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 })
        : await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
      if (result.canceled) return;
      const uri = kind === 'photo' ? result.assets[0].uri : result.assets[0].uri;
      setDescription((current) => `${current}${current ? '\n' : ''}Adjunto: ${uri}`);
    } catch {
      Alert.alert('No disponible', 'No se pudo abrir el selector del dispositivo.');
    }
  };

  return (
    <Screen title={config.title} subtitle="Datos privados guardados automáticamente en este dispositivo">
      <TouchableOpacity onPress={() => router.back()} style={{ alignSelf: 'flex-start', marginBottom: 4 }}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>
      {showForm ? (
        <Card>
          <Field label="Nombre" value={title} onChange={setTitle} placeholder="Escribe el nombre" />
          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '700', marginBottom: 6 }}>Categoría</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {config.categories.map((item) => (
              <TouchableOpacity key={item} onPress={() => setCategory(item)} style={{ borderWidth: 1, borderColor: category === item ? colors.primary : colors.border, backgroundColor: category === item ? colors.primarySoft : colors.surface, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 }}>
                <Text style={{ color: category === item ? colors.primary : colors.text, fontSize: 12, fontWeight: '700' }}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {config.amount ? <Field label="Importe (€)" value={amount} onChange={setAmount} keyboardType="decimal-pad" placeholder="0.00" /> : null}
          <Field label="Fecha (AAAA-MM-DD)" value={date} onChange={setDate} placeholder="2026-12-31" />
          <Field label="Notas" value={description} onChange={setDescription} multiline placeholder="Información adicional" />
          {['documents', 'appliances', 'invoices', 'repairs'].includes(collection || '') ? (
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <TouchableOpacity onPress={() => attach('photo')} style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, alignItems: 'center' }}>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Añadir foto</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => attach('document')} style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, alignItems: 'center' }}>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Añadir PDF</Text>
              </TouchableOpacity>
            </View>
          ) : null}
          <PrimaryButton title={editing ? 'Guardar cambios' : 'Guardar'} onPress={save} />
          <TouchableOpacity onPress={reset} style={{ alignItems: 'center', padding: 12 }}><Text style={{ color: colors.muted, fontWeight: '700' }}>Cancelar</Text></TouchableOpacity>
        </Card>
      ) : (
        <TouchableOpacity onPress={() => setShowForm(true)} style={{ backgroundColor: colors.primary, borderRadius: 14, padding: 14, alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '800' }}>Añadir {config.title.toLowerCase()}</Text>
        </TouchableOpacity>
      )}
      {state[config.collection].length === 0 ? (
        <EmptyState title={`No hay ${config.title.toLowerCase()} registrados`} text="Utiliza el botón de añadir para crear el primer elemento." icon="albums-outline" />
      ) : state[config.collection].map((item) => (
        <Card key={item.id}>
          <TouchableOpacity onPress={() => openEdit(item)}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800' }}>{item.title}</Text>
                <Text style={{ color: colors.muted, marginTop: 4 }}>{item.category || 'Sin categoría'}{item.date ? ` · ${item.date}` : ''}</Text>
                {item.description ? <Text numberOfLines={2} style={{ color: colors.muted, marginTop: 5 }}>{item.description}</Text> : null}
              </View>
              {item.amount !== undefined ? <Text style={{ color: colors.text, fontWeight: '900' }}>{item.amount.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</Text> : null}
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => confirmDelete(() => void remove(config.collection, item.id))} style={{ alignSelf: 'flex-end', marginTop: 10 }}>
            <Text style={{ color: colors.danger, fontWeight: '700' }}>Eliminar</Text>
          </TouchableOpacity>
        </Card>
      ))}
    </Screen>
  );
}
