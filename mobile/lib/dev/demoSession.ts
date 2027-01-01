/**
 * CHẾ ĐỘ THỬ — chỉ có ở bản phát triển (`__DEV__`): vào app bằng dữ liệu giả trong bộ nhớ, không gọi mạng.
 *
 * Không lưu token hay cờ nào xuống máy → không có token giả để gửi nhầm lên máy chủ thật; mở lại app là về màn
 * đăng nhập, dữ liệu về như đầu. Đăng xuất (`clearTokens`) hoặc đăng nhập thật (`/auth/login/*`) đều thoát chế độ thử.
 *
 * Gỡ bỏ: xoá `lib/dev/`, `hooks/auths/useDemoSignIn.ts`, `components/auths/DemoSignInButton.tsx`,
 * `__tests__/flows/demoSignIn.flow.test.tsx`, dòng "Vào thử (dữ liệu giả)" ở `lib/i18n/en.ts`
 * và các chỗ dùng ở `lib/apiClient.ts`, `app/auth/login.tsx`, `__tests__/flows/signUp.flow.test.tsx`.
 */
import { ErrorCode } from '@/constants/errorCode';
import { ApiError } from '@/types/ApiError';
import type { AuthResponse } from '@/types/auths/AuthResponse';

interface DemoFund {
  id: string;
  requestId: string;
  name: string;
  /** Số của loại quỹ ở máy chủ: 1 Du lịch · 2 Câu lạc bộ · 3 Gia đình · 4 Lớp · 5 Khác */
  type: number;
  customTypeName: string | null;
  description: string | null;
  imageUrl: string | null;
  requiresApproval: boolean;
  isOwner: boolean;
  ownerName: string;
  memberCount: number;
  totalIncome: number;
  totalExpense: number;
  hasTransactions: boolean;
}

interface DemoState {
  profile: { userId: string; fullName: string; email: string; phoneNumber: string | null; createdAt: string; loginProviders: string[] };
  funds: DemoFund[];
  /** Số thứ tự của quỹ tạo kế tiếp */
  nextFund: number;
}

type FundBody = Pick<DemoFund, 'name' | 'type' | 'customTypeName' | 'description' | 'requiresApproval'>;

const DEMO_NAME = 'Nguyễn Minh Anh';

/** null = không ở chế độ thử */
let demo: DemoState | null = null;

function makeFund(partial: Partial<DemoFund> & Pick<DemoFund, 'id' | 'name' | 'type'>): DemoFund {
  return {
    requestId: partial.id,
    customTypeName: null,
    description: null,
    imageUrl: null,
    requiresApproval: true,
    isOwner: true,
    ownerName: DEMO_NAME,
    memberCount: 1,
    totalIncome: 0,
    totalExpense: 0,
    hasTransactions: false,
    ...partial,
  };
}

function createState(): DemoState {
  return {
    profile: {
      userId: 'demo-user',
      fullName: DEMO_NAME,
      email: 'demo@soquy.example',
      phoneNumber: '0912345678',
      createdAt: '2026-01-01T00:00:00Z',
      loginProviders: ['Google'],
    },
    funds: [
      // Chủ quỹ, đã có giao dịch → khóa loại, không xóa được
      makeFund({
        id: 'demo-travel', name: 'Đà Lạt tháng 3', type: 1, description: 'Ba ngày hai đêm, mỗi người góp 2 triệu.',
        memberCount: 6, totalIncome: 12_000_000, totalExpense: 7_350_000, hasTransactions: true,
      }),
      // Thành viên, số dư âm
      makeFund({
        id: 'demo-club', name: 'Đội bóng thứ Bảy', type: 2, requiresApproval: false, isOwner: false, ownerName: 'Trần Quốc Bình',
        memberCount: 14, totalIncome: 2_800_000, totalExpense: 3_150_000, hasTransactions: true,
      }),
      // Chủ quỹ, số dư 0, đã có người khác → không xóa được
      makeFund({ id: 'demo-family', name: 'Nhà mình', type: 3, description: 'Chi tiêu chung trong nhà.', memberCount: 4 }),
      // Chủ quỹ, chỉ có một mình → sửa được mọi thứ, xóa được
      makeFund({ id: 'demo-other', name: 'Quà chia tay cô Hạnh', type: 5, customTypeName: 'Quà tặng' }),
    ],
    nextFund: 1,
  };
}

/** Bật chế độ thử với dữ liệu mới. Trả phản hồi đăng nhập giả để đi tiếp qua `useEnterApp` */
export function startDemoSession(): AuthResponse {
  if (!__DEV__) throw new Error('Chế độ thử chỉ có ở bản phát triển.');
  demo = createState();
  const { userId, fullName, email } = demo.profile;
  return { accessToken: '', refreshToken: '', userId, fullName, email, isNewAccount: false, roles: [] };
}

export function endDemoSession(): void {
  demo = null;
}

