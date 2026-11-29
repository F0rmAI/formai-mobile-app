/* eslint-env jest */
// Without native modules SafeAreaProvider does not render its children: use the official mock.
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async key => (store.has(key) ? store.get(key) : null)),
      setItem: jest.fn(async (key, value) => {
        store.set(key, value);
      }),
      removeItem: jest.fn(async key => {
        store.delete(key);
      }),
      clear: jest.fn(async () => {
        store.clear();
      }),
    },
  };
});

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  getExpoPushTokenAsync: jest.fn(async () => ({ type: 'expo', data: 'ExponentPushToken[test]' })),
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  IosAuthorizationStatus: { NOT_DETERMINED: 0, DENIED: 1, AUTHORIZED: 2, PROVISIONAL: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: props =>
      React.createElement(View, { testID: 'datetime-picker', ...props }),
    DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn() },
  };
});

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: null })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: null })),
  CameraType: { back: 'back', front: 'front' },
}));

jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: {
    manipulate: jest.fn(uri => {
      const context = {
        resize: jest.fn(() => context),
        renderAsync: jest.fn(async () => ({
          saveAsync: jest.fn(async () => ({
            uri: uri.replace(/\.[a-z]+$/i, '.jpg'),
            width: 1600,
            height: 1200,
          })),
        })),
      };
      return context;
    }),
  },
  SaveFormat: { JPEG: 'jpeg', PNG: 'png' },
}));

jest.mock('expo-video', () => {
  const React = require('react');
  const { View } = require('react-native');
  const listeners = {};
  const player = {
    status: 'readyToPlay',
    loop: false,
    play: jest.fn(),
    pause: jest.fn(),
    replace: jest.fn(),
    addListener: jest.fn((event, listener) => {
      listeners[event] = listener;
      return { remove: jest.fn() };
    }),
    // Test helper: delivers a player event to the subscribed component.
    emit: (event, payload) => listeners[event]?.(payload),
  };
  return {
    useVideoPlayer: jest.fn((source, setup) => {
      if (setup) setup(player);
      return player;
    }),
    VideoView: props => React.createElement(View, { testID: 'guide-video', ...props }),
  };
});

jest.mock('expo-linking', () => ({
  createURL: jest.fn(path => `exp://127.0.0.1:8081/--${path}`),
}));

jest.mock('expo-file-system', () => ({
  File: class File {
    constructor(uri) {
      this.uri = uri;
      this.name = uri.split('/').pop();
      this.type = uri.endsWith('.jpg') ? 'image/jpeg' : '';
    }
  },
}));
