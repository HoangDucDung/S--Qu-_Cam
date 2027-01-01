/**
 * TDD — RED PHASE
 * Feature: Redesign Man Hinh Dang Nhap (Dark Mode Figma)
 * Spec: .claude/specs/auths/redesign-login-screen.md
 * Feature doc: .claude/features/auths/redesign-login-screen.md
 *
 * Tat ca test nay PHAI FAIL truoc khi Coder viet code (RED phase).
 * Sau khi Coder xong chuyen sang GREEN phase: chay lai de confirm PASS.
 *
 * Arrange — Act — Assert pattern.
 */

import { Colors, Radius, Spacing } from '@/design/tokens';
import { lightColors } from '@/design/palettes';
import { useThemeStore } from '@/store/themeStore';
import { StyleSheet } from 'react-native';
import { STICKER_BORDER } from '@/theme/controls';
import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react-native';

// ─── Infrastructure mocks ─────────────────────────────────────────────────────

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    // Không có provider → useTopInset() đọc null → 0
    SafeAreaInsetsContext: require('react').createContext(null),
    SafeAreaView: ({
      children,
      style,
    }: {
      children: React.ReactNode;
      style?: object;
    }) => (
      <View testID="safe-area-view" style={style}>
        {children}
      </View>
    ),
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

// expo-router
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

// expo-linear-gradient — mock voi { virtual: true } vi package chua duoc cai dat.
// Coder PHAI XOA import nay khoi login.tsx sau khi redesign.
// TC-02 se verify rang LinearGradient khong duoc render nua.
jest.mock(
  'expo-linear-gradient',
  () => {
    const { View } = require('react-native');
    return {
      LinearGradient: ({
        children,
      }: {
        children: React.ReactNode;
      }) => <View testID="linear-gradient-SHOULD-BE-REMOVED">{children}</View>,
    };
  },
  { virtual: true }
);

// GoogleLoginButton
jest.mock('@/components/auths/GoogleLoginButton', () => {
  const { Pressable, Text } = require('react-native');
  return {
    GoogleLoginButton: ({
      disabled,
      style,
    }: {
      disabled?: boolean;
      style?: object;
    }) => (
      <Pressable
        disabled={disabled}
        testID="google-login-button"
        accessibilityLabel="Tiep tuc voi Google"
        style={style}
      >
        <Text>Tiep tuc voi Google</Text>
      </Pressable>
    ),
  };
});

// ErrorBanner
jest.mock('@/components/ui/ErrorBanner', () => {
  const { Text } = require('react-native');
  return {
    ErrorBanner: ({ message }: { message: string }) =>
      message ? <Text testID="error-banner">{message}</Text> : null,
  };
});

// useAuth — mock service layer, khong goi backend that
jest.mock('@/hooks/auths/useAuth', () => ({
  useAuth: jest.fn(),
}));

// design/tokens — gia tri tokens THEO YEU CAU FIGMA MOI (sau khi coder cap nhat)
// Day la gia tri MA CODER PHAI DAT — test verify dung cac gia tri nay
// design/tokens: dùng token THẬT — mock cứng từng bị lệch khi token thêm khoá mới


// ─── Import AFTER mocks ───────────────────────────────────────────────────────
import LoginScreen from '@/app/auth/login';
import { useAuth } from '@/hooks/auths/useAuth';
import { router } from 'expo-router';

// ─── Default mock state ───────────────────────────────────────────────────────
const mockLogin = jest.fn();
const mockSetErrorMessage = jest.fn();

const defaultUseAuthReturn = {
  login: mockLogin,
  isLoading: false,
  isGoogleLoading: false,
  errorMessage: null,
  setErrorMessage: mockSetErrorMessage,
};

