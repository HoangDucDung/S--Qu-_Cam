/** Lấy tài khoản Google (`lib/auth/googleAuthentication.ts`) — nạp lại module theo từng cấu hình */
import type * as GoogleAuthentication from '@/lib/auth/googleAuthentication';

const mockGoogle = {
  configure: jest.fn(),
  hasPlayServices: jest.fn(),
  signOut: jest.fn(),
  signIn: jest.fn(),
};
const statusCodes = {
  SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
  IN_PROGRESS: 'IN_PROGRESS',
  PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
};
const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;

function load({ expoGo = false, missingModule = false } = {}): typeof GoogleAuthentication {
  let loaded!: typeof GoogleAuthentication;
  jest.isolateModules(() => {
    jest.doMock('@/constants/runtime', () => ({ IS_EXPO_GO: expoGo }));
    jest.doMock('@react-native-google-signin/google-signin', () => {
      if (missingModule) throw new Error('TurboModuleRegistry: RNGoogleSignin');
      return { GoogleSignin: mockGoogle, statusCodes };
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = require('@/lib/auth/googleAuthentication');
  });
  return loaded;
}

beforeEach(() => {
  jest.resetAllMocks();
  mockGoogle.hasPlayServices.mockResolvedValue(true);
  mockGoogle.signOut.mockResolvedValue(null);
  mockGoogle.signIn.mockResolvedValue({ type: 'success', data: { idToken: 'token-1' } });
});
afterEach(() => {
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID = CLIENT_ID;
});

describe('signInWithGoogle', () => {
  it('signOut trước signIn để lần nào cũng được chọn tài khoản → trả token', async () => {
    await expect(load().signInWithGoogle()).resolves.toEqual({ provider: 'google', token: 'token-1' });
    expect(mockGoogle.signOut.mock.invocationCallOrder[0]).toBeLessThan(mockGoogle.signIn.mock.invocationCallOrder[0]);
  });

  it('huỷ (kết quả trả về hoặc mã lỗi), đang mở sẵn → null, không phải lỗi', async () => {
    const { signInWithGoogle } = load();
    mockGoogle.signIn.mockResolvedValueOnce({ type: 'cancelled', data: null });
    await expect(signInWithGoogle()).resolves.toBeNull();
    mockGoogle.signIn.mockRejectedValueOnce({ code: statusCodes.SIGN_IN_CANCELLED });
    await expect(signInWithGoogle()).resolves.toBeNull();
    mockGoogle.signIn.mockRejectedValueOnce({ code: statusCodes.IN_PROGRESS });
    await expect(signInWithGoogle()).resolves.toBeNull();
  });

  it('thiếu idToken, lỗi lạ → failed', async () => {
    const { signInWithGoogle } = load();
    mockGoogle.signIn.mockResolvedValueOnce({ type: 'success', data: { idToken: null } });
    await expect(signInWithGoogle()).rejects.toMatchObject({ reason: 'failed' });
    mockGoogle.signIn.mockRejectedValueOnce(new Error('DEVELOPER_ERROR'));
    await expect(signInWithGoogle()).rejects.toMatchObject({ reason: 'failed' });
  });

  it('máy thiếu Google Play Services → playServices', async () => {
    mockGoogle.hasPlayServices.mockRejectedValue({ code: statusCodes.PLAY_SERVICES_NOT_AVAILABLE });
    await expect(load().signInWithGoogle()).rejects.toMatchObject({ reason: 'playServices' });
  });

  it('chưa cấu hình client ID → notConfigured, không mở bảng Google', async () => {
    const { signInWithGoogle } = load();
    process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID = '';
    await expect(signInWithGoogle()).rejects.toMatchObject({ reason: 'notConfigured' });
    expect(mockGoogle.signIn).not.toHaveBeenCalled();
  });

  it('Expo Go / bản cài thiếu module → nạp không crash, báo đúng lý do khi bấm', async () => {
    await expect(load({ expoGo: true }).signInWithGoogle()).rejects.toMatchObject({ reason: 'expoGo' });
    await expect(load({ missingModule: true }).signInWithGoogle()).rejects.toMatchObject({ reason: 'missingModule' });
  });
});
