/**
 * Mock thủ công (Jest tự dùng cho mọi test) — API `File` / `Directory` / `Paths` của SDK 58
 * (dùng cho hàng chờ gửi tin). Hệ tệp giả nằm trong bộ nhớ: `__files`.
 */
export const __files = new Set<string>();
export const __sizes = new Map<string, number>();

function join(parts: (string | { uri: string })[]): string {
  return parts
    .map((p) => (typeof p === 'string' ? p : p.uri))
    .map((p, i) => (i === 0 ? p.replace(/\/+$/, '') : p.replace(/^\/+|\/+$/g, '')))
    .join('/');
}

export class Directory {
  uri: string;
  constructor(...parts: (string | { uri: string })[]) {
    this.uri = join(parts);
  }
  get exists() {
    return __files.has(`${this.uri}/`);
  }
  create = jest.fn(() => {
    __files.add(`${this.uri}/`);
  });
}

export class File {
  uri: string;
  constructor(...parts: (string | { uri: string })[]) {
    this.uri = join(parts);
  }
  get exists() {
    return __files.has(this.uri);
  }
  /** Dung lượng giả: test đặt qua `__sizes` */
  get size() {
    return __sizes.get(this.uri) ?? 0;
  }
  copy = jest.fn((dest: File) => {
    __files.add(dest.uri);
  });
  delete = jest.fn(() => {
    __files.delete(this.uri);
  });
}

export const Paths = {
  document: new Directory('file:///document'),
  cache: new Directory('file:///cache'),
};