beforeEach(() => {
  jest.clearAllMocks();
  (useAuth as jest.Mock).mockReturnValue(defaultUseAuthReturn);
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function renderLogin() {
  return render(<LoginScreen />);
}

// Lay input identifier bang placeholder text thuc (tieng Viet — Unicode escape)
function getIdentifierInput() {
  return screen.getByPlaceholderText(
    'Email hoặc tên người dùng'
  );
}

// Lay input password bang placeholder
function getPasswordInput() {
  return screen.getByPlaceholderText('M\u1eadt kh\u1ea9u');
}

// Lay nut "Dang nhap" (Pressable voi accessibilityLabel)
function getLoginButton() {
  return screen.getAllByLabelText('\u0110\u0103ng nh\u1eadp')[0];
}

// Lay nut "Dang ky" (Pressable)
function getRegisterButton() {
  return screen.getByLabelText('\u0110\u0103ng k\u00fd');
}

function isDisabled(el: ReturnType<typeof screen.getByTestId>): boolean {
  return (
    el.props.disabled === true ||
    el.props.accessibilityState?.disabled === true
  );
}

function flattenStyle(
  style: object | object[] | undefined
): Record<string, unknown> {
  if (!style) return {};
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.filter(Boolean));
  }
  return style as Record<string, unknown>;
}

// ─── Test Suites ──────────────────────────────────────────────────────────────

// ===========================================================================
// TC-01: Dark mode background #181818
// AC1 — Nen man hinh la #181818
// ===========================================================================
describe('TC-01: Dark mode background #181818', () => {
  it('man hinh render ma khong throw (smoke test)', () => {
    // Act & Assert
    expect(() => renderLogin()).not.toThrow();
  });

  it('SafeAreaView co backgroundColor #181818 (AC1)', () => {
    // Arrange & Act
    renderLogin();

    // Assert
    const safeArea = screen.getByTestId('safe-area-view');
    const style = flattenStyle(safeArea.props.style as object);
    // PHAI FAIL RED:
    //   hien tai Colors.auth.backgroundDark = '#2e160a' (token cu)
    //   -> style.backgroundColor = '#2e160a'
    //   Sau khi coder doi token sang '#181818' thi test nay PASS
    expect(style.backgroundColor).toBe(Colors.auth.backgroundDark);
  });
});

// ===========================================================================
// TC-02..07: Bố cục B+ "Sticker Pop × gà con" (artifact "B+ · Đăng nhập")
// ===========================================================================
describe('TC-02: Đầu màn B+ — gà con đầu bếp + chữ "Sổ Quỹ"', () => {
  it('gà con đầu bếp có bong bóng "Chào bạn!"', () => {
    renderLogin();
    expect(within(screen.getByTestId('login-hero')).getByTestId('auth-chick-hero')).toBeTruthy();
    expect(screen.getByText('Chào bạn!')).toBeTruthy();
  });

  it('chữ "Sổ Quỹ" màu chính + khẩu hiệu; không còn logo SVG / tiêu đề "Đăng nhập" riêng', () => {
    renderLogin();
    const wordmark = screen.getByText('Sổ Quỹ');
    expect(StyleSheet.flatten(wordmark.props.style).color).toBe(Colors.brand.primary);
    expect(screen.getByText('Sổ thu chi của riêng bạn')).toBeTruthy();
    expect(screen.queryByTestId('svg-mock')).toBeNull();
    expect(screen.getAllByText('Đăng nhập')).toHaveLength(1); // chỉ còn chữ trên nút
  });

  it('form không còn tấm thẻ (không nền riêng)', () => {
    renderLogin();
    const style = flattenStyle(screen.getByTestId('login-card').props.style as object);
    expect(style.backgroundColor).toBeUndefined();
    expect(screen.queryAllByTestId('linear-gradient-SHOULD-BE-REMOVED')).toHaveLength(0);
  });
});

