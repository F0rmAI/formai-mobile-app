/**
 * Reviewed machine guide and optional workout prescription.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { View } from 'react-native';
import { Badge, Button, Callout, Card, Text } from '@/components/ui';
import { GuideVideo } from '@/components/ui/GuideVideo';
import type { MachineGuide } from '@/types/machine';
import type { ExercisePrescription } from '@/types/training';
import { formatTargetLoad } from '@/utils/training-formatters';

/** Published guide content properties. */
export interface MachineGuideContentProps {
  /** Server-reviewed guide. */ guide: MachineGuide;
  /** All matching prescriptions in today's session. */ prescriptions: ExercisePrescription[];
  /** Whether any day of the active routine includes this machine. */ inRoutine: boolean;
  /** Whether routine membership has been resolved successfully. */ routineKnown: boolean;
  /** Whether the guide screen is visible. */ active: boolean;
  /** Opens the Today tab for set logging. */ onRegister: () => void;
}

/** Renders the video, session card, supervised steps and common mistakes. */
export function MachineGuideContent({
  guide,
  prescriptions,
  inRoutine,
  routineKnown,
  active,
  onRegister,
}: MachineGuideContentProps) {
  return (
    <View className="gap-xl">
      <GuideVideo
        key={guide.machineId}
        uri={guide.animationUrl}
        seconds={guide.animationSeconds}
        active={active}
      />
      <View className="gap-xs">
        <Text variant="headline">{guide.machineName}</Text>
        <Text variant="body-l" tone="secondary">
          {guide.muscleGroup}
        </Text>
        {inRoutine && <Badge label="En tu rutina" tone="tertiary" />}
      </View>
      {prescriptions.length > 0 ? (
        <Card className="gap-xl">
          <Text variant="overline" tone="primary">
            EN TU SESIÓN DE HOY
          </Text>
          {prescriptions.map(exercise => (
            <View key={exercise.exerciseId} className="gap-md">
              <Text variant="body-l-strong">{exercise.exerciseName}</Text>
              <View className="flex-row flex-wrap gap-md">
                <Badge label={`${exercise.sets} series`} tone="neutral" />
                <Badge label={`${exercise.reps} reps`} tone="neutral" />
                <Badge
                  label={formatTargetLoad(exercise.targetLoadKg)}
                  tone="neutral"
                />
                <Badge
                  label={`${exercise.restSeconds} s descanso`}
                  tone="neutral"
                />
              </View>
            </View>
          ))}
          <Button
            label="Registrar ejecución"
            icon="edit_note"
            variant="accent"
            fullWidth
            onPress={onRegister}
          />
        </Card>
      ) : routineKnown ? (
        <Callout
          title="No está en tu rutina de hoy"
          description="Puedes revisar cómo usarla. Consulta con tu entrenador antes de incluirla en tu entrenamiento."
          icon="info"
        />
      ) : null}
      <Text variant="title" accessibilityRole="header">
        Pasos clave
      </Text>
      {guide.keySteps.map((step, index) => (
        <View key={index} className="gap-md">
          <View className="flex-row items-start gap-md rounded-lg bg-surface-container-low p-md">
            <Badge label={String(index + 1)} />
            <Text variant="body-l" className="flex-1">
              {step.text}
            </Text>
          </View>
          {step.requiresSupervision && (
            <Callout
              title={`El paso ${index + 1} requiere supervisión`}
              description="Con tu entrenador"
              tone="warning"
            />
          )}
        </View>
      ))}
      <Text variant="title" accessibilityRole="header">
        Errores comunes
      </Text>
      {guide.commonMistakes.map((mistake, index) => (
        <Text key={index} variant="body-l" tone="secondary">
          • {mistake}
        </Text>
      ))}
    </View>
  );
}
