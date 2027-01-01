import { SERVICE_URLS } from '@/constants/api';
import type { LegalDocId } from '@/constants/legalDocuments';
import type { Language } from '@/store/languageStore';

/**
 * Địa chỉ trang văn bản pháp lý công khai của Business API (`[AllowAnonymous]`, trả `text/html`).
 * Mở bằng WebView / trình duyệt, KHÔNG gọi qua `apiClient` (không phải JSON, không cần token).
 */
export function legalDocumentUrl(doc: LegalDocId, language: Language): string {
  return `${SERVICE_URLS.business}/Legal/${doc}?lang=${language}`;
}
