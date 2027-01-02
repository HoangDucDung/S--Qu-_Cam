import '@/testing/flow/flowMocks';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ErrorCode } from '@/constants/errorCode';
import type { FakeBackend } from '@/testing/flow/fakeBackend';
import {
  expectConfirmDialog,
  findBanner,
  flushTimers,
  makePickedAsset,
  nextLibraryPick,
  pressConfirmButton,
  setupFlowEnv,
  signedInAs,
  teardownFlowEnv,
  waitForPath,
} from '@/testing/flow/flowHelpers';
import { renderApp } from '@/testing/flow/renderApp';

/** Q-01: danh sách, tạo, bước mời, chi tiết, sửa, xóa quỹ */
let backend: FakeBackend;

beforeEach(async () => {
  ({ backend } = await setupFlowEnv());
  await signedInAs(backend);
});
afterEach(teardownFlowEnv);

const press = async (testID: string) => fireEvent.press(await screen.findByTestId(testID));
const fundRequests = (method: string) =>
  backend.requests.filter((r) => r.method === method && r.path.startsWith('/Funds'));

async function openHome() {
  renderApp('/');
  await waitForPath('/');
}

async function openCreate() {
  await openHome();
  await press('home-create-fund');
  await waitForPath('/funds/create');
}

async function openEdit(id: string) {
  await openHome();
  await press(`fund-card-${id}`);
  await waitForPath(`/funds/${id}`);
  await press('fund-detail-edit');
  await waitForPath(`/funds/${id}/edit`);
  await screen.findByTestId('fund-name');
}

describe('Danh sách quỹ', () => {
  it('hiện tổng số dư, thẻ từng quỹ; thẻ không có nút sửa', async () => {
    const other = backend.addUser({ email: 'b@x.vn', fullName: 'Bình' });
    const me = [...backend.users.values()][0];
    backend.addFund({ id: 'mine', name: 'Đà Lạt', totalIncome: 500000 });
    backend.addFund({ id: 'theirs', name: 'Đội bóng', type: 2, ownerId: other.id, memberIds: [other.id, me.id], totalIncome: 100000, totalExpense: 400000 });
    await openHome();

    expect(await screen.findByLabelText('Đà Lạt, Du lịch, 500.000 đ, Chủ quỹ')).toBeTruthy();
    expect(screen.getByLabelText('Đội bóng, Câu lạc bộ, - 300.000 đ, Thành viên')).toBeTruthy();
    expect(screen.getByText('200.000 đ')).toBeTruthy();
    expect(screen.getByText('2 quỹ đang tham gia')).toBeTruthy();
    expect(screen.queryByLabelText(/^Sửa quỹ/)).toBeNull();
  });

  it('tên và số tiền dài → một dòng, cắt bằng dấu ba chấm', async () => {
    const name = 'Quỹ du lịch Đà Lạt tháng 3 của cả phòng kinh doanh miền Nam';
    backend.addFund({ id: 'f', name, totalIncome: 123456789012 });
    await openHome();
    const card = within(await screen.findByTestId('fund-card-f'));
    for (const text of [name, '123.456.789.012 đ']) {
      expect(card.getByText(text).props).toMatchObject({ numberOfLines: 1, ellipsizeMode: 'tail' });
    }
  });
});

