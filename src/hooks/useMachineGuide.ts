/**
 * Reviewed guide loading and per-screen view recording.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/services/api-client';
import { machinesService } from '@/services/machines.service';
import type { MachineGuide } from '@/types/machine';

/** Loads a guide; retrying content never sends a second view for the same opening. */
export function useMachineGuide(machineId: string) {
  const [guide, setGuide] = useState<MachineGuide>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [viewError, setViewError] = useState<string>();
  const requestVersion = useRef(0);
  const recorded = useRef(new Set<string>());
  const retryView = useCallback(async () => {
    setViewError(undefined);
    try {
      await machinesService.recordGuideView(machineId);
    } catch {
      setViewError('No pudimos registrar la vista de la guía.');
    }
  }, [machineId]);
  const retry = useCallback(async () => {
    const version = ++requestVersion.current;
    setIsLoading(true);
    setError(undefined);
    setGuide(undefined);
    try {
      const loaded = await machinesService.getGuide(machineId);
      if (version === requestVersion.current) setGuide(loaded);
    } catch (cause) {
      if (version !== requestVersion.current) return;
      setError(
        cause instanceof ApiError && cause.status === 404
          ? 'Esta guía ya no está disponible. Elige otra máquina del catálogo.'
          : 'No pudimos cargar la guía. Revisa tu conexión e inténtalo de nuevo.',
      );
    } finally {
      if (version === requestVersion.current) setIsLoading(false);
    }
  }, [machineId]);
  useEffect(() => {
    retry();
    if (!recorded.current.has(machineId)) {
      recorded.current.add(machineId);
      retryView();
    }
    return () => {
      requestVersion.current += 1;
    };
  }, [machineId, retry, retryView]);
  return { guide, isLoading, error, viewError, retry, retryView };
}
