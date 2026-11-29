/**
 * Guide animation player built on expo-video.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Badge } from './Badge';
import { Button } from './Button';
import { Text } from './Text';

/** Native guide player properties. */
export interface GuideVideoProps {
  /** Playable animation URL from the published guide. */ uri: string;
  /** Server duration used by the duration chip. */ seconds: number;
  /** Whether the owning screen is currently visible. */ active: boolean;
}

/** Plays on request with native controls, pausing when navigation hides the screen. */
export function GuideVideo({ uri, seconds, active }: GuideVideoProps) {
  const [started, setStarted] = useState(false);
  const player = useVideoPlayer(uri, instance => {
    instance.loop = true;
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const failed = status === 'error';

  useEffect(() => {
    if (started && active) player.play();
    else player.pause();
  }, [player, started, active]);

  return (
    <View className="aspect-video w-full overflow-hidden rounded-lg bg-surface-inverse">
      {failed ? (
        <View className="flex-1 items-center justify-center gap-md p-xl">
          <Text variant="body-l" tone="on-inverse">
            No pudimos reproducir el video.
          </Text>
          <Button
            label="Reintentar video"
            size="sm"
            className="self-center"
            onPress={() => {
              player.replace(uri);
              setStarted(true);
            }}
          />
        </View>
      ) : (
        <>
          <VideoView
            testID="guide-video"
            player={player}
            style={StyleSheet.absoluteFill}
            nativeControls={started}
            contentFit="contain"
          />
          {!started && (
            <View style={StyleSheet.absoluteFill} className="items-center justify-center">
              <Button
                label="Reproducir guía"
                icon="play_arrow"
                variant="secondary"
                className="self-center"
                onPress={() => setStarted(true)}
              />
            </View>
          )}
          <View pointerEvents="none" className="absolute bottom-md left-md">
            <Badge
              label={`${Math.floor(seconds / 60)}:${String(
                seconds % 60,
              ).padStart(2, '0')}`}
              tone="neutral"
              icon="timer"
            />
          </View>
        </>
      )}
    </View>
  );
}
