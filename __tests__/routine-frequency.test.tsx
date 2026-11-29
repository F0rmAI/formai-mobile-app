/**
 * Regression tests for weekly routine frequency wording.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import ReactTestRenderer from 'react-test-renderer';
import { Platform } from 'react-native';
import { useActiveRoutine } from '@/hooks/useActiveRoutine';
import { RoutineScreen } from '@/screens/RoutineScreen';
import type { ActiveRoutine } from '@/types/training';

jest.mock('@/hooks/useActiveRoutine', () => ({ useActiveRoutine: jest.fn() }));

const trainingDays: ActiveRoutine['trainingDays'] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];
let renderer: ReactTestRenderer.ReactTestRenderer;

afterEach(async () => {
  if (renderer) await ReactTestRenderer.act(async () => renderer.unmount());
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe.each(['ios', 'android'] as const)('%s routine frequency', platform => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', platform);
  });

  test.each([
    [0, '0 sesiones por semana'],
    [1, '1 sesión por semana'],
    [2, '2 sesiones por semana'],
    [7, '7 sesiones por semana'],
  ])('renders %i training days as "%s"', async (count, expected) => {
    jest.mocked(useActiveRoutine).mockReturnValue({
      routine: {
        routineId: 'routine-1',
        routineName: 'Fuerza',
        version: 1,
        startDate: '2026-10-08',
        trainingDays: trainingDays.slice(0, count),
        todaySessionOrder: null,
        todayWorkoutSessionId: null,
        sessions: [],
      },
      error: undefined,
      isLoading: false,
      refreshing: false,
      retry: jest.fn(),
      refresh: jest.fn(),
    });
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <RoutineScreen
          navigation={{ goBack: jest.fn() } as never}
          route={{} as never}
        />,
      );
    });
    expect(JSON.stringify(renderer.toJSON())).toContain(`"${expected}"`);
  });
});
