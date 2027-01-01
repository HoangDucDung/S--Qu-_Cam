/**
 * `npm run adb:reverse` — chuyển tiếp cổng từ emulator/máy Android (USB) về máy tính, để app gọi được
 * `localhost` (Metro + Auth API + Business API). `adb reverse` mất khi emulator khởi động lại → chạy lại lệnh này.
 *
 * - Cổng API lấy từ EXPO_PUBLIC_AUTH_API_URL / EXPO_PUBLIC_BUSINESS_API_URL trong `.env.local` rồi `.env`
 *   (chỉ các URL trỏ tới localhost / 127.0.0.1), luôn kèm cổng Metro 8081.
 * - Tìm adb theo thứ tự: ANDROID_HOME, ANDROID_SDK_ROOT, SDK mặc định của Android Studio, rồi PATH.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const METRO_PORT = 8081;
const API_URL_KEYS = ['EXPO_PUBLIC_AUTH_API_URL', 'EXPO_PUBLIC_BUSINESS_API_URL'];

function findAdb() {
  const exe = process.platform === 'win32' ? 'adb.exe' : 'adb';
  const sdkRoots = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.platform === 'win32' && process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
    process.platform === 'darwin' && path.join(os.homedir(), 'Library', 'Android', 'sdk'),
    process.platform === 'linux' && path.join(os.homedir(), 'Android', 'Sdk'),
  ].filter(Boolean);

  for (const root of sdkRoots) {
    const candidate = path.join(root, 'platform-tools', exe);
    if (fs.existsSync(candidate)) return candidate;
  }
  return 'adb'; // thử trong PATH
}

/** Đọc biến KEY=VALUE từ các file env (file đứng trước được ưu tiên) */
function readEnv(files) {
  const env = {};
  for (const file of files) {
    const full = path.join(__dirname, '..', file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (match && !(match[1] in env)) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}

function localPort(url) {
  try {
    const u = new URL(url);
    if (!['localhost', '127.0.0.1'].includes(u.hostname)) return null;
    return Number(u.port || (u.protocol === 'https:' ? 443 : 80));
  } catch {
    return null;
  }
}

const env = { ...readEnv(['.env.local', '.env']), ...process.env };
const ports = new Set([METRO_PORT]);
for (const key of API_URL_KEYS) {
  const port = env[key] && localPort(env[key]);
  if (port) ports.add(port);
}

const adb = findAdb();
const run = (args) => execFileSync(adb, args, { encoding: 'utf8' }).trim();

try {
  const devices = run(['devices'])
    .split(/\r?\n/)
    .slice(1)
    .filter((line) => /\tdevice$/.test(line));
  if (devices.length === 0) {
    console.error('Không thấy thiết bị Android nào đang kết nối (emulator đã bật chưa?).');
    process.exit(1);
  }

  for (const port of ports) {
    run(['reverse', `tcp:${port}`, `tcp:${port}`]);
    console.log(`✔ adb reverse tcp:${port} → tcp:${port}`);
  }
  console.log('\nĐang chuyển tiếp:\n' + run(['reverse', '--list']));
} catch (err) {
  console.error(`Chạy adb thất bại (${adb}): ${err.message}`);
  console.error('Cài Android SDK Platform-Tools hoặc đặt biến ANDROID_HOME trỏ tới thư mục Android SDK.');
  process.exit(1);
}
