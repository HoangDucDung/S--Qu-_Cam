import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { ProfileAvatar } from '@/components/business/ProfileAvatar';
import { resolveMediaUrl } from '@/lib/format/mediaUrl';

jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native');
  return {
    Ionicons: (props: { name: string }) => <View testID={`icon-${props.name}`} />,
  };
});

describe('ProfileAvatar', () => {
  it('nhấn nút máy ảnh gọi onPickPress', () => {
    const onPickPress = jest.fn();
    render(
      <ProfileAvatar avatarUrl={null} fallbackInitial="L" isUploading={false} onPickPress={onPickPress} />
    );
    const camera = screen.getByTestId('profile-avatar-camera');
    expect(camera.props.accessibilityLabel).toBe('Đổi ảnh đại diện');
    fireEvent.press(camera);
    expect(onPickPress).toHaveBeenCalledTimes(1);
  });

  it('đang tải lên → hiện spinner và nút máy ảnh bị khoá', () => {
    const onPickPress = jest.fn();
    render(
      <ProfileAvatar avatarUrl={null} fallbackInitial="L" isUploading onPickPress={onPickPress} />
    );
    expect(screen.getByTestId('profile-avatar-uploading')).toBeTruthy();
    fireEvent.press(screen.getByTestId('profile-avatar-camera'));
    expect(onPickPress).not.toHaveBeenCalled();
  });

  it('chưa có ảnh → hiện chữ cái đầu', () => {
    render(
      <ProfileAvatar avatarUrl={null} fallbackInitial="L" isUploading={false} onPickPress={jest.fn()} />
    );
    expect(screen.getByText('L')).toBeTruthy();
  });

  it('có ảnh → không hiện chữ cái đầu', () => {
    render(
      <ProfileAvatar
        avatarUrl="https://example.com/a.jpg"
        fallbackInitial="L"
        isUploading={false}
        onPickPress={jest.fn()}
      />
    );
    expect(screen.queryByText('L')).toBeNull();
  });

  it('ảnh tự tải lên (đường dẫn tương đối) → ghép origin máy chủ; ảnh Google giữ nguyên', () => {
    const { rerender, UNSAFE_getByType } = render(
      <ProfileAvatar avatarUrl="/media/avatars/u1/a.jpg" fallbackInitial="L" isUploading={false} onPickPress={jest.fn()} />
    );
    const { Image } = require('react-native');
    expect(UNSAFE_getByType(Image).props.source.uri).toBe(resolveMediaUrl('/media/avatars/u1/a.jpg'));
    expect(UNSAFE_getByType(Image).props.source.uri).toMatch(/^https?:\/\/.+\/media\/avatars\/u1\/a\.jpg$/);

    rerender(
      <ProfileAvatar avatarUrl="https://lh3.googleusercontent.com/a/x" fallbackInitial="L" isUploading={false} onPickPress={jest.fn()} />
    );
    expect(UNSAFE_getByType(Image).props.source.uri).toBe('https://lh3.googleusercontent.com/a/x');
  });
});
