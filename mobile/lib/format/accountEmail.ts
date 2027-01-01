import { t } from '@/lib/i18n';
import type { AuthProvider } from '@/types/auths/AuthProvider';

const APPLE_RELAY_DOMAIN = '@privaterelay.appleid.com';

/**
 * Email hiện cho người dùng. Địa chỉ trung gian của Apple không có nghĩa với họ → "Email được Apple ẩn".
 * Rỗng: Apple → câu như trên; Google hoặc không rõ → null (ẩn dòng).
 */
export function accountEmailLabel(email: string | null | undefined, providers: readonly AuthProvider[] = []): string | null {
  const value = email?.trim() ?? '';
  if (value.toLowerCase().endsWith(APPLE_RELAY_DOMAIN)) return t('Email được Apple ẩn');
  if (value) return value;
  return providers.includes('apple') ? t('Email được Apple ẩn') : null;
}
