import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from '@/types/ApiError';
import { ApiResponse } from '@/types/ApiResponse';
import { SERVICE_URLS, ServiceType } from '@/constants/api';
import { endDemoSession, tryDemoRequest } from '@/lib/dev/demoSession';
import { t, tk } from '@/lib/i18n';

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
  endDemoSession();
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

/** Lần làm mới đang chạy — mọi request 401 cùng chờ chung, chỉ gọi máy chủ một lần */
let _refreshing: Promise<void> | null = null;
let _forceLogoutHandler: (() => void) | null = null;

/**
 * Đăng ký callback xử lý force logout.
 * Gọi từ `useForceLogout` (gắn ở `app/_layout`), để apiClient có thể
 * đưa về màn đăng nhập mà không cần import từ hooks.
 */
export function registerForceLogoutHandler(handler: () => void): void {
  _forceLogoutHandler = handler;
}

// ---------------------------------------------------------------------------
// Internal refresh (dùng fetch trực tiếp — tránh vòng lặp interceptor)
// ---------------------------------------------------------------------------

const SESSION_EXPIRED = tk('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
const NETWORK_UNAVAILABLE = tk('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.');

/** Chỉ 4xx mới nghĩa là phiên hỏng; 408 / 429 và 5xx là trục trặc tạm thời */
function isSessionRejected(status: number): boolean {
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
}

function toApiError(status: number, body: unknown): ApiError {
  const error = body as { errorCode?: number; errorcode?: number; message?: string } | null;
  return new ApiError(
    status,
    error?.errorCode ?? error?.errorcode ?? 0,
    error?.message ?? t('Lỗi không xác định ({status})', { status })
  );
}

/** Phiên hỏng thật: xoá token, báo app về màn đăng nhập */
async function _endSession(): Promise<never> {
  await clearTokens();
  _forceLogoutHandler?.();
  throw new ApiError(401, 0, t(SESSION_EXPIRED));
}

/**
 * Đổi refresh token lấy cặp token mới.
 * Mất mạng / máy chủ trục trặc → GIỮ phiên, ném lỗi để màn cho thử lại. Máy chủ từ chối (4xx) → hết phiên.
 */
async function _doRefreshToken(): Promise<void> {
  const sentRefreshToken = await getRefreshToken();
  if (!sentRefreshToken) return _endSession();

  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`${SERVICE_URLS['auth']}/auth/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Backend yêu cầu gửi kèm accessToken (đã hết hạn) để đối chiếu cặp
      body: JSON.stringify({ accessToken: await getAuthToken(), refreshToken: sentRefreshToken }),
    });
    body = await response.json().catch(() => null);
  } catch {
    throw new ApiError(0, 0, t(NETWORK_UNAVAILABLE));
  }

  // Đăng xuất (hoặc đổi tài khoản) trong lúc chờ → bỏ kết quả, không ghi lại phiên cũ
  if ((await getRefreshToken()) !== sentRefreshToken) throw new ApiError(401, 0, t('Chưa đăng nhập.'));

  if (!response.ok) {
    if (isSessionRejected(response.status)) return _endSession();
    throw toApiError(response.status, body);
  }

  const payload = body as { data?: unknown } | null;
  const tokens = (payload?.data ?? payload) as { accessToken?: string; refreshToken?: string } | null;
  // 200 mà không có token (VD trang đăng nhập của Wi-Fi công cộng) → coi như mất mạng, giữ phiên
  if (!tokens?.accessToken || !tokens.refreshToken) throw new ApiError(0, 0, t(NETWORK_UNAVAILABLE));
  await setTokens(tokens.accessToken, tokens.refreshToken);
}

/** Làm mới phiên, gộp các lời gọi đồng thời */
function _refreshSession(): Promise<void> {
  _refreshing ??= _doRefreshToken().finally(() => {
    _refreshing = null;
  });
  return _refreshing;
}

// ---------------------------------------------------------------------------
// Public auth endpoints
// ---------------------------------------------------------------------------

/**
 * Các endpoint auth công khai (không yêu cầu đăng nhập).
 * 401 trả về từ những endpoint này là LỖI NGHIỆP VỤ (token Google / Apple không hợp lệ,
 * tài khoản bị khoá…) — KHÔNG phải phiên hết hạn. Vì vậy tuyệt đối không chạy cơ chế
 * refresh-token / force-logout cho chúng, màn gọi tự hiển thị lỗi.
 */
const PUBLIC_AUTH_ENDPOINTS: readonly string[] = [
  '/auth/login/google',
  '/auth/login/apple',
  '/auth/refresh-token',
  '/auth/logout',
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
  return sendRequest<T>(endpoint, options, service, true);
}

/** `canRefresh = false`: lần gửi lại sau khi đã làm mới phiên — vẫn 401 thì trả lỗi, không lặp */
async function sendRequest<T>(
  endpoint: string,
  options: RequestOptions,
  service: ServiceType,
  canRefresh: boolean
): Promise<T> {
  // Chế độ thử (chỉ bản phát triển): trả dữ liệu giả, không gọi mạng
  const demoResponse = tryDemoRequest<T>(endpoint, options);
  if (demoResponse) return demoResponse;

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
    throw new ApiError(0, 0, t(NETWORK_UNAVAILABLE));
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

    // Endpoint auth công khai: 401 là LỖI NGHIỆP VỤ → ném thẳng để màn hiển thị
    if (isPublicAuthEndpoint(endpoint)) throw toApiError(response.status, body);

    // Không còn phiên (request gửi đi không kèm token — VD truy vấn tự làm mới chạy đúng lúc vừa đăng xuất):
    // không có gì để làm mới, KHÔNG gọi force-logout (tránh popup "Hết phiên" + nhảy màn lặp lại nhiều lần).
    const currentToken = await getAuthToken();
    if (!token || currentToken === null) {
      throw new ApiError(401, 0, t('Chưa đăng nhập.'));
    }

    if (canRefresh) {
      // Request khác vừa làm mới xong → chỉ cần gửi lại với token mới
      if (currentToken === token) await _refreshSession();
      return sendRequest<T>(endpoint, options, service, false);
    }
  }

  throw toApiError(response.status, body);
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
