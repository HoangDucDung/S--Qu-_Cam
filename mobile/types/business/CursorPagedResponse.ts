export interface CursorPagedResponse<T> {
  items: T[];
  /** null khi không còn trang tiếp theo */
  nextCursor: number | null;
}
