/**
 * TEST LUỒNG — Chế độ thử (nút "Vào thử (dữ liệu giả)", chỉ có ở bản phát triển).
 */
import '@/testing/flow/flowMocks';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ErrorCode } from '@/constants/errorCode';
import { businessApi } from '@/lib/apiClient';
import { createFund, deleteFund, fetchFund, fetchFunds, removeFundImage, updateFund, uploadFundImage } from '@/lib/api/business/funds';
import { endDemoSession, startDemoSession, tryDemoRequest } from '@/lib/dev/demoSession';
import {
  flushTimers,
  googleAccountChosen,
  pressConfirmButton,
  setupFlowEnv,
  signedInAs,
  storedTokens,
  teardownFlowEnv,
  waitForPath,
  type FlowEnv,
} from '@/testing/flow/flowHelpers';
import { renderApp } from '@/testing/flow/renderApp';
import type { FundInput } from '@/types/business/Fund';

const devGlobal = globalThis as unknown as { __DEV__: boolean };
const NO_TOKENS = { accessToken: null, refreshToken: null };

let env: FlowEnv;
beforeEach(async () => {
  env = await setupFlowEnv();
});
const nodeFormData = global.FormData;
afterEach(() => {
  global.FormData = nodeFormData;
  devGlobal.__DEV__ = true;
  endDemoSession();
  teardownFlowEnv();
});

async function enterDemo() {
  renderApp('/auth/login');
  fireEvent.press(await screen.findByTestId('login-demo'));
  await waitForPath('/');
  await screen.findByTestId('fund-card-demo-travel');
}

async function logOut() {
  fireEvent.press(screen.getByTestId('tab-profile'));
  fireEvent.press(await screen.findByTestId('profile-logout'));
  await pressConfirmButton('Đăng xuất');
  await waitForPath('/auth/login');
}

describe('Nút vào thử', () => {
  it('vào trang chủ với hồ sơ và quỹ giả, xem được chi tiết; không gọi mạng, không lưu token', async () => {
    await enterDemo();
    expect(screen.getByText('Nguyễn Minh Anh')).toBeTruthy();
    expect(screen.getByText('4 quỹ đang tham gia')).toBeTruthy();
    expect(screen.queryByTestId('fund-edit-demo-club')).toBeNull();

    fireEvent.press(screen.getByTestId('fund-card-demo-travel'));
    await waitForPath('/funds/demo-travel');
    expect(await screen.findByText('Du lịch, 6 người')).toBeTruthy();
    await flushTimers();
    expect(global.fetch).not.toHaveBeenCalled();
    expect(await storedTokens()).toEqual(NO_TOKENS);
  });

  it('phiên thật còn sót trên máy → bị xoá, không lẫn với chế độ thử', async () => {
    await signedInAs(env.backend);
    await enterDemo();
    expect(await storedTokens()).toEqual(NO_TOKENS);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('đăng xuất → về đăng nhập, không gửi token giả; sau đó đăng nhập thật dùng dữ liệu máy chủ', async () => {
    env.backend.addUser({ email: 'google.user@gmail.com', fullName: 'Trần Bình', logins: ['google:g-1'] });
    await enterDemo();
    expect(global.fetch).not.toHaveBeenCalled();
    await logOut();
    await flushTimers();
    // Như đăng xuất phiên thật: truy vấn của màn sắp đóng có thể tải lại sau khi phiên đã hết, nhưng không kèm token
    expect(env.backend.requests.filter(({ method, headers }) => method !== 'GET' || headers.authorization)).toEqual([]);
    expect(tryDemoRequest('/User', {})).toBeNull();

    googleAccountChosen();
    fireEvent.press(await screen.findByTestId('sign-in-google'));
    await waitForPath('/');
    expect(await screen.findByText('Trần Bình')).toBeTruthy();
    await waitFor(() => expect(env.backend.callsTo('GET', /^\/Funds$/).length).toBeGreaterThan(0));
    expect(screen.queryByTestId('fund-card-demo-travel')).toBeNull();
  });

  it('không phải bản phát triển → không có nút, không bật được chế độ thử', async () => {
    startDemoSession();
    devGlobal.__DEV__ = false;
    renderApp('/auth/login');
    expect(await screen.findByTestId('sign-in-apple')).toBeTruthy();
    expect(screen.queryByTestId('login-demo')).toBeNull();
    expect(() => startDemoSession()).toThrow();
    expect(tryDemoRequest('/User', {})).toBeNull();
  });
});

describe('Dữ liệu giả', () => {
  const input: FundInput = { name: 'Quỹ mới', type: 'class', customTypeName: '', description: '', requiresApproval: false };
  beforeEach(() => void startDemoSession());
  afterEach(() => expect(global.fetch).not.toHaveBeenCalled());

  it('tạo (gửi lại không tạo trùng), sửa, xóa quỹ trên bộ nhớ', async () => {
    const fund = await createFund(input, 'req-1');
    expect((await createFund(input, 'req-1')).id).toBe(fund.id);
    expect((await fetchFunds()).map(({ id }) => id)).toEqual([fund.id, 'demo-travel', 'demo-club', 'demo-family', 'demo-other']);

    await updateFund(fund.id, { ...input, name: 'Tên mới' });
    expect(await fetchFund(fund.id)).toMatchObject({ name: 'Tên mới', type: 'class', isOwner: true, memberCount: 1, deleteBlock: null });
    await deleteFund(fund.id);
    await expect(fetchFund(fund.id)).rejects.toMatchObject({ errorCode: ErrorCode.business.fundNotFound });
  });

  it('đổi và gỡ ảnh: dùng tệp trên máy', async () => {
    // FormData của Node đổi phần tệp thành chuỗi; trên máy thật là bản của React Native, giữ nguyên đối tượng
    global.FormData = jest.requireActual('react-native/Libraries/Network/FormData').default;
    const image = { uri: 'file:///photos/a.jpg', mimeType: 'image/jpeg' } as Parameters<typeof uploadFundImage>[1];
    expect((await uploadFundImage('demo-other', image)).imageUrl).toBe('file:///photos/a.jpg');
    expect((await removeFundImage('demo-other')).imageUrl).toBeNull();
  });

  it('chặn như máy chủ: không phải chủ quỹ, loại đã khóa, đã có giao dịch, đã có người khác', async () => {
    const { fundOwnerRequired, fundTypeLocked, fundHasTransactions, fundHasOtherMembers } = ErrorCode.business;
    await expect(updateFund('demo-club', input)).rejects.toMatchObject({ errorCode: fundOwnerRequired });
    await expect(updateFund('demo-travel', input)).rejects.toMatchObject({ errorCode: fundTypeLocked });
    await expect(deleteFund('demo-travel')).rejects.toMatchObject({ errorCode: fundHasTransactions });
    await expect(deleteFund('demo-family')).rejects.toMatchObject({ errorCode: fundHasOtherMembers });
  });

  it('API chưa giả → báo lỗi, không lọt ra mạng', async () => {
    await expect(businessApi.get('/Chua-co')).rejects.toMatchObject({ httpStatus: 404 });
  });
});
