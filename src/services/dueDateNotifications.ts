import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

export type DueItem = {
  id: string;
  title: string;
  dueDate?: string | null; // YYYY-MM-DD
  fallbackDate?: string | null; // YYYY-MM-DD
  amount?: number | null;
  isPaid?: boolean;
};

// Configure foreground notification presentation
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  } as Notifications.NotificationBehavior),
});

const ANDROID_CHANNEL_ID = 'dueDateReminders';

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Vencimientos',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

export async function cancelDueDateNotifications(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const notification of scheduled) {
    const data = notification.content.data as { type?: string } | undefined;
    if (data && data.type === 'due_date_reminder') {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    }
  }
}

export async function syncDueDateNotifications(items: DueItem[]): Promise<void> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return;

  // First cancel existing due date notifications to avoid duplicates/stale alarms
  await cancelDueDateNotifications();

  const now = new Date();

  for (const item of items) {
    if (item.isPaid) continue;
    const targetDateStr = item.dueDate?.trim() || item.fallbackDate?.trim();
    if (!targetDateStr) continue;

    // Parse YYYY-MM-DD
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDateStr);
    if (!match) continue;

    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);

    const dueDateObj = new Date(year, month, day, 9, 0, 0, 0);
    if (isNaN(dueDateObj.getTime())) continue;

    // Define reminder offsets in days: 3 days before, 1 day before, 0 days before (same day)
    const offsets = [3, 1, 0];

    for (const offset of offsets) {
      const triggerDate = new Date(dueDateObj);
      triggerDate.setDate(triggerDate.getDate() - offset);

      // Only schedule if the trigger time is in the future
      if (triggerDate.getTime() > now.getTime()) {
        let title = '';
        let body = '';

        if (offset === 0) {
          title = 'Vencimiento hoy';
          body = `Hoy vence: ${item.title}`;
        } else if (offset === 1) {
          title = 'Vencimiento mañana';
          body = `Mañana vence: ${item.title}`;
        } else {
          title = 'Vencimiento próximo';
          body = `El vencimiento de ${item.title} es en ${offset} días`;
        }

        const notificationContent: Notifications.NotificationContentInput = {
          title,
          body,
          sound: true,
          data: {
            type: 'due_date_reminder',
            itemId: item.id,
            offset,
          },
        };

        await Notifications.scheduleNotificationAsync({
          content: notificationContent,
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
            channelId: ANDROID_CHANNEL_ID,
          } as Notifications.DateTriggerInput,
        });
      }
    }
  }
}

