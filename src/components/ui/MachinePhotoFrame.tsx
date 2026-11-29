/**
 * Photo framing surface for machine recognition.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { Image, View } from 'react-native';
import { Icon } from './Icon';
import { Text } from './Text';

/** Photo framing properties. */
export interface MachinePhotoFrameProps {
  /** Selected temporary photo URI; otherwise displays a framing placeholder. */ uri?: string;
  /** Uses the shorter result-photo layout. @defaultValue `false` */ compact?: boolean;
}

/** Displays the selected photo with a framing hint, without pretending to be a live camera preview. */
export function MachinePhotoFrame({
  uri,
  compact = false,
}: MachinePhotoFrameProps) {
  return (
    <View
      className={`relative w-full items-center justify-center overflow-hidden rounded-lg bg-surface-container ${
        compact ? 'aspect-[6/5]' : 'aspect-[6/7]'
      }`}
    >
      {uri ? (
        <Image
          source={{ uri }}
          accessibilityLabel="Foto de la máquina"
          className="absolute inset-0 h-full w-full"
          resizeMode="cover"
        />
      ) : (
        <Icon name="photo_camera" className="text-primary" />
      )}
      <View className="absolute left-xl top-xl rounded-full bg-surface-container px-md py-xs">
        <Text variant="label-m-bold">Apunta a la máquina completa</Text>
      </View>
      <View
        pointerEvents="none"
        className="absolute inset-[18%] rounded-md border-2 border-content-on-primary"
      />
    </View>
  );
}
