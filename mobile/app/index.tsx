import { View, ActivityIndicator } from 'react-native';
import { Redirect, useIsFocused } from 'expo-router';

import { useHasSession } from '@/hooks/auths/useHasSession';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

export default function Index() {
  const { colors } = useTheme();
  const styles = useStyles();
  // Khôi phục phiên: đã có token lưu sẵn → vào thẳng Home, ngược lại → Login.
  // Token hết hạn sẽ do interceptor refresh + force-logout xử lý ở lần gọi API đầu.
  const status = useHasSession();
  // expo-router 58: mở link sâu (VD soquy://profile-info) vẫn dựng màn này bên dưới —
  // chỉ chuyển hướng khi chính nó đang hiển thị, không cướp màn người dùng vừa mở
  const isFocused = useIsFocused();

  // Đang đọc token trong AsyncStorage → giữ màn loading gọn
  if (status === 'loading') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.brand.primary} />
      </View>
    );
  }

  if (!isFocused) return null;

  return <Redirect href={status === 'authed' ? '/(tabs)' : '/auth/login'} />;
}

const useStyles = makeStyles((c) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.brand.background,
  },
}));
