import { SERVICE_URLS } from '@/constants/api';

/** Origin phục vụ file tĩnh của business service: bỏ hậu tố `/api` khỏi base URL */
export function toMediaOrigin(serviceBaseUrl: string): string {
  return serviceBaseUrl.replace(/\/+$/, '').replace(/\/api$/i, '');
}

/**
 * Máy chủ trả URL ảnh dạng tương đối (`/media/avatars/...`) — `<Image>` không tải được.
 * Ghép với origin của business service; URL đã tuyệt đối thì giữ nguyên.
 */
export function resolveMediaUrl(
  path: string | null | undefined,
  serviceBaseUrl: string = SERVICE_URLS.business
): string | null {
  const trimmed = path?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${toMediaOrigin(serviceBaseUrl)}${normalizedPath}`;
}
