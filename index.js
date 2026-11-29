/**
 * Entry point: registers the root component with Expo.
 *
 * @format
 */

import { registerRootComponent } from 'expo';
import App from './src/App';

// Uniwind replaces `react-native` with a proxy that predates the `AssetRegistry` export added in
// React Native 0.88. expo-asset (used by expo-font) reads it at call time, so expose it here.
const ReactNative = require('react-native');
if (!ReactNative.AssetRegistry) {
  Object.defineProperty(ReactNative, 'AssetRegistry', {
    configurable: true,
    get: () => require('react-native/asset-registry'),
  });
}

registerRootComponent(App);
