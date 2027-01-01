/**
 * TEST LUỒNG — Trang chủ (app/(tabs)/index.tsx): lời chào, trạng thái trống, mở Cá nhân.
 */
import '@/testing/flow/flowMocks';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderApp } from '@/testing/flow/renderApp';
import {
  DEFAULT_EMAIL,
  expectConfirmDialog,
  flushTimers,
  setupFlowEnv,
  signedInAs,
  teardownFlowEnv,
  type FlowEnv,
  waitForPath,
} from '@/testing/flow/flowHelpers';

let env: FlowEnv;
beforeEach(async () => {
  env = await setupFlowEnv();
  await signedInAs(env.backend, { fullName: 'Nguyễn Văn An' });
});
afterEach(teardownFlowEnv);

async function openHome() {
  renderApp('/');
  await waitForPath('/');
}

describe('Trang chủ', () => {
  it('hiển thị họ tên từ hồ sơ + trạng thái trống', async () => {
    await openHome();

    expect(await screen.findByText('Nguyễn Văn An')).toBeTruthy();
    expect(await screen.findByTestId('home-empty-state')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Tạo quỹ đầu tiên' })).toBeTruthy();
    expect(screen.getByText('Tổng số dư')).toBeTruthy();
    expect(screen.getByText('Chưa có quỹ nào')).toBeTruthy();
    expect(screen.getByText('0 đ')).toBeTruthy();
  });

  it.each([
    ['mục "Thông báo"', 'tab-notifications', 'Thông báo giao dịch'],
  ])('%s chưa làm → bảng "Tính năng đang phát triển", ở lại màn này', async (_name, testID, feature) => {
    await openHome();
    fireEvent.press(await screen.findByTestId(testID));

    await expectConfirmDialog('Tính năng đang phát triển', feature);
    expect(screen.queryByTestId('confirm-dialog-cancel')).toBeNull();
    fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    await waitForPath('/');
  });

  it('mở lại app với phiên đã lưu → không có khối "tài khoản mới" (chỉ hiện ngay sau lần tạo)', async () => {
    await openHome();
    expect(await screen.findByText('Nguyễn Văn An')).toBeTruthy();
    expect(screen.queryByTestId('new-account-notice')).toBeNull();
  });

  it('hồ sơ chưa có họ tên → hiển thị email, KHÔNG hiện username (mã máy)', async () => {
    env.backend.users.get(DEFAULT_EMAIL)!.fullName = '';
    await openHome();

    expect(await screen.findByText(DEFAULT_EMAIL)).toBeTruthy();
    expect(screen.queryByText(env.backend.users.get(DEFAULT_EMAIL)!.userName)).toBeNull();
  });

  it('tải hồ sơ lỗi và chưa có user trong store → hiển thị "Khách"', async () => {
    env.backend.failNext('GET', /^\/User$/, { status: 500 });
    await openHome();

    // Chờ request hồ sơ THẬT SỰ lỗi xong (trước đó "Khách" cũng hiện tạm)
    await waitFor(() => expect(env.backend.callsTo('GET', /^\/User$/)).toHaveLength(1));
    await flushTimers();
    expect(screen.getByText('Khách')).toBeTruthy();
    expect(screen.queryByText('Nguyễn Văn An')).toBeNull();
  });

  it('bấm lời chào → chuyển sang tab Cá nhân', async () => {
    await openHome();

    fireEvent.press(await screen.findByLabelText(/mở hồ sơ/));

    await waitForPath('/profile');
  });
});
