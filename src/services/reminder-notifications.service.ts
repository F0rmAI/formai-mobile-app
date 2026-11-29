/**
 * Local workout reminder scheduling via expo-notifications (not HTTP).
 *
 * @author Christian
 * @packageDocumentation
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { ReminderPrefs, ReminderPreviewContent } from '@/types/reminders';
import type { ActiveRoutine, TrainingDay, WorkoutStatus } from '@/types/training';
import {
  buildReminderCopy,
  resolveRoutineDayForDate,
  upcomingTrainingDates,
} from '@/utils/reminders';

const CHANNEL_ID = 'workout_reminders';
const ID_PREFIX = 'formai-reminder-';

/** Shows reminders as banners even when the app is in the foreground. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Creates the Android channel; iOS ignores it. */
async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Recordatorios de sesión',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

/**
 * Options used when syncing the local notification schedule.
 */
export interface SyncReminderScheduleInput {
  /** Local prefs. */
  prefs: ReminderPrefs;
  /** Active routine, when assigned. */
  routine: ActiveRoutine | null | undefined;
  /** Today's session status, when known. */
  todayStatus?: WorkoutStatus;
}

/** Schedules and cancels on-device workout reminders. */
export const reminderNotificationsService = {
  /**
   * Whether local notifications can run on this device.
   *
   * @returns `true` on iOS and Android, where expo-notifications is available in Expo Go and in
   * native builds.
   */
  isAvailable(): boolean {
    return Platform.OS === 'ios' || Platform.OS === 'android';
  },

  /**
   * Requests notification permission.
   *
   * @returns `true` when notifications may be shown.
   */
  async requestPermission(): Promise<boolean> {
    try {
      const current = await Notifications.getPermissionsAsync();
      if (current.granted || current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
        return true;
      }
      const requested = await Notifications.requestPermissionsAsync();
      return (
        requested.granted ||
        requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
      );
    } catch {
      return false;
    }
  },

  /**
   * Cancels every FormAI reminder notification.
   */
  async cancelAll(): Promise<void> {
    try {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      await Promise.all(
        scheduled
          .map((request) => request.identifier)
          .filter((id) => id.startsWith(ID_PREFIX))
          .map((id) => Notifications.cancelScheduledNotificationAsync(id)),
      );
    } catch {
      // Nothing scheduled can be read: there is nothing to cancel.
    }
  },

  /**
   * Displays an immediate sample notification for device QA.
   *
   * @param content - Title and body to show.
   */
  async displaySample(content: ReminderPreviewContent): Promise<void> {
    await ensureChannel();
    await Notifications.scheduleNotificationAsync({
      content: { title: content.title, body: content.body },
      trigger: null,
    });
  },

  /**
   * Rebuilds the local schedule from prefs and the active routine.
   *
   * @param input - Prefs, routine and today's status.
   */
  async syncSchedule(input: SyncReminderScheduleInput): Promise<void> {
    await this.cancelAll();
    const { prefs, routine, todayStatus } = input;
    if (!prefs.enabled || !routine || routine.trainingDays.length === 0) {
      return;
    }

    await ensureChannel();
    const now = new Date();
    const dates = upcomingTrainingDates(
      routine.trainingDays as TrainingDay[],
      now,
      14,
    );

    for (const date of dates) {
      const isToday =
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate();
      if (isToday && todayStatus === 'COMPLETED') {
        continue;
      }

      const fireAt = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        prefs.hour,
        prefs.minute,
        0,
        0,
      );
      if (fireAt.getTime() <= now.getTime()) {
        continue;
      }

      const day = resolveRoutineDayForDate(
        routine.sessions,
        routine.trainingDays,
        date,
        routine.todaySessionOrder,
        now,
      );
      const copy = buildReminderCopy(day);

      await Notifications.scheduleNotificationAsync({
        identifier: `${ID_PREFIX}${fireAt.toISOString()}`,
        content: { title: copy.title, body: copy.body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireAt,
          channelId: CHANNEL_ID,
        },
      });
    }
  },
};
