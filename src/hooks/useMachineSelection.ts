/**
 * Search and selection of published machines, including recognition correction.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { machinesService } from '@/services/machines.service';
import type { RecognizableMachine } from '@/types/machine';

/** Loads the catalog and saves either a manual selection or a correction, never both. */
export function useMachineSelection(attemptId?: string) {
  const [machines, setMachines] = useState<RecognizableMachine[]>([]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const busy = useRef(false);
  const retry = useCallback(async () => {
    setIsLoading(true);
    setError(undefined);
    try {
      setMachines(await machinesService.list());
    } catch {
      setError(
        'No pudimos cargar las máquinas. Revisa tu conexión e inténtalo otra vez.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);
  useEffect(() => {
    retry();
  }, [retry]);
  const select = async (machineId: string) => {
    if (busy.current) return false;
    busy.current = true;
    setIsSubmitting(true);
    setError(undefined);
    try {
      if (attemptId) await machinesService.correct(attemptId, machineId);
      else await machinesService.select(machineId);
      return true;
    } catch {
      setError(
        'No pudimos guardar tu elección. La máquina puede haber sido retirada; actualiza la lista.',
      );
      return false;
    } finally {
      busy.current = false;
      setIsSubmitting(false);
    }
  };
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es-PE');
  const filtered = machines.filter(machine =>
    normalize(`${machine.name} ${machine.muscleGroup}`).includes(
      normalize(query.trim()),
    ),
  );
  return {
    machines: filtered,
    total: machines.length,
    query,
    setQuery,
    isLoading,
    isSubmitting,
    error,
    retry,
    select,
  };
}
