# Contract: Account Deletion API

Business API (cổng 5377). Lỗi luôn có dạng `{ "errorcode": number, "message": string }`. Thời gian là UTC, có `Z`. Enum trong JSON là số.

| Method | Đường dẫn | Ai gọi được | Việc |
|---|---|---|---|
| GET | `/api/AccountDeletion/preview` | Người đã đăng nhập | Thông tin cho màn giải thích và xử lý quỹ |
| POST | `/api/AccountDeletion/verification` | Người đã đăng nhập | Xác nhận lại danh tính |
| POST | `/api/AccountDeletion` | Người đã đăng nhập | Xác nhận cuối, ghi nhận yêu cầu |
| POST | `/api/AccountDeletionWeb/verification` | Ẩn danh | Xác nhận danh tính trên trang web |
| POST | `/api/AccountDeletionWeb/preview` | Ẩn danh + `verificationToken` | Như preview của app |
| POST | `/api/AccountDeletionWeb` | Ẩn danh + `verificationToken` | Xác nhận cuối |
| GET | `/api/FundOwnerTransfers/unseen` | Người đã đăng nhập | Thông báo "bạn là chủ quỹ mới" |
| PUT | `/api/FundOwnerTransfers/{transferId}/seen` | Người đã đăng nhập | Đánh dấu đã xem |

Endpoint phục vụ trang: [web-page.md](./web-page.md). Hủy yêu cầu: [auth-api-changes.md](./auth-api-changes.md).

**Đã xóa**: `DELETE /api/User`, `GET /api/User/apple-status` → 405 / 404. Mã 3138 của 001 không còn được trả.

## Luồng

```text
App:  preview ─► giải thích, xử lý quỹ ─► đăng nhập lại ─► verification ─► xác nhận cuối ─► về màn đăng nhập
Web:  đăng nhập ─► verification ─► preview ─► giải thích, xử lý quỹ ─► xác nhận cuối ─► trang kết quả
```

Trước xác nhận cuối, không bước nào đổi tài khoản, phiên hoặc quỹ (US1.4).

## GET `/preview`

```json
{
  "displayName": "Nguyễn An",
  "email": "an@example.com",
  "linkedProviders": [2, 5],
  "scheduledDeletionAt": "2027-01-15T08:30:00Z",
  "pendingDeletion": null,
  "ownedFunds": [
    {
      "fundId": "6f0c…", "name": "Đà Lạt tháng 3", "type": 1, "customTypeName": null, "imageUrl": null,
      "balance": 1000000, "action": 1,
      "candidates": [ { "memberId": "a1…", "displayName": "Trần Bình", "avatarUrl": null } ]
    },
    {
      "fundId": "77b2…", "name": "Quỹ riêng", "type": 5, "customTypeName": null, "imageUrl": null,
      "balance": 0, "action": 2, "candidates": []
    }
  ],
  "outstandingContributions": []
}
```

- `scheduledDeletionAt`: ngày dự kiến nếu xác nhận ngay bây giờ. Ngày chính thức nằm ở phản hồi xác nhận cuối.
- `linkedProviders`: 2 Google, 5 Apple. `email` rỗng → màn hình báo sẽ không có email xác nhận.
- `action`: 1 phải chọn chủ quỹ mới trong `candidates`; 2 quỹ sẽ bị xóa theo, phải cảnh báo và hỏi riêng (FR-009).
- `candidates` chỉ gồm người có tài khoản và không đang chờ xóa. Màn chọn phải nói người được chọn sẽ **giữ tiền** của quỹ (FR-010).
- `balance`: số dư cần bàn giao, chỉ để nhắc, không chặn (FR-005).
- `outstandingContributions`: `{ fundId, fundName, amount }`. Luôn rỗng tới khi có THU-02.
- `pendingDeletion`: `{ requestedAt, scheduledDeletionAt }` khi đã có yêu cầu đang chờ; chỉ gặp trên web. Khi đó `ownedFunds` rỗng, trang hiện ngày xóa và cách hủy.
- Danh sách "mất gì, còn gì" là chữ cố định trong app và trang web, theo bảng "Dữ liệu sau khi xóa".

## POST `/verification`

App:

```json
{ "provider": 5, "platform": 1, "code": "<mã ủy quyền>", "nonce": "<nonce gốc>" }
```

| Trường | Quy tắc |
|---|---|
| `provider` | Bắt buộc, 2 hoặc 5 |
| `platform` | Bắt buộc, 1 iOS, 2 Android. Quyết định `client_id` và `redirect_uri` khi đổi mã: Google luôn dùng web client, `redirect_uri` rỗng; Apple iOS dùng bundle ID, không có `redirect_uri`; Apple Android dùng Services ID và `AndroidReauthRedirectUri` |
| `code` | Bắt buộc, tối đa 4096. Google: `serverAuthCode`. Apple: `authorizationCode` |
| `nonce` | Tối đa 128. Bắt buộc khi yêu cầu Apple có gửi nonce |

Web: cùng các trường, **không có** `platform`. Máy chủ luôn dùng cấu hình web, nên mã cấp cho app không dùng được ở đây.

**200**:

