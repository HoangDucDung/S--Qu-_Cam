/**
 * `npm run start:device` — chạy Metro cho ĐIỆN THOẠI THẬT (iPhone / Android) cùng mạng Wi-Fi với máy tính.
 *
 * Điện thoại không hiểu `localhost` của máy tính, nên script:
 *   1. Tìm địa chỉ IPv4 LAN của máy tính (bỏ qua card ảo: WSL, Hyper-V, VirtualBox, VMware, Docker…).
 *   2. Đặt EXPO_PUBLIC_AUTH_API_URL / EXPO_PUBLIC_BUSINESS_API_URL = http://<IP>:5362/api và :5377/api
 *      (cổng HTTP của backend — chứng chỉ HTTPS dev chỉ cấp cho "localhost" nên iPhone không tin).
 *      Biến môi trường đặt sẵn được ưu tiên hơn `.env` → không phải sửa file `.env`.
 *   3. Chạy `expo start --lan`, Metro in mã QR:
 *      - mặc định `--dev-client`: quét bằng app Sổ Quỹ (development build, đủ Google Sign-In)
 *      - `--go` (`npm run start:go`): quét bằng app Expo Go — đăng nhập Google tự tắt (constants/runtime.ts)
 *
 * Tuỳ chọn:
 *   --host=192.168.1.10  chỉ định IP khi máy có nhiều card mạng
 *   --clear              xoá cache Metro (cần khi vừa đổi biến EXPO_PUBLIC_*)
 *   --go                 mở bằng Expo Go thay vì development build
 * Cổng API đổi được qua SOQUY_AUTH_HTTP_PORT / SOQUY_BUSINESS_HTTP_PORT.
 */
const { spawn } = require('child_process');
const os = require('os');

const AUTH_PORT = process.env.SOQUY_AUTH_HTTP_PORT ?? '5362';
const BUSINESS_PORT = process.env.SOQUY_BUSINESS_HTTP_PORT ?? '5377';
const VIRTUAL_ADAPTER = /(vethernet|wsl|hyper-v|virtualbox|vmware|docker|loopback|bluetooth|tailscale|zerotier)/i;

function parseArgs(argv) {
  const hostArg = argv.find((arg) => arg.startsWith('--host='));
  return {
    host: hostArg ? hostArg.slice('--host='.length) : null,
    clear: argv.includes('--clear'),
    go: argv.includes('--go'),
  };
}

/** IPv4 LAN — ưu tiên dải mạng gia đình/văn phòng (192.168.x, 10.x, 172.16–31.x) trên card thật */
function findLanAddress() {
  const candidates = [];
  for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
    if (VIRTUAL_ADAPTER.test(name)) continue;
    for (const address of addresses ?? []) {
      if (address.family !== 'IPv4' || address.internal) continue;
      candidates.push({ name, ip: address.address });
    }
  }
  const isPrivate = ({ ip }) =>
    ip.startsWith('192.168.') || ip.startsWith('10.') || /^172\.(1[6-9]|2\d|3[01])\./.test(ip);
  return candidates.find(isPrivate) ?? candidates[0] ?? null;
}

function main() {
  const { host, clear, go } = parseArgs(process.argv.slice(2));
  const lan = host ? { name: 'chỉ định qua --host', ip: host } : findLanAddress();

  if (!lan) {
    console.error('Không tìm thấy địa chỉ IPv4 LAN. Kiểm tra Wi-Fi hoặc chạy: npm run start:device -- --host=<IP>');
    process.exit(1);
  }

  const env = {
    ...process.env,
    EXPO_PUBLIC_AUTH_API_URL: `http://${lan.ip}:${AUTH_PORT}/api`,
    EXPO_PUBLIC_BUSINESS_API_URL: `http://${lan.ip}:${BUSINESS_PORT}/api`,
    // Metro quảng bá đúng IP này trong mã QR (không lấy nhầm card ảo)
    REACT_NATIVE_PACKAGER_HOSTNAME: lan.ip,
  };

  console.log(`IP máy tính : ${lan.ip} (${lan.name})`);
  console.log(`Auth API    : ${env.EXPO_PUBLIC_AUTH_API_URL}`);
  console.log(`Business API: ${env.EXPO_PUBLIC_BUSINESS_API_URL}`);
  console.log('Điện thoại phải cùng mạng Wi-Fi; tường lửa Windows phải cho phép cổng 8081, 5362, 5377.\n');

  console.log(
    go
      ? 'Chế độ: Expo Go (quét QR bằng app Expo Go)\n'
      : 'Chế độ: development build (quét QR bằng app Sổ Quỹ)\n'
  );

  const args = ['expo', 'start', go ? '--go' : '--dev-client', '--lan'];
  // Biến EXPO_PUBLIC_* được nhúng lúc Metro biên dịch → đổi IP cần xoá cache để không dùng bản cũ
  if (clear) args.push('--clear');

  const child = spawn('npx', args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  child.on('exit', (code) => process.exit(code ?? 0));
}

if (require.main === module) {
  main();
}

module.exports = { findLanAddress, parseArgs };
