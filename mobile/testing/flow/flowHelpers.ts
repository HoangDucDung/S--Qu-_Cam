/**
 * Helper dùng chung cho test luồng: cài fake backend, tạo phiên đăng nhập, điều khiển
 * Alert / chọn ảnh / Google Sign-In, và đặt lại mọi state toàn cục giữa các test.
 */
import { Alert, Linking, type AlertButton } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { FakeBackend, VALID_APPLE_TOKEN, VALID_GOOGLE_TOKEN } from '@/testing/flow/fakeBackend';
import { registerForceLogoutHandler } from '@/lib/apiClient';
import { useAuthStore } from '@/store/auths/authStore';
import { useNewAccountNoticeStore } from '@/store/auths/newAccountNoticeStore';

export const DEFAULT_EMAIL = 'an.nguyen@soquy.example';

// ---------------------------------------------------------------------------
// Môi trường mỗi test
// ---------------------------------------------------------------------------

export interface FlowEnv {
  backend: FakeBackend;
  alertSpy: jest.SpyInstance;
  openUrlSpy: jest.SpyInstance;
}

/**
 * Gọi trong `beforeEach`: backend mới, AsyncStorage rỗng, store về mặc định,
 * Alert/Linking bị chặn để test tự bấm nút.
 */
export async function setupFlowEnv(): Promise<FlowEnv> {
  const backend = new FakeBackend();
  global.fetch = jest.fn(backend.fetch) as unknown as typeof fetch;

  await AsyncStorage.clear();
  // Handler force-logout là biến cấp module trong apiClient — không để rò rỉ giữa các test
  registerForceLogoutHandler(null as unknown as () => void);
  useAuthStore.setState({ isAuthenticated: false, user: null });
  useNewAccountNoticeStore.getState().dismiss();

  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  // apiClient log rất nhiều — giữ output test gọn
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);

  resetNativeMocks();
  return { backend, alertSpy, openUrlSpy };
}

export function teardownFlowEnv(): void {
  jest.restoreAllMocks();
}

function resetNativeMocks() {
  const picker = jest.requireMock('expo-image-picker');
  picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true });
  picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
  picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });
  picker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: null });

  // Mặc định máy KHÔNG hỗ trợ Apple (test Apple tự bật `appleSignInAvailable()`)
  const apple = jest.requireMock('expo-apple-authentication');
  apple.isAvailableAsync.mockResolvedValue(false);
  apple.signInAsync.mockReset();

  const google = jest.requireMock('@react-native-google-signin/google-signin');
  google.GoogleSignin.hasPlayServices.mockResolvedValue(undefined);
  google.GoogleSignin.signIn.mockReset();
  google.GoogleSignin.signOut.mockResolvedValue(null);
}

// ---------------------------------------------------------------------------
// Phiên đăng nhập
// ---------------------------------------------------------------------------

/** Tạo user + lưu sẵn token vào AsyncStorage — mô phỏng mở app khi đã đăng nhập */
export async function signedInAs(
  backend: FakeBackend,
  user: { email?: string; fullName?: string } = {}
) {
  const email = user.email ?? DEFAULT_EMAIL;
  backend.addUser({ email, fullName: user.fullName ?? 'Nguyễn Văn An', logins: ['google:g-default'] });
  const tokens = backend.issueTokens(email);
  await AsyncStorage.multiSet([
    ['soquy_jwt_token', tokens.accessToken],
    ['soquy_refresh_token', tokens.refreshToken],
  ]);
  return tokens;
}

/** Thêm một người dùng khác (chưa đăng nhập trên máy) */
export function addOtherUser(backend: FakeBackend, user: { email: string; fullName: string }) {
  return backend.addUser(user);
}

export async function storedTokens() {
  return {
    accessToken: await AsyncStorage.getItem('soquy_jwt_token'),
    refreshToken: await AsyncStorage.getItem('soquy_refresh_token'),
  };
}

// ---------------------------------------------------------------------------
// Alert (hộp xác nhận, toast trên iOS — jest-expo chạy Platform.OS = 'ios')
// ---------------------------------------------------------------------------

type AlertCall = [string, string | undefined, AlertButton[] | undefined, unknown?];

export function alertCalls(spy: jest.SpyInstance): AlertCall[] {
  return spy.mock.calls as AlertCall[];
}

/** Có Alert nào với tiêu đề (và nội dung, nếu truyền) này chưa */
export function expectAlert(spy: jest.SpyInstance, title: string, message?: string) {
  const found = alertCalls(spy).some(
    ([t, m]) => t === title && (message === undefined || m === message)
  );
  if (!found) {
    const seen = alertCalls(spy)
      .map(([t, m]) => `  • ${t} — ${m ?? ''}`)
      .join('\n');
    throw new Error(`Không thấy Alert "${title}"${message ? ` / "${message}"` : ''}.\nĐã có:\n${seen}`);
  }
}

