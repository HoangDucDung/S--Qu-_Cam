import { businessApi } from '@/lib/apiClient';
import { createFund, fetchFund, fetchFunds, updateFund, uploadFundImage } from '@/lib/api/business/funds';
import type { FundInput } from '@/types/business/Fund';

jest.mock('expo-file-system');
jest.mock('@/lib/apiClient', () => ({
  businessApi: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const api = businessApi as unknown as Record<'get' | 'post' | 'put' | 'delete', jest.Mock>;
const dto = {
  id: 'f', name: 'Đà Lạt', type: 1, customTypeName: null, description: null, imageUrl: null, requiresApproval: true,
  balance: 0, totalIncome: 0, totalExpense: 0, memberCount: 1, ownerName: null, isOwner: true, isTypeLocked: false, deleteBlockReason: 0,
};
const input: FundInput = { name: 'Đà Lạt', type: 'other', customTypeName: '', description: '', requiresApproval: false };

beforeEach(() => {
  jest.clearAllMocks();
  for (const method of Object.values(api)) method.mockResolvedValue(dto);
});

it('số loại quỹ → tên loại; số lạ → Khác', async () => {
  api.get.mockResolvedValue([1, 2, 3, 4, 5, 99].map((type) => ({ ...dto, type })));
  expect((await fetchFunds()).map((f) => f.type)).toEqual(['travel', 'club', 'family', 'class', 'other', 'other']);
});

it.each([[0, null], [1, 'hasTransactions'], [2, 'hasOtherMembers']])('deleteBlockReason %s → %s', async (code, block) => {
  api.get.mockResolvedValue({ ...dto, deleteBlockReason: code });
  expect((await fetchFund('f')).deleteBlock).toBe(block);
});

it('tạo gửi requestId; ô bỏ trống gửi null', async () => {
  await createFund(input, 'req');
  expect(api.post).toHaveBeenCalledWith('/Funds', {
    requestId: 'req', name: 'Đà Lạt', type: 5, customTypeName: null, description: null, requiresApproval: false,
  });
});

it('sửa không gửi requestId', async () => {
  await updateFund('f', input);
  expect(api.put.mock.calls[0][0]).toBe('/Funds/f');
  expect(api.put.mock.calls[0][1]).not.toHaveProperty('requestId');
});

it('ảnh gửi trong trường `Image`, đúng định dạng', async () => {
  const append = jest.spyOn(FormData.prototype, 'append').mockImplementation(() => {});
  await uploadFundImage('f', { uri: 'file:///a.png', mimeType: 'image/png' });
  expect(append).toHaveBeenCalledWith('Image', expect.objectContaining({ uri: 'file:///a.png', name: 'fund.png', type: 'image/png' }));
  expect(api.put).toHaveBeenCalledWith('/Funds/f/image', expect.any(FormData));
  append.mockRestore();
});
