/**
 * Tests for calendar dates shown in training screens.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import {
  formatRoutineStartDate,
  formatTrainingDate,
  formatTargetLoad,
} from '@/utils/training-formatters';

test('formats a workout date without shifting the calendar day', () => {
  expect(formatTrainingDate('2026-10-02')).toBe('viernes, 2 de octubre');
});

test.each([
  [null, 'Carga libre'],
  [0, '0 kg'],
  [40, '40 kg'],
  [40.5, '40,5 kg'],
  [12.25, '12,25 kg'],
  [1250.5, '1250,5 kg'],
])('formats assigned load %s as %s', (load, expected) => {
  expect(formatTargetLoad(load as number | null)).toBe(expected);
});

test('includes the year for a routine start date', () => {
  expect(formatRoutineStartDate('2026-10-02')).toBe('2 de octubre de 2026');
});
