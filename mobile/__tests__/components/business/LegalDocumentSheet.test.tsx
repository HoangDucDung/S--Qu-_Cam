import React from 'react';
import { Linking } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { LegalDocumentSheet } from '@/components/business/LegalDocumentSheet';
import { openLegalDocument } from '@/hooks/business/useLegalDocument';
import { useLegalDocumentStore } from '@/store/business/legalDocumentStore';
import { useLanguageStore } from '@/store/languageStore';
import { SERVICE_URLS } from '@/constants/api';
import { ErrorMessage } from '@/constants/errorMessage';

jest.mock('react-native-webview');
jest.mock('@/hooks/business/useLegalConsent', () => ({
  useLegalConsent: () => ({ needsConsent: false }),
}));

const PRIVACY_URL = `${SERVICE_URLS.business}/Legal/privacy?lang=vi`;

function open(doc: 'privacy' | 'terms') {
  act(() => openLegalDocument(doc));
}

beforeEach(() => {
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  act(() => {
    useLegalDocumentStore.setState({ doc: null });
    useLanguageStore.setState({ language: 'vi' });
  });
});

describe('LegalDocumentSheet', () => {
  it('chưa mở → không hiện gì', () => {
    render(<LegalDocumentSheet />);
    expect(screen.queryByTestId('legal-document-web')).toBeNull();
  });

  it('mở Chính sách → tiêu đề + WebView trỏ đúng trang web theo ngôn ngữ', () => {
    render(<LegalDocumentSheet />);
    open('privacy');

    expect(screen.getByRole('header', { name: 'Chính sách bảo vệ dữ liệu cá nhân' })).toBeTruthy();
    expect(screen.getByTestId('legal-document-web').props.source).toEqual({ uri: PRIVACY_URL });
  });

  it('tiếng Anh → ?lang=en', () => {
    act(() => useLanguageStore.setState({ language: 'en' }));
    render(<LegalDocumentSheet />);
    open('terms');

    expect(screen.getByRole('header', { name: 'Terms of Service' })).toBeTruthy();
    expect(screen.getByTestId('legal-document-web').props.source).toEqual({
      uri: `${SERVICE_URLS.business}/Legal/terms?lang=en`,
    });
  });

  it('đang tải → vòng quay; tải xong → ẩn', () => {
    render(<LegalDocumentSheet />);
    open('privacy');
    expect(screen.getByLabelText('Đang tải văn bản')).toBeTruthy();

    fireEvent(screen.getByTestId('legal-document-web'), 'load');
    expect(screen.queryByLabelText('Đang tải văn bản')).toBeNull();
  });

  it('lỗi mạng → báo lỗi + "Thử lại" tải lại trang', () => {
    render(<LegalDocumentSheet />);
    open('privacy');

    fireEvent(screen.getByTestId('legal-document-web'), 'error');
    expect(screen.getByText(ErrorMessage.legal.loadFailed)).toBeTruthy();
    expect(screen.queryByTestId('legal-document-web')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(screen.getByTestId('legal-document-web').props.source).toEqual({ uri: PRIVACY_URL });
  });

  it('máy chủ trả lỗi HTTP → cũng báo lỗi', () => {
    render(<LegalDocumentSheet />);
    open('privacy');
    fireEvent(screen.getByTestId('legal-document-web'), 'httpError');
    expect(screen.getByText(ErrorMessage.legal.loadFailed)).toBeTruthy();
  });

  it('liên kết cùng máy chủ mở trong bảng; mailto / trang ngoài mở bằng ứng dụng hệ thống', () => {
    render(<LegalDocumentSheet />);
    open('privacy');
    const decide = screen.getByTestId('legal-document-web').props.onShouldStartLoadWithRequest as (r: { url: string }) => boolean;

    expect(decide({ url: `${SERVICE_URLS.business}/Legal/terms?lang=vi` })).toBe(true);
    expect(Linking.openURL).not.toHaveBeenCalled();

    expect(decide({ url: 'mailto:support@soquy.example' })).toBe(false);
    expect(Linking.openURL).toHaveBeenLastCalledWith('mailto:support@soquy.example');
    expect(decide({ url: 'https://example.com/x' })).toBe(false);
    expect(Linking.openURL).toHaveBeenLastCalledWith('https://example.com/x');
  });

  it('"Mở trong trình duyệt" → mở đúng trang; "Đóng" → đóng bảng', () => {
    render(<LegalDocumentSheet />);
    open('privacy');

    fireEvent.press(screen.getByRole('button', { name: 'Mở trong trình duyệt' }));
    expect(Linking.openURL).toHaveBeenCalledWith(PRIVACY_URL);

    fireEvent.press(screen.getByTestId('legal-document-close'));
    expect(useLegalDocumentStore.getState().doc).toBeNull();
    expect(screen.queryByTestId('legal-document-web')).toBeNull();
  });
});
