import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { ApiError } from '@/types/ApiError';
import { ErrorCode } from '@/constants/errorCode';
import { ErrorMessage } from '@/constants/errorMessage';

const biz = (code: number) => new ApiError(422, code, 'server message');

describe('resolveErrorMessage', () => {
  it('lỗi không phải ApiError → thông báo chung', () => {
    expect(resolveErrorMessage(new Error('x'))).toBe(ErrorMessage.system.unknown);
    expect(resolveErrorMessage(undefined)).toBe(ErrorMessage.system.unknown);
  });

  it('httpStatus 0 → lỗi mạng', () => {
    expect(resolveErrorMessage(new ApiError(0, 0, ''))).toBe(ErrorMessage.system.network);
  });

  it('5xx → lỗi máy chủ', () => {
    expect(resolveErrorMessage(new ApiError(500, 0, ''))).toBe(ErrorMessage.system.server);
    expect(resolveErrorMessage(new ApiError(503, 3001, ''))).toBe(ErrorMessage.system.server);
  });

  it('101 → contentIsEmpty', () => {
    expect(resolveErrorMessage(biz(ErrorCode.contentIsEmpty))).toBe(ErrorMessage.contentIsEmpty);
  });

  it.each(Object.entries(ErrorCode.auth) as [keyof typeof ErrorCode.auth, number][])(
    'mã Auth %s → thông báo tương ứng',
    (key, code) => {
      expect(resolveErrorMessage(biz(code))).toBe(ErrorMessage.auth[key]);
    }
  );

  it('1021 (không gửi được email mã xác thực) → câu tiếng Việt cụ thể, không phải message máy chủ', () => {
    expect(ErrorCode.auth.emailSendFailed).toBe(1021);
    expect(resolveErrorMessage(biz(1021))).toBe(
      'Không gửi được mã xác thực tới email của bạn. Vui lòng thử lại sau.'
    );
  });

  it.each(Object.entries(ErrorCode.business) as [keyof typeof ErrorCode.business, number][])(
    'mã Business %s → thông báo tương ứng',
    (key, code) => {
      expect(resolveErrorMessage(biz(code))).toBe(ErrorMessage.business[key]);
    }
  );

  describe('400 sai attribute DTO (mã 106–111)', () => {
    it('106 (body không đọc được) → câu chung đã dịch, không dùng câu máy chủ', () => {
      expect(resolveErrorMessage(new ApiError(400, ErrorCode.validation.invalidRequest, 'Dữ liệu gửi lên không hợp lệ.'))).toBe(
        ErrorMessage.system.invalidRequest
      );
    });

    it.each([
      ErrorCode.validation.fieldRequired,
      ErrorCode.validation.fieldTooLong,
      ErrorCode.validation.fieldTooShort,
      ErrorCode.validation.fieldInvalidFormat,
      ErrorCode.validation.fieldOutOfRange,
    ])('%i → câu cụ thể của máy chủ (nêu đúng trường + giới hạn)', (code) => {
      expect(resolveErrorMessage(new ApiError(400, code, 'Tên tối đa 200 ký tự.'))).toBe('Tên tối đa 200 ký tự.');
    });

    it('107–111 mà máy chủ không gửi câu → câu chung, không phải "Đã có lỗi xảy ra."', () => {
      expect(resolveErrorMessage(new ApiError(400, ErrorCode.validation.fieldTooLong, ''))).toBe(
        ErrorMessage.system.invalidRequest
      );
    });
  });

  it('mã lạ → dùng message của máy chủ', () => {
    expect(resolveErrorMessage(new ApiError(400, 9999, 'Lỗi gì đó'))).toBe('Lỗi gì đó');
  });

  it('mã lạ và message rỗng → thông báo chung', () => {
    expect(resolveErrorMessage(new ApiError(400, 9999, ''))).toBe(ErrorMessage.system.unknown);
  });
});
