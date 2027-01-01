import Constants, { ExecutionEnvironment } from 'expo-constants';

/**
 * Đang chạy trong app Expo Go (quét QR từ `expo start`) — KHÔNG có module native riêng của dự án (Google Sign-In)
 * → tính năng thiếu tự tắt / báo "chưa hỗ trợ" thay vì làm app crash.
 * Development build và bản phát hành: false.
 */
export const IS_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