/** Điểm móc của `apiClient`: null = không ở chế độ thử, cứ gọi máy chủ thật */
export function tryDemoRequest<T>(endpoint: string, options: { method?: string; bodyData?: unknown }): Promise<T> | null {
  if (!__DEV__ || !demo) return null;
  // Đăng nhập thật khi chế độ thử chưa tắt → tắt rồi để request đi bình thường
  if (endpoint.startsWith('/auth/login/')) {
    endDemoSession();
    return null;
  }
  const state = demo;
  return (async () => {
    const data = handle(state, options.method ?? 'GET', endpoint, options.bodyData);
    // Bản sao: màn hình và cache không giữ tham chiếu tới dữ liệu gốc
    return (data === undefined ? undefined : JSON.parse(JSON.stringify(data))) as T;
  })();
}

/** Trả `data` như máy chủ, hoặc ném `ApiError` cùng mã lỗi */
function handle(state: DemoState, method: string, endpoint: string, body: unknown): unknown {
  const notSupported = () => new ApiError(404, 0, `Chế độ thử chưa hỗ trợ ${method} ${endpoint}`);

  if (endpoint === '/User') {
    if (method === 'GET') return state.profile;
    if (method === 'PUT') return Object.assign(state.profile, body);
    // Xóa tài khoản: app tự xóa phiên sau đó → thoát chế độ thử
    if (method === 'DELETE') return { appleRevocationRequired: false };
  }
  if (endpoint === '/User/apple-status' && method === 'GET') return { linked: false };

  if (endpoint === '/Funds') {
    if (method === 'GET') return state.funds.map(toSummary);
    if (method === 'POST') return toDetail(createFund(state, body as FundBody & { requestId: string }));
  }

  const match = /^\/Funds\/([^/]+)(\/image)?$/.exec(endpoint);
  if (!match) throw notSupported();
  const fund = state.funds.find(({ id }) => id === match[1]);
  if (!fund) throw new ApiError(404, ErrorCode.business.fundNotFound, 'Không tìm thấy quỹ.');
  const isImage = match[2] !== undefined;
  if (method === 'GET' && !isImage) return toDetail(fund);
  if (method !== 'PUT' && method !== 'DELETE') throw notSupported();
  if (!fund.isOwner) throw new ApiError(403, ErrorCode.business.fundOwnerRequired, 'Không phải chủ quỹ.');

  if (isImage) {
    fund.imageUrl = method === 'PUT' ? pickedImageUri(body) : null;
    return toDetail(fund);
  }
  if (method === 'PUT') return toDetail(updateFund(fund, body as FundBody));
  const block = deleteBlockReason(fund);
  if (block === 1) throw new ApiError(409, ErrorCode.business.fundHasTransactions, 'Quỹ đã có giao dịch.');
  if (block === 2) throw new ApiError(409, ErrorCode.business.fundHasOtherMembers, 'Quỹ đã có người khác.');
  state.funds = state.funds.filter((item) => item !== fund);
  return undefined;
}

function createFund(state: DemoState, { requestId, name, type, customTypeName, description, requiresApproval }: FundBody & { requestId: string }): DemoFund {
  // Gửi lại cùng `requestId` → trả quỹ đã tạo
  const existing = state.funds.find((fund) => fund.requestId === requestId);
  if (existing) return existing;
  const fund = makeFund({
    id: `demo-new-${state.nextFund++}`, requestId, name, type, customTypeName, description, requiresApproval,
    ownerName: state.profile.fullName,
  });
  state.funds.unshift(fund);
  return fund;
}

function updateFund(fund: DemoFund, { name, type, customTypeName, description, requiresApproval }: FundBody): DemoFund {
  if (fund.hasTransactions && (type !== fund.type || customTypeName !== fund.customTypeName)) {
    throw new ApiError(409, ErrorCode.business.fundTypeLocked, 'Loại quỹ đã khóa.');
  }
  return Object.assign(fund, { name, type, customTypeName, description, requiresApproval });
}

/** 0 = xóa được, 1 = đã có giao dịch, 2 = đã có người khác */
function deleteBlockReason(fund: DemoFund): number {
  if (fund.hasTransactions) return 1;
  return fund.memberCount > 1 ? 2 : 0;
}

function toSummary({ id, name, type, customTypeName, imageUrl, totalIncome, totalExpense, isOwner }: DemoFund) {
  return { id, name, type, customTypeName, imageUrl, balance: totalIncome - totalExpense, isOwner };
}

function toDetail(fund: DemoFund) {
  const { description, requiresApproval, totalIncome, totalExpense, memberCount, ownerName, hasTransactions } = fund;
  return {
    ...toSummary(fund),
    description, requiresApproval, totalIncome, totalExpense, memberCount, ownerName,
    isTypeLocked: hasTransactions,
    deleteBlockReason: deleteBlockReason(fund),
  };
}

/** Ảnh không tải lên đâu cả: dùng thẳng tệp vừa chọn trên máy (`uploadFile` giữ `uri`) */
function pickedImageUri(body: unknown): string | null {
  const [part] = body instanceof FormData ? (body.getAll('Image') as unknown[]) : [];
  const uri = (part as { uri?: unknown } | undefined)?.uri;
  return typeof uri === 'string' ? uri : null;
}