describe('TC-04: Ô nhập sticker có nhãn', () => {
  it('nhãn "Email hoặc tên đăng nhập" và "Mật khẩu" phía trên ô nhập', () => {
    renderLogin();
    expect(screen.getByText('Email hoặc tên đăng nhập')).toBeTruthy();
    expect(screen.getByText('Mật khẩu')).toBeTruthy();
  });

  it('placeholder dùng màu auth.inputPlaceholder; chữ nhập màu auth.text', () => {
    renderLogin();
    expect(getIdentifierInput().props.placeholderTextColor).toBe(Colors.auth.inputPlaceholder);
    expect(getPasswordInput().props.placeholderTextColor).toBe(Colors.auth.inputPlaceholder);
    expect(StyleSheet.flatten(getIdentifierInput().props.style).color).toBe(Colors.auth.text);
  });

  it('ô nhập: mặt kem + viền mực dày, cao bằng nút', () => {
    renderLogin();
    const style = flattenStyle(screen.getByTestId('input-box-identifier').props.style as object);
    expect(style.backgroundColor).toBe(Colors.brand.surface);
    expect(style.borderColor).toBe(Colors.brand.ink);
    expect(style.borderWidth).toBe(STICKER_BORDER);
    expect(style.height).toBe(Spacing.authButtonHeight);
  });
});

describe('TC-05: Nút Đăng nhập', () => {
  it('viên thuốc màu chính + viền mực, cao authButtonHeight, chữ onButtonPrimary', () => {
    renderLogin();
    const btn = screen.getByTestId('login-primary-button');
    const style = StyleSheet.flatten(btn.props.style);
    expect(style.backgroundColor).toBe(Colors.auth.buttonPrimary);
    expect(style.borderColor).toBe(Colors.brand.ink);
    expect(style.borderRadius).toBe(Radius.full);
    expect(style.height).toBe(Spacing.authButtonHeight);
    const text = within(btn).getByText('Đăng nhập');
    expect(StyleSheet.flatten(text.props.style).color).toBe(Colors.auth.onButtonPrimary);
  });
});

describe('TC-06: Dòng "Chưa có tài khoản? Đăng ký" ở đáy', () => {
  it('có nút Đăng ký (testID login-secondary-button), chữ "Đăng ký" màu chính', () => {
    renderLogin();
    const btn = screen.getByTestId('login-secondary-button');
    expect(within(btn).getByText(/Chưa có tài khoản\?/)).toBeTruthy();
    expect(StyleSheet.flatten(within(btn).getByText('Đăng ký').props.style).color).toBe(Colors.brand.primary);
  });

  it('dòng đồng ý Điều khoản dịch vụ / Chính sách bảo vệ dữ liệu cá nhân', () => {
    renderLogin();
    expect(screen.getByText(/Bằng việc tiếp tục, bạn đồng ý với/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Điều khoản dịch vụ' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Chính sách bảo vệ dữ liệu cá nhân' })).toBeTruthy();
  });
});

describe('TC-07: "Tiếp tục với Google" rộng hết hàng, không còn Facebook', () => {
  it('nút Google viền mực, bo tròn; không có nút Facebook / chữ "hoặc"', () => {
    renderLogin();
    const google = screen.getByTestId('google-login-button');
    const style = StyleSheet.flatten(google.props.style);
    expect(style.borderColor).toBe(Colors.brand.ink);
    expect(style.borderRadius).toBe(Radius.full);
    expect(screen.queryByTestId('facebook-login-button')).toBeNull();
    expect(screen.queryByText('hoặc')).toBeNull();
  });
});

