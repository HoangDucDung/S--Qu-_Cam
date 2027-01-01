jest.mock(
  '@react-native-async-storage/async-storage',
  () => require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, clearTokens, registerForceLogoutHandler } from '@/lib/apiClient';

function makeFetchResponse(status: number, body: unknown = null): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: body === null ? jest.fn().mockRejectedValue(new Error('empty')) : jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe('apiClient — 401 khi không còn phiên (vừa đăng xuất)', () => {
  const forceLogout = jest.fn();

  beforeEach(async () => {
    (AsyncStorage as unknown as { __INTERNAL_MOCK_STORAGE__: Record<string, string> })
      .__INTERNAL_MOCK_STORAGE__ = {};
    forceLogout.mockReset();
    registerForceLogoutHandler(forceLogout);
    (global.fetch as jest.Mock) = jest.fn();
  });

  it('request không kèm token nhận 401 → KHÔNG refresh, KHÔNG gọi force-logout (không popup "Hết phiên")', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(makeFetchResponse(401));

    await expect(apiRequest('/User')).rejects.toMatchObject({ httpStatus: 401 });
    await expect(apiRequest('/User')).rejects.toMatchObject({ httpStatus: 401 });

    expect(forceLogout).not.toHaveBeenCalled();
    // Chỉ 2 request gốc — không gọi /auth/refresh-token
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('request gửi KÈM token nhưng token bị xoá trong lúc chờ (đăng xuất) → không force-logout', async () => {
    await AsyncStorage.setItem('soquy_jwt_token', 'token-1');
    (global.fetch as jest.Mock).mockImplementationOnce(async () => {
      await clearTokens(); // người dùng bấm Đăng xuất khi request đang bay
      return makeFetchResponse(401);
    });

    await expect(apiRequest('/User')).rejects.toMatchObject({ httpStatus: 401 });
    expect(forceLogout).not.toHaveBeenCalled();
  });

  it.each(['/auth/login/google', '/auth/login/apple', '/auth/register/google', '/auth/register/apple'])(
    '%s trả 401 / 1002 → lỗi nghiệp vụ: không làm mới phiên, không đăng xuất',
    async (endpoint) => {
      await AsyncStorage.multiSet([
        ['soquy_jwt_token', 'access'],
        ['soquy_refresh_token', 'refresh'],
      ]);
      (global.fetch as jest.Mock).mockResolvedValue(makeFetchResponse(401, { errorcode: 1002, message: 'x' }));

      await expect(apiRequest(endpoint, { method: 'POST' }, 'auth')).rejects.toMatchObject({ httpStatus: 401, errorCode: 1002 });
      expect(global.fetch).toHaveBeenCalledTimes(1);
      expect(forceLogout).not.toHaveBeenCalled();
      expect(await AsyncStorage.getItem('soquy_refresh_token')).toBe('refresh');
    }
  );

  it('còn phiên nhưng refresh thất bại → force-logout đúng 1 lần (hết phiên thật)', async () => {
    await AsyncStorage.multiSet([
      ['soquy_jwt_token', 'expired'],
      ['soquy_refresh_token', 'revoked'],
    ]);
    (global.fetch as jest.Mock).mockResolvedValue(makeFetchResponse(401));

    await expect(apiRequest('/User')).rejects.toMatchObject({ httpStatus: 401 });
    // Lần sau token đã bị xoá → im lặng, không báo lại
    await expect(apiRequest('/User')).rejects.toMatchObject({ httpStatus: 401 });

    expect(forceLogout).toHaveBeenCalledTimes(1);
  });
});
