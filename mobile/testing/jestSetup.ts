/**
 * Thiết lập chung cho mọi file test (jest `setupFilesAfterEnv`).
 *
 * `toBeNull` gọn: React 19 / RN 0.88 — phần tử test (ReactTestInstance) giữ tham chiếu tới cả cây fiber,
 * nên khi `expect(el).toBeNull()` thất bại, Jest dùng pretty-format in TOÀN BỘ đối tượng → mất vài giây
 * mỗi lần. Trong `waitFor(() => expect(...).toBeNull())` việc này lặp mỗi 50 ms → test kéo dài ~30 s.
 * Bản ghi đè chỉ in loại phần tử + chữ bên trong; giá trị khác vẫn in như cũ.
 */
// Nút Google coi như đã cấu hình (đọc lúc nạp module — đặt trước mọi import của test)
process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID = 'web-test.apps.googleusercontent.com';
process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-test.apps.googleusercontent.com';
// Apple trên Android (qua trình duyệt)
process.env.EXPO_PUBLIC_APPLE_SERVICES_ID = 'example.soquy.signin';
process.env.EXPO_PUBLIC_APPLE_REDIRECT_URL = 'https://api.soquy.example/api/Auth/login/apple/callback';

/** Phần cần dùng của ReactTestInstance (không phụ thuộc gói kiểu của react-test-renderer) */
interface TestInstanceLike {
  type: unknown;
  props: Record<string, unknown>;
  parent: unknown;
  children: (TestInstanceLike | string)[];
}

function isTestInstance(value: unknown): value is TestInstanceLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    'props' in value &&
    'parent' in value &&
    'children' in value
  );
}

function textOf(node: TestInstanceLike | string, depth = 0): string {
  if (typeof node === 'string') return node;
  if (depth > 6) return '';
  return node.children.map((child) => textOf(child, depth + 1)).join('');
}

function describeValue(value: unknown, printReceived: (v: unknown) => string): string {
  if (!isTestInstance(value)) return printReceived(value);
  const component = value.type as { displayName?: string; name?: string } | string | null;
  const type =
    typeof component === 'string' ? component : component?.displayName ?? component?.name ?? 'Component';
  const label = value.props.accessibilityLabel ?? value.props.testID;
  const text = textOf(value).slice(0, 80);
  return `<${type}${label ? ` "${String(label)}"` : ''}>${text ? ` ${JSON.stringify(text)}` : ''}`;
}

expect.extend({
  toBeNull(received: unknown) {
    const pass = received === null;
    return {
      pass,
      message: () =>
        pass
          ? `${this.utils.matcherHint('.not.toBeNull', 'received', '')}\n\nReceived: null`
          : `${this.utils.matcherHint('.toBeNull', 'received', '')}\n\nReceived: ${describeValue(received, this.utils.printReceived)}`,
    };
  },
});

/**
 * Giao diện Sáng / Tối: store giao diện lưu bằng AsyncStorage → mock chung cho mọi test
 * (test tự mock lại vẫn được). Mặc định chạy giao diện TỐI để test cũ so màu `Colors.*` (= bảng Tối) giữ nguyên;
 * test giao diện Sáng tự đặt `useThemeStore.setState({ preference: 'light' })`.
 * Ngôn ngữ mặc định Tiếng Việt (test so chuỗi tiếng Việt); test tiếng Anh tự đặt `useLanguageStore.setState({ language: 'en' })`.
 */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-localization');

beforeEach(() => {
  // require trong hook: tránh nạp store trước khi jest.mock ở từng file test có hiệu lực
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { useThemeStore } = require('@/store/themeStore');
  useThemeStore.setState({ preference: 'light' });
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { useLanguageStore } = require('@/store/languageStore');
  useLanguageStore.setState({ language: 'vi', preference: 'system', isHydrated: true });
  // Hộp xác nhận phá huỷ (popup chung) không sót sang test sau
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { useConfirmDialogStore } = require('@/store/business/confirmDialogStore');
  useConfirmDialogStore.setState({ request: null });
});