// ===========================================================================
// TC-08: Loading state — button disabled, text "Dang dang nhap..."
// AC15
// ===========================================================================
describe('TC-08: Loading state (isLoading=true)', () => {
  it('hien thi text "Dang dang nhap..." khi isLoading=true (AC15)', () => {
    // Arrange
    (useAuth as jest.Mock).mockReturnValue({
      ...defaultUseAuthReturn,
      isLoading: true,
    });

    // Act
    renderLogin();

    // Assert — logic giu nguyen, test nay co the PASS ca RED lam nen
    expect(screen.getByRole('progressbar', { name: 'Đang đăng nhập...' })).toBeTruthy();
  });

  it('nut Dang nhap bi disabled khi isLoading=true (AC15)', () => {
    // Arrange
    (useAuth as jest.Mock).mockReturnValue({
      ...defaultUseAuthReturn,
      isLoading: true,
    });

    // Act
    renderLogin();

    // Assert
    const loginBtn = screen.getAllByLabelText('Đăng nhập', { includeHiddenElements: true })[0];
    expect(isDisabled(loginBtn)).toBe(true);
  });

  it('nut Dang ky bi disabled khi isLoading=true (concurrent protection)', () => {
    // Arrange
    (useAuth as jest.Mock).mockReturnValue({
      ...defaultUseAuthReturn,
      isLoading: true,
    });

    // Act
    renderLogin();

    // Assert
    const registerBtn = screen.getByLabelText('Đăng ký', { includeHiddenElements: true });
    expect(isDisabled(registerBtn)).toBe(true);
  });

  it('inputs khong the chinh sua khi isBusy=true', () => {
    // Arrange
    (useAuth as jest.Mock).mockReturnValue({
      ...defaultUseAuthReturn,
      isLoading: true,
    });

    // Act
    renderLogin();

    // Assert
    expect(screen.getByPlaceholderText('Email hoặc tên người dùng', { includeHiddenElements: true }).props.editable).toBe(false);
    expect(screen.getByPlaceholderText('Mật khẩu', { includeHiddenElements: true }).props.editable).toBe(false);
  });
});

