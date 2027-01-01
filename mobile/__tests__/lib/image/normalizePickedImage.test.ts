import {
  UPLOAD_MAX_SIDE,
  needsReencode,
  normalizePickedImage,
  resizeFor,
} from '@/lib/image/normalizePickedImage';
import { IMAGE_LIMITS, resolveImageMimeType } from '@/lib/format/validateImageAsset';

jest.mock('expo-image-manipulator');
jest.mock('expo-file-system');

const manipulator = jest.requireMock('expo-image-manipulator') as {
  __calls: { resize: unknown[]; save: unknown[] };
  __resetCalls: () => void;
};
const fileSystem = jest.requireMock('expo-file-system') as { __sizes: Map<string, number> };

const MB = 1024 * 1024;

beforeEach(() => {
  manipulator.__resetCalls();
  fileSystem.__sizes.clear();
});

describe('needsReencode', () => {
  it('JPEG / PNG / WebP nhỏ, đã biết dung lượng → giữ nguyên (không phân biệt hoa thường)', () => {
    expect(needsReencode({ uri: 'a.jpg', mimeType: 'image/jpeg', fileSize: MB, width: 2000, height: 1500 })).toBe(false);
    expect(needsReencode({ uri: 'a.PNG', fileSize: MB, width: 800, height: 800 })).toBe(false);
    expect(needsReencode({ uri: 'a', mimeType: 'IMAGE/WEBP', fileSize: MB })).toBe(false);
  });

  it('HEIC / HEIF (mọi kiểu hoa thường), quá 5 MB, chưa rõ dung lượng, cạnh dài > 2560 → mã hoá lại', () => {
    expect(needsReencode({ uri: 'a.heic', fileSize: MB })).toBe(true);
    expect(needsReencode({ uri: 'IMG_1.HEIC', fileSize: MB })).toBe(true);
    expect(needsReencode({ uri: 'a', mimeType: 'image/HEIF', fileSize: MB })).toBe(true);
    expect(needsReencode({ uri: 'a.jpg', mimeType: 'image/jpeg', fileSize: 6 * MB })).toBe(true);
    expect(needsReencode({ uri: 'a.jpg', mimeType: 'image/jpeg', fileSize: null })).toBe(true);
    expect(needsReencode({ uri: 'a.jpg', mimeType: 'image/jpeg', fileSize: MB, width: 8160, height: 6120 })).toBe(true);
  });
});

describe('resizeFor', () => {
  it('ép cạnh dài về 2560, giữ tỉ lệ; ảnh đã nhỏ → không resize', () => {
    expect(resizeFor(8160, 6120)).toEqual({ width: UPLOAD_MAX_SIDE });
    expect(resizeFor(6120, 8160)).toEqual({ height: UPLOAD_MAX_SIDE });
    expect(resizeFor(1200, 900)).toBeNull();
    expect(resizeFor(null, null)).toEqual({ width: UPLOAD_MAX_SIDE });
  });
});

describe('normalizePickedImage', () => {
  it('ảnh Samsung HEIC 1,7 MB, 50 MP → JPEG thu nhỏ, dung lượng mới → qua kiểm tra 5 MB', async () => {
    fileSystem.__sizes.set('file:///prepared.jpg', 1.2 * MB);
    const heic = { uri: 'file:///DCIM/20261210_101010.HEIC', fileName: '20261210_101010.HEIC', mimeType: 'image/heic', fileSize: 1.7 * MB, width: 8160, height: 6120 };

    const result = await normalizePickedImage(heic);

    expect(manipulator.__calls.resize).toEqual([{ width: UPLOAD_MAX_SIDE }]);
    expect(manipulator.__calls.save).toEqual([{ format: 'jpeg', compress: 0.8 }]);
    expect(result).toMatchObject({ uri: 'file:///prepared.jpg', fileName: '20261210_101010.jpg', mimeType: 'image/jpeg', fileSize: 1.2 * MB });
    expect(resolveImageMimeType(result)).toBe('image/jpeg');
    expect(result.fileSize!).toBeLessThanOrEqual(IMAGE_LIMITS.maxFileSizeBytes);
  });

  it('ảnh JPEG nhỏ → giữ nguyên, không xử lý', async () => {
    const jpg = { uri: 'file:///a.jpg', mimeType: 'image/jpeg', fileSize: MB, width: 1600, height: 1200 };
    expect(await normalizePickedImage(jpg)).toBe(jpg);
    expect(manipulator.__calls.save).toEqual([]);
  });
});
