/** Đăng nhập Apple trên Android qua trình duyệt (`lib/auth/appleWebSignIn.ts`, `app/+native-intent.ts`) */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking } from 'react-native';
import { redirectSystemPath } from '@/app/+native-intent';
import { startAppleWebSignIn, takeAppleReturn } from '@/lib/auth/appleWebSignIn';

jest.mock('expo-crypto', () => {
  let seq = 0;
  return {
    randomUUID: jest.fn(() => `uuid-${++seq}`),
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: jest.fn(async (_algorithm: string, data: string) => `sha256:${data}`),
  };
});

const SERVICES_ID = process.env.EXPO_PUBLIC_APPLE_SERVICES_ID;
let openURL: jest.SpyInstance;

/** Các tham số của trang Apple vừa mở */
function openedParams(): { url: string; params: Record<string, string> } {
  const url = openURL.mock.calls.at(-1)![0] as string;
  const params = Object.fromEntries(
    url.split('?')[1].split('&').map((pair) => pair.split('=').map(decodeURIComponent) as [string, string])
  );
  return { url, params };
}

/** Mở trang Apple, trả `state` đã gửi và nonce gốc */
async function start() {
  await startAppleWebSignIn();
  const { params } = openedParams();
  return { state: params.state, nonce: params.nonce.replace('sha256:', '') };
}

const receive = (fragment: string) => redirectSystemPath({ path: `soquy://auth/apple#${fragment}`, initial: false });

beforeEach(async () => {
  await AsyncStorage.clear();
  await takeAppleReturn();
  openURL = jest.spyOn(Linking, 'openURL').mockReset().mockResolvedValue(undefined);
});
afterEach(() => {
  process.env.EXPO_PUBLIC_APPLE_SERVICES_ID = SERVICES_ID;
  jest.restoreAllMocks();
});

describe('startAppleWebSignIn', () => {
  it('mở trang Apple đúng tham số; dấu cách là %20; gửi nonce đã băm', async () => {
    await startAppleWebSignIn();
    const { url, params } = openedParams();
    expect(url.startsWith('https://appleid.apple.com/auth/authorize?')).toBe(true);
    expect(url).toContain('scope=name%20email');
    expect(url).not.toContain('+');
    expect(params).toEqual({
      client_id: 'example.soquy.signin',
      redirect_uri: 'https://api.soquy.example/api/Auth/login/apple/callback',
      response_type: 'code id_token',
      response_mode: 'form_post',
      scope: 'name email',
      state: expect.any(String),
      nonce: expect.stringMatching(/^sha256:/),
    });
    expect(params.state).not.toBe(params.nonce.replace('sha256:', ''));
  });

  it('thiếu cấu hình → notConfigured; không mở được trình duyệt → failed', async () => {
    openURL.mockRejectedValueOnce(new Error('no browser'));
    await expect(startAppleWebSignIn()).rejects.toMatchObject({ reason: 'failed' });
    process.env.EXPO_PUBLIC_APPLE_SERVICES_ID = '';
    openURL.mockClear();
    await expect(startAppleWebSignIn()).rejects.toMatchObject({ reason: 'notConfigured' });
    expect(openURL).not.toHaveBeenCalled();
  });
});

describe('nhận kết quả', () => {
  it('đúng state → credential với nonce GỐC và tên đã giải mã; chỉ dùng được một lần', async () => {
    const { state, nonce } = await start();
    const fragment = `state=${state}&id_token=a.b.c&name=${encodeURIComponent('Nguyễn An')}`;
    expect(receive(fragment)).toBe('/auth/apple');
    await expect(takeAppleReturn()).resolves.toEqual({
      type: 'success',
      credential: { provider: 'apple', identityToken: 'a.b.c', nonce, fullName: 'Nguyễn An' },
    });

    receive(fragment);
    await expect(takeAppleReturn()).resolves.toEqual({ type: 'invalid' });
  });

  it('state sai hoặc thiếu → invalid, và lần đăng nhập đó không dùng lại được', async () => {
    const { state } = await start();
    receive('state=sai&id_token=x');
    await expect(takeAppleReturn()).resolves.toEqual({ type: 'invalid' });
    receive(`state=${state}&id_token=x`);
    await expect(takeAppleReturn()).resolves.toEqual({ type: 'invalid' });
    await start();
    receive('id_token=x');
    await expect(takeAppleReturn()).resolves.toEqual({ type: 'invalid' });
  });

  it('quá 10 phút → invalid', async () => {
    const { state } = await start();
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 10 * 60 * 1000 + 1000);
    receive(`state=${state}&id_token=x`);
    await expect(takeAppleReturn()).resolves.toEqual({ type: 'invalid' });
  });

  it.each([
    ['error=canceled', 'canceled'],
    ['error=failed', 'failed'],
    ['', 'failed'],
  ])('"%s" → %s', async (rest, type) => {
    const { state } = await start();
    receive(`state=${state}&${rest}`);
    await expect(takeAppleReturn()).resolves.toEqual({ type });
  });

  it('mở màn mà không có link trả về → invalid, không huỷ lần đăng nhập đang chờ', async () => {
    const { state } = await start();
    await expect(takeAppleReturn()).resolves.toEqual({ type: 'invalid' });
    receive(`state=${state}&id_token=x`);
    await expect(takeAppleReturn()).resolves.toMatchObject({ type: 'success' });
  });
});

describe('+native-intent', () => {
  it('bỏ token khỏi đường dẫn đưa cho router; link khác giữ nguyên', () => {
    expect(receive('state=1&id_token=bi-mat')).toBe('/auth/apple');
    for (const path of ['soquy://profile', '/', '', 'https://soquy.example/auth/apple-pay#x']) {
      expect(redirectSystemPath({ path, initial: true })).toBe(path);
    }
  });

  it.each(['soquy://auth/apple#%E0%A4%A&&=&state', 'soquy://auth/apple', 'auth/apple#', ':::#%'])('%p → không ném lỗi', async (path) => {
    expect(() => redirectSystemPath({ path, initial: true })).not.toThrow();
    await expect(takeAppleReturn()).resolves.toEqual({ type: 'invalid' });
  });
});
