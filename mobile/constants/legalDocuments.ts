/**
 * Văn bản pháp lý (Điều khoản sử dụng, Chính sách quyền riêng tư) — nội dung CHỈ nằm ở máy chủ
 * (`GET /api/Legal/{terms|privacy}?lang=vi|en`, backend `Core/Project.SoQuy.Application/Legal/Documents/*.html`).
 * App mở đúng trang web đó trong bảng trượt (`LegalDocumentSheet`) để app, web và store luôn cùng một nội dung.
 */

import { t } from '@/lib/i18n';

export type LegalDocId = 'terms' | 'privacy';

/**
 * Phiên bản dự phòng khi tạo tài khoản mà máy chủ cũ không trả `legalVersion`. Nguồn sự thật là máy chủ:
 * `AuthResponse.legalVersion` lúc tạo tài khoản, `legalVersion` trong hồ sơ cho việc hỏi lại.
 */
export const LEGAL_VERSION = '2027-01-01';

export function isLegalDocId(value: unknown): value is LegalDocId {
  return value === 'terms' || value === 'privacy';
}

/** Tên văn bản theo ngôn ngữ đang chọn (dòng đồng ý, Hồ sơ, cổng đồng ý, tiêu đề bảng trượt) */
export function legalDocumentTitle(doc: LegalDocId): string {
  return doc === 'terms' ? t('Điều khoản sử dụng') : t('Chính sách quyền riêng tư');
}
