/**
 * Tests for local reminder notification scheduling.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import * as Notifications from 'expo-notifications';
import { reminderNotificationsService } from '@/services/reminder-notifications.service';
import type { ActiveRoutine } from '@/types/training';

const device = jest.mocked(Notifications);
const routine: ActiveRoutine = {
  routineId: 'r1',
  routineName: 'Fuerza',
  version: 1,
  startDate: '2026-10-01',
  trainingDays: ['MONDAY'],
  todaySessionOrder: 1,
  todayWorkoutSessionId: 's1',
  sessions: [{ order: 1, label: 'Piernas', exercises: [] }],
};
type Permission = Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>;
type Scheduled = Awaited<ReturnType<typeof Notifications.getAllScheduledNotificationsAsync>>;

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 9, 5, 6, 0));
  jest.clearAllMocks();
  device.getAllScheduledNotificationsAsync.mockResolvedValue([]);
  device.getPermissionsAsync.mockResolvedValue({ granted: false } as Permission);
  device.requestPermissionsAsync.mockResolvedValue({ granted: true } as Permission);
});

afterEach(() => jest.useRealTimers());

test('asks for permission and rejects denied access', async () => {
  expect(reminderNotificationsService.isAvailable()).toBe(true);
  await expect(reminderNotificationsService.requestPermission()).resolves.toBe(true);
  device.requestPermissionsAsync.mockResolvedValueOnce({ granted: false } as Permission);
  await expect(reminderNotificationsService.requestPermission()).resolves.toBe(false);
});

test('cancels only FormAI reminders', async () => {
  device.getAllScheduledNotificationsAsync.mockResolvedValueOnce([
    { identifier: 'formai-reminder-1' },
    { identifier: 'another-app-1' },
  ] as Scheduled);

  await reminderNotificationsService.cancelAll();

  expect(device.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
  expect(device.cancelScheduledNotificationAsync).toHaveBeenCalledWith('formai-reminder-1');
});

test('schedules future training days and skips a completed session today', async () => {
  await reminderNotificationsService.syncSchedule({
    prefs: { enabled: true, hour: 7, minute: 0 },
    routine,
    todayStatus: 'COMPLETED',
  });

  expect(device.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  const request = device.scheduleNotificationAsync.mock.calls[0][0];
  expect(request.content.title).toBe('Hoy toca Piernas');
  expect(request.identifier).toMatch(/^formai-reminder-/);
  const trigger = request.trigger as { type: string; date: Date };
  expect(trigger.type).toBe('date');
  expect(trigger.date.getDate()).toBe(12);
});

test('does not schedule when reminders are disabled', async () => {
  await reminderNotificationsService.syncSchedule({
    prefs: { enabled: false, hour: 7, minute: 0 },
    routine,
  });

  expect(device.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('displays a sample immediately', async () => {
  await reminderNotificationsService.displaySample({
    title: 'Hoy toca Piernas',
    body: 'Tienes una sesión pendiente.',
  });

  expect(device.scheduleNotificationAsync).toHaveBeenCalledWith({
    content: { title: 'Hoy toca Piernas', body: 'Tienes una sesión pendiente.' },
    trigger: null,
  });
});
