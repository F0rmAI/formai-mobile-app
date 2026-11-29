/**
 * Camera/gallery capture and recognition feedback.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useRef, useState } from 'react';
import { Linking } from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { ApiError } from '@/services/api-client';
import { machinesService } from '@/services/machines.service';
import type { MachinePhoto, RecognitionAttempt } from '@/types/machine';

/** Longest side, in pixels, of the photo sent for recognition. */
const MAX_SIDE = 1600;

/**
 * Re-encodes a picked photo as JPEG, at most {@link MAX_SIDE} pixels wide or tall.
 *
 * @remarks
 * iPhones save photos as HEIC and screenshots as PNG, while the API accepts only JPEG; re-encoding
 * also keeps uploads small.
 */
async function toJpeg(asset: ImagePicker.ImagePickerAsset): Promise<string> {
  const context = ImageManipulator.manipulate(asset.uri);
  const longest = Math.max(asset.width ?? 0, asset.height ?? 0);
  if (longest > MAX_SIDE) {
    context.resize(
      (asset.width ?? 0) >= (asset.height ?? 0) ? { width: MAX_SIDE } : { height: MAX_SIDE },
    );
  }
  const image = await context.renderAsync();
  const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
  return result.uri;
}

/** Owns photo capture, permission fallbacks, upload errors and recognized-machine confirmation. */
export function useMachineRecognition() {
  const [photo, setPhoto] = useState<MachinePhoto>();
  const [attempt, setAttempt] = useState<RecognitionAttempt>();
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>();
  const busy = useRef(false);

  const capture = async (source: 'camera' | 'gallery') => {
    if (busy.current) return;
    busy.current = true;
    setIsLoading(true);
    setError(undefined);
    try {
      if (source === 'camera' && permissionDenied) {
        await Linking.openSettings();
        setPermissionDenied(false);
        return;
      }
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setPermissionDenied(true);
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.9,
        allowsMultipleSelection: false,
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ ...options, cameraType: ImagePicker.CameraType.back })
          : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset?.uri) {
        setError(
          'No pudimos abrir la foto. Prueba con la galería o elige de la lista.',
        );
        return;
      }
      let uri: string;
      try {
        uri = await toJpeg(asset);
      } catch {
        setError('No pudimos preparar la foto. Prueba con otra o elige de la lista.');
        return;
      }
      const selected: MachinePhoto = { uri, name: 'machine.jpg', type: 'image/jpeg' };
      setPermissionDenied(false);
      setPhoto(selected);
      setAttempt(undefined);
      setAttempt(await machinesService.recognize(selected));
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 503
          ? 'El reconocimiento no está disponible por ahora. Puedes elegir de la lista.'
          : 'No pudimos reconocer la foto. Revisa tu conexión y vuelve a intentarlo o elige de la lista.',
      );
    } finally {
      busy.current = false;
      setIsLoading(false);
    }
  };
  const feedback = async (machineId?: string) => {
    const selected = machineId ?? attempt?.machineId;
    if (busy.current || !attempt || !selected) return;
    const corrected =
      machineId !== undefined &&
      (attempt.result !== 'UNCERTAIN' ||
        machineId !== attempt.candidates[0]?.machineId);
    busy.current = true;
    setIsLoading(true);
    setError(undefined);
    try {
      if (corrected) await machinesService.correct(attempt.id, selected);
      else await machinesService.confirm(attempt.id);
      return { machineId: selected, corrected };
    } catch {
      setError('No pudimos guardar tu respuesta. Vuelve a intentarlo.');
    } finally {
      busy.current = false;
      setIsLoading(false);
    }
  };
  const reset = () => {
    if (busy.current) return;
    setAttempt(undefined);
    setPhoto(undefined);
    setError(undefined);
  };
  return {
    photo,
    attempt,
    permissionDenied,
    isLoading,
    error,
    capture,
    confirm: () => feedback(),
    selectCandidate: (id: string) => feedback(id),
    reset,
  };
}
