import React from 'react';
import { Image, View } from 'react-native';
import { FundTypeArt } from '@/components/ui/FundTypeArt';
import { resolveMediaUrl } from '@/lib/format/mediaUrl';
import type { FundType } from '@/types/business/Fund';

interface FundPictureProps {
  type: FundType;
  /** URL máy chủ trả, hoặc tệp vừa chọn trên máy (`file:`, `content:`) */
  imageUri: string | null;
  /** Cạnh ảnh và cạnh hình minh hoạ */
  imageSize: number;
  artSize: number;
}

const LOCAL_URI = /^(file|content|ph|data):/i;

/** Ảnh của quỹ; chưa có ảnh → hình của loại quỹ (FR-009). Chỉ trang trí: tên quỹ luôn nằm cạnh. */
export function FundPicture({ type, imageUri, imageSize, artSize }: FundPictureProps) {
  const uri = imageUri && LOCAL_URI.test(imageUri) ? imageUri : resolveMediaUrl(imageUri);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: imageSize, height: imageSize, borderRadius: imageSize * 0.28 }}
          testID="fund-image"
        />
      ) : (
        <View testID={`fund-art-${type}`}>
          <FundTypeArt type={type} size={artSize} />
        </View>
      )}
    </View>
  );
}
