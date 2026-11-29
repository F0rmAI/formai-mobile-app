module.exports = {
  preset: 'jest-expo/ios',
  setupFiles: ['<rootDir>/jest/setup.js'],
  // Expo, React Native and React Navigation ship untranspiled code: Babel must transform them.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@react-navigation/.*|uniwind)',
  ],
  moduleNameMapper: {
    // Metro compiles global.css through the styling binding; in Jest an empty module is enough.
    '\\.css$': '<rootDir>/jest/style-mock.js',
  },
};
