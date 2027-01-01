/**
 * Response trả về từ các endpoint auth của backend (AuthResponseDto).
 * Field khớp 1-1 (camelCase) với AuthResponseDto.cs:
 *   AccessToken → accessToken, RefreshToken → refreshToken, UserId → userId...
 */
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  userId: string;
  fullName: string;
  email: string;
  requiresTwoFactor: boolean;
  roles: string[];
}
