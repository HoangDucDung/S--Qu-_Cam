import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useLegalConsent } from '@/hooks/business/useLegalConsent';
import { PROFILE_KEYS } from '@/hooks/business/useProfile';
import { acceptLegal, fetchMyProfile } from '@/lib/api/business/business';
import { ErrorCode } from '@/constants/errorCode';
import { ApiError } from '@/types/ApiError';
import type { UserProfile } from '@/types/auths/UserProfile';
import { createTestQueryClient, createWrapper } from '@/testing/queryTestUtils';

jest.mock('@/lib/api/business/business', () => ({
  acceptLegal: jest.fn(),
  fetchMyProfile: jest.fn(),
}));

const VERSION = '2026-12-15';

function profile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'u1',
    username: 'an',
    displayName: 'An',
    avatarUrl: null,
    bio: null,
    isPublic: true,
    email: 'an@soquy.example',
    createdAt: '2026-01-01T00:00:00Z',
    legalVersion: VERSION,
    legalAcceptedVersion: null,
    ...overrides,
  };
}

function setup(cached?: UserProfile) {
  const queryClient = createTestQueryClient();
  if (cached) queryClient.setQueryData(PROFILE_KEYS.myProfile, cached);
  const hook = renderHook(() => useLegalConsent(), { wrapper: createWrapper(queryClient) });
  return { queryClient, ...hook };
}

beforeEach(() => jest.clearAllMocks());

describe('useLegalConsent', () => {
  it('chưa có hồ sơ trong cache → không hỏi, KHÔNG tự gọi API', () => {
    const { result } = setup();
    expect(result.current.needsConsent).toBe(false);
    expect(fetchMyProfile).not.toHaveBeenCalled();
  });

  it('chưa đồng ý (null) → cần hỏi', () => {
    expect(setup(profile()).result.current.needsConsent).toBe(true);
  });

  it('đồng ý bản cũ → cần hỏi lại; đồng ý đúng bản hiện hành → không hỏi', () => {
    expect(setup(profile({ legalAcceptedVersion: '2025-01-01' })).result.current.needsConsent).toBe(true);
    expect(setup(profile({ legalAcceptedVersion: VERSION })).result.current.needsConsent).toBe(false);
  });

  it('máy chủ cũ không trả legalVersion → không hỏi', () => {
    expect(setup(profile({ legalVersion: undefined })).result.current.needsConsent).toBe(false);
  });

  it('accept() gửi phiên bản hiện hành, ghi hồ sơ mới vào cache → hết hỏi', async () => {
    (acceptLegal as jest.Mock).mockResolvedValue(profile({ legalAcceptedVersion: VERSION }));
    const { result, queryClient } = setup(profile());

    await act(() => result.current.accept());

    expect(acceptLegal).toHaveBeenCalledWith(VERSION);
    await waitFor(() => expect(result.current.needsConsent).toBe(false));
    expect(queryClient.getQueryData<UserProfile>(PROFILE_KEYS.myProfile)?.legalAcceptedVersion).toBe(VERSION);
  });

  it('3131 (phiên bản vừa đổi) → tải lại hồ sơ và ném lỗi cho màn báo', async () => {
    const error = new ApiError(409, ErrorCode.business.legalVersionOutdated, 'outdated');
    (acceptLegal as jest.Mock).mockRejectedValue(error);
    (fetchMyProfile as jest.Mock).mockResolvedValue(profile({ legalVersion: '2027-01-01' }));
    const { result, queryClient } = setup(profile());
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    await expect(act(() => result.current.accept())).rejects.toBe(error);
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: PROFILE_KEYS.myProfile }));
  });
});
