/**
 * TEST LUỒNG — Đồng ý văn bản pháp lý theo phiên bản
 *
 * Người chưa đồng ý bản hiện hành mở app → cổng che toàn bộ app (chỉ Đồng ý / Đăng xuất) → Đồng ý → vào app, mở lại
 * không hỏi nữa. Máy chủ đổi phiên bản → hỏi lại. Đăng ký mới (đã đồng ý ở màn Đăng ký) → không bị hỏi.
 */
import '@/testing/flow/flowMocks';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderApp } from '@/testing/flow/renderApp';
import { setupFlowEnv, signedInAs, teardownFlowEnv, waitForPath, type FlowEnv } from '@/testing/flow/flowHelpers';
import { LEGAL_VERSION } from '@/constants/legalDocuments';

const EMAIL = 'consent@soquy.example';

let env: FlowEnv;
beforeEach(async () => {
  env = await setupFlowEnv();
});
afterEach(teardownFlowEnv);

async function signedInWithoutConsent(version: string | null = null) {
  await signedInAs(env.backend, { email: EMAIL, fullName: 'Lê Thu Hà' });
  env.backend.users.get(EMAIL)!.legalAcceptedVersion = version;
}

describe('Cổng đồng ý điều khoản', () => {
  it.each(['privacy', 'terms'])('mở và đóng văn bản %s trước khi đồng ý', async (document) => {
    await signedInWithoutConsent();
    renderApp('/');

    expect(await screen.findByTestId('legal-consent-gate')).toBeTruthy();
    fireEvent.press(screen.getByTestId(`legal-consent-open-${document}`));
    expect(await screen.findByTestId('legal-document-web')).toBeTruthy();
    fireEvent.press(screen.getByTestId('legal-document-close'));
    await waitFor(() => expect(screen.queryByTestId('legal-document-web')).toBeNull());
    expect(screen.getByTestId('legal-consent-gate')).toBeTruthy();
    expect(env.backend.callsTo('PUT', /^\/User\/legal-acceptance$/)).toHaveLength(0);
  });

  it('chưa đồng ý → thấy cổng; Đồng ý → lưu phiên bản trên máy chủ, cổng biến mất', async () => {
    await signedInWithoutConsent();
    renderApp('/');

    expect(await screen.findByTestId('legal-consent-gate')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Đồng ý' }));

    await waitFor(() => expect(screen.queryByTestId('legal-consent-gate')).toBeNull());
    const [call] = env.backend.callsTo('PUT', /^\/User\/legal-acceptance$/);
    expect(call.body).toEqual({ version: LEGAL_VERSION });
    expect(env.backend.users.get(EMAIL)!.legalAcceptedVersion).toBe(LEGAL_VERSION);
  });

  it('đã đồng ý bản hiện hành → không thấy cổng', async () => {
    await signedInWithoutConsent(LEGAL_VERSION);
    renderApp('/');

    expect(await screen.findByText(/Lê Thu Hà/)).toBeTruthy();
    expect(screen.queryByTestId('legal-consent-gate')).toBeNull();
  });

  it('máy chủ đổi phiên bản → người đã đồng ý bản cũ được hỏi lại', async () => {
    await signedInWithoutConsent(LEGAL_VERSION);
    env.backend.legalVersion = '2027-06-01';
    renderApp('/');

    expect(await screen.findByTestId('legal-consent-gate')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Đồng ý' }));
    await waitFor(() => expect(env.backend.users.get(EMAIL)!.legalAcceptedVersion).toBe('2027-06-01'));
  });

  it('Đăng xuất trên cổng → về màn Đăng nhập, KHÔNG lưu đồng ý', async () => {
    await signedInWithoutConsent();
    renderApp('/');

    expect(await screen.findByTestId('legal-consent-gate')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất' }));

    await waitForPath('/auth/login');
    await waitFor(() => expect(screen.queryByTestId('legal-consent-gate')).toBeNull());
    expect(env.backend.users.get(EMAIL)!.legalAcceptedVersion).toBeNull();
  });
});