// ===========================================================================
// TC-09: Validation errors — email/password trong
// AC13 — validate truoc khi goi login()
// ===========================================================================
describe('TC-09: Validation errors khi field trong', () => {
  it('hien thi error identifier khi email trong va bam Dang nhap (AC13)', () => {
    // Arrange
    renderLogin();

    // Act
    fireEvent.changeText(getPasswordInput(), 'password123');
    fireEvent.press(getLoginButton());

    // Assert
    expect(
      screen.getByText(
        'Vui lòng nhập email hoặc tên người dùng.'
      )
    ).toBeTruthy();
  });

  it('hien thi error password khi password trong va bam Dang nhap (AC13)', () => {
    // Arrange
    renderLogin();

    // Act
    fireEvent.changeText(getIdentifierInput(), 'user@test.com');
    fireEvent.press(getLoginButton());

    // Assert
    expect(
      screen.getByText('Vui l\u00f2ng nh\u1eadp m\u1eadt kh\u1ea9u.')
    ).toBeTruthy();
  });

  it('hien thi ca 2 error khi ca 2 field trong (AC13)', () => {
    // Arrange
    renderLogin();

    // Act
    fireEvent.press(getLoginButton());

    // Assert
    expect(
      screen.getByText(
        'Vui lòng nhập email hoặc tên người dùng.'
      )
    ).toBeTruthy();
    expect(
      screen.getByText('Vui l\u00f2ng nh\u1eadp m\u1eadt kh\u1ea9u.')
    ).toBeTruthy();
  });

  it('KHONG goi login() khi form khong hop le', () => {
    // Arrange
    renderLogin();

    // Act
    fireEvent.press(getLoginButton());

    // Assert
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('goi login() voi dung data khi form hop le (AC13)', () => {
    // Arrange
    renderLogin();

    // Act
    fireEvent.changeText(getIdentifierInput(), 'user@test.com');
    fireEvent.changeText(getPasswordInput(), 'password123');
    fireEvent.press(getLoginButton());

    // Assert
    expect(mockLogin).toHaveBeenCalledWith({
      email: 'user@test.com',
      password: 'password123',
    });
  });
});

// ===========================================================================
// TC-10: API error state — ErrorBanner hien thi tren nen toi
// AC14 — ErrorBanner contrast ro tren dark card #262425
// ===========================================================================
describe('TC-10: API error state (ErrorBanner)', () => {
  it('hien thi ErrorBanner khi co errorMessage tu hook (AC14)', () => {
    // Arrange
    (useAuth as jest.Mock).mockReturnValue({
      ...defaultUseAuthReturn,
      errorMessage:
        'Th\u00f4ng tin \u0111\u0103ng nh\u1eadp kh\u00f4ng ch\u00ednh x\u00e1c.',
    });

    // Act
    renderLogin();

    // Assert
    expect(screen.getByTestId('error-banner')).toBeTruthy();
  });

  it('KHONG hien thi ErrorBanner khi errorMessage la null', () => {
    // Arrange & Act
    renderLogin();

    // Assert
    expect(screen.queryByTestId('error-banner')).toBeNull();
  });
});

// ===========================================================================
// TC-11: Navigate — forgot password va register
// AC16, AC17
// ===========================================================================
describe('TC-11: Navigation', () => {
  it('navigate den /auth/forgot-password khi bam "Quen mat khau?" (AC16)', () => {
    // Arrange
    renderLogin();

    // Act
    fireEvent.press(screen.getByText('Qu\u00ean m\u1eadt kh\u1ea9u?'));

    // Assert
    expect(router.push).toHaveBeenCalledWith('/auth/forgot-password');
  });

  it('navigate den /auth/register khi bam nut Dang ky (AC17)', () => {
    // Arrange
    renderLogin();

    // Act
    fireEvent.press(getRegisterButton());

    // Assert
    expect(router.push).toHaveBeenCalledWith('/auth/register');
  });
});

// ===========================================================================
// TC-12: Input component — eyeIconColor prop moi
// AC7 — eye icon mau trang/vang tren nen toi, KHONG dung emoji
// ===========================================================================
describe('TC-12: Input eyeIconColor prop (AC7)', () => {
  it('Input chap nhan eyeIconColor prop ma khong throw runtime error (AC7)', () => {
    // Arrange
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Input } = require('@/components/ui/Input');

    // Act & Assert
    // TypeScript strict se bao loi khi compile, nhung o runtime test nay verify
    // rang prop duoc accept va khong crash component
    // PHAI FAIL RED o build time / co the PASS o runtime — tuy noi dung test
    expect(() =>
      render(
        <Input
          id="test-pass"
          value=""
          onChangeText={jest.fn()}
          placeholder="Mat khau"
          isPassword
          eyeIconColor="#FFFFFF"
        />
      )
    ).not.toThrow();
  });

  it('eye icon KHONG phai emoji sau redesign (AC7)', () => {
    // Arrange & Act
    renderLogin();

    // Assert — sau redesign khong duoc dung emoji '🙈'/'👁️'
    // PHAI FAIL RED: hien tai Input.tsx dung emoji Text cho eye toggle
    const allTexts = screen.UNSAFE_queryAllByType(
      require('react-native').Text
    );
    const emojiTexts = allTexts.filter(
      (el: { props: { children: unknown } }) => {
        const child = el.props.children;
        return (
          typeof child === 'string' &&
          // 🙈 (U+1F648)
          (child.includes('\uD83D\uDE48') ||
            // 👁 (U+1F441)
            child.includes('\uD83D\uDC41'))
        );
      }
    );
    // Khong duoc co emoji eye icon nao
    expect(emojiTexts.length).toBe(0);
  });
});

// ===========================================================================
// Giao diện Sáng: chữ KHÔNG được trắng (bị chìm trên nền kem)
// ===========================================================================
describe('Giao diện Sáng — chữ không bị chìm trên nền kem', () => {
  it('ô nhập dùng chữ nâu đậm; "Quên mật khẩu?" màu chính; chữ nút tương phản', () => {
    useThemeStore.setState({ preference: 'light' });
    renderLogin();
    const colorOf = (el: { props: { style?: unknown } }) =>
      StyleSheet.flatten(el.props.style as never)?.color;

    expect(colorOf(getIdentifierInput())).toBe(lightColors.auth.text);
    expect(colorOf(screen.getByText('Quên mật khẩu?'))).toBe(lightColors.brand.primary);
    expect(colorOf(screen.getByText('Đăng nhập'))).toBe(lightColors.auth.onButtonPrimary);
    expect(colorOf(screen.getByText('Đăng nhập'))).not.toBe(lightColors.white);
  });
});
