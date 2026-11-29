/**
 * Searchable manual selection and machine correction.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScrollView } from 'react-native';
import { ScreenContainer, TopBar } from '@/components/layout';
import { MachineOption } from '@/components/recognition';
import { Button, EmptyState, Text, TextField, Toast } from '@/components/ui';
import { useActiveRoutine } from '@/hooks/useActiveRoutine';
import { useMachineSelection } from '@/hooks/useMachineSelection';
import type { RootStackParamList } from '@/types/navigation';

/** Records a manual choice or correction before opening the published guide. */
export function MachineSelectionScreen({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, 'MachineSelection'>) {
  const attemptId = route.params?.attemptId;
  const {
    machines,
    total,
    query,
    setQuery,
    isLoading,
    isSubmitting,
    error,
    retry,
    select,
  } = useMachineSelection(attemptId);
  const { routine } = useActiveRoutine();
  const linked = new Set(
    routine?.sessions.flatMap(day =>
      day.exercises.map(exercise => exercise.machineId),
    ),
  );
  return (
    <ScreenContainer bottomInset>
      <TopBar
        title={attemptId ? '¿Qué máquina es?' : 'Elegir máquina'}
        onBack={navigation.goBack}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-xl p-xl"
      >
        {attemptId && (
          <Text variant="body-l" tone="secondary">
            Tu respuesta nos ayuda a reconocer mejor las máquinas. Si no
            autorizaste el uso de tus fotos, solo guardamos el nombre de la
            máquina.
          </Text>
        )}
        <TextField
          label="Buscar en el catálogo"
          placeholder="Nombre o grupo muscular"
          leadingIcon="search"
          value={query}
          onChangeText={setQuery}
          editable={!isSubmitting}
          helper={`${machines.length} de ${total} máquinas coinciden con tu búsqueda.`}
        />
        {error && (
          <>
            <Toast message={error} tone="error" />
            <Button
              label="Actualizar lista"
              variant="secondary"
              fullWidth
              onPress={retry}
              disabled={isSubmitting}
            />
          </>
        )}
        {isLoading ? (
          <EmptyState title="Cargando máquinas" icon="hourglass_top" />
        ) : machines.length === 0 ? (
          <EmptyState
            title={
              query
                ? 'No encontramos coincidencias'
                : 'No hay máquinas disponibles'
            }
            description="Prueba con otro nombre o actualiza el catálogo."
          />
        ) : (
          machines.map(machine => (
            <MachineOption
              key={machine.machineId}
              name={machine.name}
              description={machine.muscleGroup}
              inRoutine={linked.has(machine.machineId)}
              disabled={isSubmitting}
              onPress={async () => {
                if (await select(machine.machineId))
                  navigation.replace('MachineGuide', {
                    machineId: machine.machineId,
                    corrected: !!attemptId,
                  });
              }}
            />
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
