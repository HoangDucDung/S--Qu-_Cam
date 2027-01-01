import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Text,
  Image,
  ActivityIndicator,
  Platform,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type * as GoogleSignInModule from '@react-native-google-signin/google-signin';
import { Spacing, Radius, Typography } from '@/design/tokens';
import { useAuth } from '@/hooks/auths/useAuth';
import { IS_EXPO_GO } from '@/constants/runtime';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { t, tk } from '@/lib/i18n';
import { GuardedPressable } from '@/components/ui/GuardedPressable';

const GOOGLE_LOGO = require('@/assets/google-g.png');

/**
 * Nạp thư viện Google Sign-In an toàn: Expo Go không có module native → không `require`; bản build cài trên máy
 * thiếu module `RNGoogleSignin` (APK / dev client build trước khi có thư viện) → `require` ném Invariant Violation
 * ngay khi nạp, bắt lại để màn đăng nhập không crash. Cả hai trường hợp nút vẫn hiện nhưng báo không hỗ trợ.
 */
function loadGoogleSignIn(): typeof GoogleSignInModule | null {
  if (IS_EXPO_GO) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@react-native-google-signin/google-signin') as typeof GoogleSignInModule;
  } catch {
    return null;
  }
}

const GoogleSignInLib = loadGoogleSignIn();

const EXPO_GO_UNSUPPORTED_MESSAGE =
  tk('Đăng nhập Google chưa hỗ trợ khi chạy bằng Expo Go. Hãy dùng email/mật khẩu hoặc bản development build.');

const NATIVE_MISSING_MESSAGE =
  tk('Bản cài này thiếu module đăng nhập Google. Hãy dùng email/mật khẩu hoặc cài bản build mới.');

const NOT_CONFIGURED_MESSAGE =
  tk('Đăng nhập Google chưa được cấu hình. Hãy dùng email/mật khẩu.');

/** Lấy từ `.env` (xem `.env.example`) — để trống = chưa cấu hình */
const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const IS_GOOGLE_CONFIGURED = !!GOOGLE_WEB_CLIENT_ID && (Platform.OS !== 'ios' || !!GOOGLE_IOS_CLIENT_ID);

interface GoogleSignInResultShape {
  idToken?: string | null;
  data?: { idToken?: string | null } | null;
}

interface GoogleSignInErrorShape {
  code?: string;
  message?: string;
}

interface GoogleLoginButtonProps {
  /** Disable nút từ bên ngoài (vd: khi đang đăng nhập email/password) */
  disabled?: boolean;
  /**
   * Compact — nút nhỏ 115×30px cạnh nhau với Facebook (theo Figma Auth screens).
   * Truyền backgroundColor để khớp từng màn hình (trắng = login, xám = register).
   */
  compact?: boolean;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
  /** Chữ trên nút full-width (mặc định "Tiếp tục với Google"); nằm cạnh nút Apple thì dùng nhãn ngắn "Google" */
  label?: string;
}

