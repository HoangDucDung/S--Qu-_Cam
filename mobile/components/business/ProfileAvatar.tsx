import React from 'react';
import { View, Text, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, Typography, Radius, FontFamily } from '@/design/tokens';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';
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

/** Avatar tròn Ø80 + nút máy ảnh vàng ở góc dưới-phải (`profile.svg`) */
export function ProfileAvatar({
  avatarUrl,
  fallbackInitial,
  isUploading,
  onPickPress,
  size = Spacing.profileAvatarSize,
}: ProfileAvatarProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.28) };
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
          <ActivityIndicator color={colors.brand.primary} />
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

/** Bo góc avatar ≈ 28% cạnh (ô vuông sticker) */
const AVATAR_RADIUS = Math.round(Spacing.profileAvatarSize * 0.28);

const useStyles = makeStyles((c) => ({
  // B+: avatar ô vuông bo góc viền mực + bóng cứng
  avatar: {
    width: Spacing.profileAvatarSize,
    height: Spacing.profileAvatarSize,
    borderRadius: AVATAR_RADIUS,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c, 2),
  },
  // Chưa có ảnh: nền vàng gà con + chữ cái đầu
  fallback: {
    backgroundColor: c.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    color: c.brand.onAccent,
    fontFamily: FontFamily.display,
    fontSize: Typography.size['2xl'],
  },
  uploading: {
    ...StyleSheet.absoluteFill,
    borderRadius: AVATAR_RADIUS,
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
    borderColor: c.brand.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
}));
