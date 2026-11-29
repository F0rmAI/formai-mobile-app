/**
 * Client recognition wireflow and reviewed guide presentation tests.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import ReactTestRenderer from 'react-test-renderer';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer } from 'expo-video';
import { ScanScreen } from '@/screens/ScanScreen';
import { MachineSelectionScreen } from '@/screens/MachineSelectionScreen';
import { MachineGuideScreen } from '@/screens/MachineGuideScreen';
import { GuideVideo } from '@/components/ui/GuideVideo';
import { Button, TextField } from '@/components/ui';
import { MachineOption } from '@/components/recognition';
import { useActiveRoutine } from '@/hooks/useActiveRoutine';
import { machinesService } from '@/services/machines.service';
import type { ActiveRoutine } from '@/types/training';
import type { RecognitionAttempt, MachineGuide } from '@/types/machine';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useIsFocused: () => true,
}));
jest.mock('@/hooks/useClientProfile', () => ({
  useClientProfile: () => ({ headerUser: undefined }),
}));
jest.mock('@/hooks/useActiveRoutine', () => ({ useActiveRoutine: jest.fn() }));
jest.mock('@/services/machines.service', () => ({
  machinesService: {
    recognize: jest.fn(),
    confirm: jest.fn(),
    correct: jest.fn(),
    select: jest.fn(),
    list: jest.fn(),
    getGuide: jest.fn(),
    recordGuideView: jest.fn(),
  },
}));
const service = jest.mocked(machinesService);
const routine: ActiveRoutine = {
  routineId: 'r1',
  routineName: 'Fuerza',
  startDate: '2026-11-01',
  version: 1,
  trainingDays: ['SUNDAY'],
  todaySessionOrder: 1,
  todayWorkoutSessionId: 's1',
  sessions: [
    {
      order: 1,
      label: 'Hoy',
      exercises: [
        {
          exerciseId: 'e1',
          exerciseName: 'Press',
          machineId: 'm1',
          sets: 3,
          reps: 12,
          targetLoadKg: 65,
          restSeconds: 90,
        },
      ],
    },
    {
      order: 2,
      label: 'Otro día',
      exercises: [
        {
          exerciseId: 'e2',
          exerciseName: 'Hombros',
          machineId: 'm2',
          sets: 4,
          reps: 10,
          targetLoadKg: 20,
          restSeconds: 60,
        },
      ],
    },
  ],
};
const guide: MachineGuide = {
  machineId: 'm1',
  machineName: 'Press de pecho',
  muscleGroup: 'Pectoral',
  animationUrl: 'https://media.example/guide.mp4',
  animationSeconds: 20,
  reviewed: true,
  reviewedAt: '2026-11-01T10:00:00Z',
  keySteps: [
    { text: 'Ajusta el asiento.', requiresSupervision: true },
    { text: 'Empuja al frente.', requiresSupervision: false },
  ],
  commonMistakes: ['No bloquear los codos.'],
};
const attempt: RecognitionAttempt = {
  id: 'a1',
  result: 'RECOGNIZED',
  machineId: 'm1',
  machineName: 'Press de pecho',
  confidence: 0.94,
  uncertain: false,
  candidates: [],
  attemptedAt: '2026-11-01',
};
const nav = {
  navigate: jest.fn(),
  replace: jest.fn(),
  goBack: jest.fn(),
  getParent: jest.fn(),
};
let renderer: ReactTestRenderer.ReactTestRenderer;
const text = () => JSON.stringify(renderer.toJSON());
async function press(label: string) {
  await ReactTestRenderer.act(async () => {
    await renderer.root
      .findAllByType(Button)
      .find(button => button.props.label === label)!
      .props.onPress();
  });
}
async function scan(bottom = 0, bottomNavHeight = 94) {
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <SafeAreaInsetsContext.Provider
        value={{ top: 0, right: 0, bottom, left: 0 }}
      >
        <BottomTabBarHeightContext.Provider value={bottomNavHeight}>
          <ScanScreen navigation={nav as never} route={{} as never} />
        </BottomTabBarHeightContext.Provider>
      </SafeAreaInsetsContext.Provider>,
    );
  });
}
async function recognize(outcome = attempt) {
  service.recognize.mockResolvedValue(outcome);
  await scan();
  await press('Elegir de la galería');
}
beforeEach(() => {
  jest.clearAllMocks();
  nav.getParent.mockReturnValue(nav);
  jest.mocked(useActiveRoutine).mockReturnValue({
    routine,
    isLoading: false,
    refreshing: false,
    error: undefined,
    retry: jest.fn(),
    refresh: jest.fn(),
  });
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///photo.jpg', width: 1200, height: 900 }],
  } as ImagePicker.ImagePickerResult);
  jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue({ canceled: true, assets: null });
  service.list.mockResolvedValue([
    {
      machineId: 'm1',
      name: 'Press de pecho',
      muscleGroup: 'Pectoral',
      stability: 'STABLE',
    },
    {
      machineId: 'm2',
      name: 'Press de hombros',
      muscleGroup: 'Deltoides',
      stability: 'STABLE',
    },
  ]);
  service.getGuide.mockResolvedValue(guide);
  service.recordGuideView.mockResolvedValue({
    machineId: 'm1',
    viewedAt: '2026-11-01',
  });
});
afterEach(async () => {
  if (renderer) await ReactTestRenderer.act(async () => renderer.unmount());
});

test('scan entry exposes camera, gallery and manual catalog', async () => {
  await scan();
  expect(text()).toContain('Apunta a la máquina completa');
  await press('Tomar foto');
  expect(ImagePicker.launchCameraAsync).toHaveBeenCalledTimes(1);
  await press('Elegir de la lista');
  expect(nav.navigate).toHaveBeenCalledWith('MachineSelection', undefined);
});

test.each(
  [
    { bottom: 0, bottomNavHeight: 68 },
    { bottom: 34, bottomNavHeight: 94 },
  ].flatMap(({ bottom, bottomNavHeight }) =>
    (['initial', 'RECOGNIZED', 'UNCERTAIN', 'FAILED', 'denied'] as const).map(
      state => ({ state, bottom, bottomNavHeight }),
    ),
  ),
)(
  'keeps $state recognition actions scrollable above the custom tab bar with bottom inset $bottom',
  async ({ state, bottom, bottomNavHeight }) => {
    await scan(bottom, bottomNavHeight);
    if (state === 'denied') {
      jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({ granted: false } as ImagePicker.CameraPermissionResponse);
      await press('Tomar foto');
    } else if (state !== 'initial') {
      service.recognize.mockResolvedValue({
        ...attempt,
        result: state,
        uncertain: state === 'UNCERTAIN',
      });
      await press('Elegir de la galería');
    }
    const scroll = renderer.root.findByType(ScrollView);
    expect(
      StyleSheet.flatten(scroll.props.contentContainerStyle)?.paddingBottom,
    ).toBe(bottomNavHeight + bottom);
    expect(
      scroll.findAllByType(Button).map(button => button.props.label),
    ).toContain('Elegir de la galería');
  },
);

test('recognized photo confirms before opening the guide', async () => {
  await recognize();
  expect(text()).toContain('94 % de confianza');
  await press('Sí, ver guía');
  expect(service.confirm).toHaveBeenCalledWith('a1');
  expect(service.correct).not.toHaveBeenCalled();
  expect(nav.navigate).toHaveBeenCalledWith('MachineGuide', {
    machineId: 'm1',
    corrected: false,
  });
});

test('No, es otra preserves the attempt id for correction', async () => {
  await recognize();
  await press('No, es otra');
  expect(nav.navigate).toHaveBeenCalledWith('MachineSelection', {
    attemptId: 'a1',
  });
  expect(service.confirm).not.toHaveBeenCalled();
});

test.each([0, 1, 2])(
  'uncertain candidate %i confirms only top-1 and shows a toast only for corrections',
  async index => {
    await recognize({
      ...attempt,
      result: 'UNCERTAIN',
      uncertain: true,
      candidates: [0, 1, 2, 3].map(rank => ({
        machineId: `m${rank}`,
        machineName: `Máquina ${rank}`,
        confidence: 0.6 - rank * 0.1,
      })),
    });
    expect(text()).toContain('No estamos seguros');
    const choices = renderer.root.findAllByType(MachineOption);
    expect(choices).toHaveLength(3);
    await ReactTestRenderer.act(async () => {
      await choices[index].props.onPress();
    });
    if (index === 0) {
      expect(service.confirm).toHaveBeenCalledWith('a1');
      expect(service.correct).not.toHaveBeenCalled();
    } else {
      expect(service.correct).toHaveBeenCalledWith('a1', `m${index}`);
      expect(service.confirm).not.toHaveBeenCalled();
    }
    expect(service.select).not.toHaveBeenCalled();
    expect(nav.navigate).toHaveBeenCalledWith('MachineGuide', {
      machineId: `m${index}`,
      corrected: index !== 0,
    });
    const params = nav.navigate.mock.calls[0][1];
    await ReactTestRenderer.act(async () => {
      renderer.update(
        <MachineGuideScreen
          navigation={nav as never}
          route={{ params } as never}
        />,
      );
    });
    expect(text().includes('Gracias, registramos la máquina correcta')).toBe(
      index !== 0,
    );
  },
);

test('uncertain catalog fallback keeps correction semantics', async () => {
  await recognize({ ...attempt, result: 'UNCERTAIN', uncertain: true });
  await press('Ver todas las máquinas');
  expect(nav.navigate).toHaveBeenCalledWith('MachineSelection', {
    attemptId: 'a1',
  });
});

test.each(['UNCERTAIN', 'RECOGNIZED'] as const)(
  '%s catalog feedback remains a correction even when the selected machine is top-1',
  async result => {
    await recognize({
      ...attempt,
      result,
      uncertain: result === 'UNCERTAIN',
      candidates: [
        { machineId: 'm1', machineName: 'Press de pecho', confidence: 0.6 },
      ],
    });
    await press(
      result === 'UNCERTAIN' ? 'Ver todas las máquinas' : 'No, es otra',
    );
    const params = nav.navigate.mock.calls[0][1];
    await ReactTestRenderer.act(async () => {
      renderer.update(
        <MachineSelectionScreen
          navigation={nav as never}
          route={{ params } as never}
        />,
      );
    });
    await ReactTestRenderer.act(async () => {
      await renderer.root.findAllByType(MachineOption)[0].props.onPress();
    });
    expect(service.correct).toHaveBeenCalledWith('a1', 'm1');
    expect(service.confirm).not.toHaveBeenCalled();
    expect(service.select).not.toHaveBeenCalled();
    expect(nav.replace).toHaveBeenCalledWith('MachineGuide', {
      machineId: 'm1',
      corrected: true,
    });
  },
);

test('failed recognition offers a new photo or an independent manual selection', async () => {
  await recognize({ ...attempt, result: 'FAILED', machineId: null });
  expect(text()).toContain('No pudimos reconocer la máquina');
  await press('Elegir de la lista');
  expect(nav.navigate).toHaveBeenCalledWith('MachineSelection', undefined);
});

test('camera denial displays a permission fallback and an accessible manual route', async () => {
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({ granted: false } as ImagePicker.CameraPermissionResponse);
  await scan();
  await press('Tomar foto');
  expect(text()).toContain('Necesitamos tu cámara');
  expect(
    renderer.root
      .findAllByType(Button)
      .some(button => button.props.label === 'Permitir cámara'),
  ).toBe(true);
  await press('Elegir de la lista');
  expect(nav.navigate).toHaveBeenCalledWith('MachineSelection', undefined);
});

test.each([undefined, 'a1'])(
  'catalog badges cover the active routine and save before guide navigation (%s)',
  async attemptId => {
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <MachineSelectionScreen
          navigation={nav as never}
          route={{ params: attemptId ? { attemptId } : undefined } as never}
        />,
      );
    });
    expect(
      renderer.root
        .findAllByType(MachineOption)
        .every(option => option.props.inRoutine),
    ).toBe(true);
    await ReactTestRenderer.act(async () => {
      renderer.root.findByType(TextField).props.onChangeText('hombros');
    });
    const options = renderer.root.findAllByType(MachineOption);
    expect(options).toHaveLength(1);
    await ReactTestRenderer.act(async () => {
      await options[0].props.onPress();
    });
    expect(attemptId ? service.correct : service.select).toHaveBeenCalled();
    expect(nav.replace).toHaveBeenCalledWith('MachineGuide', {
      machineId: 'm2',
      corrected: !!attemptId,
    });
  },
);

test('guide shows today prescriptions, supervision, mistakes and saved correction notice', async () => {
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <MachineGuideScreen
        navigation={nav as never}
        route={{ params: { machineId: 'm1', corrected: true } } as never}
      />,
    );
  });
  for (const copy of [
    'EN TU SESIÓN DE HOY',
    '3 series',
    '12 reps',
    '65 kg',
    '90 s descanso',
    'El paso 1 requiere supervisión',
    'Con tu entrenador',
    'No bloquear los codos.',
    'Gracias, registramos la máquina correcta',
  ])
    expect(text()).toContain(copy);
  expect(service.recordGuideView).toHaveBeenCalledTimes(1);
  await press('Registrar ejecución');
  expect(nav.navigate).toHaveBeenCalledWith('Main', { screen: 'Today' });
});

test('a confirmation hides a previous correction toast when the guide route is reused', async () => {
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <MachineGuideScreen
        navigation={nav as never}
        route={{ params: { machineId: 'm1', corrected: true } } as never}
      />,
    );
  });
  expect(text()).toContain('Gracias, registramos la máquina correcta');
  await ReactTestRenderer.act(async () => {
    renderer.update(
      <MachineGuideScreen
        navigation={nav as never}
        route={{ params: { machineId: 'm1', corrected: false } } as never}
      />,
    );
  });
  expect(text()).not.toContain('Gracias, registramos la máquina correcta');
});

test('a machine linked only to another routine day does not show a logging action', async () => {
  service.getGuide.mockResolvedValue({ ...guide, machineId: 'm2' });
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <MachineGuideScreen
        navigation={nav as never}
        route={{ params: { machineId: 'm2' } } as never}
      />,
    );
  });
  expect(text()).toContain('No está en tu rutina de hoy');
  expect(text()).toContain('En tu rutina');
  expect(text()).not.toContain('Registrar ejecución');
});

test('an unavailable routine does not falsely assert that the machine is outside it', async () => {
  jest.mocked(useActiveRoutine).mockReturnValue({
    routine: undefined,
    isLoading: false,
    refreshing: false,
    error: 'unavailable',
    retry: jest.fn(),
    refresh: jest.fn(),
  });
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <MachineGuideScreen
        navigation={nav as never}
        route={{ params: { machineId: 'm1' } } as never}
      />,
    );
  });
  expect(text()).toContain('No pudimos comprobar');
  expect(text()).not.toContain('No está en tu rutina de hoy');
});

test('guide video starts on request, pauses offscreen and recovers from playback errors', async () => {
  const player = jest.mocked(useVideoPlayer).getMockImplementation()!(guide.animationUrl) as unknown as {
    play: jest.Mock;
    pause: jest.Mock;
    replace: jest.Mock;
    emit: (event: string, payload: unknown) => void;
  };
  player.play.mockClear();
  player.pause.mockClear();
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <GuideVideo uri={guide.animationUrl} seconds={20} active />,
    );
  });
  expect(player.play).not.toHaveBeenCalled();
  await press('Reproducir guía');
  expect(player.play).toHaveBeenCalled();
  await ReactTestRenderer.act(async () => {
    renderer.update(
      <GuideVideo uri={guide.animationUrl} seconds={20} active={false} />,
    );
  });
  expect(player.pause).toHaveBeenCalled();
  await ReactTestRenderer.act(async () => {
    player.emit('statusChange', { status: 'error' });
  });
  expect(text()).toContain('No pudimos reproducir el video.');
  await press('Reintentar video');
  expect(player.replace).toHaveBeenCalledWith(guide.animationUrl);
});
