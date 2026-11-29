/**
 * Client machine catalog, guide and recognition endpoints.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { ApiError, apiClient } from './api-client';
import { API_URL } from './config';
import type {
  MachineGuide,
  MachinePhoto,
  RecognizableMachine,
  RecognitionAttempt,
  UsageGuide,
} from '@/types/machine';
import { File } from 'expo-file-system';

/** Accesses published machines and submits client feedback through the shared HTTP client. */
export const machinesService = {
  /** Lists machines currently available for recognition. */
  list: () => apiClient.get<RecognizableMachine[]>('/recognizable-machines'),
  /**
   * Uploads a JPEG without authorizing photo retention or training reuse.
   *
   * @remarks
   * Expo's fetch only accepts Blob parts, so the local photo travels as an expo-file-system
   * `File`, whose `.jpg` extension gives the `image/jpeg` part type the API requires.
   */
  recognize: (photo: MachinePhoto) => {
    const form = new FormData();
    form.append('photo', new File(photo.uri));
    return apiClient.postForm<RecognitionAttempt>(
      '/recognition-attempts?reuseAuthorized=false',
      form,
    );
  },
  /** Confirms the recognized machine before opening its guide. */
  confirm: (id: string) =>
    apiClient.post<void>(`/recognition-attempts/${id}/confirmations`),
  /** Corrects a recognized or uncertain attempt with a selected catalog machine. */
  correct: (id: string, correctMachineId: string) =>
    apiClient.post<void>(`/recognition-attempts/${id}/corrections`, {
      correctMachineId,
    }),
  /** Records a selection made without a recognition attempt. */
  select: (machineId: string) =>
    apiClient.post<RecognitionAttempt>('/manual-selections', { machineId }),
  /** Fetches the reviewed guide and resolves relative media URLs against the API origin. */
  async getGuide(id: string): Promise<MachineGuide> {
    const [guide, machines] = await Promise.all([
      apiClient.get<UsageGuide>(`/machines/${id}/usage-guide`),
      apiClient.get<RecognizableMachine[]>('/recognizable-machines'),
    ]);
    const machine = machines.find(item => item.machineId === id);
    if (!machine || !guide.reviewed) {
      throw new ApiError(
        404,
        'Published machine or reviewed guide unavailable',
      );
    }
    return {
      ...guide,
      machineName: machine.name,
      muscleGroup: machine.muscleGroup,
      animationUrl: new URL(
        guide.animationUrl,
        new URL(API_URL).origin,
      ).toString(),
    };
  },
  /** Records one view when the client opens the guide screen. */
  recordGuideView: (id: string) =>
    apiClient.post<{ machineId: string; viewedAt: string }>(
      `/machines/${id}/guide-views`,
    ),
};
