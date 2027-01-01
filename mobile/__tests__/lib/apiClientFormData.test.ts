jest.mock(
  '@react-native-async-storage/async-storage',
  () => require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, businessApi, registerForceLogoutHandler } from '@/lib/apiClient';

function makeFetchResponse(status: number, body: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe('apiClient — FormData & PATCH', () => {
  beforeEach(async () => {
    (AsyncStorage as unknown as { __INTERNAL_MOCK_STORAGE__: Record<string, string> })
      .__INTERNAL_MOCK_STORAGE__ = {};
    registerForceLogoutHandler(() => undefined);
    (global.fetch as jest.Mock) = jest.fn();
    await AsyncStorage.setItem('soquy_jwt_token', 'token-1');
  });

  it('FormData được gửi nguyên vẹn, không set Content-Type', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(makeFetchResponse(200, []));
    const form = new FormData();
    form.append('files', 'x');

    await apiRequest('/Item/i1/images', { method: 'POST', bodyData: form });

    const [, config] = (global.fetch as jest.Mock).mock.calls[0];
    expect(config.body).toBe(form);
    expect((config.headers as Headers).get('Content-Type')).toBeNull();
    expect((config.headers as Headers).get('Authorization')).toBe('Bearer token-1');
  });

  it('object thường vẫn JSON.stringify + application/json', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(makeFetchResponse(200, {}));

    await apiRequest('/Item', { method: 'POST', bodyData: { name: 'A' } });

    const [, config] = (global.fetch as jest.Mock).mock.calls[0];
    expect(config.body).toBe(JSON.stringify({ name: 'A' }));
    expect((config.headers as Headers).get('Content-Type')).toBe('application/json');
  });

  it('mảng rỗng vẫn được gửi làm body (không bị coi là thiếu body)', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(makeFetchResponse(204, null));

    await apiRequest('/Item/reorder', { method: 'PATCH', bodyData: [] });

    const [, config] = (global.fetch as jest.Mock).mock.calls[0];
    expect(config.body).toBe('[]');
  });

  it('businessApi.patch gửi method PATCH kèm body', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(makeFetchResponse(200, {}));

    await businessApi.patch('/Item/i1/status', { status: 1 });

    const [url, config] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toMatch(/\/Item\/i1\/status$/);
    expect(config.method).toBe('PATCH');
    expect(config.body).toBe(JSON.stringify({ status: 1 }));
  });

  it('businessApi.upload gửi POST với FormData', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(makeFetchResponse(200, []));
    const form = new FormData();

    await businessApi.upload('/Item/i1/images', form);

    const [, config] = (global.fetch as jest.Mock).mock.calls[0];
    expect(config.method).toBe('POST');
    expect(config.body).toBe(form);
  });

  it('401 → refresh token → gửi lại đúng FormData cũ với token mới', async () => {
    await AsyncStorage.setItem('soquy_refresh_token', 'refresh-1');
    const form = new FormData();
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(makeFetchResponse(401, null))
      .mockResolvedValueOnce(
        makeFetchResponse(200, { accessToken: 'token-2', refreshToken: 'refresh-2' })
      )
      .mockResolvedValueOnce(makeFetchResponse(200, []));

    await businessApi.upload('/Item/i1/images', form);

    const calls = (global.fetch as jest.Mock).mock.calls;
    expect(calls).toHaveLength(3);
    const [, retryConfig] = calls[2];
    expect(retryConfig.body).toBe(form);
    expect((retryConfig.headers as Headers).get('Authorization')).toBe('Bearer token-2');
    expect((retryConfig.headers as Headers).get('Content-Type')).toBeNull();
  });
});