describe('Tạo quỹ', () => {
  it('chỉ cần tên → bước mời → vào quỹ; quỹ có Du lịch, cần duyệt, số dư 0', async () => {
    await openCreate();
    fireEvent.changeText(screen.getByTestId('fund-name'), ' Đà Lạt tháng 3 ');
    await press('fund-submit');

    await waitForPath('/funds/fund-1/invite');
    expect(backend.funds).toHaveLength(1);
    expect(backend.funds[0]).toMatchObject({ name: 'Đà Lạt tháng 3', type: 1, requiresApproval: true });
    expect(await screen.findByText('Quỹ đã sẵn sàng')).toBeTruthy();

    await press('invite-open-fund');
    await waitForPath('/funds/fund-1');
    expect(await screen.findByText('Du lịch, 1 người')).toBeTruthy();
    expect(screen.getByText('Chưa có khoản thu chi nào.')).toBeTruthy();
  });

  it('chưa nhập tên → báo ở ô tên, không gửi', async () => {
    await openCreate();
    fireEvent.changeText(screen.getByTestId('fund-name'), '   ');
    await press('fund-submit');
    expect(await screen.findByText('Bạn chưa nhập tên quỹ')).toBeTruthy();
    expect(fundRequests('POST')).toHaveLength(0);
  });

  it('loại Khác, không cần duyệt, có mô tả → gửi đủ; đổi loại thì ô tên loại ẩn đi', async () => {
    await openCreate();
    expect(screen.queryByTestId('fund-custom-type')).toBeNull();
    await press('fund-type-other');
    fireEvent.changeText(await screen.findByTestId('fund-custom-type'), 'Quỹ từ thiện');
    fireEvent.changeText(screen.getByTestId('fund-name'), 'Áo ấm');
    fireEvent.changeText(screen.getByTestId('fund-description'), 'Mỗi người 50k');
    await press('fund-approval-no');
    expect(screen.getByText(/Khoản thành viên ghi có hiệu lực ngay/)).toBeTruthy();
    await press('fund-submit');
    await waitForPath('/funds/fund-1/invite');
    expect(backend.funds[0]).toMatchObject({
      type: 5, customTypeName: 'Quỹ từ thiện', description: 'Mỗi người 50k', requiresApproval: false,
    });
  });

  it('mất mạng → giữ thông tin; Thử lại dùng cùng requestId', async () => {
    await openCreate();
    fireEvent.changeText(screen.getByTestId('fund-name'), 'Đà Lạt');
    backend.goOffline();
    await press('fund-submit');
    await findBanner('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.');
    expect(screen.getByTestId('fund-name').props.value).toBe('Đà Lạt');

    backend.goOnline();
    await flushTimers(600);
    fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await waitForPath('/funds/fund-1/invite');
    const ids = fundRequests('POST').map((r) => (r.body as { requestId: string }).requestId);
    expect(new Set(ids).size).toBe(1);
    expect(backend.funds).toHaveLength(1);
  });

  it('máy chủ đã tạo từ lần trước mà người dùng sửa tên rồi thử lại → vẫn một quỹ, mang tên mới', async () => {
    await openCreate();
    fireEvent.changeText(screen.getByTestId('fund-name'), 'Tên cũ');
    backend.goOffline();
    await press('fund-submit');
    await findBanner('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.');
    const { requestId } = fundRequests('POST')[0].body as { requestId: string };
    backend.addFund({ name: 'Tên cũ', requestId });

    backend.goOnline();
    fireEvent.changeText(screen.getByTestId('fund-name'), 'Tên mới');
    await flushTimers(600);
    await press('fund-submit');
    await waitForPath('/funds/fund-1/invite');
    expect(backend.funds.map((f) => f.name)).toEqual(['Tên mới']);
  });

  it('tải ảnh lỗi → quỹ vẫn được tạo, sang bước mời', async () => {
    await openCreate();
    nextLibraryPick([makePickedAsset()]);
    await press('fund-pick-image');
    expect(await screen.findByText('Đổi ảnh')).toBeTruthy();
    fireEvent.changeText(screen.getByTestId('fund-name'), 'Đà Lạt');
    backend.failNext('PUT', /image$/, { status: 500, errorCode: 0 });
    await press('fund-submit');
    await waitForPath('/funds/fund-1/invite');
    expect(await screen.findByText(/chưa tải được ảnh/)).toBeTruthy();
    expect(backend.funds).toHaveLength(1);
  });

  it('thoát khi đã nhập → hỏi; "Ở lại" giữ màn, "Bỏ và thoát" về trang chủ', async () => {
    await openCreate();
    fireEvent.changeText(screen.getByTestId('fund-name'), 'Đà Lạt');
    act(() => router.back());
    await expectConfirmDialog('Bỏ thông tin đã nhập?', 'Quỹ chưa được tạo.');
    await pressConfirmButton('Ở lại');
    expect(screen.getByTestId('fund-name').props.value).toBe('Đà Lạt');
    act(() => router.back());
    await pressConfirmButton('Bỏ và thoát');
    await waitForPath('/');
    expect(backend.funds).toHaveLength(0);
  });
});

describe('Trang chi tiết', () => {
  it('thành viên thường: không có nút sửa và mời; chức năng khác báo đang phát triển', async () => {
    const other = backend.addUser({ email: 'b@x.vn', fullName: 'Bình' });
    const me = [...backend.users.values()][0];
    backend.addFund({ id: 'f', name: 'Đội bóng', type: 2, ownerId: other.id, memberIds: [other.id, me.id], hasTransactions: true, totalIncome: 900000, totalExpense: 400000 });
    await openHome();
    await press('fund-card-f');
    await waitForPath('/funds/f');

    const detail = within(await screen.findByTestId('fund-detail'));
    expect(detail.getByText('500.000 đ')).toBeTruthy();
    expect(detail.getByText('Tổng thu 900.000 đ')).toBeTruthy();
    expect(detail.getByText('Tổng chi 400.000 đ')).toBeTruthy();
    expect(detail.queryByText('Chưa có khoản thu chi nào.')).toBeNull();
    expect(detail.queryByTestId('fund-detail-edit')).toBeNull();
    expect(detail.queryByLabelText('Mời')).toBeNull();

    fireEvent.press(detail.getByLabelText('Ghi chi'));
    await expectConfirmDialog('Tính năng đang phát triển', 'Ghi khoản chi');
  });

  it('quỹ không còn → báo không tìm thấy', async () => {
    renderApp('/funds/gone');
    expect(await screen.findByText(/Không tìm thấy quỹ/, {}, { timeout: 5000 })).toBeTruthy();
  });
});

