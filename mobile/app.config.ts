import type { ExpoConfig } from 'expo/config';

/**
 * Cấu hình Expo (thay cho app.json).
 *
 * `android/` được git theo dõi và sửa tay (KHÔNG chạy `expo prebuild`) → đổi cấu hình native ở đây thì sửa cả `android/`.
 * iOS do EAS prebuild lúc build.
 */

/** Dự án EAS: chạy `eas init` rồi dán id vào đây (hoặc đặt biến EAS_PROJECT_ID). Chưa có → chưa build được trên EAS */
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID;

/**
 * iOS client ID của Google Sign-In, dạng `<số>-<mã>.apps.googleusercontent.com` (Google Cloud Console).
 * Chưa có → không thêm plugin Google cho iOS; đăng nhập Google trên iOS chưa dùng được.
 */
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const GOOGLE_IOS_URL_SCHEME = GOOGLE_IOS_CLIENT_ID
  ? `com.googleusercontent.apps.${GOOGLE_IOS_CLIENT_ID.replace('.apps.googleusercontent.com', '')}`
  : null;

/**
 * Bản build để phát triển (chạy máy / profile `development*` của EAS) — mới cần gọi Metro + API trên máy tính qua LAN.
 * EAS đặt `EAS_BUILD_PROFILE` khi đọc config; `production` / `preview` (gọi API HTTPS thật) → bỏ quyền mạng cục bộ để
 * App Store không hỏi lý do và người dùng không gặp hộp thoại "Mạng cục bộ".
 */
const EAS_BUILD_PROFILE = process.env.EAS_BUILD_PROFILE;
const IS_DEV_BUILD = !EAS_BUILD_PROFILE || EAS_BUILD_PROFILE.startsWith('development');

/** Câu xin quyền (App Store soi kỹ: phải nêu đúng mục đích thật trong app) */
const PHOTOS_PERMISSION = 'Sổ Quỹ cần quyền truy cập thư viện ảnh để bạn chọn ảnh đại diện.';

const config: ExpoConfig = {
  name: 'Sổ Quỹ',
  slug: 'soquy',
  version: '1.0.0',
  // Icon TẠM (lấy từ dự án gốc) — thay bằng icon riêng trước khi phát hành. iOS lấy icon này lúc EAS prebuild; Android dùng sẵn res/mipmap-*
  icon: './assets/images/icon.png',
  orientation: 'portrait',
  // B+ chỉ có nền kem → khoá giao diện Sáng (lịch / bảng chọn hệ thống cũng sáng)
  userInterfaceStyle: 'light',
  // Nền gốc của cửa sổ app — lộ ra khi chuyển màn; để trùng nền màn thay vì trắng
  // (Android: `activityBackground` ở res/values/colors.xml)
  backgroundColor: '#FFFFFF',
  scheme: 'soquy',
  ios: {
    // Bản 1.0 chỉ cho iPhone (iPad chạy chế độ tương thích) — bật lại khi có giao diện + ảnh chụp màn iPad 13".
    // Lưu ý: đã phát hành có iPad thì bản sau không gỡ được.
    supportsTablet: false,
    bundleIdentifier: 'vn.com.soquy',
    // Sign in with Apple — thêm entitlement com.apple.developer.applesignin (App ID phải bật capability này)
    usesAppleSignIn: true,
    config: {
      // Chỉ dùng mã hoá chuẩn (HTTPS) → không phải khai báo xuất khẩu mỗi lần nộp bản build
      usesNonExemptEncryption: false,
    },
    infoPlist: {
      // CHỈ bản phát triển (IS_DEV_BUILD): iPhone thật gọi Metro + API trên máy tính qua LAN bằng HTTP
      // (VD http://192.168.1.10:5362). NSAllowsLocalNetworking chỉ nới cho IP / tên miền .local — tên miền Internet vẫn
      // bắt buộc HTTPS; iOS 14+ hỏi quyền "Mạng cục bộ" trước khi kết nối máy khác trong LAN.
      ...(IS_DEV_BUILD
        ? {
            NSAppTransportSecurity: {
              NSAllowsLocalNetworking: true,
            },
            NSLocalNetworkUsageDescription:
              'Sổ Quỹ cần truy cập mạng cục bộ để kết nối máy chủ phát triển trên máy tính của bạn.',
          }
        : {}),
    },
  },
  android: {
    package: 'vn.com.soquy',
    // Khớp AndroidManifest.xml. Sao lưu sẽ chép token sang máy khác → hai máy chung một phiên rồi cùng bị thu hồi
    allowBackup: false,
    // Khớp android/app/src/main/res/mipmap-anydpi-v26 (không prebuild Android — chỉ để cấu hình đồng bộ)
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#FDE6D2',
    },
    // Khớp AndroidManifest.xml (tools:node="remove"): chỉ chọn ảnh qua trình chọn hệ thống, không máy ảnh, không ghi âm
    blockedPermissions: [
      'android.permission.READ_MEDIA_AUDIO',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
      'android.permission.RECORD_AUDIO',
      'android.permission.CAMERA',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
  },
  web: {},
  ...(EAS_PROJECT_ID ? { extra: { eas: { projectId: EAS_PROJECT_ID } } } : {}),
  plugins: [
    'expo-router',
    'expo-font',
    'expo-dev-client',
    // Màn khởi động: hình TẠM trên nền kem (iOS sinh lúc EAS prebuild; Android sửa tay ở res/drawable-*/splashscreen_logo.png)
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 128,
        resizeMode: 'contain',
        backgroundColor: '#FDE6D2',
      },
    ],
    ...(GOOGLE_IOS_URL_SCHEME
      ? ([['@react-native-google-signin/google-signin', { iosUrlScheme: GOOGLE_IOS_URL_SCHEME }]] as [string, object][])
      : []),
    [
      'expo-image-picker',
      {
        photosPermission: PHOTOS_PERMISSION,
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    // Đăng nhập Apple trên iOS (Android đăng nhập Apple qua trình duyệt — lib/auth/appleWebSignIn.ts)
    'expo-apple-authentication',
  ],
};

export default config;
