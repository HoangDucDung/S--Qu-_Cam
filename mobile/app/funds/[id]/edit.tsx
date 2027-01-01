import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';

import { FundForm } from '@/components/business/FundForm';
import { FundScreenState } from '@/components/business/FundScreenState';
import { ErrorCode } from '@/constants/errorCode';
import { ErrorMessage } from '@/constants/errorMessage';
import { useFund } from '@/hooks/business/useFunds';
import { useDeleteFund, useUpdateFund } from '@/hooks/business/useFundMutations';
import { hasErrorCode, resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { confirmDestructive, showNotice } from '@/lib/feedback';
import { toFundFormValues } from '@/lib/format/fundForm';
import { t } from '@/lib/i18n';
import { goBackOr } from '@/lib/navigation';
import { showAppToast } from '@/lib/notify';
import { ApiError } from '@/types/ApiError';

/** Sửa quỹ (chỉ chủ quỹ). Lưu hoặc thoát → về đúng nơi đã bấm sửa; xóa → về danh sách quỹ. */
export default function EditFundScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useFund(id);
  const update = useUpdateFund(id);
  const remove = useDeleteFund(id);
  const fund = query.data;
  const goBack = () => goBackOr('/(tabs)');

  if (!fund) return <FundScreenState error={query.error} onRetry={query.refetch} onBack={goBack} />;
  if (!fund.isOwner) return <FundScreenState message={ErrorMessage.business.fundOwnerRequired} onBack={goBack} />;

  const failure = update.error ?? update.data?.imageError;

  const handleDelete = (allowLeave: () => void) => {
    confirmDestructive({
      title: t('Xóa quỹ này?'),
      message: t('Quỹ “{name}” sẽ biến mất khỏi danh sách và link mời cũ không còn dùng được. Không khôi phục lại được.', {
        name: fund.name,
      }),
      confirmLabel: t('Xóa quỹ'),
      cancelLabel: t('Giữ lại'),
      art: 'bin',
      onConfirm: () =>
        remove.mutate(undefined, {
          onSuccess: () => {
            allowLeave();
            router.dismissTo('/(tabs)');
            showAppToast(t('Đã xóa quỹ. Link mời cũ không còn dùng được.'));
          },
          onError: (error) =>
            showNotice({ title: t('Không xóa được quỹ'), message: resolveErrorMessage(error), art: 'lock' }),
        }),
    });
  };

  return (
    <FundForm
      initialValues={toFundFormValues(fund)}
      fund={fund}
      isSaving={update.isPending}
      error={
        failure
          ? {
              title: update.error ? ErrorMessage.fund.saveFailed : ErrorMessage.fund.savedWithoutImage,
              message: resolveErrorMessage(failure),
              isNetwork: failure instanceof ApiError && failure.httpStatus === 0,
            }
          : null
      }
      onBack={goBack}
      onSubmit={(values, { isChanged, allowLeave }) => {
        if (!isChanged) {
          showAppToast(t('Không có gì thay đổi'));
          goBack();
          return;
        }
        update.mutate(values, {
          onSuccess: ({ imageError }) => {
            if (imageError) return;
            allowLeave();
            goBack();
            showAppToast(t('Đã lưu thay đổi'));
          },
          onError: (error) => {
            if (!hasErrorCode(error, ErrorCode.business.fundTypeLocked)) return;
            showNotice({
              title: t('Loại quỹ vừa bị khóa'),
              message: t('Quỹ vừa có giao dịch đầu tiên nên không đổi được loại. Các thông tin khác vẫn còn nguyên và chưa lưu.'),
              art: 'lock',
            });
          },
        });
      }}
      onDelete={handleDelete}
      isDeleting={remove.isPending}
    />
  );
}
