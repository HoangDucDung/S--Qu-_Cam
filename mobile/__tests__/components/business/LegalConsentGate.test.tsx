import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { LegalConsentGate } from '@/components/business/LegalConsentGate';
import { useLegalConsent } from '@/hooks/business/useLegalConsent';
import { legalDocumentTitle } from '@/constants/legalDocuments';
import { useLegalDocumentStore } from '@/store/business/legalDocumentStore';
import { ApiError } from '@/types/ApiError';
import * as notify from '@/lib/notify';

jest.mock('@/hooks/business/useLegalConsent');
jest.mock('react-native-webview');
const mockLogout = jest.fn();
jest.mock('@/hooks/auths/useLogout', () => ({
  useLogout: () => ({ logout: mockLogout, isLoggingOut: false }),
}));
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const mockAccept = jest.fn();
function mockConsent(needsConsent: boolean) {
  (useLegalConsent as jest.Mock).mockReturnValue({ needsConsent, legalVersion: '2026-12-15', accept: mockAccept, isAccepting: false });
}

beforeEach(() => {
  jest.clearAllMocks();
  useLegalDocumentStore.setState({ doc: null });
  mockAccept.mockResolvedValue(undefined);
});

describe('LegalConsentGate', () => {
  it('đã đồng ý bản hiện hành → không hiện gì', () => {
    mockConsent(false);
    render(<LegalConsentGate />);
    expect(screen.queryByTestId('legal-consent-gate')).toBeNull();
  });

  it('chưa đồng ý → che app: tiêu đề, 2 văn bản, Đồng ý, Đăng xuất', () => {
    mockConsent(true);
    render(<LegalConsentGate />);
    expect(screen.getByTestId('legal-consent-gate')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Điều khoản đã cập nhật' })).toBeTruthy();
    expect(screen.getByRole('button', { name: legalDocumentTitle('privacy') })).toBeTruthy();
    expect(screen.getByRole('button', { name: legalDocumentTitle('terms') })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đồng ý' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeTruthy();
  });

  it('bấm từng văn bản → mở bảng trượt trang web chung; cổng vẫn giữ nguyên', () => {
    useLegalDocumentStore.setState({ doc: null });
    mockConsent(true);
    render(<LegalConsentGate />);

    fireEvent.press(screen.getByRole('button', { name: legalDocumentTitle('privacy') }));
    expect(useLegalDocumentStore.getState().doc).toBe('privacy');
    fireEvent.press(screen.getByRole('button', { name: legalDocumentTitle('terms') }));
    expect(useLegalDocumentStore.getState().doc).toBe('terms');
    expect(screen.getByRole('button', { name: 'Đồng ý' })).toBeTruthy();
  });

  it('Đồng ý → gọi accept', async () => {
    mockConsent(true);
    render(<LegalConsentGate />);
    fireEvent.press(screen.getByRole('button', { name: 'Đồng ý' }));
    await waitFor(() => expect(mockAccept).toHaveBeenCalledTimes(1));
  });

  it('Đồng ý lỗi → báo lỗi, vẫn ở màn đồng ý', async () => {
    const toast = jest.spyOn(notify, 'showToast').mockImplementation(() => {});
    mockAccept.mockRejectedValue(new ApiError(0, 0, 'network'));
    mockConsent(true);
    render(<LegalConsentGate />);

    fireEvent.press(screen.getByRole('button', { name: 'Đồng ý' }));
    await waitFor(() => expect(toast).toHaveBeenCalled());
    expect(screen.getByTestId('legal-consent-gate')).toBeTruthy();
  });

  it('Đăng xuất → gọi logout, không gọi accept', () => {
    mockConsent(true);
    render(<LegalConsentGate />);
    fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất' }));
    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(mockAccept).not.toHaveBeenCalled();
  });
});
