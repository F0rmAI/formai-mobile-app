/**
 * Machine API contract and upload regression tests.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { apiClient } from '@/services/api-client';
import { machinesService } from '@/services/machines.service';
import type { RecognizableMachine, UsageGuide } from '@/types/machine';
import { API_URL } from '@/services/config';

jest.mock('@/services/api-client', () => ({
  ...jest.requireActual('@/services/api-client'),
  apiClient: { get: jest.fn(), post: jest.fn(), postForm: jest.fn() },
}));

afterEach(() => jest.clearAllMocks());

test('uploads only the JPEG photo part with reuse explicitly disabled', async () => {
  const photo = {
    uri: 'file:///machine.jpg',
    name: 'machine.jpg',
    type: 'image/jpeg' as const,
  };
  const append = jest.spyOn(FormData.prototype, 'append');
  await machinesService.recognize(photo);
  const [path, form] = jest.mocked(apiClient.postForm).mock.calls[0];
  expect(path).toBe('/recognition-attempts?reuseAuthorized=false');
  expect(form).toBeInstanceOf(FormData);
  expect(append).toHaveBeenCalledTimes(1);
  expect(append).toHaveBeenCalledWith(
    'photo',
    expect.objectContaining({ uri: 'file:///machine.jpg', type: 'image/jpeg' }),
  );
  append.mockRestore();
});

test('uses distinct confirmation, correction and manual selection resources', async () => {
  await machinesService.confirm('a1');
  await machinesService.correct('a2', 'm2');
  await machinesService.select('m3');
  expect(apiClient.post).toHaveBeenNthCalledWith(
    1,
    '/recognition-attempts/a1/confirmations',
  );
  expect(apiClient.post).toHaveBeenNthCalledWith(
    2,
    '/recognition-attempts/a2/corrections',
    { correctMachineId: 'm2' },
  );
  expect(apiClient.post).toHaveBeenNthCalledWith(3, '/manual-selections', {
    machineId: 'm3',
  });
});

test('lists published recognizable machines and records guide opening', async () => {
  await machinesService.list();
  await machinesService.recordGuideView('m1');
  expect(apiClient.get).toHaveBeenCalledWith('/recognizable-machines');
  expect(apiClient.post).toHaveBeenCalledWith('/machines/m1/guide-views');
});

const catalog: RecognizableMachine[] = [
  {
    machineId: 'm1',
    name: 'Press de pecho',
    muscleGroup: 'Pectoral',
    stability: 'STABLE',
  },
];
const guide: UsageGuide = {
  machineId: 'm1',
  animationUrl: '/media/machine-media/guide.mp4',
  animationSeconds: 20,
  keySteps: [{ text: 'Ajusta el asiento.', requiresSupervision: true }],
  commonMistakes: ['No bloquear los codos.'],
  reviewed: true,
  reviewedAt: '2026-11-01T10:00:00Z',
};

function respond(raw: UsageGuide, machines = catalog) {
  jest
    .mocked(apiClient.get)
    .mockImplementation(async path =>
      path === '/recognizable-machines' ? machines : raw,
    );
}

test.each([
  '/media/machine-media/guide.mp4',
  'media/machine-media/guide.mp4',
  'https://media.example/guide.mp4',
])(
  'enriches the exact guide DTO from the catalog and prefixes media with the API origin (%s)',
  async animationUrl => {
    respond({ ...guide, animationUrl });
    const result = await machinesService.getGuide('m1');
    expect(apiClient.get).toHaveBeenCalledWith('/machines/m1/usage-guide');
    expect(apiClient.get).toHaveBeenCalledWith('/recognizable-machines');
    expect(result).toEqual({
      ...guide,
      machineName: catalog[0].name,
      muscleGroup: catalog[0].muscleGroup,
      animationUrl: new URL(animationUrl, new URL(API_URL).origin).toString(),
    });
    expect(result.animationUrl).not.toContain('/api/v1/media');
  },
);

test('does not fabricate labels when a machine has disappeared from the published catalog', async () => {
  respond(guide, []);
  await expect(machinesService.getGuide('m1')).rejects.toMatchObject({
    status: 404,
  });
});

test('never displays a guide that has not been reviewed', async () => {
  respond({ ...guide, reviewed: false, reviewedAt: null });
  await expect(machinesService.getGuide('m1')).rejects.toMatchObject({
    status: 404,
  });
});
