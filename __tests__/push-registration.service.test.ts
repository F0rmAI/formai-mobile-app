/**
 * Tests for push reminder registration.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { apiClient } from '@/services/api-client';
import { pushRegistrationService } from '@/services/push-registration.service';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: {} }, easConfig: null },
}));
jest.mock('@/services/api-client', () => ({
  apiClient: { post: jest.fn(async () => ({})), delete: jest.fn(async () => undefined) },
}));

const device = jest.mocked(Notifications);
const api = jest.mocked(apiClient);
type Permission = Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>;
const constants = Constants as unknown as { expoConfig: { extra?: unknown } | null };

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  constants.expoConfig = { extra: { eas: { projectId: 'project-1' } } };
  device.getPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as Permission);
});

test('registers the Expo push token of this phone for the signed-in client', async () => {
  await expect(pushRegistrationService.register()).resolves.toBe('ExponentPushToken[test]');
  expect(device.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'project-1' });
  expect(api.post).toHaveBeenCalledWith('/push-devices', { token: 'ExponentPushToken[test]' });
});

test('keeps working without an Expo project or permission', async () => {
  constants.expoConfig = { extra: {} };
  await expect(pushRegistrationService.register()).resolves.toBeNull();
  constants.expoConfig = { extra: { eas: { projectId: 'project-1' } } };
  device.getPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: false } as Permission);
  await expect(pushRegistrationService.register()).resolves.toBeNull();
  expect(api.post).not.toHaveBeenCalled();
});

test('swallows registration failures', async () => {
  api.post.mockRejectedValueOnce(new Error('offline'));
  await expect(pushRegistrationService.register()).resolves.toBeNull();
});

test('unregisters the stored token on sign-out', async () => {
  await pushRegistrationService.register();
  await pushRegistrationService.unregister();
  expect(api.delete).toHaveBeenCalledWith('/push-devices/ExponentPushToken%5Btest%5D');
  api.delete.mockClear();
  await pushRegistrationService.unregister();
  expect(api.delete).not.toHaveBeenCalled();
});
