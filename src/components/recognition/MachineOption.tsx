/**
 * Published machine or ranked candidate row.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { Pressable, View } from 'react-native';
import { Badge, Icon, Text } from '@/components/ui';

/** Machine selection row properties. */
export interface MachineOptionProps {
  /** Published machine name. */ name: string;
  /** Muscle group or candidate explanation. */ description: string;
  /** Linked to any session in the active routine. @defaultValue `false` */ inRoutine?: boolean;
  /** Model confidence from zero to one. */ confidence?: number;
  /** Prevents repeated submissions. @defaultValue `false` */ disabled?: boolean;
  /** Selects this machine. */ onPress: () => void;
}

/** Displays an accessible catalog choice using only published data. */
export function MachineOption({
  name,
  description,
  inRoutine = false,
  confidence,
  disabled = false,
  onPress,
}: MachineOptionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="flex-row items-center gap-xl rounded-lg bg-surface-card p-xl shadow-card disabled:opacity-50"
    >
      <View className="rounded-md bg-primary-container p-md">
        <Icon name="fitness_center" className="text-primary" />
      </View>
      <View className="flex-1 gap-xs">
        <Text variant="body-l-strong">{name}</Text>
        <Text variant="body-m" tone="secondary">
          {description}
        </Text>
      </View>
      {confidence !== undefined && (
        <Badge label={`${Math.round(confidence * 100)} %`} tone="neutral" />
      )}
      {inRoutine && <Badge label="En tu rutina" />}
      <Icon name="chevron_right" className="text-content-subtle" />
    </Pressable>
  );
}
