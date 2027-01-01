import React from 'react';
import { View, Text, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, Typography, Radius, FontFamily } from '@/design/tokens';
import { STICKER_BORDER } from '@/theme/controls';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { t } from '@/lib/i18n';
import { resolveMediaUrl } from '@/lib/format/mediaUrl';
import { GuardedPressable } from '@/components/ui/GuardedPressable';

interface ProfileAvatarProps {
  avatarUrl: string | null;
  /** Chữ cái đầu hiện khi chưa có ảnh */
  fallbackInitial: string;
  /** Đang tải ảnh lên → spinner phủ avatar + khoá nút máy ảnh (FR-014) */
  isUploading: boolean;
  /** Trả Promise → nút khoá tới khi chọn + tải ảnh xong */
  onPickPress: () => unknown;
  /** Cạnh ô avatar (mặc định `Spacing.profileAvatarSize`) */
  size?: number;
}

/** Bù để vùng chạm nút máy ảnh (Ø26) đạt tối thiểu 44×44 */
const CAMERA_HIT_SLOP = (Spacing.minTouchTarget - Spacing.profileCameraButtonSize) / 2;

/** Avatar tròn + nút máy ảnh ở góc dưới-phải */
export function ProfileAvatar({
  avatarUrl,
  fallbackInitial,
  isUploading,
  onPickPress,
  size = Spacing.profileAvatarSize,
}: ProfileAvatarProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const box = { width: size, height: size, borderRadius: size / 2 };
  const uri = resolveMediaUrl(avatarUrl);
  return (
    <View style={{ width: size, height: size }}>
      {uri ? (
        <Image source={{ uri }} style={[styles.avatar, box]} />
      ) : (
        <View style={[styles.avatar, box, styles.fallback]}>
          <Text style={styles.initial}>{fallbackInitial}</Text>
        </View>
      )}

      {isUploading ? (
        <View style={[styles.avatar, box, styles.uploading]} testID="profile-avatar-uploading">
          <ActivityIndicator color={colors.brand.link} />
        </View>
      ) : null}

      <GuardedPressable
        testID="profile-avatar-camera"
        onPress={onPickPress}
        busy={isUploading}
        hitSlop={CAMERA_HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel={t('Đổi ảnh đại diện')}
        style={({ pressed }) => [styles.cameraButton, pressed && styles.pressed]}
      >
        <Ionicons
          name="camera-outline"
          size={Spacing.profileCameraIconSize}
          color={colors.brand.textOnDark}
        />
      </GuardedPressable>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  avatar: {
    width: Spacing.profileAvatarSize,
    height: Spacing.profileAvatarSize,
    borderRadius: Radius.full,
  },
  // Chưa có ảnh: nền mực + chữ cái đầu
  fallback: {
    backgroundColor: c.brand.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    color: c.brand.onInk,
    fontFamily: FontFamily.display,
    fontSize: Typography.size['2xl'],
  },
  uploading: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radius.full,
    backgroundColor: c.brand.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraButton: {
    position: 'absolute',
    right: -Spacing[2],
    bottom: -Spacing[2],
    width: Spacing.profileCameraButtonSize,
    height: Spacing.profileCameraButtonSize,
    borderRadius: Radius.full,
    backgroundColor: c.brand.surface,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
}));
