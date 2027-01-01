/**
 * Type declarations cho Expo Public Environment Variables.
 * Mọi biến EXPO_PUBLIC_* cần được khai báo tại đây để TypeScript nhận biết.
 */

declare module '*.svg' {
  import React from 'react';
  import { SvgProps } from 'react-native-svg';
  const content: React.FC<SvgProps>;
  export default content;
}
// Ảnh raster nhập tĩnh (VD: `import chick from '@/assets/illustrations/chick-hungry.png'`) — Metro trả về
// số ID asset lúc chạy, dùng thẳng làm `source` của `Image`/`ImageBackground`.
declare module '*.png' {
  const content: number;
  export default content;
}
declare module '*.jpg' {
  const content: number;
  export default content;
}
declare module '*.jpeg' {
  const content: number;
  export default content;
}
declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_AUTH_API_URL?: string;
    EXPO_PUBLIC_BUSINESS_API_URL?: string;
    EXPO_PUBLIC_GOOGLE_CLIENT_ID?: string;
    EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?: string;
  }
}
