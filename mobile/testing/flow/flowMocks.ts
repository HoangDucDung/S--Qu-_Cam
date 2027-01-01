/**
 * Mock module NATIVE cho test luồng — import file này ĐẦU TIÊN trong mỗi file test luồng.
 *
 * Chỉ mock những gì không chạy được trong Node (SDK native, quyền, bộ nhớ thiết bị).
 * Mọi thứ còn lại (màn hình, router, hook, store, apiClient) chạy thật.
 * Điều khiển mock trong test qua `jest.requireMock(...)` hoặc các helper ở `flowHelpers.ts`.
 */

// Test luồng dựng cả app (router + nhiều màn) — lần nạp module đầu mất vài giây
jest.setTimeout(30000);

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context');
  const insets = { top: 47, bottom: 34, left: 0, right: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };
  const React = require('react');
  return {
    ...actual,
    SafeAreaProvider: ({ children }: { children: unknown }) =>
      React.createElement(actual.SafeAreaProvider, { initialMetrics: { insets, frame } }, children),
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
  };
});

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn().mockResolvedValue(true),
    signIn: jest.fn(),
    signOut: jest.fn().mockResolvedValue(null),
  },
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  launchImageLibraryAsync: jest.fn().mockResolvedValue({ canceled: true, assets: null }),
  launchCameraAsync: jest.fn().mockResolvedValue({ canceled: true, assets: null }),
  MediaTypeOptions: { Images: 'Images' },
  UIImagePickerPreferredAssetRepresentationMode: { Compatible: 'compatible' },
}));

jest.mock('expo-crypto', () => {
  let seq = 0;
  return {
    randomUUID: jest.fn(() => {
      seq += 1;
      return `session-${seq}`;
    }),
    // Đăng nhập Apple băm nonce — giả "sha256:<chuỗi>" là đủ (máy chủ giả không kiểm)
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: jest.fn(async (_algorithm: string, data: string) => `sha256:${data}`),
  };
});

// Xử lý ảnh, tệp, trang web, đăng nhập Apple: dùng mock thủ công ở __mocks__/
jest.mock('expo-image-manipulator');
jest.mock('expo-file-system');
jest.mock('react-native-webview');
jest.mock('expo-apple-authentication');

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native');
  return { LinearGradient: View };
});

export {};
