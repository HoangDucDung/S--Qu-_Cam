---
paths:
  - "Tests/**"
---

# Test backend (xUnit + Moq)

- API đang chạy khoá DLL Debug → `dotnet test --configuration Release`. Test đỏ thì báo kèm output, không báo xong.
- Service / Manager có rẽ nhánh → test luồng thành công và TỪNG nhánh `throw` (đúng loại exception + đúng mã lỗi).
- Dựng service: `Mock<ILazyloadProvider>` + `Setup(x => x.LazyGetRequiredService<IXxx>())` cho từng phụ thuộc, kể cả `ILoggerFactory`.
- `IMapper` dùng mapper THẬT `TestMapper.Instance`. Ảnh giả: `TestSupport/ImageBytes`.
- Thời gian: gán `Clock`, không phụ thuộc `DateTime.Now`.
- KHÔNG dùng DB / Redis / HTTP thật; tích hợp ngoài test bằng `Mock<IBaseHttpClient>`.
