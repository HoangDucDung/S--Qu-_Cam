import { resolveMediaUrl, toMediaOrigin } from '@/lib/format/mediaUrl';

describe('toMediaOrigin', () => {
  it('bỏ hậu tố /api', () => {
    expect(toMediaOrigin('http://host:5377/api')).toBe('http://host:5377');
  });

  it('bỏ hậu tố /api/ có dấu gạch cuối', () => {
    expect(toMediaOrigin('http://host:5377/api/')).toBe('http://host:5377');
  });

  it('giữ nguyên khi không có /api', () => {
    expect(toMediaOrigin('http://host:5377')).toBe('http://host:5377');
  });
});

describe('resolveMediaUrl', () => {
  it('ghép đường dẫn tương đối với origin của business service', () => {
    expect(resolveMediaUrl('/media/x.jpg', 'http://host:5377/api')).toBe(
      'http://host:5377/media/x.jpg'
    );
  });

  it('thêm dấu / khi đường dẫn tương đối thiếu', () => {
    expect(resolveMediaUrl('media/x.jpg', 'http://host:5377/api')).toBe(
      'http://host:5377/media/x.jpg'
    );
  });

  it('giữ nguyên URL tuyệt đối http/https', () => {
    expect(resolveMediaUrl('https://cdn.example.com/x.jpg', 'http://host:5377/api')).toBe(
      'https://cdn.example.com/x.jpg'
    );
    expect(resolveMediaUrl('http://cdn.example.com/x.jpg', 'http://host:5377/api')).toBe(
      'http://cdn.example.com/x.jpg'
    );
  });

  it('null, chuỗi rỗng hoặc toàn khoảng trắng → null', () => {
    expect(resolveMediaUrl(null, 'http://host:5377/api')).toBeNull();
    expect(resolveMediaUrl('', 'http://host:5377/api')).toBeNull();
    expect(resolveMediaUrl('   ', 'http://host:5377/api')).toBeNull();
  });
});
