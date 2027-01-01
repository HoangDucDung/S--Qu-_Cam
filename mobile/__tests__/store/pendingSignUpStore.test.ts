import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePendingSignUpStore, type PendingSignUp } from '@/store/auths/pendingSignUpStore';

const PENDING: PendingSignUp = {
  credential: { provider: 'google', token: 'bi-mat' },
  suggestedName: 'An',
  email: 'an@soquy.example',
  legalVersion: '2027-01-01',
};

it('cất rồi xoá; không ghi gì xuống máy (có token)', () => {
  jest.mocked(AsyncStorage.setItem).mockClear();
  usePendingSignUpStore.getState().set(PENDING);
  expect(usePendingSignUpStore.getState().pending).toEqual(PENDING);

  usePendingSignUpStore.getState().clear();
  expect(usePendingSignUpStore.getState().pending).toBeNull();
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
});
