/**
 * Environment configuration of the services layer.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Builds the development API URL from the machine that serves the bundle.
 *
 * @remarks
 * In Expo Go the phone loads the bundle from Metro on the developer's Mac, so the Metro host is the
 * LAN address where the API also listens. Simulators fall back to their own host aliases.
 */
function devApiUrl(): string {
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:8080/api/v1`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:8080/api/v1' : 'http://localhost:8080/api/v1';
}

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

if (!__DEV__ && !configuredApiUrl) {
  throw new Error('EXPO_PUBLIC_API_URL is required for release builds.');
}

/**
 * Base URL of the backend, without a trailing slash.
 */
export const API_URL = configuredApiUrl || devApiUrl();

/**
 * URL prefixes accepted for app deep links.
 *
 * @remarks
 * The backend password-reset URL targets the production HTTPS route. The custom scheme opens a
 * native build; navigation adds the `exp://` URL that Expo Go uses.
 */
export const APP_LINK_PREFIXES = ['formai://', 'https://formai.app'];
