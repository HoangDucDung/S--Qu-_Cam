import { create } from 'zustand';
import type { LegalDocId } from '@/constants/legalDocuments';

/**
 * Văn bản pháp lý đang mở trong bảng trượt chung (`LegalDocumentSheet` gắn MỘT lần ở `app/_layout`).
 * Mở được từ mọi nơi: dòng đồng ý ở Đăng nhập / Đăng ký, Hồ sơ, cổng đồng ý. Không persist.
 */
interface LegalDocumentState {
  doc: LegalDocId | null;
  open: (doc: LegalDocId) => void;
  close: () => void;
}

export const useLegalDocumentStore = create<LegalDocumentState>((set) => ({
  doc: null,
  open: (doc) => set({ doc }),
  close: () => set({ doc: null }),
}));
