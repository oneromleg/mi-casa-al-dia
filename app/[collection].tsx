import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as DocumentPicker from 'expo-document-picker';
import { File, Directory, Paths } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';



import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { router, useLocalSearchParams } from 'expo-router';
import { maybeShowSaveInterstitial, preloadSaveInterstitial } from '../src/services/interstitialAd';
import React, { useState } from 'react';
import { Alert, Linking, Modal, Platform, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { pedirPermisosNotificaciones, programarNotificacion } from '../src/notificaciones';
import { Card, EmptyState, Field, PrimaryButton, confirmDelete, Screen, useTheme } from '../src/components/UI';
import { CollectionName, Item, useAppStore } from '../src/store/AppStore';
import { toDisplayDate, toInternalDate } from '../src/utils/date';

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

const energyProviderDomains = ['naturgy.es', 'iberdrola.es', 'endesa.com'];

const copyToPermanent = async (tempUri: string): Promise<string> => {
  const filename = tempUri.split('/').pop() || `file_${Date.now()}`;
  const ext = filename.includes('.') ? filename.split('.').pop() : '';
  const newFilename = `${Date.now()}${ext ? `.${ext}` : ''}`;

  try {
    const sourceFile = new File(tempUri);
    const attachmentsDir = new Directory(Paths.document, 'attachments');
    if (!attachmentsDir.exists) {
      attachmentsDir.create();
    }

    const destFile = new File(attachmentsDir, newFilename);

    try {
      await sourceFile.copy(destFile);
    } catch (copyError) {
      console.log('Error con copia moderna, intentando fallback legacy:', copyError);
      const cacheUri = `${FileSystem.cacheDirectory}${newFilename}`;
      await FileSystem.copyAsync({ from: tempUri, to: cacheUri });
      const cacheFile = new File(cacheUri);
      await cacheFile.copy(destFile);
      await FileSystem.deleteAsync(cacheUri, { idempotent: true });
    }

    return destFile.uri;
  } catch (err) {
    console.log('Error fatal en copyToPermanent:', err);
    throw err;
  }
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
  const { t } = useTranslation();
  const { state, ready, notificacionesActivas, add, update, remove } = useAppStore();
  const colors = useTheme();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(config.categories[0]);
  const [description, setDescription] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [dueDateInput, setDueDateInput] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState(config.collection === 'tasks' ? 'Pendiente' : 'Pagada');
  const [priority, setPriority] = useState('Media');
  const [cameraVisible, setCameraVisible] = useState(false);
  const [uploadOptionsVisible, setUploadOptionsVisible] = useState(false);
  const [qrContent, setQrContent] = useState('');
  const [attachment, setAttachment] = useState<{
    uri: string;
    name: string;
    mimeType?: string;
  } | null>(null);

  const reset = () => {
    setTitle(''); setCategory(config.categories[0]); setDescription(''); setDateInput(''); setDueDateInput('');
    setAmount(''); setStatus(config.collection === 'tasks' ? 'Pendiente' : 'Pagada'); setPriority('Media'); setEditing(null); setShowForm(false);
    setQrContent(''); setAttachment(null);
  };
  const openEdit = (item: Item) => {
    setEditing(item); setTitle(item.title); setCategory(item.category || config.categories[0]);
    setDescription(item.description || ''); setDateInput(item.date ? toDisplayDate(item.date) : '');
    setDueDateInput(item.dueDate ? toDisplayDate(item.dueDate) : ''); setAmount(item.amount?.toString() || '');
    setStatus(item.status || 'Pendiente'); setPriority(item.priority || 'Media'); setShowForm(true);
    setQrContent(item.qrContent || '');
    setAttachment(item.attachmentUri ? {
      uri: item.attachmentUri,
      name: item.attachmentName || item.attachmentUri.split('/').pop() || '',
      mimeType: item.attachmentMimeType,
    } : null);
  };
  const save = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      Alert.alert('Dato necesario', 'Introduce un nombre.');
      return;
    }
    const enteredDate = dateInput.trim();
    const normalizedDate = enteredDate ? toInternalDate(enteredDate) ?? undefined : undefined;
    if (enteredDate && !normalizedDate) {
      Alert.alert('Fecha inválida', 'Introduce una fecha válida.');
      return;
    }
    const enteredDueDate = dueDateInput.trim();
    const normalizedDueDate = enteredDueDate ? toInternalDate(enteredDueDate) ?? undefined : undefined;
    if (enteredDueDate && !normalizedDueDate) {
      Alert.alert('Fecha de vencimiento inválida', 'Introduce una fecha de vencimiento válida.');
      return;
    }
    const eventDate = config.collection === 'events' && normalizedDate ? parseDateOnly(normalizedDate) : undefined;
    const shouldRemindForExpense = config.collection === 'expenses' && (category === 'Factura' || category === 'Pago');
    if (shouldRemindForExpense && !enteredDate) {
      Alert.alert('Fecha necesaria', 'Añade una fecha para programar el recordatorio.');
      return;
    }
    const expenseDate = shouldRemindForExpense && normalizedDate ? parseDateOnly(normalizedDate) : undefined;
    if (shouldRemindForExpense && enteredDate && !expenseDate) {
      Alert.alert('Fecha inválida', 'Introduce una fecha válida.');
      return;
    }
    const shouldRemindForCollection = ['appliances', 'rooms', 'repairs', 'homes'].includes(config.collection);
    const collectionDate = shouldRemindForCollection && normalizedDate ? parseDateOnly(normalizedDate) : undefined;
    if (shouldRemindForCollection && enteredDate && !collectionDate) {
      Alert.alert('Fecha inválida', 'Introduce una fecha válida.');
      return;
    }
    if (config.amount && amount && Number.isNaN(Number(amount))) {
      Alert.alert('Importe inválido', 'Introduce un número válido.');
      return;
    }
    const patch = {
      title: cleanTitle, category, description: description.trim(), date: normalizedDate,
      dueDate: normalizedDueDate,
      amount: config.amount && amount ? Number(amount) : undefined, status, priority,
      qrContent: qrContent.trim() || undefined,
      attachmentUri: attachment?.uri,
      attachmentName: attachment?.name,
      attachmentMimeType: attachment?.mimeType,
    };
    if (editing) await update(config.collection, editing.id, patch);
    else await add(config.collection, patch);
    maybeShowSaveInterstitial();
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
      const uri = result.assets[0].uri;
      const permanentUri = await copyToPermanent(uri);
      setDescription((current) => `${current}${current ? '\n' : ''}Adjunto: ${permanentUri}`);
    } catch {
      Alert.alert('No disponible', 'No se pudo abrir el selector del dispositivo.');
    }
  };

  const scanQr = async () => {
    try {
      if (!cameraPermission?.granted) {
        const permission = await requestCameraPermission();
        if (!permission.granted) {
          Alert.alert(t('facturas.cameraPermissionTitle'), t('facturas.cameraPermissionMessage'));
          return;
        }
      }
      setCameraVisible(true);
    } catch {
      Alert.alert(t('facturas.cameraError'));
    }
  };
        const pickInvoiceAttachment = async (kind: 'pdf' | 'photo') => {
    setUploadOptionsVisible(false);
    try {
      if (kind === 'photo') {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
        if (result.canceled) return;
        const asset = result.assets[0];
        const permanentUri = await copyToPermanent(asset.uri);
        const assetName = ('name' in asset ? (asset as any).name : asset.fileName)
          || asset.uri.split('/').pop()
          || t('facturas.photo');
        setAttachment({
          uri: permanentUri,
          name: assetName,
          mimeType: asset.mimeType || undefined,
        });
            } else {
              const result = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf'],
                copyToCacheDirectory: false,
              });
              if (result.canceled) return;
              const asset = result.assets[0];
              const assetName = asset.name || 'document.pdf';
        
              setAttachment({
                uri: asset.uri,
                name: assetName,
                mimeType: 'application/pdf',
              });
            }
    } catch {
      Alert.alert(t('facturas.fileError'));
    }
  };

  const handleInvoiceQr = (data: string) => {
    setQrContent(data);
    setDateInput(toDisplayDate(new Date().toISOString().split('T')[0]));
    let url: URL;
    try {
      url = new URL(data);
    } catch {
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

    const amountValue = url.searchParams.get('importe');
    if (amountValue !== null && amountValue.trim() !== '' && Number.isFinite(Number(amountValue))) {
      setAmount(amountValue.trim());
    }
    const noteLines = ['referencia', 'identificacion', 'emisora'].flatMap((key) => {
      const value = url.searchParams.get(key)?.trim();
      return value ? [`${key}=${value}`] : [];
    });
    if (noteLines.length) {
      setDescription((current) => {
        const existing = new Set(current.split(/\r?\n/));
        const additions = noteLines.filter((line) => !existing.has(line));
        if (!additions.length) return current;
        const separator = current && !current.endsWith('\n') ? '\n' : '';
        return `${current}${separator}${additions.join('\n')}`;
      });
    }
    const host = url.hostname.toLowerCase();
    if (energyProviderDomains.some((domain) => host === domain || host.endsWith(`.${domain}`))) {
      setCategory('Electricidad');
    }
  };
  const openQrLink = async (value: string) => {
    if (!/^https?:\/\//i.test(value)) return;
    try {
      await Linking.openURL(value);
    } catch {
      Alert.alert(t('facturas.linkError'));
    }
  };
            const openAttachment = async (uri?: string, mimeType?: string) => {
    if (!uri) {
      Alert.alert(t('facturas.attachment'), t('facturas.attachmentUnavailable'));
      return;
    }
    try {
      if (/^(file|content):\/\//i.test(uri)) {
        if (uri.startsWith('file://')) {
          const info = await FileSystem.getInfoAsync(uri);
          if (!info.exists) {
            Alert.alert(t('facturas.attachment'), t('facturas.attachmentUnavailable'));
            return;
          }
        }
        if (Platform.OS === 'android') {
          const dataUri = uri.startsWith('file://')
            ? await FileSystem.getContentUriAsync(uri)
            : uri;
          const type =
            mimeType ||
            (uri.toLowerCase().endsWith('.pdf')
              ? 'application/pdf'
              : uri.toLowerCase().endsWith('.png')
                ? 'image/png'
                : 'image/jpeg');
          await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
            data: dataUri,
            flags: 1,
            type,
          });
        } else {
          await Sharing.shareAsync(uri, { dialogTitle: t('facturas.openFile') });
        }
        return;
      }
      await Linking.openURL(uri);
    } catch {
      Alert.alert(t('facturas.attachment'), t('facturas.attachmentUnavailable'));
    }
  };


  React.useEffect(() => {
    preloadSaveInterstitial();
  }, []);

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
          <Field label="Fecha (DD-MM-AAAA)" value={dateInput} onChange={setDateInput} placeholder="Fecha" />
          <Field label="Vencimiento (DD-MM-AAAA)" value={dueDateInput} onChange={setDueDateInput} placeholder="Opcional" />
          <Field label="Notas" value={description} onChange={setDescription} multiline placeholder="Información adicional" />
          {config.collection === 'invoices' ? (
            <>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <TouchableOpacity onPress={() => void scanQr()} style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, alignItems: 'center' }}>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('facturas.scanQr')}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setUploadOptionsVisible(true)} style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, alignItems: 'center' }}>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('facturas.uploadFile')}</Text>
                </TouchableOpacity>
              </View>
              {qrContent ? (
                <>
                  <Field label={t('facturas.qrContent')} value={qrContent} onChange={setQrContent} multiline />
                  {/^https?:\/\//i.test(qrContent) ? (
                    <TouchableOpacity onPress={() => void openQrLink(qrContent)} style={{ alignSelf: 'flex-start', marginBottom: 8 }}>
                      <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('facturas.openLink')}</Text>
                    </TouchableOpacity>
                  ) : null}
                </>
              ) : null}
              {attachment ? (
                <Text numberOfLines={2} style={{ color: colors.muted, marginBottom: 8 }}>
                  {t('facturas.attachment')}: {attachment.name}
                </Text>
              ) : null}
            </>
          ) : null}
          {['documents', 'appliances', 'invoices', 'repairs'].includes(collection || '') ? (
            config.collection !== 'invoices' ? <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <TouchableOpacity onPress={() => attach('photo')} style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, alignItems: 'center' }}>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Añadir foto</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => attach('document')} style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, alignItems: 'center' }}>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Añadir PDF</Text>
              </TouchableOpacity>
            </View> : null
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
                <Text style={{ color: colors.muted, marginTop: 4 }}>{item.category || 'Sin categoría'}{item.date ? ` · ${toDisplayDate(item.date)}` : ''}</Text>
                {item.description ? <Text numberOfLines={2} style={{ color: colors.muted, marginTop: 5 }}>{item.description}</Text> : null}
                {item.qrContent ? (
                  <Text
                    onPress={() => void openQrLink(item.qrContent || '')}
                    style={{ color: /^https?:\/\//i.test(item.qrContent) ? colors.primary : colors.muted, marginTop: 5 }}
                  >
                    {item.qrContent}
                  </Text>
                ) : null}
              </View>
              {item.amount !== undefined ? <Text style={{ color: colors.text, fontWeight: '900' }}>{item.amount.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</Text> : null}
            </View>
          </TouchableOpacity>
          {item.attachmentName || item.attachmentUri ? (
            <TouchableOpacity onPress={() => void openAttachment(item.attachmentUri, item.attachmentMimeType)} style={{ alignSelf: 'flex-start', marginTop: 8 }}>
              <Text numberOfLines={1} style={{ color: colors.primary, fontWeight: '700' }}>
                {t('facturas.attachment')}: {item.attachmentName || t('facturas.openFile')}
              </Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={() => confirmDelete(() => void remove(config.collection, item.id))} style={{ alignSelf: 'flex-end', marginTop: 10 }}>
            <Text style={{ color: colors.danger, fontWeight: '700' }}>Eliminar</Text>
          </TouchableOpacity>
        </Card>
      ))}
      <Modal visible={cameraVisible} animationType="slide" onRequestClose={() => setCameraVisible(false)}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView
            style={{ flex: 1 }}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => {
              handleInvoiceQr(data);
              setCameraVisible(false);
            }}
            onMountError={({ message }) => {
              setCameraVisible(false);
              Alert.alert(t('facturas.cameraError'), message);
            }}
          />
          <TouchableOpacity onPress={() => setCameraVisible(false)} style={{ position: 'absolute', top: 48, right: 20, backgroundColor: '#0009', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 }}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>{t('facturas.cancel')}</Text>
          </TouchableOpacity>
        </View>
      </Modal>
      <Modal
        visible={uploadOptionsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setUploadOptionsVisible(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0008' }}>
          <View style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 20, gap: 10 }}>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 4 }}>
              {t('facturas.chooseFile')}
            </Text>
            <TouchableOpacity onPress={() => void pickInvoiceAttachment('pdf')} style={{ padding: 12, alignItems: 'center' }}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('facturas.pdf')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => void pickInvoiceAttachment('photo')} style={{ padding: 12, alignItems: 'center' }}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('facturas.photo')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setUploadOptionsVisible(false)} style={{ padding: 12, alignItems: 'center' }}>
              <Text style={{ color: colors.muted, fontWeight: '700' }}>{t('facturas.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
