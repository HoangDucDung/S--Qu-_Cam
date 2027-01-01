/**
 * Service: Business — hồ sơ người dùng (/api/User).
 * Mỗi nhóm tính năng mới của Business API → một file riêng cạnh file này, export thêm ở `lib/api/index.ts`.
 *
 * Lỗi được ném dưới dạng ApiError:
 *   - 401 → Chưa đăng nhập / token hết hạn (tự động clear token)
 *   - 422 → BusinessException (dữ liệu không hợp lệ, nghiệp vụ thất bại)
 *   - 400 → Validation lỗi
 *   - 404 → Không tìm thấy resource
 */
import { businessApi } from '@/lib/apiClient';
import type { AuthProvider } from '@/types/auths/AuthProvider';
import type { UserProfile } from '@/types/auths/UserProfile';
import type { UpdateProfileInfoInput } from '@/types/business/UpdateProfileInfoInput';

// ---------------------------------------------------------------------------
// Hồ sơ (/api/User)
// ---------------------------------------------------------------------------

/**
 * Lấy profile của user đang đăng nhập.
 *
 * @throws ApiError(401) — Chưa đăng nhập
 */
export async function fetchMyProfile(): Promise<UserProfile> {
  return toUserProfile(await businessApi.get<any>('/User'));
}

/**
 * Lưu "Thông tin chung": họ tên + số điện thoại (null = xoá số). Trả hồ sơ sau khi lưu.
 *
 * @throws ApiError(422) — Số điện thoại sai định dạng / đã có tài khoản khác dùng
 */
export async function updateProfileInfo(input: UpdateProfileInfoInput): Promise<UserProfile> {
  return toUserProfile(await businessApi.put<any>('/User', input));
}

export async function getAppleLinkStatus(): Promise<{ linked: boolean }> {
  return businessApi.get('/User/apple-status');
}

/**
 * Xoá HẲN tài khoản đang đăng nhập + toàn bộ dữ liệu — DELETE /User.
 * Không khôi phục được. Thành công thì phiên trên máy cũng hết hiệu lực (máy chủ đã xoá refresh token).
 *
 * @throws ApiError(401) — 1003 tài khoản không còn / chưa đăng nhập
 */
export async function deleteMyAccount(code?: string | null): Promise<{ appleRevocationRequired: boolean } | undefined> {
  return businessApi.delete('/User', code ? { headers: { 'X-Apple-Authorization-Code': code } } : undefined);
}

/** `["Google", "Apple"]` → giá trị app biết; bỏ qua giá trị lạ. Máy chủ chưa trả → undefined */
function toLoginProviders(value: unknown): AuthProvider[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const known: readonly AuthProvider[] = ['google', 'apple'];
  return known.filter((provider) => value.some((item) => typeof item === 'string' && item.toLowerCase() === provider));
}

/** `UserInfoDto` của backend → `UserProfile` (chấp nhận cả tên trường cũ) */
function toUserProfile(data: any): UserProfile {
  return {
    id: data.userId || data.id || '',
    username: data.userName || data.username || '',
    displayName: data.fullName || data.displayName || '',
    email: data.email || '',
    avatarUrl: data.avatarUrl || null,
    bio: data.bio || null,
    isPublic: data.isPublic ?? true,
    createdAt: data.createdAt || new Date().toISOString(),
    loginProviders: toLoginProviders(data.loginProviders),
    phoneNumber: typeof data.phoneNumber === 'string' && data.phoneNumber ? data.phoneNumber : null,
    // máy chủ cũ không trả → undefined → app không hỏi đồng ý
    legalVersion: typeof data.legalVersion === 'string' && data.legalVersion ? data.legalVersion : undefined,
    legalAcceptedVersion: typeof data.legalAcceptedVersion === 'string' && data.legalAcceptedVersion ? data.legalAcceptedVersion : null,
  };
}

/**
 * Đồng ý Điều khoản sử dụng + Chính sách phiên bản hiện hành — PUT /User/legal-acceptance. Trả hồ sơ mới.
 *
 * @throws ApiError(409) — 3131 phiên bản đã cũ (máy chủ vừa đổi) → tải lại hồ sơ rồi hỏi lại
 */
export async function acceptLegal(version: string): Promise<UserProfile> {
  return toUserProfile(await businessApi.put<any>('/User/legal-acceptance', { version }));
}

/**
 * Đổi ảnh đại diện — PUT /User/avatar (multipart, field `avatar`). Máy chủ lưu vào thư mục của chính
 * người đăng nhập và trả hồ sơ mới; `avatarUrl` là đường dẫn tương đối (`/media/avatars/…`) → hiển thị qua `resolveMediaUrl`.
 *
 * @throws ApiError(401) — Chưa đăng nhập / 1003 tài khoản không còn
 * @throws ApiError(422) — 3011 không có tệp · 3006 sai định dạng · 3007 quá 5 MB
 */
export async function updateProfileAvatar(input: FormData): Promise<UserProfile> {
  return toUserProfile(
    await businessApi.put<any>('/User/avatar', input, { headers: { 'Content-Type': 'multipart/form-data' } })
  );
}
