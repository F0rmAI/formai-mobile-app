/**
 * Registration of this phone for push workout reminders sent by the API (FR-019).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { apiClient } from './api-client';

/** Key of the token registered for the signed-in client, kept to unregister it on sign-out. */
const TOKEN_KEY = 'formai.push-token';

/** Shows push reminders as banners even while the app is open. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Reads the Expo project that push tokens belong to; push stays off without one. */
function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/** Asks for notification permission when it was not decided yet. */
async function canNotify(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Registers and unregisters this phone with the API's push reminders. */
export const pushRegistrationService = {
  /**
   * Gets this phone's Expo push token and registers it for the signed-in client.
   *
   * @remarks
   * Push is optional: without an Expo project, permission, network or on a simulator the app keeps
   * working with local reminders only, so every failure resolves to `null` instead of throwing.
   *
   * @returns The registered token, or `null` when push is not available.
   */
  async register(): Promise<string | null> {
    const project = projectId();
    if (!project || (Platform.OS !== 'ios' && Platform.OS !== 'android')) return null;
    try {
      if (!(await canNotify())) return null;
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('workout_reminders', {
          name: 'Recordatorios de sesión',
          importance: Notifications.AndroidImportance.HIGH,
        });
      }
      const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: project });
      await apiClient.post('/push-devices', { token });
      await AsyncStorage.setItem(TOKEN_KEY, token);
      return token;
    } catch {
      return null;
    }
  },

  /**
   * Stops push reminders on this phone for the client that is signing out.
   *
   * @remarks
   * Call it before the sign-out request, while the session cookie is still valid. A failure is
   * ignored: the next client who signs in on this phone takes the device over.
   */
  async unregister(): Promise<void> {
    const token = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
    if (!token) return;
    try {
      await apiClient.delete(`/push-devices/${encodeURIComponent(token)}`);
    } catch {
      // The device stays registered until another client signs in on it.
    } finally {
      await AsyncStorage.removeItem(TOKEN_KEY).catch(() => undefined);
    }
  },
};
