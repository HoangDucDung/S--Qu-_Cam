/**
 * TEST LUỒNG — Đăng nhập Apple trên Android: mở trình duyệt → link `soquy://auth/apple#…` → vào app / bước xác nhận.
 */
import '@/testing/flow/flowMocks';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking, Platform } from 'react-native';
import { router } from 'expo-router';
import { redirectSystemPath } from '@/app/+native-intent';
import { ErrorMessage } from '@/constants/errorMessage';
import { renderApp } from '@/testing/flow/renderApp';
import { VALID_APPLE_TOKEN } from '@/testing/flow/fakeBackend';
import {
  findBanner,
  queryBanner,
  setupFlowEnv,
  signedInAs,
  teardownFlowEnv,
  waitForPath,
  type FlowEnv,
} from '@/testing/flow/flowHelpers';

let env: FlowEnv;
let openURL: jest.SpyInstance;
const platform = Platform.OS;

beforeEach(async () => {
  env = await setupFlowEnv();
  Platform.OS = 'android';
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});
afterEach(() => {
  Platform.OS = platform;
  teardownFlowEnv();
});

/** Bấm nút Apple → trình duyệt mở; trả `state` đã gửi */
async function pressApple(): Promise<string> {
  openURL.mockClear();
  fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục với Apple' }));
  await waitFor(() => expect(openURL).toHaveBeenCalledTimes(1));
  return /[?&]state=([^&]+)/.exec(openURL.mock.calls[0][0] as string)![1];
}

/** Hệ thống đưa link vào app (expo-router gọi `+native-intent` rồi điều hướng) */
async function returnToApp(fragment: string) {
  const path = redirectSystemPath({ path: `soquy://auth/apple#${fragment}`, initial: false });
  await act(async () => router.navigate(path as '/auth/apple'));
}

async function openLogin() {
  renderApp('/');
  await waitForPath('/auth/login');
}
const loginCalls = () => env.backend.callsTo('POST', /^\/auth\/login\/apple$/);

it('người mới → bước xác nhận có tên từ Apple; quay lại thì về đăng nhập, không lặp màn chờ', async () => {
  await openLogin();
  const state = await pressApple();
  await returnToApp(`state=${state}&id_token=${VALID_APPLE_TOKEN}&name=${encodeURIComponent('Lê Chi')}`);

  await waitForPath('/auth/confirm-account');
  expect(screen.getByLabelText('Tên hiển thị').props.value).toBe('Lê Chi');
  expect(loginCalls()).toHaveLength(1);

  fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }));
  await waitForPath('/auth/login');
  expect(env.backend.callsTo('POST', /register/)).toHaveLength(0);
});

it('mở trình duyệt xong nút bấm lại được (đóng trình duyệt giữa chừng)', async () => {
  await openLogin();
  await pressApple();
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Tiếp tục với Apple' }).props.accessibilityState.disabled).toBe(false)
  );
  await pressApple();
});

it('huỷ ở trang Apple → về đăng nhập, không báo lỗi', async () => {
  await openLogin();
  const state = await pressApple();
  await returnToApp(`state=${state}&error=canceled`);
  await waitForPath('/auth/login');
  expect(screen.queryByTestId('error-banner')).toBeNull();
});

it('state sai → không gọi máy chủ, báo thử lại', async () => {
  await openLogin();
  await pressApple();
  await returnToApp(`state=sai&id_token=${VALID_APPLE_TOKEN}`);
  await waitForPath('/auth/login');
  expect(await findBanner(ErrorMessage.signIn.appleRetry)).toBeTruthy();
  expect(loginCalls()).toHaveLength(0);
});

it('link lạ khi đang đăng nhập → ở lại app, giữ phiên', async () => {
  await signedInAs(env.backend);
  renderApp('/');
  await screen.findByTestId('home-empty-state');
  await returnToApp('state=sai&id_token=x');
  await waitForPath('/');
  expect(loginCalls()).toHaveLength(0);
  expect(queryBanner(ErrorMessage.signIn.appleRetry)).toBeNull();
});
