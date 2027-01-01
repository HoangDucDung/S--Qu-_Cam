/**
 * TDD — RED PHASE
 * Feature: Redesign Man Hinh Dang Ky — dong bo style/token voi login
 * Spec: .claude/specs/auths/redesign-register-screen.md
 * Feature doc: .claude/features/auths/redesign-register-screen.md
 *
 * Tat ca test style (AC1-AC9) PHAI FAIL truoc khi Coder sua code (RED phase).
 * Logic tests (validation, submit, navigation) co the PASS vi logic khong thay doi.
 * Sau khi Coder sua StyleSheet va them testIDs, chay lai de confirm GREEN.
 *
 * Arrange — Act — Assert pattern.
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import { Colors, Radius, Spacing } from '@/design/tokens';
import { STICKER_BORDER } from '@/theme/controls';
import { render, screen, fireEvent } from '@testing-library/react-native';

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
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(),
  },
}));

// expo-linear-gradient — can duoc render de card hien thi
jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native');
  return {
    LinearGradient: ({
      children,
      style,
    }: {
      children: React.ReactNode;
      style?: object;
    }) => (
      <View testID="register-card" style={style}>
        {children}
      </View>
    ),
  };
});

// GoogleLoginButton
jest.mock('@/components/auths/GoogleLoginButton', () => {
  const { Pressable, Text } = require('react-native');
  return {
    GoogleLoginButton: ({
      disabled,
      backgroundColor,
    }: {
      disabled?: boolean;
      compact?: boolean;
      backgroundColor?: string;
      style?: object;
    }) => (
      <Pressable
        disabled={disabled}
        testID="google-login-button"
        accessibilityLabel="Tiep tuc voi Google"
        style={{ backgroundColor }}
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

/**
 * Mock design/tokens voi cac gia tri TOKEN MOI (sau khi coder sua).
 *
 * Day la cac gia tri MA CODER PHAI DAT — test verify dung cac gia tri nay.
 * Token cu (truoc redesign):
 *   inputBox.borderRadius: Radius.lg = 14
 *   primaryButton.height:  Spacing.socialButtonHeight = 30
 *   primaryButton.borderRadius: Radius.full = 9999
 *   primaryButtonText.color: Colors.textPrimary = '#F5EDD6'
 *   card.borderRadius: Radius['2xl'] = 24
 *   dividerLine.height: 1 (literal)
 *   dividerLine: flex:1 (khong co width)
 *   divider: khong co justifyContent
 */
// design/tokens: dùng token THẬT — mock cứng từng bị lệch khi token thêm khoá mới


// ─── Import AFTER mocks ───────────────────────────────────────────────────────
import RegisterScreen from '@/app/auth/register';
import { useAuth } from '@/hooks/auths/useAuth';
import { router } from 'expo-router';

// ─── Default mock state ───────────────────────────────────────────────────────
const mockRegister = jest.fn();
const mockSetErrorMessage = jest.fn();

const defaultUseAuthReturn = {
  register: mockRegister,
  isLoading: false,
  isGoogleLoading: false,
  errorMessage: null,
  setErrorMessage: mockSetErrorMessage,
};

beforeEach(() => {
  jest.clearAllMocks();
  (useAuth as jest.Mock).mockReturnValue(defaultUseAuthReturn);
  (router.canGoBack as jest.Mock).mockReturnValue(false);
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function renderRegister() {
  return render(<RegisterScreen />);
}

function getFullNameInput() {
  return screen.getByPlaceholderText('Tên của bạn (không bắt buộc)');
}

function getEmailInput() {
  return screen.getByPlaceholderText('Email');
}

function getPasswordInput() {
  return screen.getByPlaceholderText('Mật khẩu');
}


function getRegisterButton() {
  return screen.getByLabelText('Đăng ký');
}

function getLoginLink() {
  return screen.getByLabelText('Đăng nhập');
}

/**
 * Flatten style array/object thanh 1 Record phang de assert tung property.
 * Xu ly truong hop style la mang (StyleSheet.compose hoac mang prop).
 */
function flattenStyle(
  style: object | object[] | null | undefined
): Record<string, unknown> {
  if (!style) return {};
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.filter(Boolean).map(flattenStyle));
  }
  return style as Record<string, unknown>;
}

function isElementDisabled(element: ReturnType<typeof screen.getByTestId>): boolean {
  return (
    element.props.disabled === true ||
    element.props.accessibilityState?.disabled === true
  );
}

