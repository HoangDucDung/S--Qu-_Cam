/**
 * Cấu hình URL cho các Microservices
 */

const AUTH_SERVICE_URL = process.env.EXPO_PUBLIC_AUTH_API_URL ?? 'http://10.0.2.2:5362/api';
const BUSINESS_SERVICE_URL = process.env.EXPO_PUBLIC_BUSINESS_API_URL ?? 'http://10.0.2.2:5377/api';

export const SERVICE_URLS = {
  auth: AUTH_SERVICE_URL,
  business: BUSINESS_SERVICE_URL,
} as const;

export type ServiceType = keyof typeof SERVICE_URLS;
