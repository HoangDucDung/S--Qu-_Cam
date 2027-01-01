/**
 * Unit Tests: Refresh Token Mechanism
 *
 * Group 1: refresh interceptor trong apiRequest() — lib/apiClient.ts
 * Group 2: logout() — lib/api/auths/auth.ts
 */

// ---------------------------------------------------------------------------
// AsyncStorage mock — dùng official mock, spy để kiểm soát behavior
// ---------------------------------------------------------------------------

jest.mock(
  '@react-native-async-storage/async-storage',
  () => require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// ---------------------------------------------------------------------------
// Import thật của apiClient sau khi mock đã được khai báo
// ---------------------------------------------------------------------------
import {
  apiRequest,
  clearTokens,
  registerForceLogoutHandler,
} from '../apiClient';
import { ApiError } from '@/types/ApiError';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Tạo một Response object giả lập fetch */
function makeFetchResponse(status: number, body: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

/** Tạo ApiResponse wrapper mà backend trả về */
function apiBody<T>(data: T) {
  return { isSuccess: true, errorCode: 0, message: '', data };
}

// Constants khớp với SERVICE_URLS trong constants/api.ts
const AUTH_BASE = 'http://10.0.2.2:5362/api';
const BUSINESS_BASE = 'http://10.0.2.2:5377/api';

// ---------------------------------------------------------------------------
// Group 1: apiRequest() refresh interceptor
// ---------------------------------------------------------------------------

describe('Group 1: apiRequest() — refresh interceptor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset nội dung storage và forceLogoutHandler trước mỗi test
    (AsyncStorage as unknown as { __INTERNAL_MOCK_STORAGE__: Record<string, string> }).__INTERNAL_MOCK_STORAGE__ = {};
    // Đặt lại handler về no-op để test tiếp theo không bị ảnh hưởng
    registerForceLogoutHandler(() => undefined);
    // Reset global.fetch
    (global.fetch as jest.Mock) = jest.fn();
  });

  // -------------------------------------------------------------------------
  // TC-1: Request thường (200) → trả về data, không gọi refresh
  // -------------------------------------------------------------------------
  it('TC-1: request 200 → trả về data, không gọi refresh', async () => {
    // Arrange
    const payload = { id: 'r1', name: 'Phở Thìn' };
    await AsyncStorage.setItem('soquy_jwt_token', 'access-token-ok');

    (global.fetch as jest.Mock).mockResolvedValueOnce(
      makeFetchResponse(200, apiBody(payload))
    );

    // Act
    const result = await apiRequest<typeof payload>(
      '/items',
      { method: 'GET' },
      'business'
    );

    // Assert
    expect(result).toEqual(payload);
    // fetch chỉ gọi đúng 1 lần — không có refresh call
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe(
      `${BUSINESS_BASE}/items`
    );
  });

  // -------------------------------------------------------------------------
  // TC-2: Request 401 → _doRefreshToken thành công → token mới lưu → retry thành công
  // -------------------------------------------------------------------------
  it('TC-2: request 401 → refresh thành công → retry trả về data', async () => {
    // Arrange
    const payload = { id: 'r1', name: 'Bún Bò Huế' };
    const newAccessToken = 'new-access-token';
    const newRefreshToken = 'new-refresh-token';

    await AsyncStorage.setItem('soquy_jwt_token', 'old-access-token');
    await AsyncStorage.setItem('soquy_refresh_token', 'old-refresh-token');

    (global.fetch as jest.Mock)
      // Call 1: request gốc → 401
      .mockResolvedValueOnce(
        makeFetchResponse(401, { message: 'Unauthorized', errorCode: 0 })
      )
      // Call 2: _doRefreshToken → POST /auth/refresh-token → 200
      .mockResolvedValueOnce(
        makeFetchResponse(200, { accessToken: newAccessToken, refreshToken: newRefreshToken })
      )
      // Call 3: retry request gốc → 200
      .mockResolvedValueOnce(
        makeFetchResponse(200, apiBody(payload))
      );

    // Act
    const result = await apiRequest<typeof payload>(
      '/items',
      { method: 'GET' },
      'business'
    );

    // Assert — data từ retry thành công
    expect(result).toEqual(payload);

    // fetch gọi 3 lần: request gốc, refresh call, retry
    expect(global.fetch).toHaveBeenCalledTimes(3);

    // Call 2 phải là POST /auth/refresh-token
    const allCalls = (global.fetch as jest.Mock).mock.calls as [string, RequestInit][];
    const refreshCall = allCalls[1];
    expect(refreshCall[0]).toBe(`${AUTH_BASE}/auth/refresh-token`);
    expect(refreshCall[1].method).toBe('POST');

    // token mới đã được lưu vào storage
    const savedAccess = await AsyncStorage.getItem('soquy_jwt_token');
    const savedRefresh = await AsyncStorage.getItem('soquy_refresh_token');
    expect(savedAccess).toBe(newAccessToken);
    expect(savedRefresh).toBe(newRefreshToken);
  });

  // -------------------------------------------------------------------------
  // TC-3: Request 401 → _doRefreshToken throw → clearTokens + _forceLogoutHandler + throw ApiError
  // -------------------------------------------------------------------------
  it('TC-3: request 401 → refresh thất bại → clearTokens, forceLogoutHandler, throw ApiError', async () => {
    // Arrange
    const forceLogoutHandler = jest.fn();
    registerForceLogoutHandler(forceLogoutHandler);

    await AsyncStorage.setItem('soquy_jwt_token', 'old-access-token');
    await AsyncStorage.setItem('soquy_refresh_token', 'stored-refresh-token');

    (global.fetch as jest.Mock)
      // Call 1: request gốc → 401
      .mockResolvedValueOnce(
        makeFetchResponse(401, { message: 'Unauthorized', errorCode: 0 })
      )
      // Call 2: _doRefreshToken → 401 (refresh thất bại — expired)
      .mockResolvedValueOnce(
        makeFetchResponse(401, { message: 'RefreshTokenExpired', errorCode: 1011 })
      );

    // Act
    let thrownError: unknown;
    try {
      await apiRequest('/items', { method: 'GET' }, 'business');
    } catch (err) {
      thrownError = err;
    }

    // Assert — ApiError được throw
    expect(thrownError).toBeDefined();
    expect(thrownError).toBeInstanceOf(ApiError);
    expect((thrownError as ApiError).httpStatus).toBe(401);

    // clearTokens: cả 2 token phải bị xoá khỏi storage
    const savedAccess = await AsyncStorage.getItem('soquy_jwt_token');
    const savedRefresh = await AsyncStorage.getItem('soquy_refresh_token');
    expect(savedAccess).toBeNull();
    expect(savedRefresh).toBeNull();

    // forceLogoutHandler phải được gọi đúng 1 lần
    expect(forceLogoutHandler).toHaveBeenCalledTimes(1);
  });

  // -------------------------------------------------------------------------
  // TC-4: Request đến /auth/refresh-token nhận 401 → KHÔNG trigger interceptor
  // -------------------------------------------------------------------------
  it('TC-4: request /auth/refresh-token nhận 401 → skip interceptor, clearTokens, không gọi forceLogout', async () => {
    // Arrange
    const forceLogoutHandler = jest.fn();
    registerForceLogoutHandler(forceLogoutHandler);

    await AsyncStorage.setItem('soquy_jwt_token', 'some-access-token');
    await AsyncStorage.setItem('soquy_refresh_token', 'some-refresh-token');

    (global.fetch as jest.Mock).mockResolvedValueOnce(
      makeFetchResponse(401, { message: 'Unauthorized', errorCode: 0 })
    );

    // Act
    let thrownError: unknown;
    try {
      await apiRequest('/auth/refresh-token', { method: 'POST' }, 'auth');
    } catch (err) {
      thrownError = err;
    }

    // Assert — fetch chỉ gọi 1 lần (không có refresh retry)
    expect(global.fetch).toHaveBeenCalledTimes(1);

    // clearTokens: cả 2 token phải bị xoá
    const savedAccess = await AsyncStorage.getItem('soquy_jwt_token');
    const savedRefresh = await AsyncStorage.getItem('soquy_refresh_token');
    expect(savedAccess).toBeNull();
    expect(savedRefresh).toBeNull();

    // forceLogoutHandler KHÔNG được gọi (interceptor bị skip)
    expect(forceLogoutHandler).not.toHaveBeenCalled();

    // ApiError được throw
    expect(thrownError).toBeInstanceOf(ApiError);
    expect((thrownError as ApiError).httpStatus).toBe(401);
  });

  // -------------------------------------------------------------------------
  // TC-5: 3 request đồng thời nhận 401 → chỉ 1 lần gọi _doRefreshToken
  // -------------------------------------------------------------------------
  it('TC-5: 3 request đồng thời nhận 401 → chỉ 1 lần gọi refresh endpoint', async () => {
    // Arrange
    const payloadA = { name: 'A' };
    const payloadB = { name: 'B' };
    const payloadC = { name: 'C' };
    const newAccessToken = 'new-concurrent-token';
    const newRefreshToken = 'new-concurrent-refresh';

    await AsyncStorage.setItem('soquy_jwt_token', 'old-access');
    await AsyncStorage.setItem('soquy_refresh_token', 'old-refresh');

    // Fetch mock:
    // - 3 request gốc → 401
    // - 1 refresh → 200
    // - 3 retry → 200 theo thứ tự
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(makeFetchResponse(401, { message: 'Unauthorized', errorCode: 0 }))
      .mockResolvedValueOnce(makeFetchResponse(401, { message: 'Unauthorized', errorCode: 0 }))
      .mockResolvedValueOnce(makeFetchResponse(401, { message: 'Unauthorized', errorCode: 0 }))
      .mockResolvedValueOnce(
        makeFetchResponse(200, { accessToken: newAccessToken, refreshToken: newRefreshToken })
      )
      .mockResolvedValueOnce(makeFetchResponse(200, apiBody(payloadA)))
      .mockResolvedValueOnce(makeFetchResponse(200, apiBody(payloadB)))
      .mockResolvedValueOnce(makeFetchResponse(200, apiBody(payloadC)));

    // Act — 3 request đồng thời
    const [resultA, resultB, resultC] = await Promise.all([
      apiRequest<typeof payloadA>('/endpoint-a', { method: 'GET' }, 'business'),
      apiRequest<typeof payloadB>('/endpoint-b', { method: 'GET' }, 'business'),
      apiRequest<typeof payloadC>('/endpoint-c', { method: 'GET' }, 'business'),
    ]);

    // Assert — cả 3 đều trả về data đúng
    expect(resultA).toEqual(payloadA);
    expect(resultB).toEqual(payloadB);
    expect(resultC).toEqual(payloadC);

    // Đếm số lần gọi đến /auth/refresh-token → chỉ được 1 lần
    const allCalls = (global.fetch as jest.Mock).mock.calls as [string, RequestInit][];
    const refreshCalls = allCalls.filter(([url]) =>
      (url as string).includes('/auth/refresh-token')
    );
    expect(refreshCalls).toHaveLength(1);

    // Tổng: 3 gốc + 1 refresh + 3 retry = 7
    expect(global.fetch).toHaveBeenCalledTimes(7);
  });

  // -------------------------------------------------------------------------
  // Chỉ máy chủ TỪ CHỐI refresh token mới là hết phiên; trục trặc tạm thời thì giữ phiên
  // -------------------------------------------------------------------------
  describe('refresh không thành công', () => {
    const forceLogout = jest.fn();
    const stored = async () => [await AsyncStorage.getItem('soquy_jwt_token'), await AsyncStorage.getItem('soquy_refresh_token')];

    beforeEach(async () => {
      forceLogout.mockReset();
      registerForceLogoutHandler(forceLogout);
      await AsyncStorage.multiSet([['soquy_jwt_token', 'old-access'], ['soquy_refresh_token', 'old-refresh']]);
    });

    /** Mọi request thường trả 401; refresh-token trả theo `refresh` */
    function respond(refresh: () => Promise<Response>) {
      (global.fetch as jest.Mock).mockImplementation((url: string) =>
        url.endsWith('/auth/refresh-token') ? refresh() : Promise.resolve(makeFetchResponse(401, null))
      );
    }

    it('mất mạng → mọi request đang chờ nhận lỗi mạng, giữ token, không đăng xuất', async () => {
      respond(() => Promise.reject(new TypeError('Network request failed')));
      const results = await Promise.allSettled([apiRequest('/a'), apiRequest('/b')]);
      for (const result of results) {
        expect(result).toMatchObject({ status: 'rejected', reason: { httpStatus: 0 } });
      }
      expect(await stored()).toEqual(['old-access', 'old-refresh']);
      expect(forceLogout).not.toHaveBeenCalled();
    });

    it.each([408, 429, 500, 503])('máy chủ trả %i → giữ token, không đăng xuất', async (status) => {
      respond(async () => makeFetchResponse(status, null));
      await expect(apiRequest('/a')).rejects.toMatchObject({ httpStatus: status });
      expect(await stored()).toEqual(['old-access', 'old-refresh']);
      expect(forceLogout).not.toHaveBeenCalled();
    });

    it('200 nhưng không có token (trang đăng nhập Wi-Fi công cộng) → coi như mất mạng, giữ phiên', async () => {
      respond(async () => makeFetchResponse(200, null));
      await expect(apiRequest('/a')).rejects.toMatchObject({ httpStatus: 0 });
      expect(await stored()).toEqual(['old-access', 'old-refresh']);
    });

    it.each([400, 401, 403, 422])('máy chủ trả %i → xoá phiên, báo đăng xuất một lần', async (status) => {
      respond(async () => makeFetchResponse(status, { errorCode: 1012 }));
      await Promise.allSettled([apiRequest('/a'), apiRequest('/b')]);
      expect(await stored()).toEqual([null, null]);
      expect(forceLogout).toHaveBeenCalledTimes(1);
    });

    it('đăng xuất giữa lúc làm mới → không ghi lại token', async () => {
      respond(async () => {
        await clearTokens();
        return makeFetchResponse(200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
      });
      await expect(apiRequest('/a')).rejects.toMatchObject({ httpStatus: 401 });
      expect(await stored()).toEqual([null, null]);
      expect(forceLogout).not.toHaveBeenCalled();
    });

    it('làm mới xong vẫn 401 → chỉ gửi lại một lần rồi báo lỗi', async () => {
      respond(async () => makeFetchResponse(200, { accessToken: 'new-access', refreshToken: 'new-refresh' }));
      await expect(apiRequest('/a')).rejects.toMatchObject({ httpStatus: 401 });
      expect(global.fetch).toHaveBeenCalledTimes(3);
    });

    it('401 đến muộn sau khi request khác đã làm mới → gửi lại với token mới, không làm mới lần nữa', async () => {
      (global.fetch as jest.Mock)
        .mockImplementationOnce(async () => {
          await AsyncStorage.multiSet([['soquy_jwt_token', 'new-access'], ['soquy_refresh_token', 'new-refresh']]);
          return makeFetchResponse(401, null);
        })
        .mockResolvedValueOnce(makeFetchResponse(200, apiBody('ok')));
      await expect(apiRequest('/a')).resolves.toBe('ok');
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });
  });
});

