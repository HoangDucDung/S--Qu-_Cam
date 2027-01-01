import { isValidEmail } from '@/lib/format/email';

describe('isValidEmail', () => {
  it.each(['an@soquy.example', ' an.nguyen@gmail.com ', 'a@b.co'])('hợp lệ: %s', (value) => {
    expect(isValidEmail(value)).toBe(true);
  });

  it.each(['', 'an', 'an@', 'an@soquy', '@soquy.example', 'an nguyen@gmail.com', 'NAM7K2QX'])(
    'không hợp lệ: "%s"',
    (value) => {
      expect(isValidEmail(value)).toBe(false);
    }
  );
});
