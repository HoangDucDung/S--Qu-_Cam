export interface ApiResponse<T = void> {
  isSuccess: boolean;
  errorCode: number;
  message: string;
  data: T | null;
}