// ─── Test Suites ──────────────────────────────────────────────────────────────

// ===========================================================================
// TC-01: Smoke test — man hinh render khong throw
// ===========================================================================
describe('TC-01: Smoke test', () => {
  it('man hinh render ma khong throw loi', () => {
    // Act & Assert
    expect(() => renderRegister()).not.toThrow();
  });

  it('hien thi tieu de "Dang ky"', () => {
    // Arrange & Act
    renderRegister();

    // Assert
    const matches = screen.getAllByText('Đăng ký');
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it('hien thi du 4 input fields', () => {
    // Arrange & Act
    renderRegister();

    // Assert
    expect(getFullNameInput()).toBeTruthy();
    expect(getEmailInput()).toBeTruthy();
    expect(getPasswordInput()).toBeTruthy();
  });
});

// ===========================================================================
// TC-02: AC1 — inputBox.height dung Spacing.inputHeight (53px)
//
// Ly do FAIL RED:
//   Hien tai: height: 53 (literal, khong phai token reference)
//   Sau redesign: height: Spacing.inputHeight = 53
//   Gia tri bang nhau, nhung test verify qua testID "register-input-box"
//   ma hien tai KHONG TON TAI trong register.tsx.
//   => Test se FAIL vi khong tim thay testID.
//
// Khi coder them testID va doi sang token: test PASS.
// ===========================================================================
// ===========================================================================
// TC-03: AC2 — inputBox.borderRadius dung Radius.input (15px)
//
// Ly do FAIL RED:
//   Hien tai: borderRadius: Radius.lg = 14
//   Sau redesign: borderRadius: Radius.input = 15
//   Mock tokens: Radius.lg = 14, Radius.input = 15
//   => Neu testID ton tai, assert 15 nhung actual la 14 -> FAIL.
//   => Neu testID khong ton tai -> FAIL vi khong tim thay element.
// ===========================================================================
describe('TC-03: AC2 — inputBox.borderRadius = Radius.input (15)', () => {
  it('inputBox.borderRadius la 15 / Radius.input (AC2)', () => {
    // Arrange & Act
    renderRegister();

    // Assert
    // PHAI FAIL RED: (1) testID khong ton tai, hoac (2) borderRadius = 14 (Radius.lg) thay vi 15
    const inputBox = screen.getByTestId('register-input-box-fullname');
    const style = flattenStyle(inputBox.props.style as object);
    expect(style.borderRadius).toBe(Radius.input);
  });

  it('inputBox.borderRadius KHONG phai 14 (Radius.lg cu)', () => {
    // Arrange & Act
    renderRegister();

    // Assert
    // PHAI FAIL RED: testID khong ton tai
    const inputBox = screen.getByTestId('register-input-box-fullname');
    const style = flattenStyle(inputBox.props.style as object);
    expect(style.borderRadius).not.toBe(14);
  });
});

// ===========================================================================
// TC-04: AC3 — primaryButton.height dung Spacing.authButtonHeight (50px)
//
// Ly do FAIL RED:
//   Hien tai: height: Spacing.socialButtonHeight = 30
//   Sau redesign: height: Spacing.authButtonHeight = 50
//   Mock tokens: socialButtonHeight = 30, authButtonHeight = 50
//   => assert height === 50 nhung actual la 30 -> FAIL.
//   => Them vao do testID "register-primary-button" chua ton tai -> FAIL som hon.
// ===========================================================================
describe('TC-04: AC3 — primaryButton.height = Spacing.authButtonHeight (50)', () => {
  it('nut "Dang ky" co testID="register-primary-button" (coder phai them)', () => {
    // Arrange & Act
    renderRegister();

    // Assert
    // PHAI FAIL RED: hien tai Pressable "Dang ky" khong co testID nay
    const btn = screen.getByTestId('register-primary-button');
    expect(btn).toBeTruthy();
  });

  it('primaryButton.height la 50 / Spacing.authButtonHeight (AC3)', () => {
    // Arrange & Act
    renderRegister();

    // Assert
    // PHAI FAIL RED:
    //   (1) testID khong ton tai, HOAC
    //   (2) height = 30 (Spacing.socialButtonHeight) thay vi 50 (Spacing.authButtonHeight)
    const btn = screen.getByTestId('register-primary-button');
    const style = flattenStyle(btn.props.style as object);
    expect(style.height).toBe(Spacing.authButtonHeight);
  });

  it('primaryButton.height KHONG phai 30 (Spacing.socialButtonHeight cu)', () => {
    // Arrange & Act
    renderRegister();

    // Assert
    // PHAI FAIL RED: testID khong ton tai
    const btn = screen.getByTestId('register-primary-button');
    const style = flattenStyle(btn.props.style as object);
    expect(style.height).not.toBe(30);
  });
});

// ===========================================================================
// TC-05: AC4 — primaryButton.borderRadius dung Radius.authCard (30px)
//
// Ly do FAIL RED:
//   Hien tai: borderRadius: Radius.full = 9999
//   Sau redesign: borderRadius: Radius.authCard = 30
//   Mock tokens: Radius.full = 9999, Radius.authCard = 30
//   => assert 30 nhung actual la 9999 -> FAIL (neu testID co).
//   => testID khong ton tai -> FAIL som hon.
// ===========================================================================
// ===========================================================================
// TC-06: AC5 — primaryButtonText.color la Colors.white ('#FFFFFF')
//
// Ly do FAIL RED:
//   Hien tai: color: Colors.textPrimary = '#F5EDD6'
//   Sau redesign: color: Colors.white = '#FFFFFF'
//   Mock tokens: textPrimary = '#F5EDD6', white = '#FFFFFF'
//   => assert '#FFFFFF' nhung actual la '#F5EDD6' -> FAIL (neu testID co).
//   => testID khong ton tai -> FAIL som hon.
// ===========================================================================
describe('TC-06: AC5 — primaryButtonText.color = Colors.white (#FFFFFF)', () => {
  it('text trong nut "Dang ky" mau #FFFFFF / Colors.white (AC5)', () => {
    // Arrange & Act
    renderRegister();

    // Assert
    // PHAI FAIL RED:
    //   (1) testID "register-primary-button" khong ton tai, HOAC
    //   (2) color = '#F5EDD6' (Colors.textPrimary) thay vi '#FFFFFF' (Colors.white)
    const btn = screen.getByTestId('register-primary-button');
    const { Text } = require('react-native');
    const textEl = btn.findByType(Text);
    const textStyle = flattenStyle(textEl.props.style as object);
    expect(textStyle.color).toBe(Colors.auth.onButtonPrimary);
  });

  it('text trong nut "Dang ky" KHONG phai mau #F5EDD6 (Colors.textPrimary cu)', () => {
    // Arrange & Act
    renderRegister();

    // Assert
    // PHAI FAIL RED: testID khong ton tai
    const btn = screen.getByTestId('register-primary-button');
    const { Text } = require('react-native');
    const textEl = btn.findByType(Text);
    const textStyle = flattenStyle(textEl.props.style as object);
    expect(textStyle.color).not.toBe('#F5EDD6');
  });
});

// ===========================================================================
// TC-07: AC6 — card.borderRadius dung Radius.authCard (30px)
//
// Ly do FAIL RED:
//   Hien tai: borderRadius: Radius['2xl'] = 24
//   Sau redesign: borderRadius: Radius.authCard = 30
//   LinearGradient mock render voi testID="register-card" va nhan style tu screen.
//   Mock tokens: '2xl' = 24, authCard = 30
//   => Neu coder dung Radius['2xl'], style.borderRadius = 24, assert 30 -> FAIL.
//
// Luu y: LinearGradient mock da nhan testID="register-card" tu mock tren.
// Nhung style cua card duoc truyen qua prop `style` cua LinearGradient.
// Test nay verify gia tri cuoi cung cua borderRadius.
// ===========================================================================
// ===========================================================================
// TC-08: AC7 — dividerLine.height = StyleSheet.hairlineWidth (KHONG phai 1)
//
// Ly do FAIL RED:
//   Hien tai: height: 1 (literal)
//   Sau redesign: height: StyleSheet.hairlineWidth (0.5 tren Retina, 1 tren non-Retina)
//   StyleSheet.hairlineWidth trong Jest/React Native test env = 1 (non-Retina).
//   Test verify khong phai qua gia tri ma qua testID chua ton tai.
//   Them vao do: test verify gia tri styleSheet.hairlineWidth (co the bang 1 trong test env)
//   nhung quan trong hon la verify testID "register-divider-line" ton tai.
// ===========================================================================
// ===========================================================================
// TC-09: AC8 — dividerLine.width = Spacing.dividerLineWidth (63px), khong co flex:1
//
// Ly do FAIL RED:
//   Hien tai: flex: 1, khong co width property
//   Sau redesign: width: Spacing.dividerLineWidth = 63, khong co flex:1
//   => assert width === 63 nhung actual khong co width property -> FAIL.
//   => assert flex la undefined nhung actual la 1 -> FAIL.
//   Them vao do testID "register-divider-line" khong ton tai -> FAIL som hon.
// ===========================================================================
// ===========================================================================
// TC-10: AC9 — divider container co justifyContent: 'center'
//
// Ly do FAIL RED:
//   Hien tai: divider khong co justifyContent property
//   Sau redesign: justifyContent: 'center' duoc them vao
//   => assert 'center' nhung actual la undefined -> FAIL.
//   Them vao do testID "register-divider" khong ton tai -> FAIL som hon.
// ===========================================================================
// ===========================================================================
// TC-15: Logic — Navigation
// ===========================================================================
describe('TC-15: Logic — Navigation', () => {
  it('goi router.replace("/auth/login") khi canGoBack=false va bam "Dang nhap"', () => {
    // Arrange
    (router.canGoBack as jest.Mock).mockReturnValue(false);
    renderRegister();

    // Act
    fireEvent.press(getLoginLink());

    // Assert
    expect(router.replace).toHaveBeenCalledWith('/auth/login');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('goi router.back() khi canGoBack=true va bam "Dang nhap"', () => {
    // Arrange
    (router.canGoBack as jest.Mock).mockReturnValue(true);
    renderRegister();

    // Act
    fireEvent.press(getLoginLink());

    // Assert
    expect(router.back).toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalledWith('/auth/login');
  });

  it('KHONG navigate khi isBusy=true (nut "Dang nhap" footer bi disabled)', () => {
    // Arrange
    (useAuth as jest.Mock).mockReturnValue({
      ...defaultUseAuthReturn,
      isLoading: true,
    });
    renderRegister();

    // Act
    fireEvent.press(getLoginLink());

    // Assert
    expect(router.replace).not.toHaveBeenCalled();
    expect(router.back).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// TC-16: Logic — Facebook chua ho tro: giong Dang nhap, bao "sap ra mat"
// ===========================================================================
// ===========================================================================
// TC-17: Tong hop — Tat ca token style sau redesign (GREEN verification suite)
//
// Day la suite tong hop check tat ca AC cung luc.
// De chay sau khi coder hoan thanh, confirm GREEN phase.
// Trong RED phase: tat ca sub-tests se FAIL vi testIDs khong ton tai.
// ===========================================================================

// ===========================================================================
// B+ "Sticker Pop × gà con" — cùng bộ với màn Đăng nhập
// ===========================================================================
describe('B+: Đăng ký kiểu Sticker Pop × gà con', () => {
  it('có gà con chào + tiêu đề Đăng ký', () => {
    renderRegister();
    expect(screen.getByTestId('register-chick-hero')).toBeTruthy();
    expect(screen.getByText('Làm quen nha!')).toBeTruthy();
  });

  it('ô nhập viền mực dày, cao bằng nút', () => {
    renderRegister();
    const style = flattenStyle(screen.getByTestId('register-input-box-fullname').props.style as object);
    expect(style.height).toBe(Spacing.authButtonHeight);
    expect(style.borderWidth).toBe(STICKER_BORDER);
    expect(style.borderColor).toBe(Colors.brand.ink);
  });

  it('nút Đăng ký là viên thuốc bo tròn hẳn, viền mực', () => {
    renderRegister();
    const style = flattenStyle(screen.getByTestId('register-primary-button').props.style as object);
    expect(style.borderRadius).toBe(Radius.full);
    expect(style.borderWidth).toBe(STICKER_BORDER);
  });

  it('không còn thẻ tối, Facebook hay chữ "hoặc"; còn nút Google', () => {
    renderRegister();
    expect(screen.queryByLabelText('Đăng ký với Facebook')).toBeNull();
    expect(screen.queryByText('hoặc')).toBeNull();
    expect(screen.queryByTestId('register-divider')).toBeNull();
    expect(screen.getByTestId('google-login-button')).toBeTruthy();
  });

  it('nút quay lại ô vuông → về Đăng nhập', () => {
    renderRegister();
    fireEvent.press(screen.getByTestId('register-back'));
    expect(router.replace).toHaveBeenCalledWith('/auth/login');
  });
});
