/** Định dạng ảnh máy chủ nhận */
export type ImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

/** Khớp Config/storage.json của Business service */
export const IMAGE_LIMITS = {
  maxFileSizeBytes: 5 * 1024 * 1024,
} as const;

/** Ảnh vừa chọn từ thư viện/máy ảnh (tập con của ImagePickerAsset) */
export interface PickedAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  /** Cỡ ảnh (px) — để thu nhỏ ảnh quá lớn trước khi tải lên (`normalizePickedImage`) */
  width?: number | null;
  height?: number | null;
}

const MIME_BY_EXTENSION: Record<string, ImageMimeType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const ALLOWED_MIME = new Set<string>(Object.values(MIME_BY_EXTENSION));

function extensionOf(path: string): string {
  const clean = path.split('?')[0];
  const dot = clean.lastIndexOf('.');
  return dot >= 0 ? clean.slice(dot + 1).toLowerCase() : '';
}

/** mimeType do picker trả về; thiếu thì suy từ đuôi tệp (không phân biệt hoa thường: `.JPG`, `IMAGE/PNG`). Không hỗ trợ → null */
export function resolveImageMimeType(asset: PickedAsset): ImageMimeType | null {
  const declared = asset.mimeType?.trim().toLowerCase();
  if (declared) {
    const normalized = declared === 'image/jpg' ? 'image/jpeg' : declared;
    return ALLOWED_MIME.has(normalized) ? (normalized as ImageMimeType) : null;
  }
  const ext = extensionOf(asset.fileName || asset.uri);
  return MIME_BY_EXTENSION[ext] ?? null;
}
