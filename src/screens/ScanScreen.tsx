/**
 * Machine capture and recognition outcomes.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { View } from 'react-native';
import { TabScreenLayout } from '@/components/layout';
import { MachineOption } from '@/components/recognition';
import { Badge, Button, Card, EmptyState, Text, Toast } from '@/components/ui';
import { MachinePhotoFrame } from '@/components/ui/MachinePhotoFrame';
import { useClientProfile } from '@/hooks/useClientProfile';
import { useMachineRecognition } from '@/hooks/useMachineRecognition';
import type { MainTabParamList, RootStackParamList } from '@/types/navigation';

/** Presents capture, denied permission, recognized, uncertain and failed states. */
export function ScanScreen({
  navigation,
}: BottomTabScreenProps<MainTabParamList, 'Scan'>) {
  const { headerUser } = useClientProfile();
  const {
    photo,
    attempt,
    permissionDenied,
    isLoading,
    error,
    capture,
    confirm,
    selectCandidate,
    reset,
  } = useMachineRecognition();
  const root =
    navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
  const choose = (correction = false) => {
    root?.navigate(
      'MachineSelection',
      correction && attempt ? { attemptId: attempt.id } : undefined,
    );
    reset();
  };
  const uncertain = attempt?.result === 'UNCERTAIN';
  const recognized = attempt?.result === 'RECOGNIZED' && !!attempt.machineId;
  const failed = attempt?.result === 'FAILED';
  const takeAnother = () => {
    reset();
    capture('camera');
  };
  return (
    <TabScreenLayout
      headerSubtitle="Escanear máquina"
      user={headerUser}
      title={
        permissionDenied || failed || recognized
          ? ''
          : uncertain
          ? 'No estamos seguros'
          : '¿Qué máquina es?'
      }
      subtitle={
        uncertain
          ? 'La foto se parece a varias máquinas. Elige la correcta para ver su guía.'
          : !attempt && !permissionDenied
          ? 'Toma una foto de la máquina completa para ver cómo usarla.'
          : undefined
      }
    >
      {error && <Toast message={error} tone="error" />}
      {permissionDenied ? (
        <EmptyState
          className="pt-page-bottom"
          icon="no_photography"
          title="Necesitamos tu cámara"
          description="Solo usamos la cámara para identificar la máquina. Si prefieres no dar permiso, puedes elegirla de una lista."
          action={{
            label: 'Permitir cámara',
            icon: 'photo_camera',
            onPress: () => capture('camera'),
          }}
        />
      ) : failed ? (
        <EmptyState
          className="pt-page-bottom"
          icon="image_not_supported"
          title="No pudimos reconocer la máquina"
          description="La foto está oscura o borrosa, o la máquina no aparece completa. Intenta con más luz y a un par de pasos de distancia."
          action={{
            label: 'Tomar otra foto',
            icon: 'photo_camera',
            onPress: takeAnother,
          }}
        />
      ) : uncertain ? (
        <View className="gap-xl">
          {attempt.candidates.slice(0, 3).map((candidate, index) => (
            <MachineOption
              key={candidate.machineId}
              name={candidate.machineName}
              description={
                index === 0
                  ? 'Coincidencia más probable'
                  : 'Coincidencia posible'
              }
              confidence={candidate.confidence}
              disabled={isLoading}
              onPress={async () => {
                const feedback = await selectCandidate(candidate.machineId);
                if (feedback) {
                  root?.navigate('MachineGuide', feedback);
                  reset();
                }
              }}
            />
          ))}
        </View>
      ) : (
        <>
          <MachinePhotoFrame uri={photo?.uri} compact={recognized} />
          {recognized ? (
            <>
              <Card className="gap-md">
                <Text variant="body-m">Máquina reconocida</Text>
                <Text variant="title">{attempt.machineName}</Text>
                {attempt.confidence != null && (
                  <Badge
                    label={`${Math.round(
                      attempt.confidence * 100,
                    )} % de confianza`}
                    tone="tertiary"
                  />
                )}
              </Card>
              <Text variant="body-l-strong">¿Es la máquina correcta?</Text>
              <View className="flex-row gap-md">
                <Button
                  label="No, es otra"
                  variant="secondary"
                  disabled={isLoading}
                  className="flex-1"
                  onPress={() => choose(true)}
                />
                <Button
                  label="Sí, ver guía"
                  loading={isLoading}
                  className="flex-1"
                  onPress={async () => {
                    const feedback = await confirm();
                    if (feedback) {
                      root?.navigate('MachineGuide', feedback);
                      reset();
                    }
                  }}
                />
              </View>
            </>
          ) : (
            <Button
              label={isLoading ? 'Reconociendo máquina…' : 'Tomar foto'}
              icon="photo_camera"
              loading={isLoading}
              fullWidth
              onPress={() => capture('camera')}
            />
          )}
        </>
      )}
      {!recognized && (
        <Button
          label={uncertain ? 'Ver todas las máquinas' : 'Elegir de la lista'}
          icon="list"
          variant="ghost"
          disabled={isLoading}
          fullWidth
          onPress={() => choose(!!attempt && !failed)}
        />
      )}
      {(recognized || uncertain) && (
        <Button
          label="Tomar otra foto"
          icon="photo_camera"
          variant="secondary"
          fullWidth
          disabled={isLoading}
          onPress={takeAnother}
        />
      )}
      <Button
        label="Elegir de la galería"
        icon="photo_library"
        variant="ghost"
        fullWidth
        disabled={isLoading}
        onPress={() => capture('gallery')}
      />
    </TabScreenLayout>
  );
}
