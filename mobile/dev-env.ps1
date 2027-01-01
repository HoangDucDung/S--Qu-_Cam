# Script khởi động môi trường phát triển Sổ Quỹ
# Chạy lệnh này mỗi khi mở Terminal mới: . .\dev-env.ps1
# Build cho điện thoại Android thật (ARM) thay vì emulator: . .\dev-env.ps1 -AllArch

param(
  # Mặc định chỉ build native cho x86_64 (emulator trên PC) — nhanh và ít tốn RAM hơn build cả 4 kiến trúc
  [switch]$AllArch
)

$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
# Gradle cache rất nặng (vài GB) — ưu tiên ổ E nếu có để không đầy ổ C
$env:GRADLE_USER_HOME = if (Test-Path "E:\") { "E:\gradle-cache" } else { "C:\gradle-cache" }
$env:Path = $env:JAVA_HOME + "\bin;" + $env:ANDROID_HOME + "\platform-tools;" + $env:ANDROID_HOME + "\emulator;" + [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

if ($AllArch) {
  Remove-Item Env:ORG_GRADLE_PROJECT_reactNativeArchitectures -ErrorAction SilentlyContinue
  $archLabel = "tat ca (theo android/gradle.properties)"
} else {
  $env:ORG_GRADLE_PROJECT_reactNativeArchitectures = "x86_64"
  $archLabel = "x86_64 (emulator)"
}

foreach ($check in @(
  @{ Name = "JAVA_HOME   "; Path = "$env:JAVA_HOME\bin\java.exe" },
  @{ Name = "ANDROID_HOME"; Path = "$env:ANDROID_HOME\platform-tools\adb.exe" }
)) {
  $value = if ($check.Name -like "JAVA*") { $env:JAVA_HOME } else { $env:ANDROID_HOME }
  if (Test-Path $check.Path) {
    Write-Host "[OK]  $($check.Name): $value" -ForegroundColor Green
  } else {
    Write-Host "[!!]  $($check.Name): $value (khong tim thay)" -ForegroundColor Red
  }
}
Write-Host "[OK]  GRADLE cache: $env:GRADLE_USER_HOME" -ForegroundColor Green
Write-Host "[OK]  Kien truc  : $archLabel" -ForegroundColor Green
Write-Host ""
Write-Host "Lenh hay dung:" -ForegroundColor Cyan
Write-Host "  npx expo start --dev-client  <- Dev server hang ngay (khong can build lai)" -ForegroundColor Yellow
Write-Host "  npm run android              <- Build + cai app (chi khi doi thu vien native / app.config.ts)" -ForegroundColor Yellow
Write-Host "  npm run adb:reverse          <- Chuyen tiep cong 8081 + 5362 (Auth) + 5377 (Business) ve may tinh" -ForegroundColor Yellow
Write-Host "                               <- Chay lai sau moi lan khoi dong emulator" -ForegroundColor DarkYellow
