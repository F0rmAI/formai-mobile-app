/**
 * Published machine guide and today's linked prescriptions.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { InsetToast, ScreenContainer, TopBar } from '@/components/layout';
import { MachineGuideContent } from '@/components/recognition';
import { Button, EmptyState, Toast } from '@/components/ui';
import { useActiveRoutine } from '@/hooks/useActiveRoutine';
import { useMachineGuide } from '@/hooks/useMachineGuide';
import type { RootStackParamList } from '@/types/navigation';

/** Loads the guide, records its opening and returns to Today for set logging. */
export function MachineGuideScreen({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, 'MachineGuide'>) {
  const { machineId, corrected } = route.params;
  const { guide, isLoading, error, viewError, retry, retryView } =
    useMachineGuide(machineId);
  const {
    routine,
    isLoading: routineLoading,
    error: routineError,
    retry: retryRoutine,
  } = useActiveRoutine();
  const active = useIsFocused();
  const [showCorrection, setShowCorrection] = useState(!!corrected);
  useEffect(() => {
    setShowCorrection(!!corrected);
    if (!corrected) return;
    const timer = setTimeout(() => setShowCorrection(false), 4000);
    return () => clearTimeout(timer);
  }, [corrected]);
  const prescriptions =
    routine?.sessions
      .find(day => day.order === routine.todaySessionOrder)
      ?.exercises.filter(exercise => exercise.machineId === machineId) ?? [];
  return (
    <ScreenContainer bottomInset>
      <TopBar title="Guía de uso" onBack={navigation.goBack} />
      <ScrollView contentContainerClassName="gap-xl p-xl">
        {viewError && (
          <View className="gap-md">
            <Toast message={viewError} tone="error" />
            <Button
              label="Reintentar registro de vista"
              variant="ghost"
              onPress={retryView}
            />
          </View>
        )}
        {isLoading ? (
          <EmptyState title="Cargando guía" icon="hourglass_top" />
        ) : error || !guide ? (
          <EmptyState
            title={error ?? 'Guía no disponible'}
            icon="cloud_off"
            action={{ label: 'Reintentar', onPress: retry }}
          />
        ) : (
          <>
            {routineError && (
              <View className="gap-md">
                <Toast
                  message="No pudimos comprobar si está en tu rutina de hoy."
                  tone="error"
                />
                <Button
                  label="Actualizar rutina"
                  variant="ghost"
                  onPress={retryRoutine}
                />
              </View>
            )}
            <MachineGuideContent
              guide={guide}
              prescriptions={prescriptions}
              inRoutine={
                routine?.sessions.some(day =>
                  day.exercises.some(
                    exercise => exercise.machineId === machineId,
                  ),
                ) ?? false
              }
              routineKnown={!routineLoading && !routineError}
              active={active}
              onRegister={() =>
                navigation.navigate('Main', { screen: 'Today' })
              }
            />
          </>
        )}
      </ScrollView>
      {corrected && showCorrection && (
        <InsetToast message="Gracias, registramos la máquina correcta" />
      )}
    </ScreenContainer>
  );
}
