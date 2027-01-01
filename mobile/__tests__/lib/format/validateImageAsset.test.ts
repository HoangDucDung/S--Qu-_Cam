import { resolveImageMimeType } from '@/lib/format/validateImageAsset';

describe('resolveImageMimeType', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('chấp nhận %s', (mimeType) => {
    expect(resolveImageMimeType({ uri: 'x', mimeType })).toBe(mimeType);
  });

  it('image/jpg được chuẩn hoá thành image/jpeg', () => {
    expect(resolveImageMimeType({ uri: 'x', mimeType: 'image/jpg' })).toBe('image/jpeg');
  });

  it('thiếu mimeType → suy từ đuôi tệp', () => {
    expect(resolveImageMimeType({ uri: 'file:///photo.PNG' })).toBe('image/png');
    expect(resolveImageMimeType({ uri: 'file:///x', fileName: 'y.webp' })).toBe('image/webp');
  });

  it('HEIC hoặc định dạng lạ → null', () => {
    expect(resolveImageMimeType({ uri: 'x', mimeType: 'image/heic' })).toBeNull();
    expect(resolveImageMimeType({ uri: 'file:///photo.heic' })).toBeNull();
    expect(resolveImageMimeType({ uri: 'file:///noext' })).toBeNull();
  });
});
