/**
 * Barrel export — API Services
 *
 * Sử dụng:
 *   import { login, register } from '@/lib/api';           // Auth service
 *   import { fetchMyProfile } from '@/lib/api';                // Business service
 */
export * from './auths/auth';
export * as authService from './auths/auth';

export * from './business/business';
export * as businessService from './business/business';

export * from './business/funds';
