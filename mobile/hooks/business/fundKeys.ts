export const FUND_KEYS = {
  list: ['funds', 'list'] as const,
  detail: (id: string) => ['funds', 'detail', id] as const,
};
