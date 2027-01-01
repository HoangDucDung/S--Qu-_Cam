// Stub cho `react-native-reanimated`: dự án không cài thư viện này nhưng
// `expo-router/testing-library` (renderRouter) gọi jest.mock('react-native-reanimated').
// Map qua moduleNameMapper (package.json) để Jest resolve được.
module.exports = { default: {} };
