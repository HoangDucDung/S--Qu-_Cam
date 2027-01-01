/**
 * Chuẩn hoá ảnh vừa chọn / chụp TRƯỚC khi kiểm tra định dạng & dung lượng.
 *
 * Vì sao: máy Samsung / iPhone lưu ảnh HEIC (≈ 1–2 MB) ở độ phân giải rất cao (50–200 MP). Picker đổi sang JPEG ở độ
 * phân giải gốc → file vượt 5 MB dù ảnh gốc nhỏ; còn ảnh giữ HEIC thì máy chủ không nhận (chỉ JPEG / PNG / WebP, máy
 * chủ dò theo nội dung tệp). → Ảnh khác JPEG / PNG / WebP, quá lớn, chưa rõ dung lượng hoặc cạnh dài > 2560 px được thu
 * nhỏ (giữ tỉ lệ) và mã hoá lại JPEG. Định dạng / đuôi tệp so KHÔNG phân biệt hoa thường (`.HEIC`, `image/HEIF`…).
 */
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { IMAGE_LIMITS, resolveImageMimeType, type PickedAsset } from '@/lib/format/validateImageAsset';

/** Cạnh dài tối đa của ảnh tải lên — đủ nét cho màn hình điện thoại, JPEG 0.8 thường < 1,5 MB */
export const UPLOAD_MAX_SIDE = 2560;
export const UPLOAD_JPEG_QUALITY = 0.8;

/** Ảnh có cần thu nhỏ / mã hoá lại JPEG không */
export function needsReencode(asset: PickedAsset): boolean {
  if (!resolveImageMimeType(asset)) return true; // HEIC / HEIF / định dạng lạ
  if (asset.fileSize == null || asset.fileSize > IMAGE_LIMITS.maxFileSizeBytes) return true;
  return Math.max(asset.width ?? 0, asset.height ?? 0) > UPLOAD_MAX_SIDE;
}

/** Kích thước resize giữ tỉ lệ: chỉ ép cạnh dài về `UPLOAD_MAX_SIDE`; không biết cỡ / đã nhỏ → không resize */
export function resizeFor(width?: number | null, height?: number | null): { width: number } | { height: number } | null {
  if (!width || !height) return { width: UPLOAD_MAX_SIDE };
  if (Math.max(width, height) <= UPLOAD_MAX_SIDE) return null;
  return width >= height ? { width: UPLOAD_MAX_SIDE } : { height: UPLOAD_MAX_SIDE };
}

function jpegFileName(asset: PickedAsset): string | null {
  const base = asset.fileName?.replace(/\.[^.]*$/, '');
  return base ? `${base}.jpg` : null;
}

function fileSizeOf(uri: string): number | null {
  try {
    const size = new File(uri).size;
    return typeof size === 'number' && size > 0 ? size : null;
  } catch {
    return null;
  }
}

/** Ảnh đã hợp lệ → giữ nguyên; ngược lại thu nhỏ + JPEG. Lỗi xử lý → trả ảnh gốc (bước kiểm tra sẽ báo lỗi) */
export async function normalizePickedImage(asset: PickedAsset): Promise<PickedAsset> {
  if (!needsReencode(asset)) return asset;
  try {
    const context = ImageManipulator.manipulate(asset.uri);
    // Không biết cỡ ảnh → vẫn ép cạnh ngang 2560 (ảnh nhỏ hơn bị phóng nhẹ, chấp nhận được)
    const size = resizeFor(asset.width, asset.height);
    if (size) context.resize(size);
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: UPLOAD_JPEG_QUALITY });
    return {
      uri: saved.uri,
      fileName: jpegFileName(asset),
      mimeType: 'image/jpeg',
      fileSize: fileSizeOf(saved.uri),
      width: saved.width,
      height: saved.height,
    };
  } catch {
    return asset;
  }
}
