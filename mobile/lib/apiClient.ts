import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from '@/types/ApiError';
import { ApiResponse } from '@/types/ApiResponse';
import { SERVICE_URLS, ServiceType } from '@/constants/api';
import { t } from '@/lib/i18n';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const TOKEN_KEY = 'soquy_jwt_token';
const REFRESH_TOKEN_KEY = 'soquy_refresh_token';

// ---------------------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------------------

/** Lưu cả accessToken + refreshToken vào AsyncStorage cùng lúc. */
export async function setTokens(accessToken: string, refreshToken: string): Promise<void> {
  await AsyncStorage.multiSet([
    [TOKEN_KEY, accessToken],
    [REFRESH_TOKEN_KEY, refreshToken],
  ]);
}

export async function getRefreshToken(): Promise<string | null> {
  return AsyncStorage.getItem(REFRESH_TOKEN_KEY);
}

/** Xoá cả 2 token. Dùng khi logout hoặc force logout. */
export async function clearTokens(): Promise<void> {
  await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_TOKEN_KEY]);
}

// Giữ lại setAuthToken, getAuthToken, clearAuthToken để không break code hiện tại.
export async function setAuthToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function getAuthToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function clearAuthToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

// ---------------------------------------------------------------------------
// Refresh Token State
// ---------------------------------------------------------------------------

let _isRefreshing = false;
let _pendingQueue: Array<{
  resolve: () => void;
  reject: (error: unknown) => void;
}> = [];
let _forceLogoutHandler: (() => void) | null = null;

/**
 * Đăng ký callback xử lý force logout.
 * Gọi từ useAuth() khi component mount, để apiClient có thể
 * trigger navigate về login mà không cần import từ hooks.
 */
export function registerForceLogoutHandler(handler: () => void): void {
  _forceLogoutHandler = handler;
}

// ---------------------------------------------------------------------------
// Internal refresh (dùng fetch trực tiếp — tránh vòng lặp interceptor)
// ---------------------------------------------------------------------------

