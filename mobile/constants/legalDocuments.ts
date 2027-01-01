/**
 * Văn bản pháp lý (Điều khoản sử dụng, Chính sách quyền riêng tư) — nội dung CHỈ nằm ở máy chủ
 * (`GET /api/Legal/{terms|privacy}?lang=vi|en`, backend `Core/Project.SoQuy.Application/Legal/Documents/*.html`).
 * App mở đúng trang web đó trong bảng trượt (`LegalDocumentSheet`) để app, web và store luôn cùng một nội dung.
 */

import { t } from '@/lib/i18n';

export type LegalDocId = 'terms' | 'privacy';

export function isLegalDocId(value: unknown): value is LegalDocId {
  return value === 'terms' || value === 'privacy';
}

/** Tên văn bản theo ngôn ngữ đang chọn (dòng đồng ý, Hồ sơ, cổng đồng ý, tiêu đề bảng trượt) */
export function legalDocumentTitle(doc: LegalDocId): string {
  return doc === 'terms' ? t('Điều khoản sử dụng') : t('Chính sách quyền riêng tư');
}
