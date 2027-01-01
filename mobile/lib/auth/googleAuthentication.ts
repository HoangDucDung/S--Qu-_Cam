import { Platform } from 'react-native';
import type * as GoogleSignInModule from '@react-native-google-signin/google-signin';
import { IS_EXPO_GO } from '@/constants/runtime';
import { ProviderSignInError } from '@/lib/auth/providerSignInError';
import type { GoogleCredential } from '@/types/auths/ProviderCredential';

/**
 * Nạp thư viện an toàn: Expo Go và bản cài build trước khi có thư viện đều thiếu module native → `require` ném lỗi
 * ngay khi nạp, bắt lại để màn đăng nhập không crash.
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

/**
 * Mở bảng chọn tài khoản Google. Luôn `signOut` trước để lần nào cũng được chọn — người dùng chung máy không vào nhầm
 * tài khoản cũ.
 *
 * @returns null khi người dùng huỷ
 * @throws ProviderSignInError
 */
export async function signInWithGoogle(): Promise<GoogleCredential | null> {
  if (!GoogleSignInLib) throw new ProviderSignInError('google', IS_EXPO_GO ? 'expoGo' : 'missingModule');
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!webClientId || (Platform.OS === 'ios' && !iosClientId)) throw new ProviderSignInError('google', 'notConfigured');

  const { GoogleSignin, statusCodes } = GoogleSignInLib;
  try {
    GoogleSignin.configure({ webClientId, iosClientId, offlineAccess: false });
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    await GoogleSignin.signOut();
    const result = await GoogleSignin.signIn();
    if (result.type === 'cancelled') return null;
    const token = result.data.idToken;
    if (!token) throw new ProviderSignInError('google', 'failed');
    return { provider: 'google', token };
  } catch (error: unknown) {
    if (error instanceof ProviderSignInError) throw error;
    const code = (error as { code?: string } | null)?.code;
    if (code === statusCodes.SIGN_IN_CANCELLED || code === statusCodes.IN_PROGRESS) return null;
    throw new ProviderSignInError('google', code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE ? 'playServices' : 'failed');
  }
}
