/**
 * TEST LUỒNG — Trang chủ (app/(tabs)/index.tsx): lời chào, trạng thái trống, mở Cá nhân.
 */
import '@/testing/flow/flowMocks';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderApp } from '@/testing/flow/renderApp';
import {
  DEFAULT_EMAIL,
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
    expect(screen.getByTestId('home-empty-state')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Tạo quỹ đầu tiên' })).toBeTruthy();
    // Chưa có tính năng quỹ → không có nút tạo giả
    expect(screen.queryByRole('button', { name: /tạo quỹ/i })).toBeNull();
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

  it('bấm avatar → chuyển sang tab Cá nhân', async () => {
    await openHome();

    fireEvent.press(await screen.findByLabelText('Mở hồ sơ'));

    await waitForPath('/profile');
  });
});
