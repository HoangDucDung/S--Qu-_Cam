import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Spacing } from '@/design/tokens';
import { useAppleSignInAvailable } from '@/hooks/auths/useAppleSignInAvailable';
import { makeStyles } from '@/theme/makeStyles';
import { STICKER_SHADOW_OFFSET } from '@/theme/controls';
import { AppleLoginButton } from '@/components/auths/AppleLoginButton';
import { GoogleLoginButton } from '@/components/auths/GoogleLoginButton';

interface SocialLoginRowProps {
  disabled?: boolean;
  /** Kiểu nút Google do màn đăng nhập hoặc đăng ký cung cấp. */
  buttonStyle?: StyleProp<ViewStyle>;
}

/**
 * Xếp dọc hai nút với nhãn theo ngôn ngữ của ứng dụng.
 * Máy không hỗ trợ Apple (Android, iOS cũ) → chỉ còn nút Google full-width "Tiếp tục với Google".
 */
export function SocialLoginRow({ disabled = false, buttonStyle }: SocialLoginRowProps): React.ReactElement {
  const styles = useStyles();
  const appleAvailable = useAppleSignInAvailable();

  if (!appleAvailable) {
    return <GoogleLoginButton disabled={disabled} style={buttonStyle} />;
  }

  return (
    <View style={styles.row} testID="social-login-row">
      <AppleLoginButton disabled={disabled} />
      <GoogleLoginButton disabled={disabled} style={[buttonStyle, styles.pairedGoogle]} iconSize={18} />
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    // Bù phần bóng của nút chính để khoảng trống nhìn thấy đều nhau.
    marginTop: STICKER_SHADOW_OFFSET,
    gap: Spacing[2],
  },
  pairedGoogle: {
    marginTop: 0,
    height: Spacing.authButtonHeight,
    borderRadius: Spacing.authButtonHeight / 2,
    borderWidth: 1,
  },
}));
