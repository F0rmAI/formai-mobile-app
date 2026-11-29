/**
 * Assigned and free load presentation across mobile platforms.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import ReactTestRenderer from 'react-test-renderer';
import { Platform, TextInput } from 'react-native';
import { MachineGuideContent } from '@/components/recognition/MachineGuideContent';
import { RoutineExerciseCard } from '@/components/training/RoutineExerciseCard';
import { SetEditor } from '@/components/training/SetEditor';
import { WorkoutExerciseCard } from '@/components/training/WorkoutExerciseCard';
import type { MachineGuide } from '@/types/machine';

const prescription = {
  exerciseId: 'e1',
  exerciseName: 'Press',
  sets: 2,
  reps: 10,
  restSeconds: 90,
};
const exercise = {
  exerciseId: 'e1',
  exerciseName: 'Press',
  targetSets: 2,
  targetReps: 10,
  sets: [],
};
const guide: MachineGuide = {
  machineId: 'm1',
  machineName: 'Press de pecho',
  muscleGroup: 'Pecho',
  animationUrl: 'https://media.example/guide.mp4',
  animationSeconds: 20,
  reviewed: true,
  reviewedAt: '2026-11-03T10:00:00Z',
  keySteps: [],
  commonMistakes: [],
};
const loads = [
  { targetLoadKg: null, label: 'Carga libre', input: '' },
  { targetLoadKg: 0, label: '0 kg', input: '0' },
  { targetLoadKg: 22.5, label: '22,5 kg', input: '22,5' },
];
let renderer: ReactTestRenderer.ReactTestRenderer;
const text = () => JSON.stringify(renderer.toJSON());

afterEach(async () => {
  if (renderer) await ReactTestRenderer.act(async () => renderer.unmount());
  jest.restoreAllMocks();
});

describe.each(['ios', 'android'] as const)('%s load presentation', platform => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', platform);
  });

  test.each(loads)(
    'routine card shows $label',
    async ({ targetLoadKg, label }) => {
      await ReactTestRenderer.act(async () => {
        renderer = ReactTestRenderer.create(
          <RoutineExerciseCard exercise={{ ...prescription, targetLoadKg }} />,
        );
      });
      expect(text()).toContain(label);
      expect(text()).not.toContain('null kg');
      expect(text()).toContain('90 s descanso');
    },
  );

  test.each(loads)(
    'pending workout shows $label',
    async ({ targetLoadKg, label }) => {
      await ReactTestRenderer.act(async () => {
        renderer = ReactTestRenderer.create(
          <WorkoutExerciseCard
            exercise={{ ...exercise, targetLoadKg }}
            current={false}
            saving={false}
            onRecordSet={jest.fn()}
            onCorrectSet={jest.fn()}
          />,
        );
      });
      expect(text()).toContain(`"${label}"`);
      expect(text()).toContain(`Pendiente · ${label} × 10 reps`);
      expect(text()).not.toContain('null kg');
    },
  );

  test.each(loads)(
    'set editor shows $label and prefills correctly',
    async ({ targetLoadKg, label, input }) => {
      await ReactTestRenderer.act(async () => {
        renderer = ReactTestRenderer.create(
          <SetEditor
            exercise={{ ...exercise, targetLoadKg }}
            setNumber={1}
            saving={false}
            onSave={jest.fn()}
          />,
        );
      });
      expect(text()).toContain(`Objetivo: ${label}`);
      expect(renderer.root.findAllByType(TextInput)[0].props.value).toBe(input);
      expect(text()).not.toContain('null kg');
    },
  );

  test.each(loads)(
    'machine guide shows $label',
    async ({ targetLoadKg, label }) => {
      await ReactTestRenderer.act(async () => {
        renderer = ReactTestRenderer.create(
          <MachineGuideContent
            guide={guide}
            prescriptions={[{ ...prescription, targetLoadKg }]}
            inRoutine
            routineKnown
            active={false}
            onRegister={jest.fn()}
          />,
        );
      });
      expect(text()).toContain('En tu rutina');
      expect(text()).toContain(label);
      expect(text()).not.toContain('null kg');
    },
  );
});
