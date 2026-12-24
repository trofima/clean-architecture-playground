module.exports = {
  preset: 'jest-expo',
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.test.*', '!src/testing/**'],
  watchman: false,
  moduleNameMapper: {'^@/(.*)$': '<rootDir>/src/$1'},
  // Match the innermost node_modules so nested Expo and React Native packages are transformed too.
  transformIgnorePatterns: [
    '/node_modules/(?!.*/node_modules/|react-native|@react-native|expo|@expo|@react-navigation|react-navigation)',
  ],
}
