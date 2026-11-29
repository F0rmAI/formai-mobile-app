/**
 * Machine capture, feedback, selection and guide lifecycle tests.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import ReactTestRenderer from 'react-test-renderer';
import { Linking, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

const launchCamera = ImagePicker.launchCameraAsync;
const launchImageLibrary = ImagePicker.launchImageLibraryAsync;
import { useMachineRecognition } from '@/hooks/useMachineRecognition';
import { useMachineSelection } from '@/hooks/useMachineSelection';
import { useMachineGuide } from '@/hooks/useMachineGuide';
import { ApiError } from '@/services/api-client';
import { machinesService } from '@/services/machines.service';
import type { RecognitionAttempt, MachineGuide } from '@/types/machine';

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
const photoResponse = {
  canceled: false,
  assets: [{ uri: 'file:///machine.jpg', width: 1200, height: 900 }],
} as ImagePicker.ImagePickerResult;
const cancelled = { canceled: true, assets: null } as ImagePicker.ImagePickerResult;
const attempt: RecognitionAttempt = {
  id: 'a1',
  result: 'RECOGNIZED',
  machineId: 'm1',
  machineName: 'Press',
  confidence: 0.94,
  uncertain: false,
  candidates: [],
  attemptedAt: '2026-11-01T10:00:00Z',
};
const guide = {
  machineId: 'm1',
  machineName: 'Press',
  keySteps: [],
  commonMistakes: [],
} as unknown as MachineGuide;
let capture!: ReturnType<typeof useMachineRecognition>;
let selection!: ReturnType<typeof useMachineSelection>;
let content!: ReturnType<typeof useMachineGuide>;
let renderer: ReactTestRenderer.ReactTestRenderer;
const os = Platform.OS;
function Harness({
  mode = 'capture',
  id,
}: {
  mode?: 'capture' | 'selection' | 'guide';
  id?: string;
}) {
  if (mode === 'capture') return <Capture />;
  if (mode === 'selection') return <Selection id={id} />;
  return <Guide id={id ?? 'm1'} />;
}
function Capture() {
  capture = useMachineRecognition();
  return null;
}
function Selection({ id }: { id?: string }) {
  selection = useMachineSelection(id);
  return null;
}
function Guide({ id }: { id: string }) {
  content = useMachineGuide(id);
  return null;
}
async function mount(mode?: 'capture' | 'selection' | 'guide', id?: string) {
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<Harness mode={mode} id={id} />);
  });
}
beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
  jest.mocked(launchCamera).mockResolvedValue(cancelled);
  jest.mocked(launchImageLibrary).mockResolvedValue(cancelled);
  service.recognize.mockResolvedValue(attempt);
  service.list.mockResolvedValue([
    {
      machineId: 'm1',
      name: 'Extensión de piernas',
      muscleGroup: 'Cuádriceps',
      stability: 'STABLE',
    },
    {
      machineId: 'm2',
      name: 'Press',
      muscleGroup: 'Pectoral',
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
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
  jest.restoreAllMocks();
});

test('camera cancellation leaves capture ready without an upload', async () => {
  await mount();
  await ReactTestRenderer.act(async () => {
    await capture.capture('camera');
  });
  expect(service.recognize).not.toHaveBeenCalled();
  expect(capture.isLoading).toBe(false);
  expect(capture.error).toBeUndefined();
});

test('camera permission denial opens settings and leaves manual selection possible', async () => {
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({ granted: false } as ImagePicker.CameraPermissionResponse);
  const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  await mount();
  await ReactTestRenderer.act(async () => {
    await capture.capture('camera');
  });
  expect(capture.permissionDenied).toBe(true);
  expect(service.recognize).not.toHaveBeenCalled();
  await ReactTestRenderer.act(async () => {
    await capture.capture('camera');
  });
  expect(settings).toHaveBeenCalledTimes(1);
  expect(capture.permissionDenied).toBe(false);
});

test('asks for camera permission before opening the camera', async () => {
  await mount();
  await ReactTestRenderer.act(async () => {
    await capture.capture('camera');
  });
  expect(ImagePicker.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(launchCamera).toHaveBeenCalledWith(
    expect.objectContaining({ mediaTypes: ['images'], cameraType: 'back' }),
  );
});

test('gallery uploads a JPEG and recognized confirmation uses the same attempt', async () => {
  jest.mocked(launchImageLibrary).mockResolvedValue(photoResponse);
  await mount();
  await ReactTestRenderer.act(async () => {
    await capture.capture('gallery');
  });
  expect(launchImageLibrary).toHaveBeenCalledWith(
    expect.objectContaining({ mediaTypes: ['images'] }),
  );
  expect(capture.attempt).toEqual(attempt);
  expect(service.recognize).toHaveBeenCalledWith({
    uri: 'file:///machine.jpg',
    name: 'machine.jpg',
    type: 'image/jpeg',
  });
  await ReactTestRenderer.act(async () => {
    expect(await capture.confirm()).toEqual({
      machineId: 'm1',
      corrected: false,
    });
  });
  expect(service.confirm).toHaveBeenCalledWith('a1');
  expect(service.correct).not.toHaveBeenCalled();
});

test.each(['m1', 'm2', 'm3'])(
  'uncertain candidate %s confirms only top-1, even without an attempt machine id',
  async machineId => {
    jest.mocked(launchCamera).mockResolvedValue(photoResponse);
    service.recognize.mockResolvedValue({
      ...attempt,
      result: 'UNCERTAIN',
      machineId: null,
      uncertain: true,
      candidates: ['m1', 'm2', 'm3'].map((id, index) => ({
        machineId: id,
        machineName: id,
        confidence: 0.6 - index * 0.1,
      })),
    });
    await mount();
    await ReactTestRenderer.act(async () => {
      await capture.capture('camera');
    });
    await ReactTestRenderer.act(async () => {
      expect(await capture.selectCandidate(machineId)).toEqual({
        machineId,
        corrected: machineId !== 'm1',
      });
    });
    if (machineId === 'm1') {
      expect(service.confirm).toHaveBeenCalledWith('a1');
      expect(service.correct).not.toHaveBeenCalled();
    } else {
      expect(service.correct).toHaveBeenCalledWith('a1', machineId);
      expect(service.confirm).not.toHaveBeenCalled();
    }
    expect(service.select).not.toHaveBeenCalled();
  },
);

test.each(['FAILED', 'UNCERTAIN'] as const)(
  'preserves the API %s outcome',
  async result => {
    jest.mocked(launchCamera).mockResolvedValue(photoResponse);
    service.recognize.mockResolvedValue({ ...attempt, result });
    await mount();
    await ReactTestRenderer.act(async () => {
      await capture.capture('camera');
    });
    expect(capture.attempt?.result).toBe(result);
  },
);

test.each([new ApiError(503, 'private'), new Error('private')])(
  'shows safe upload failures and releases the busy state',
  async failure => {
    jest.mocked(launchImageLibrary).mockResolvedValue(photoResponse);
    service.recognize.mockRejectedValueOnce(failure);
    await mount();
    await ReactTestRenderer.act(async () => {
      await capture.capture('gallery');
    });
    expect(capture.error).toContain('lista');
    expect(capture.error).not.toContain('private');
    expect(capture.isLoading).toBe(false);
    await ReactTestRenderer.act(async () => {
      await capture.capture('gallery');
    });
    expect(capture.attempt).toEqual(attempt);
  },
);

test('re-encodes HEIC or PNG gallery images as JPEG before upload', async () => {
  jest.mocked(launchImageLibrary).mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///machine.heic', width: 4032, height: 3024 }],
  } as ImagePicker.ImagePickerResult);
  await mount();
  await ReactTestRenderer.act(async () => {
    await capture.capture('gallery');
  });
  expect(service.recognize).toHaveBeenCalledWith({
    uri: 'file:///machine.jpg',
    name: 'machine.jpg',
    type: 'image/jpeg',
  });
});

test('blocks duplicate uploads and feedback while a request is in flight', async () => {
  jest.mocked(launchCamera).mockResolvedValue(photoResponse);
  let resolve!: (value: RecognitionAttempt) => void;
  service.recognize.mockReturnValueOnce(
    new Promise(done => {
      resolve = done;
    }),
  );
  await mount();
  let pending!: Promise<void>;
  await ReactTestRenderer.act(async () => {
    pending = capture.capture('camera');
  });
  await ReactTestRenderer.act(async () => {
    await capture.capture('gallery');
  });
  expect(launchImageLibrary).not.toHaveBeenCalled();
  await ReactTestRenderer.act(async () => {
    resolve(attempt);
    await pending;
  });
  await ReactTestRenderer.act(async () => {
    await Promise.all([capture.confirm(), capture.confirm()]);
  });
  expect(service.confirm).toHaveBeenCalledTimes(1);
});

test('failed feedback keeps the recognized result available for retry', async () => {
  jest.mocked(launchCamera).mockResolvedValue(photoResponse);
  service.confirm.mockRejectedValueOnce(new Error('private'));
  await mount();
  await ReactTestRenderer.act(async () => {
    await capture.capture('camera');
  });
  await ReactTestRenderer.act(async () => {
    expect(await capture.confirm()).toBeUndefined();
  });
  expect(capture.attempt?.id).toBe('a1');
  expect(capture.error).toContain('Vuelve');
});

test('catalog search ignores accents and matches muscle groups', async () => {
  await mount('selection');
  await ReactTestRenderer.act(async () => {
    selection.setQuery('cuadriceps');
  });
  expect(selection.machines.map(item => item.machineId)).toEqual(['m1']);
  await ReactTestRenderer.act(async () => {
    selection.setQuery('extension');
  });
  expect(selection.machines).toHaveLength(1);
});

test.each([undefined, 'a1'])(
  'saves only the appropriate catalog choice for attempt %s',
  async id => {
    await mount('selection', id);
    await ReactTestRenderer.act(async () => {
      expect(await selection.select('m2')).toBe(true);
    });
    if (id) {
      expect(service.correct).toHaveBeenCalledWith(id, 'm2');
      expect(service.select).not.toHaveBeenCalled();
    } else {
      expect(service.select).toHaveBeenCalledWith('m2');
      expect(service.correct).not.toHaveBeenCalled();
    }
  },
);

test('catalog and mutation failures are recoverable and never navigate as successes', async () => {
  service.list.mockRejectedValueOnce(new Error('private'));
  await mount('selection');
  expect(selection.error).toContain('cargar');
  await ReactTestRenderer.act(async () => {
    await selection.retry();
  });
  expect(selection.machines).toHaveLength(2);
  service.select.mockRejectedValueOnce(new ApiError(404, 'private'));
  await ReactTestRenderer.act(async () => {
    expect(await selection.select('m1')).toBe(false);
  });
  expect(selection.error).toContain('retirada');
  expect(selection.isSubmitting).toBe(false);
});

test('records a guide view once per opening, independently of content retries', async () => {
  await mount('guide');
  await ReactTestRenderer.act(async () => {
    await content.retry();
  });
  expect(service.getGuide).toHaveBeenCalledTimes(2);
  expect(service.recordGuideView).toHaveBeenCalledTimes(1);
  expect(content.guide).toEqual(guide);
});

test('retired guide and view-recording errors are independently recoverable', async () => {
  service.getGuide.mockRejectedValueOnce(new ApiError(404, 'private'));
  service.recordGuideView.mockRejectedValueOnce(new Error('private'));
  await mount('guide');
  expect(content.error).toContain('ya no está disponible');
  expect(content.viewError).toBeDefined();
  await ReactTestRenderer.act(async () => {
    await content.retry();
    await content.retryView();
  });
  expect(content.error).toBeUndefined();
  expect(content.viewError).toBeUndefined();
  expect(content.guide).toEqual(guide);
});

test('a late guide response cannot overwrite the guide of a newer route', async () => {
  let resolve!: (value: MachineGuide) => void;
  service.getGuide.mockReturnValueOnce(
    new Promise(done => {
      resolve = done;
    }),
  );
  await mount('guide', 'm1');
  service.getGuide.mockResolvedValue({ ...guide, machineId: 'm2' });
  await ReactTestRenderer.act(async () => {
    renderer.update(<Harness mode="guide" id="m2" />);
  });
  await ReactTestRenderer.act(async () => {
    resolve(guide);
  });
  expect(content.guide?.machineId).toBe('m2');
  expect(service.recordGuideView).toHaveBeenCalledTimes(2);
});
