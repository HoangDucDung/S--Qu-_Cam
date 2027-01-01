import { ApiError } from '@/types/ApiError';
import { ErrorCode } from '@/constants/errorCode';
import { ErrorMessage } from '@/constants/errorMessage';

/**
 * Bảng tra mã lỗi → thông báo, dựng từ ErrorCode/ErrorMessage để luôn khớp 1-1.
 * Lưu HÀM đọc (không lưu chuỗi) để thông báo theo ngôn ngữ lúc hiển thị, không phải lúc nạp file.
 */
/** Mã kiểm tra dữ liệu 107–111: máy chủ gửi câu cụ thể theo trường (tiếng Việt) */
const VALIDATION_FIELD_CODES: ReadonlySet<number> = new Set([
  ErrorCode.validation.fieldRequired,
  ErrorCode.validation.fieldTooLong,
  ErrorCode.validation.fieldTooShort,
  ErrorCode.validation.fieldInvalidFormat,
  ErrorCode.validation.fieldOutOfRange,
]);

const MESSAGE_BY_CODE: ReadonlyMap<number, () => string> = new Map<number, () => string>([
  [ErrorCode.configSectionNotFound, () => ErrorMessage.configSectionNotFound],
  [ErrorCode.contentIsEmpty, () => ErrorMessage.contentIsEmpty],
  [ErrorCode.validation.invalidRequest, () => ErrorMessage.system.invalidRequest],
  ...(Object.keys(ErrorCode.auth) as (keyof typeof ErrorCode.auth)[]).map(
    (key) => [ErrorCode.auth[key], () => ErrorMessage.auth[key]] as [number, () => string]
  ),
  ...(Object.keys(ErrorCode.business) as (keyof typeof ErrorCode.business)[]).map(
    (key) => [ErrorCode.business[key], () => ErrorMessage.business[key]] as [number, () => string]
  ),
]);

/**
 * Chuyển lỗi bất kỳ thành thông báo tiếng Việt hiển thị cho người dùng.
 * Thứ tự ưu tiên: lỗi mạng → nhà cung cấp đăng nhập lỗi (503 / 1025) → lỗi 5xx → mã nghiệp vụ đã biết → message máy chủ → thông báo chung.
 */
export function resolveErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return ErrorMessage.system.unknown;

  if (error.httpStatus === 0) return ErrorMessage.system.network;
  if (error.errorCode === ErrorCode.auth.externalProviderUnavailable) return ErrorMessage.auth.externalProviderUnavailable;
  if (error.httpStatus >= 500) return ErrorMessage.system.server;

  const known = MESSAGE_BY_CODE.get(error.errorCode);
  if (known) return known();

  // Sai attribute DTO (400): câu của máy chủ đã nêu đúng trường + giới hạn; thiếu câu → câu chung
  if (VALIDATION_FIELD_CODES.has(error.errorCode)) return error.message || ErrorMessage.system.invalidRequest;

  return error.message || ErrorMessage.system.unknown;
}

/** true khi lỗi là ApiError mang đúng mã nghiệp vụ */
export function hasErrorCode(error: unknown, code: number): boolean {
  return error instanceof ApiError && error.errorCode === code;
}
