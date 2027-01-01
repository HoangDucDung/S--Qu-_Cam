import React from 'react';
import { Button } from '@/components/ui/Button';
import { useDemoSignIn } from '@/hooks/auths/useDemoSignIn';
import { t } from '@/lib/i18n';

/** Nút phụ vào app bằng dữ liệu giả. Nơi dùng phải bọc trong `__DEV__` */
export function DemoSignInButton({ disabled }: { disabled?: boolean }) {
  const signInDemo = useDemoSignIn();
  return (
    <Button
      variant="ghost"
      title={t('Vào thử (dữ liệu giả)')}
      accessibilityLabel={t('Vào thử (dữ liệu giả)')}
      onPress={signInDemo}
      disabled={disabled}
      testID="login-demo"
    />
  );
}