async function _doRefreshToken(): Promise<void> {
  const storedRefreshToken = await getRefreshToken();
  if (!storedRefreshToken) {
    throw new Error('No refresh token available');
  }

  // Backend yêu cầu gửi kèm accessToken (đã hết hạn) để pair-validate với hash trong DB.
  const expiredAccessToken = await getAuthToken();

  const baseUrl = SERVICE_URLS['auth'];
  const response = await fetch(`${baseUrl}/auth/refresh-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      accessToken: expiredAccessToken,
      refreshToken: storedRefreshToken,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new ApiError(
      response.status,
      (errorBody as { errorCode?: number; errorcode?: number }).errorCode ??
        (errorBody as { errorCode?: number; errorcode?: number }).errorcode ??
        0,
      (errorBody as { message?: string }).message ?? t('Làm mới token thất bại')
    );
  }

  // AuthResponseDto dùng field 'accessToken' (không phải 'token').
  const responseBody = await response.json() as {
    data?: { accessToken: string; refreshToken: string };
    accessToken?: string;
    refreshToken?: string;
  };
  const data = responseBody.data !== undefined
    ? responseBody.data
    : (responseBody as { accessToken: string; refreshToken: string });
  await setTokens(data.accessToken, data.refreshToken);
}

// ---------------------------------------------------------------------------
// Public auth endpoints
// ---------------------------------------------------------------------------

/**
 * Các endpoint auth công khai (không yêu cầu đăng nhập).
 * 401 trả về từ những endpoint này là LỖI NGHIỆP VỤ (sai mật khẩu, email chưa
 * xác thực, dữ liệu không hợp lệ...) — KHÔNG phải token hết hạn. Vì vậy tuyệt đối
 * không chạy cơ chế refresh-token / force-logout cho chúng, nếu không lỗi đăng ký
 * sẽ bị đá nhầm về màn hình login thay vì hiển thị thông báo.
 */
const PUBLIC_AUTH_ENDPOINTS: readonly string[] = [
  '/auth/login',
  '/auth/register',
  '/auth/login/google',
  '/auth/login/apple',
  '/auth/verify-email',
  '/auth/resend-verification-email',
  '/auth/verify-2fa-login',
  '/auth/refresh-token',
];

function isPublicAuthEndpoint(endpoint: string): boolean {
  return PUBLIC_AUTH_ENDPOINTS.includes(endpoint);
}

// ---------------------------------------------------------------------------
// Core request
// ---------------------------------------------------------------------------

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** Tự động JSON.stringify và set Content-Type */
  bodyData?: unknown;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
  service: ServiceType = 'business'
): Promise<T> {
  const token = await getAuthToken();

  // FormData (upload ảnh) phải gửi nguyên vẹn và KHÔNG set Content-Type — fetch tự sinh
  // `multipart/form-data; boundary=...`. Set tay sẽ thiếu boundary và máy chủ không đọc được.
  const isFormData =
    typeof FormData !== 'undefined' && options.bodyData instanceof FormData;

  const headers = new Headers(options.headers as HeadersInit | undefined);
  if (isFormData) {
    headers.delete('Content-Type');
  } else {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let requestBody: BodyInit | undefined;
  if (isFormData) {
    requestBody = options.bodyData as FormData;
  } else if (options.bodyData !== undefined) {
    requestBody = JSON.stringify(options.bodyData);
  }

  const config: RequestInit = {
    ...options,
    headers,
    body: requestBody,
  };

  let response: Response;
  const baseUrl = SERVICE_URLS[service];
  const fullUrl = `${baseUrl}${endpoint}`;

  console.log(`\n[API REQUEST] ${config.method ?? 'GET'} ${fullUrl}`);
  try {
    response = await fetch(fullUrl, config);
    console.log(`[API RESPONSE] Status: ${response.status}`);
  } catch (networkError: unknown) {
    // Lỗi mạng (không kết nối được server)
    console.error('\n[NETWORK ERROR FATAL] =====================');
    console.error('URL:', fullUrl);
    console.error('Method:', config.method ?? 'GET');
    const err = networkError as { message?: string; cause?: unknown };
    console.error('Lỗi chi tiết:', err?.message || networkError);
    if (err?.cause) console.error('Nguyên nhân sâu hơn:', err.cause);
    console.error('==============================================\n');
    throw new ApiError(0, 0, t('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.'));
  }

  // 204 No Content — không có body
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  // Phân tích body JSON — AN TOÀN.
  // KHÔNG được ném lỗi tại đây: 401/403/500 thường trả body RỖNG hoặc non-JSON
  // (ví dụ [Authorize] của ASP.NET Core trả 401 body rỗng). Nếu ném ngay sẽ
  // short-circuit trước khối xử lý 401 bên dưới → không chạy refresh/force-logout
  // → user thấy "Lỗi máy chủ (401)" mà không bị đá về Login. Parse fail → null.
  let body: ApiResponse<T> | null = null;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    body = null;
  }

  // Mọi status 2xx (response.ok) đều là thành công
  if (response.ok) {
    // Server trả 2xx với body rỗng/non-JSON → coi như không có dữ liệu.
    if (body === null) {
      return undefined as unknown as T;
    }
    // Nếu backend bọc dữ liệu trong trường 'data' (ApiResponse<T>), trả về data.
    // Nếu backend trả thẳng object (ví dụ { token: '...' }), trả về nguyên gốc body.
    return (body.data !== undefined ? body.data : body) as T;
  }

  // Thất bại — build ApiError từ response body.
  if (response.status === 401) {
    // Endpoint refresh-token nhận 401 → token đã hỏng, xoá sạch (không interceptor để tránh vòng lặp).
    if (endpoint === '/auth/refresh-token') {
      await clearTokens();
      throw new ApiError(response.status, body?.errorCode ?? 0, body?.message ?? '');
    }

    // Các endpoint auth công khai khác (login/register/google/verify...):
    // 401 là LỖI NGHIỆP VỤ (sai mật khẩu, email chưa xác thực...) → ném thẳng để onError
    // hiển thị message, KHÔNG chạy refresh/force-logout (nếu không sẽ bị đá về màn login).
    if (isPublicAuthEndpoint(endpoint)) {
      throw new ApiError(
        response.status,
        body?.errorCode ?? (body as unknown as { errorcode?: number } | null)?.errorcode ?? 0,
        body?.message ?? t('Lỗi không xác định ({status})', { status: response.status })
      );
    }

    // Không còn phiên (request gửi đi không kèm token — VD truy vấn tự làm mới chạy đúng lúc vừa đăng xuất):
    // không có gì để làm mới, KHÔNG gọi force-logout (tránh popup "Hết phiên" + nhảy màn lặp lại nhiều lần).
    if (!token || (await getAuthToken()) === null) {
      throw new ApiError(401, 0, t('Chưa đăng nhập.'));
    }

    // Request đã xác thực → chạy cơ chế refresh-token.
    if (_isRefreshing) {
      // Xếp hàng chờ refresh hoàn thành
      await new Promise<void>((resolve, reject) => {
        _pendingQueue.push({ resolve, reject });
      });
      // Retry request gốc sau khi refresh xong
      return apiRequest<T>(endpoint, options, service);
    }

    _isRefreshing = true;
    try {
      await _doRefreshToken();
      // Drain queue — tất cả request đang chờ đều được retry
      _pendingQueue.forEach(p => p.resolve());
      _pendingQueue = [];
      _isRefreshing = false;
      // Retry request gốc
      return apiRequest<T>(endpoint, options, service);
    } catch (refreshError) {
      // Refresh thất bại — reject toàn bộ queue + force logout
      _pendingQueue.forEach(p => p.reject(refreshError));
      _pendingQueue = [];
      _isRefreshing = false;
      await clearTokens();
      _forceLogoutHandler?.();
      throw new ApiError(401, 0, t('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'));
    }
  }

  throw new ApiError(
    response.status,
    body?.errorCode ?? (body as unknown as { errorcode?: number } | null)?.errorcode ?? 0,
    body?.message ?? t('Lỗi không xác định ({status})', { status: response.status })
  );
}

// ---------------------------------------------------------------------------
// API Client Instances (Factory)
// ---------------------------------------------------------------------------

/**
 * Class bọc apiRequest giúp tạo ra các Instance dùng chung cho mỗi service.
 * Cung cấp sẵn các helper methods: get, post, put, delete.
 */
class ApiClient {
  constructor(private service: ServiceType) { }

  async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    return apiRequest<T>(endpoint, options, this.service);
  }

  async get<T>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'bodyData'>) {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  async post<T>(endpoint: string, bodyData?: unknown, options?: Omit<RequestOptions, 'method' | 'bodyData'>) {
    return this.request<T>(endpoint, { ...options, method: 'POST', bodyData });
  }

  async put<T>(endpoint: string, bodyData?: unknown, options?: Omit<RequestOptions, 'method' | 'bodyData'>) {
    return this.request<T>(endpoint, { ...options, method: 'PUT', bodyData });
  }

  async patch<T>(endpoint: string, bodyData?: unknown, options?: Omit<RequestOptions, 'method' | 'bodyData'>) {
    return this.request<T>(endpoint, { ...options, method: 'PATCH', bodyData });
  }

  async delete<T>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'bodyData'>) {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  /** POST multipart/form-data — Content-Type do fetch tự sinh kèm boundary */
  async upload<T>(endpoint: string, formData: FormData, options?: Omit<RequestOptions, 'method' | 'bodyData'>) {
    return this.request<T>(endpoint, { ...options, method: 'POST', bodyData: formData });
  }
}

// Khởi tạo các instance duy nhất để dùng cho toàn app
export const authApi = new ApiClient('auth');
export const businessApi = new ApiClient('business');