/** Bấm nút `buttonText` của Alert gần nhất có nút đó (chạy trong act) */
export async function pressAlertButton(spy: jest.SpyInstance, buttonText: string) {
  const call = [...alertCalls(spy)].reverse().find(([, , buttons]) =>
    buttons?.some((b) => b.text === buttonText)
  );
  if (!call) throw new Error(`Không có Alert nào chứa nút "${buttonText}"`);
  const button = call[2]!.find((b) => b.text === buttonText)!;
  await act(async () => {
    await button.onPress?.();
  });
}

// ---------------------------------------------------------------------------
// Hộp xác nhận phá huỷ (popup chung `ConfirmDialogHost`, KHÔNG phải Alert hệ thống)
// ---------------------------------------------------------------------------

/** Popup xác nhận đang hiện có đúng tiêu đề (và nội dung, nếu truyền) */
export async function expectConfirmDialog(title: string, message?: string) {
  const dialog = await screen.findByTestId('confirm-dialog');
  expect(within(dialog).getByRole('header', { name: title })).toBeTruthy();
  if (message !== undefined) expect(within(dialog).getByText(message)).toBeTruthy();
}

/** Bấm nút `label` trên popup xác nhận đang hiện (nút đỏ hoặc nút huỷ); popup đóng lại */
export async function pressConfirmButton(label: string) {
  const dialog = await screen.findByTestId('confirm-dialog');
  await act(async () => {
    fireEvent.press(within(dialog).getByRole('button', { name: label }));
  });
}

// ---------------------------------------------------------------------------
// Chọn ảnh
// ---------------------------------------------------------------------------

let assetSeq = 0;
export function makePickedAsset(overrides: Record<string, unknown> = {}) {
  assetSeq += 1;
  return {
    uri: `file:///photos/mon-an-${assetSeq}.jpg`,
    fileName: `mon-an-${assetSeq}.jpg`,
    mimeType: 'image/jpeg',
    fileSize: 1_200_000,
    width: 1200,
    height: 900,
    ...overrides,
  };
}

/** Lần mở thư viện ảnh kế tiếp trả về các ảnh này */
export function nextLibraryPick(assets: Record<string, unknown>[]) {
  jest
    .requireMock('expo-image-picker')
    .launchImageLibraryAsync.mockResolvedValueOnce({ canceled: false, assets });
}

export function nextCameraShot(asset: Record<string, unknown>) {
  jest
    .requireMock('expo-image-picker')
    .launchCameraAsync.mockResolvedValueOnce({ canceled: false, assets: [asset] });
}

export function denyPhotoPermission() {
  const picker = jest.requireMock('expo-image-picker');
  picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: false });
  picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false });
}

// ---------------------------------------------------------------------------
// Google Sign-In
// ---------------------------------------------------------------------------

export function googleSignInReturns(result: unknown) {
  jest.requireMock('@react-native-google-signin/google-signin').GoogleSignin.signIn.mockResolvedValueOnce(result);
}

export function googleSignInThrows(error: unknown) {
  jest.requireMock('@react-native-google-signin/google-signin').GoogleSignin.signIn.mockRejectedValueOnce(error);
}

/** Lần bấm "Tiếp tục với Google" kế tiếp: người dùng chọn tài khoản có token này */
export function googleAccountChosen(idToken: string = VALID_GOOGLE_TOKEN) {
  googleSignInReturns({ type: 'success', data: { idToken } });
}

/** Lần bấm "Tiếp tục với Apple" kế tiếp trên iOS: thành công. Apple chỉ trả `fullName` ở lần đầu */
export function appleAccountChosen({
  identityToken = VALID_APPLE_TOKEN,
  fullName = null,
}: { identityToken?: string; fullName?: { givenName: string; familyName: string } | null } = {}) {
  appleSignInAvailable();
  appleSignInReturns({ identityToken, fullName });
}

/** Máy hỗ trợ Sign in with Apple (mặc định mock: không) — gọi TRƯỚC renderApp */
export function appleSignInAvailable(available = true) {
  jest.requireMock('expo-apple-authentication').isAvailableAsync.mockResolvedValue(available);
}

export function appleSignInReturns(result: unknown) {
  jest.requireMock('expo-apple-authentication').signInAsync.mockResolvedValueOnce(result);
}

export function appleSignInThrows(error: unknown) {
  jest.requireMock('expo-apple-authentication').signInAsync.mockRejectedValueOnce(error);
}

// ---------------------------------------------------------------------------
// Điều hướng / chờ
// ---------------------------------------------------------------------------

/** Chờ router tới đúng pathname (expo-router: nhóm `(tabs)` không có trong pathname) */
export async function waitForPath(pathname: string) {
  await waitFor(() => expect(screen).toHavePathname(pathname));
}

/** Khối lỗi đỏ (`ErrorBanner`, có hoặc không có tiêu đề) đang hiện câu này */
export async function findBanner(message: string) {
  return waitFor(() => {
    const banner = queryBanner(message);
    if (!banner) throw new Error(`Không thấy khối lỗi "${message}"`);
    return banner;
  });
}

export function queryBanner(message: string) {
  return screen.queryAllByTestId('error-banner').find((banner) => within(banner).queryByText(message)) ?? null;
}

/** Cho debounce (300 ms) và các timer đang chờ chạy hết */
export async function flushTimers(ms = 400) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}
