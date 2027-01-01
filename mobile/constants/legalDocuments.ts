/**
 * Văn bản pháp lý (Điều khoản dịch vụ, Chính sách bảo vệ dữ liệu cá nhân) — nội dung CHỈ nằm ở máy chủ
 * (`GET /api/Legal/{terms|privacy}?lang=vi|en`, backend `Core/Project.SoQuy.Application/Legal/Documents/*.html`).
 * App mở đúng trang web đó trong bảng trượt (`LegalDocumentSheet`) để app, web và store luôn cùng một nội dung.
 */

import { t } from '@/lib/i18n';

export type LegalDocId = 'terms' | 'privacy';

/**
 * Phiên bản văn bản người dùng đang thấy ở dòng đồng ý — gửi khi đăng ký / đăng nhập Google, Apple để máy chủ lưu.
 * PHẢI trùng `LegalConstants.CurrentVersion` ở backend; đổi cùng ngày hiệu lực trong 4 tệp HTML.
 * Máy chủ vẫn là nguồn sự thật cho việc hỏi lại (`legalVersion` trong hồ sơ).
 */
export const LEGAL_VERSION = '2027-01-01';

export function isLegalDocId(value: unknown): value is LegalDocId {
  return value === 'terms' || value === 'privacy';
}

/** Tên văn bản theo ngôn ngữ đang chọn (dòng đồng ý, Hồ sơ, cổng đồng ý, tiêu đề bảng trượt) */
export function legalDocumentTitle(doc: LegalDocId): string {
  return doc === 'terms' ? t('Điều khoản dịch vụ') : t('Chính sách bảo vệ dữ liệu cá nhân');
}
