/**
 * Regression tests for the assignment note on the routine screen.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import ReactTestRenderer from 'react-test-renderer';
import { useActiveRoutine } from '@/hooks/useActiveRoutine';
import { RoutineScreen } from '@/screens/RoutineScreen';
import type { ActiveRoutine } from '@/types/training';

jest.mock('@/hooks/useActiveRoutine', () => ({ useActiveRoutine: jest.fn() }));

const routine: ActiveRoutine = {
  routineId: 'routine-1',
  routineName: 'Fuerza',
  version: 1,
  startDate: '2026-10-08',
  trainingDays: ['THURSDAY'],
  todaySessionOrder: null,
  todayWorkoutSessionId: null,
  sessions: [],
};
let renderer: ReactTestRenderer.ReactTestRenderer;

afterEach(async () => {
  if (renderer) await ReactTestRenderer.act(async () => renderer.unmount());
  jest.clearAllMocks();
});

test.each([null, undefined, '', '   '])(
  'hides an absent or blank note: %s',
  async trainerNote => {
    jest.mocked(useActiveRoutine).mockReturnValue({
      routine: { ...routine, trainerNote },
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
    expect(JSON.stringify(renderer.toJSON())).not.toContain(
      'Nota de tu entrenador',
    );
  },
);

test('shows the complete multiline assignment note', async () => {
  const trainerNote = 'Controla el movimiento.\nRespira en cada repetición.';
  jest.mocked(useActiveRoutine).mockReturnValue({
    routine: { ...routine, trainerNote },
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
  expect(
    renderer.root.findAll(node => node.props.children === trainerNote).length,
  ).toBeGreaterThan(0);
  expect(JSON.stringify(renderer.toJSON())).toContain('Nota de tu entrenador');
});
