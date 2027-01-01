export class ApiError extends Error {
  public readonly httpStatus: number;
  public readonly errorCode: number;
  constructor(httpStatus: number, errorCode: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.httpStatus = httpStatus;
    this.errorCode = errorCode;
  }
  get isUnauthorized(): boolean { return this.httpStatus === 401; }
  get isBusinessError(): boolean { return this.httpStatus === 422; }
  get isServerError(): boolean { return this.httpStatus >= 500; }
}