describe('Sửa quỹ', () => {
  it('sửa từ chi tiết → lưu xong về chi tiết, danh sách có tên mới', async () => {
    backend.addFund({ id: 'f', name: 'Đà Lạt' });
    await openEdit('f');
    fireEvent.changeText(screen.getByTestId('fund-name'), 'Đà Nẵng');
    await press('fund-submit');
    await waitForPath('/funds/f');
    expect(backend.funds[0].name).toBe('Đà Nẵng');

    fireEvent.press(screen.getByLabelText('Về danh sách quỹ'));
    await waitForPath('/');
    expect(await screen.findByLabelText(/^Đà Nẵng, /)).toBeTruthy();
  });

  it('đã có giao dịch → khóa loại, không xóa được, nêu lý do; vẫn sửa được tên', async () => {
    backend.addFund({ id: 'f', name: 'Áo ấm', type: 5, customTypeName: 'Từ thiện', hasTransactions: true });
    await openEdit('f');
    expect(screen.getByTestId('fund-type-travel')).toBeDisabled();
    expect(screen.getByTestId('fund-custom-type').props.editable).toBe(false);
    expect(screen.getByText('Quỹ này không xóa được')).toBeTruthy();
    expect(screen.queryByTestId('fund-delete')).toBeNull();

    fireEvent.changeText(screen.getByTestId('fund-name'), 'Áo ấm 2');
    await press('fund-submit');
    await waitForPath('/funds/f');
    expect(backend.funds[0]).toMatchObject({ name: 'Áo ấm 2', type: 5, customTypeName: 'Từ thiện' });
  });

  it('loại bị khóa trong lúc đang sửa → báo, trả loại cũ, giữ tên đã nhập, chưa lưu gì', async () => {
    const fund = backend.addFund({ id: 'f', name: 'Đà Lạt' });
    await openEdit('f');
    fireEvent.changeText(screen.getByTestId('fund-name'), 'Tên mới');
    await press('fund-type-family');
    fund.hasTransactions = true;
    await press('fund-submit');
    await expectConfirmDialog('Loại quỹ vừa bị khóa');
    await pressConfirmButton('Đã hiểu');
    await waitFor(() => expect(screen.getByTestId('fund-type-travel')).toBeChecked());
    expect(screen.getByTestId('fund-name').props.value).toBe('Tên mới');
    expect(fund.name).toBe('Đà Lạt');
  });

  it('không đổi gì → không gọi máy chủ', async () => {
    backend.addFund({ id: 'f', name: 'Đà Lạt' });
    await openEdit('f');
    await press('fund-submit');
    await waitForPath('/funds/f');
    expect(fundRequests('PUT')).toHaveLength(0);
  });

  it('không phải chủ quỹ mở thẳng màn sửa → không có biểu mẫu', async () => {
    const other = backend.addUser({ email: 'b@x.vn', fullName: 'Bình' });
    const me = [...backend.users.values()][0];
    backend.addFund({ id: 'f', name: 'Đội bóng', ownerId: other.id, memberIds: [other.id, me.id] });
    renderApp('/funds/f/edit');
    expect(await screen.findByText('Chỉ chủ quỹ sửa hoặc xóa được quỹ này.')).toBeTruthy();
    expect(screen.queryByTestId('fund-submit')).toBeNull();
  });
});

describe('Xóa quỹ', () => {
  it('hỏi lại rồi xóa, về danh sách; "Giữ lại" thì không xóa', async () => {
    backend.addFund({ id: 'f', name: 'Đà Lạt' });
    await openEdit('f');
    await press('fund-delete');
    await expectConfirmDialog('Xóa quỹ này?');
    await pressConfirmButton('Giữ lại');
    expect(backend.funds).toHaveLength(1);

    await flushTimers(600);
    await press('fund-delete');
    await pressConfirmButton('Xóa quỹ');
    await waitForPath('/');
    expect(await screen.findByTestId('home-empty-state')).toBeTruthy();
    expect(backend.funds).toHaveLength(0);
  });

  it('vừa có người vào quỹ → báo lý do, quỹ còn nguyên', async () => {
    const fund = backend.addFund({ id: 'f', name: 'Đà Lạt' });
    await openEdit('f');
    fund.memberIds.push('someone');
    await press('fund-delete');
    await pressConfirmButton('Xóa quỹ');
    await expectConfirmDialog('Không xóa được quỹ', 'Đã có người khác tham gia quỹ.');
    expect(backend.funds).toHaveLength(1);
    expect(await screen.findByText('Quỹ này không xóa được')).toBeTruthy();
  });

  it('quỹ đã bị xóa từ trước → coi như xóa xong', async () => {
    backend.addFund({ id: 'f', name: 'Đà Lạt' });
    await openEdit('f');
    backend.failNext('DELETE', /^\/Funds/, { status: 404, errorCode: ErrorCode.business.fundNotFound });
    backend.funds = [];
    await press('fund-delete');
    await pressConfirmButton('Xóa quỹ');
    await waitForPath('/');
  });
});