```json
{ "verificationToken": "…", "provider": 5, "expiresAt": "2027-01-01T09:00:00Z", "canRevokeAutomatically": true }
```

- Tài khoản nối hai nhà cung cấp: gọi thêm một lần cho bên còn lại nếu người dùng muốn, được thêm một `verificationToken`.
- `canRevokeAutomatically = false`: nhà cung cấp không trả token; app báo người dùng sẽ phải tự ngắt quyền.
- Mọi lý do không xác nhận được → **cùng** 422 / 3139, cùng thông điệp.

## POST `/` — xác nhận cuối

```json
{
  "verificationTokens": ["…"],
  "transfers": [ { "fundId": "6f0c…", "newOwnerMemberId": "a1…" } ],
  "deleteFundIds": ["77b2…"]
}
```

| Trường | Quy tắc |
|---|---|
| `verificationTokens` | 1–2 phần tử, mỗi phần tử tối đa 128. Còn hạn, cùng tài khoản; ở app phải là tài khoản đang đăng nhập |
| `transfers` | Mỗi quỹ `action = 1` đúng một dòng. Tối đa 500 |
| `deleteFundIds` | Mỗi quỹ `action = 2` đúng một lần. Tối đa 500 |

**200**:

```json
{
  "requestedAt": "2027-01-01T08:40:00Z",
  "scheduledDeletionAt": "2027-01-15T08:40:00Z",
  "willEmail": true,
  "manualRevocationProviders": [2]
}
```

- Ghi nhận trọn vẹn hoặc không có gì thay đổi. Sau 200, mọi phiên ở mọi máy bị từ chối ngay; quyền chủ quỹ đã chuyển.
- App xóa phiên trên máy và về màn đăng nhập, như đăng xuất.
- `manualRevocationProviders`: nhà cung cấp đã nối mà máy chủ không ngắt được; màn hình chỉ cách tự ngắt.
- **Mất phản hồi**: web gửi lại y nguyên → 200 với cùng ngày, không tạo yêu cầu thứ hai. App gửi lại sẽ nhận 401 vì phiên đã bị thu hồi; về màn đăng nhập, đăng nhập lại sẽ
  thấy `pendingDeletion`.
- 409 / 3141: tải lại preview, giữ các lựa chọn còn hợp lệ, cho người dùng xem lại. `verificationToken` vẫn dùng được nếu còn hạn.

## GET `/api/FundOwnerTransfers/unseen`

```json
[ { "id": "…", "fundId": "6f0c…", "fundName": "Đà Lạt tháng 3", "previousOwnerName": "Nguyễn An", "transferredAt": "2027-01-01T08:40:00Z" } ]
```

Chỉ trả các lần chuyển tới người gọi, khi họ **vẫn** là chủ quỹ đó. Mới nhất trước. Rỗng khi không có.

`PUT /{transferId}/seen` → **204**, gọi lại vẫn 204. Của người khác hoặc không tồn tại → 404 / 3132.

## Mã lỗi

| HTTP | Mã | Khi nào | App nên làm |
|---|---|---|---|
| 400 | 106 – 111 | Thiếu, quá dài, sai dạng, quá số lượng | Lỗi lập trình; báo chung |
| 401 | — | Chưa đăng nhập, hoặc phiên đã bị thu hồi | Luồng làm mới token |
| 422 | **3139** `IdentityVerificationFailed` | Không xác nhận được danh tính, mọi lý do | "Không xác nhận được, thử lại đúng tài khoản đã dùng với Sổ Quỹ" |
| 422 | **3140** `DeletionVerificationExpired` | `verificationToken` sai, hết hạn, khác tài khoản hoặc khác nơi cấp | Xác nhận danh tính lại, giữ lựa chọn quỹ |
| 409 | **3141** `FundDecisionsOutdated` | Quỹ hoặc người được chọn đã thay đổi | Tải lại preview |
| 503 | 1025 | Không kết nối được Google / Apple | Nút thử lại |

## Việc phía app

Phát hành cùng máy chủ.

- Mục Cá nhân: thay hộp xác nhận đang có (`useDeleteAccount`) bằng luồng ở trên. Bỏ `deleteMyAccount`, `getAppleLinkStatus`.
- Google: cấu hình riêng cho lần xác nhận này `offlineAccess: true`, `forceCodeForRefreshToken: true`, `signOut()` trước khi `signIn()`. Đăng nhập thường vẫn để `offlineAccess: false`.
- Apple trên iOS: lấy `authorizationCode` như đang có. Apple trên Android: mở trình duyệt với `redirect_uri` là callback mới ở [auth-api-changes.md](./auth-api-changes.md).
- Màn đăng nhập: xử lý `pendingDeletion` trước khi coi là đã đăng nhập; hai nút giữ tài khoản và để tiếp tục.
- Danh sách quỹ: gọi `unseen`, hiện thông báo, gọi `seen` khi người dùng đóng.
- `constants/errorCode.ts`, `errorMessage.ts`, `lib/i18n/en.ts`: thêm 3139–3141, bỏ 3138. Cập nhật `fakeBackend.ts` và test.
- Ngày hiển thị theo giờ của máy.