export function GoogleLoginButton({
  disabled = false,
  compact = false,
  iconSize = 20,
  backgroundColor,
  style,
  label,
}: GoogleLoginButtonProps): React.ReactElement {
  const { colors } = useTheme();
  const styles = useStyles();
  const { googleLogin, isGoogleLoading, setErrorMessage } = useAuth();

  const pressInProgress = useRef(false);
  const [isGooglePromptPending, setIsGooglePromptPending] = useState(false);
  const isBusy = isGoogleLoading || isGooglePromptPending;
  const isDisabled = disabled || isBusy;

  useEffect(() => {
    if (!GoogleSignInLib || !IS_GOOGLE_CONFIGURED) return;
    GoogleSignInLib.GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
      iosClientId: GOOGLE_IOS_CLIENT_ID,
      offlineAccess: false,
    });
  }, []);

  const handlePress = async (): Promise<void> => {
    if (isDisabled || pressInProgress.current) return;
    if (!GoogleSignInLib) {
      setErrorMessage(t(IS_EXPO_GO ? EXPO_GO_UNSUPPORTED_MESSAGE : NATIVE_MISSING_MESSAGE));
      return;
    }
    if (!IS_GOOGLE_CONFIGURED) {
      setErrorMessage(t(NOT_CONFIGURED_MESSAGE));
      return;
    }
    const { GoogleSignin, statusCodes } = GoogleSignInLib;
    pressInProgress.current = true;
    setIsGooglePromptPending(true);
    try {
      setErrorMessage(null);
      let restore = false;
      if (GoogleSignin.hasPreviousSignIn?.()) {
        const choice = await new Promise<'restore' | 'interactive' | 'cancel'>((resolve) => {
          Alert.alert(t('Đăng nhập với Google'), t('Bạn muốn tiếp tục với tài khoản Google đã dùng?'), [
            { text: t('Hủy'), style: 'cancel', onPress: () => resolve('cancel') },
            { text: t('Dùng tài khoản khác'), onPress: () => resolve('interactive') },
            { text: t('Tiếp tục với tài khoản cũ'), onPress: () => resolve('restore') },
          ], { cancelable: true, onDismiss: () => resolve('cancel') });
        });
        if (choice === 'cancel') return;
        restore = choice === 'restore';
      }
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      let userInfo: GoogleSignInResultShape | null = null;
      if (restore) {
        try {
          userInfo = (await GoogleSignin.signInSilently()) as GoogleSignInResultShape;
        } catch {
          // Phiên Google cũ không còn dùng được.
        }
      }
      if (!(userInfo?.data?.idToken ?? userInfo?.idToken)) {
        const result = await GoogleSignin.signIn();
        if (result?.type === 'cancelled') return;
        userInfo = result as GoogleSignInResultShape;
      }
      const idToken = userInfo?.data?.idToken ?? userInfo?.idToken;

      if (!idToken) {
        setErrorMessage(t('Không thể lấy token xác thực từ Google. Vui lòng thử lại.'));
        return;
      }

      googleLogin(idToken);
    } catch (error: unknown) {
      const err = error as GoogleSignInErrorShape;
      if (err?.code === statusCodes.SIGN_IN_CANCELLED) return;
      if (err?.code === statusCodes.IN_PROGRESS) return;
      if (err?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setErrorMessage(t('Google Play Services không khả dụng trên thiết bị này.'));
        return;
      }
      setErrorMessage(err?.message ?? t('Đăng nhập Google thất bại. Vui lòng thử lại.'));
    } finally {
      pressInProgress.current = false;
      setIsGooglePromptPending(false);
    }
  };

  if (compact) {
    const bg = backgroundColor ?? colors.auth.socialButtonBg;
    return (
      <GuardedPressable
        style={({ pressed }) => [
          styles.compactButton,
          { backgroundColor: bg },
          style,
          isDisabled && styles.buttonDisabled,
          pressed && styles.buttonPressed,
        ]}
        onPress={handlePress}
        disabled={disabled}
        busy={isBusy}
        accessibilityLabel={t('Đăng nhập với Google')}
        accessibilityRole="button"
      >
        {isBusy ? (
          <ActivityIndicator color={colors.googleBlue} size="small" />
        ) : (
          <View style={styles.compactContent}>
            <Image source={GOOGLE_LOGO} accessible={false} style={{ width: 15, height: 15 }} />
            <Text style={styles.compactLabel}>Google</Text>
          </View>
        )}
      </GuardedPressable>
    );
  }

  // Full-width variant (giữ lại cho tương thích ngược nếu cần)
  return (
    <GuardedPressable
      style={({ pressed }) => [
        styles.fullButton,
        style,
        isDisabled && styles.buttonDisabled,
        pressed && styles.buttonPressed,
      ]}
      onPress={handlePress}
      disabled={disabled}
      busy={isBusy}
      accessibilityLabel={t('Tiếp tục với Google')}
      accessibilityRole="button"
    >
      {isBusy ? (
        <ActivityIndicator color={colors.bgBase} size="small" />
      ) : (
        <View style={styles.fullContent}>
          <Image source={GOOGLE_LOGO} accessible={false} style={{ width: iconSize, height: iconSize }} />
          <Text style={styles.fullLabel} numberOfLines={1}>
            {label ?? t('Tiếp tục với Google')}
          </Text>
        </View>
      )}
    </GuardedPressable>
  );
}

const useStyles = makeStyles((c) => ({
  // ── Compact variant (Figma Auth screens) ──────────────────────────────────
  compactButton: {
    width: Spacing.socialButtonWidth,
    height: Spacing.socialButtonHeight,
    borderRadius: Radius.social,
    borderWidth: 1,
    borderColor: c.auth.socialButtonBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1],
  },
  compactLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs,
    color: c.textOnWhite,
  },

  // ── Full-width variant ────────────────────────────────────────────────────
  fullButton: {
    backgroundColor: c.white,
    borderRadius: Radius.lg,
    height: Spacing.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing[4],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  fullContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.iconGap,
  },
  fullLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: Typography.size.base,
    color: c.textOnWhite,
  },

  // ── Shared states ─────────────────────────────────────────────────────────
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonPressed: {
    opacity: 0.85,
  },
}));
