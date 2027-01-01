import React from 'react';
import { router } from 'expo-router';

import { FundForm } from '@/components/business/FundForm';
import { ErrorMessage } from '@/constants/errorMessage';
import { useCreateFund } from '@/hooks/business/useFundMutations';
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { NEW_FUND_VALUES } from '@/lib/format/fundForm';
import { goBackOr } from '@/lib/navigation';
import { showAppToast } from '@/lib/notify';
import { ApiError } from '@/types/ApiError';

/** Tạo quỹ → bước mời thành viên. Lỗi thì ở lại, giữ nguyên phần đã nhập để bấm "Thử lại". */
export default function CreateFundScreen() {
  const create = useCreateFund();
  return (
    <FundForm
      initialValues={NEW_FUND_VALUES}
      isSaving={create.isPending}
      error={
        create.error && {
          title: ErrorMessage.fund.createFailed,
          message: resolveErrorMessage(create.error),
          isNetwork: create.error instanceof ApiError && create.error.httpStatus === 0,
        }
      }
      onBack={() => goBackOr('/(tabs)')}
      onSubmit={(values, { allowLeave }) =>
        create.mutate(values, {
          onSuccess: ({ fund, imageError }) => {
            if (imageError) showAppToast(ErrorMessage.fund.createdWithoutImage, 'image-outline');
            allowLeave();
            router.replace({ pathname: '/funds/[id]/invite', params: { id: fund.id } });
          },
        })
      }
    />
  );
}
