import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView, type WebViewNavigation } from 'react-native-webview';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { ErrorState } from '@/components/ui/ErrorState';
import { ErrorMessage } from '@/constants/errorMessage';
import { legalDocumentTitle } from '@/constants/legalDocuments';
import { FontFamily, Spacing, Typography } from '@/design/tokens';
import { useLegalDocumentSheet } from '@/hooks/business/useLegalDocument';
import { useLegalConsent } from '@/hooks/business/useLegalConsent';
import { t } from '@/lib/i18n';
import { stickerSquare } from '@/theme/controls';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/** Bảng chiếm gần hết màn — đọc văn bản dài như trên trình duyệt */
const SHEET_HEIGHT_RATIO = 0.88;
const ICON_SIZE = 20;

type LoadState = 'loading' | 'ready' | 'error';

/** Liên kết trong trang chuyển sang trang khác của cùng máy chủ (Điều khoản ↔ Chính sách, đổi ngôn ngữ) → mở ngay trong bảng */
function isSameOrigin(target: string, base: string): boolean {
  const origin = (u: string) => u.match(/^https?:\/\/[^/]+/i)?.[0]?.toLowerCase();
  return !!origin(target) && origin(target) === origin(base);
}

/**
 * Bảng trượt đọc văn bản pháp lý: hiển thị ĐÚNG trang web của máy chủ (`GET /api/Legal/{doc}?lang=`) trong WebView, nên app,
 * web và store dùng chung một nội dung. Có nút mở bằng trình duyệt; mất mạng → báo lỗi + "Thử lại".
 * Liên kết ra ngoài (mailto:, trang khác) mở bằng ứng dụng của hệ thống. Gắn MỘT lần ở `app/_layout` (sau `LegalConsentGate`
 * để nằm trên cổng đồng ý); mở bằng `openLegalDocument(doc)`.
 */
export function LegalDocumentSheet({ insideConsentGate = false }: { insideConsentGate?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { height } = useWindowDimensions();
  const { doc, url, close } = useLegalDocumentSheet();
  const { needsConsent } = useLegalConsent();
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => setLoadState('loading'), [url]);

  const openExternal = (target: string) => {
    Linking.openURL(target).catch(() => undefined);
  };

  const handleNavigation = (request: WebViewNavigation): boolean => {
    if (!url || isSameOrigin(request.url, url)) return true;
    openExternal(request.url);
    return false;
  };

  return (
    <BottomSheet
      visible={doc !== null && needsConsent === insideConsentGate}
      onClose={close}
      style={[styles.sheet, { height: height * SHEET_HEIGHT_RATIO }]}
      testID="legal-document-sheet"
    >
      {doc && url ? (
        <>
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={2} accessibilityRole="header">
              {legalDocumentTitle(doc)}
            </Text>
            <Pressable
              onPress={() => openExternal(url)}
              accessibilityRole="button"
              accessibilityLabel={t('Mở trong trình duyệt')}
              style={styles.iconButton}
              testID="legal-document-open-browser"
            >
              <Ionicons name="open-outline" size={ICON_SIZE} color={colors.brand.textOnDark} />
            </Pressable>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel={t('Đóng')}
              style={styles.iconButton}
              testID="legal-document-close"
            >
              <Ionicons name="close" size={ICON_SIZE} color={colors.brand.textOnDark} />
            </Pressable>
          </View>
          <View style={styles.frame}>
            {loadState === 'error' ? (
              <View style={styles.center}>
                <ErrorState
                  message={ErrorMessage.legal.loadFailed}
                  onRetry={() => {
                    setLoadState('loading');
                    setAttempt((n) => n + 1);
                  }}
                />
              </View>
            ) : (
              <WebView
                key={`${url}#${attempt}`}
                source={{ uri: url }}
                style={styles.web}
                onLoad={() => setLoadState('ready')}
                onError={() => setLoadState('error')}
                onHttpError={() => setLoadState('error')}
                onShouldStartLoadWithRequest={handleNavigation}
                setSupportMultipleWindows={false}
                testID="legal-document-web"
              />
            )}
            {loadState === 'loading' ? (
              <View style={styles.loading} pointerEvents="none">
                <ActivityIndicator color={colors.brand.primary} accessibilityLabel={t('Đang tải văn bản')} />
              </View>
            ) : null}
          </View>
        </>
      ) : null}
    </BottomSheet>
  );
}

const useStyles = makeStyles((c) => ({
  sheet: {
    gap: Spacing[3],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  title: {
    flex: 1,
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.lg,
  },
  iconButton: {
    ...stickerSquare(c, Spacing.minTouchTarget),
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    flex: 1,
    borderRadius: Spacing[4],
    overflow: 'hidden',
    backgroundColor: c.brand.background,
  },
  web: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  loading: {
    ...({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const),
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
}));
