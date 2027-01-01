# Business service (cổng 8080 trong container).
# Build — chạy từ backend/SoQuyBackend (build context phải là gốc solution vì cần các project dùng chung):
#   docker build -f Presentation/SoQuy.Controller.Business/Dockerfile -t soquy-business:1.0 .
#
# Cấu hình lấy từ Config-prod/ (bản production; Config/ là của máy dev) → /app/Config trong image.
# Image chứa mật khẩu / khoá → chỉ chép thẳng lên máy chủ (docker save | ssh), KHÔNG đẩy lên kho image công khai.
# Ảnh người dùng tải lên lưu ở /data/storage → PHẢI gắn volume, không thì cập nhật image là mất ảnh, VD
#   -v soquy-storage:/data/storage

# ---------- Build ----------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Chép riêng các .csproj rồi restore trước → đổi code mà không đổi gói thì Docker dùng lại lớp đã restore
COPY Core/Project.SoQuy.Application.Contract/Project.SoQuy.Application.Contract.csproj Core/Project.SoQuy.Application.Contract/
COPY Core/Project.SoQuy.Application/Project.SoQuy.Application.csproj Core/Project.SoQuy.Application/
COPY Core/Project.SoQuy.Domain.Share/Project.SoQuy.Domain.Share.csproj Core/Project.SoQuy.Domain.Share/
COPY Core/Project.SoQuy.Domain/Project.SoQuy.Domain.csproj Core/Project.SoQuy.Domain/
COPY Extension/Project.SoQuy.Extension/Project.SoQuy.Extension.csproj Extension/Project.SoQuy.Extension/
COPY Infrastructure/Integrations/Project.SoQuy.Integration.Google/Project.SoQuy.Integration.Google.csproj Infrastructure/Integrations/Project.SoQuy.Integration.Google/
COPY Infrastructure/Integrations/Project.SoQuy.Integration.Apple/Project.SoQuy.Integration.Apple.csproj Infrastructure/Integrations/Project.SoQuy.Integration.Apple/
COPY Infrastructure/Integrations/Project.SoQuy.Integration.Email/Project.SoQuy.Integration.Email.csproj Infrastructure/Integrations/Project.SoQuy.Integration.Email/
COPY Infrastructure/Project.SoQuy.Infrastructure.MySql/Project.SoQuy.Infrastructure.MySql.csproj Infrastructure/Project.SoQuy.Infrastructure.MySql/
COPY Infrastructure/Project.SoQuy.Integration/Project.SoQuy.Integration.csproj Infrastructure/Project.SoQuy.Integration/
COPY Infrastructure/Project.SoQuy.Storage/Project.SoQuy.Storage.csproj Infrastructure/Project.SoQuy.Storage/
COPY Lib/Project.SoQuy.Cache/Project.SoQuy.Cache.csproj Lib/Project.SoQuy.Cache/
COPY Lib/Project.SoQuy.Host.Base/Project.SoQuy.Host.Base.csproj Lib/Project.SoQuy.Host.Base/
COPY Lib/Project.SoQuy.Libs/Project.SoQuy.Libs.csproj Lib/Project.SoQuy.Libs/
COPY Presentation/SoQuy.Controller.Base/SoQuy.Controller.Base.csproj Presentation/SoQuy.Controller.Base/
COPY Presentation/SoQuy.Controller.Business/SoQuy.Controller.Business.csproj Presentation/SoQuy.Controller.Business/
RUN dotnet restore Presentation/SoQuy.Controller.Business/SoQuy.Controller.Business.csproj

COPY . .
RUN dotnet publish Presentation/SoQuy.Controller.Business/SoQuy.Controller.Business.csproj \
    -c Release -o /app/publish --no-restore /p:UseAppHost=false

# ---------- Runtime ----------
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# StorageConfig__RootPath: thư mục gốc ảnh trong container (khớp volume /data/storage), chứa <khu>/<userId>/; ghi đè storage.json
ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_HTTP_PORTS=8080 \
    StorageConfig__RootPath=/data/storage

# Tạo sẵn thư mục ảnh thuộc user chạy app → volume mới tạo nhận đúng quyền ghi
RUN mkdir -p /data/storage && chown -R $APP_UID /data/storage

COPY --from=build /app/publish .
COPY Config-prod/ ./Config/

# Chạy bằng user thường (có sẵn trong image), không chạy root
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "SoQuy.Controller.Business.dll"]
