/**
 * Root component of the app.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import './global.css';

import { NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/context/AuthContext';
import { linking } from '@/navigation/linking';
import { RootNavigator } from '@/navigation/RootNavigator';

/** Fonts referenced by the design tokens, keyed by the family names used in `global.css`. */
const FONTS = {
  'PlusJakartaSans-Regular': require('../assets/fonts/PlusJakartaSans-Regular.ttf'),
  'PlusJakartaSans-SemiBold': require('../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
  'PlusJakartaSans-Bold': require('../assets/fonts/PlusJakartaSans-Bold.ttf'),
  'PlusJakartaSans-ExtraBold': require('../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
  'MaterialSymbolsRounded-Regular': require('../assets/fonts/MaterialSymbolsRounded-Regular.ttf'),
};

/**
 * Mounts the providers and the root screen of the app.
 *
 * @remarks
 * Expo Go has no embedded fonts, so rendering waits until the text and icon fonts are loaded;
 * a failed load still renders with system fonts instead of blocking the app.
 */
export default function App() {
  const [fontsLoaded, fontError] = useFonts(FONTS);
  if (!fontsLoaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <NavigationContainer linking={linking}>
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
