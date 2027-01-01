import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { LegalAgreementText } from '@/components/auths/LegalAgreementText';
import { lightColors } from '@/design/palettes';
import { Spacing } from '@/design/tokens';
import { useLanguageStore } from '@/store/languageStore';
import { useLegalDocumentStore } from '@/store/business/legalDocumentStore';

afterEach(() => {
  act(() => {
    useLanguageStore.setState({ language: 'vi' });
    useLegalDocumentStore.getState().close();
  });
});

describe('LegalAgreementText', () => {
  it('đủ câu đồng ý; hai link (role "link") mở đúng văn bản', () => {
    render(<LegalAgreementText />);
    expect(screen.getByTestId('legal-agreement-text')).toHaveTextContent(
      'Bằng cách tiếp tục bạn đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư'
    );

    fireEvent.press(screen.getByRole('link', { name: 'Điều khoản sử dụng' }));
    expect(useLegalDocumentStore.getState().doc).toBe('terms');

    fireEvent.press(screen.getByRole('link', { name: 'Chính sách quyền riêng tư' }));
    expect(useLegalDocumentStore.getState().doc).toBe('privacy');
  });

  it.each(['Điều khoản sử dụng', 'Chính sách quyền riêng tư'])('link "%s": màu brand.link, vùng chạm ≥ 44', (name) => {
    render(<LegalAgreementText />);
    const { minHeight } = StyleSheet.flatten(screen.getByRole('link', { name }).props.style);
    expect(minHeight).toBeGreaterThanOrEqual(Spacing.minTouchTarget);
    expect(screen.getByText(name)).toHaveStyle({ color: lightColors.brand.link });
  });

  it('có bản tiếng Anh', () => {
    act(() => useLanguageStore.setState({ language: 'en' }));
    render(<LegalAgreementText />);
    expect(screen.getByTestId('legal-agreement-text')).toHaveTextContent(
      'By continuing you agree to the Terms of Use and Privacy Policy'
    );
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toBeTruthy();
  });
});