// ---------------------------------------------------------------------------
// Group 2: logout() — lib/api/auths/auth.ts
// Dùng jest.isolateModules để mock @/lib/apiClient chỉ trong scope này.
// ---------------------------------------------------------------------------

describe('Group 2: logout() — lib/api/auths/auth.ts', () => {
  let mockAuthApiPost: jest.Mock;
  let mockGetRefreshToken: jest.Mock;
  let mockClearTokensForAuth: jest.Mock;
  let logoutFn: () => Promise<void>;

  beforeEach(() => {
    mockAuthApiPost = jest.fn();
    mockGetRefreshToken = jest.fn();
    mockClearTokensForAuth = jest.fn();

    jest.isolateModules(() => {
      jest.doMock('@/lib/apiClient', () => ({
        authApi: { post: mockAuthApiPost, get: jest.fn() },
        getRefreshToken: mockGetRefreshToken,
        clearTokens: mockClearTokensForAuth,
        setTokens: jest.fn(),
        registerForceLogoutHandler: jest.fn(),
      }));
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const authModule = require('../api/auths/auth');
      logoutFn = authModule.logout;
    });
  });

  afterEach(() => {
    jest.dontMock('@/lib/apiClient');
  });

  // -------------------------------------------------------------------------
  // TC-6: logout() có refreshToken → gọi POST /auth/logout → clearTokens
  // -------------------------------------------------------------------------
  it('TC-6: có refreshToken → gọi POST /auth/logout → clearTokens', async () => {
    // Arrange
    const storedRefresh = 'valid-refresh-token-abc';
    mockGetRefreshToken.mockResolvedValue(storedRefresh);
    mockAuthApiPost.mockResolvedValue(undefined);
    mockClearTokensForAuth.mockResolvedValue(undefined);

    // Act
    await logoutFn();

    // Assert — API được gọi đúng endpoint + payload
    expect(mockAuthApiPost).toHaveBeenCalledTimes(1);
    expect(mockAuthApiPost).toHaveBeenCalledWith('/auth/logout', {
      refreshToken: storedRefresh,
    });

    // clearTokens được gọi sau API
    expect(mockClearTokensForAuth).toHaveBeenCalledTimes(1);

    // Kiểm tra thứ tự: post trước, clearTokens sau
    const postOrder = mockAuthApiPost.mock.invocationCallOrder[0];
    const clearOrder = mockClearTokensForAuth.mock.invocationCallOrder[0];
    expect(clearOrder).toBeGreaterThan(postOrder);
  });

  // -------------------------------------------------------------------------
  // TC-7: logout() khi API thất bại (network error) → vẫn gọi clearTokens
  // -------------------------------------------------------------------------
  it('TC-7: API /auth/logout thất bại (network error) → vẫn gọi clearTokens', async () => {
    // Arrange
    mockGetRefreshToken.mockResolvedValue('some-refresh-token');
    mockAuthApiPost.mockRejectedValue(new Error('Network request failed'));
    mockClearTokensForAuth.mockResolvedValue(undefined);

    // Act — không được throw ra ngoài
    await expect(logoutFn()).resolves.toBeUndefined();

    // Assert — clearTokens vẫn được gọi dù API lỗi
    expect(mockClearTokensForAuth).toHaveBeenCalledTimes(1);
  });

  // -------------------------------------------------------------------------
  // TC-8: logout() khi không có refreshToken → KHÔNG gọi API, chỉ clearTokens
  // -------------------------------------------------------------------------
  it('TC-8: không có refreshToken → bỏ qua API call, chỉ gọi clearTokens', async () => {
    // Arrange
    mockGetRefreshToken.mockResolvedValue(null);
    mockClearTokensForAuth.mockResolvedValue(undefined);

    // Act
    await logoutFn();

    // Assert
    expect(mockAuthApiPost).not.toHaveBeenCalled();
    expect(mockClearTokensForAuth).toHaveBeenCalledTimes(1);
  });
});
