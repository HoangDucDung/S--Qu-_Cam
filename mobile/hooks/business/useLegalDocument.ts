import { legalDocumentUrl } from '@/lib/api/business/legal';
import { useLanguage } from '@/lib/i18n';
import { useLegalDocumentStore } from '@/store/business/legalDocumentStore';
import type { LegalDocId } from '@/constants/legalDocuments';

/** Mở văn bản pháp lý trong bảng trượt chung (gọi được ngoài component) */
export function openLegalDocument(doc: LegalDocId): void {
  useLegalDocumentStore.getState().open(doc);
}

/** Văn bản đang mở + địa chỉ trang web theo ngôn ngữ đang chọn — cho `LegalDocumentSheet` */
export function useLegalDocumentSheet() {
  const doc = useLegalDocumentStore((s) => s.doc);
  const close = useLegalDocumentStore((s) => s.close);
  const language = useLanguage();
  return { doc, url: doc ? legalDocumentUrl(doc, language) : null, close };
}
