import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { ApiError } from '@/types/ApiError';

describe('resolveErrorMessage — nhà cung cấp đăng nhập', () => {
  it('503 / 1025 → câu về dịch vụ đăng nhập, không phải "Máy chủ đang gặp sự cố"', () => {
    expect(resolveErrorMessage(new ApiError(503, 1025, ''))).toBe('Dịch vụ đăng nhập đang gặp sự cố. Hãy thử lại sau ít phút.');
  });

  it.each([500, 502, 503])('%i không có mã 1025 → vẫn là câu máy chủ', (status) => {
    expect(resolveErrorMessage(new ApiError(status, 0, ''))).toBe('Máy chủ đang gặp sự cố. Vui lòng thử lại sau.');
  });
});
