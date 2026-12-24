/**
 * Akun & database lewat Supabase.
 *
 * Nama file dan bentuk `pb` sengaja sama seperti sebelumnya, jadi navbar, bookmark,
 * komentar, profil, dan pemutar tidak perlu diubah. Tabelnya ada di supabase/schema.sql.
 */
const URL_ = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const STORE = "pocketbase_auth"; // dibaca juga oleh navbar
const PKCE = "vantanime_oauth";
const TABLES = ["users", "bookmarks", "watched", "comments"];

type Row = Record<string, any>;
type Session = { token: string; refresh: string; expires: number; record: Row };
type Options = {
  filter?: string;
  sort?: string;
  expand?: string;
  fields?: string;
  requestKey?: string | null;
};
type ListResult<T> = {
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
  items: T[];
};

export class AccountError extends Error {
  status: number;
  code: string;
  /** Pesan per kolom, dipakai form daftar. */
  response: { data?: Record<string, { message: string }> };
  constructor(message: string, status = 0, code = "", data?: Record<string, { message: string }>) {
    super(message);
    this.name = "AccountError";
    this.status = status;
    this.code = code;
    this.response = { data };
  }
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Email atau password salah.",
  email_not_confirmed: "Email belum dikonfirmasi. Cek kotak masuk kamu.",
  user_already_exists: "Email ini sudah terdaftar.",
  email_exists: "Email ini sudah terdaftar.",
  weak_password: "Password terlalu lemah. Coba yang lebih panjang.",
  email_address_invalid: "Alamat email tidak valid.",
  email_address_not_authorized: "Server belum bisa mengirim email ke alamat ini.",
  over_email_send_rate_limit: "Terlalu banyak pendaftaran. Coba lagi nanti.",
  over_request_rate_limit: "Terlalu banyak percobaan. Tunggu sebentar.",
  signup_disabled: "Pendaftaran sedang ditutup.",
  user_banned: "Akun ini diblokir.",
};

async function call(path: string, init: RequestInit = {}, token?: string | null) {
  if (!URL_ || !KEY) throw new AccountError("Supabase belum disetel.", 0, "not_configured");
  const headers = new Headers(init.headers);
  headers.set("apikey", KEY);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (typeof init.body === "string") headers.set("Content-Type", "application/json");
  let res: Response;
  try {
    res = await fetch(URL_ + path, { ...init, headers });
  } catch {
    throw new AccountError("Tidak bisa terhubung ke server.", 0, "network");
  }
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    // bukan JSON
  }
  if (!res.ok) {
    const code = String(body?.error_code || body?.code || "");
    throw new AccountError(
      MESSAGES[code] || body?.msg || body?.message || body?.error_description || `Server menjawab ${res.status}.`,
      res.status,
      code,
    );
  }
  return { body, res };
}

/* ------------------------------ sesi ------------------------------ */

function read(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || "null");
    return s?.token && s?.refresh && s?.record?.id ? s : null;
  } catch {
    return null;
  }
}
const write = (s: Session) => localStorage.setItem(STORE, JSON.stringify(s));
const asUser = (row: Row): Row => ({ ...row, collectionId: "users", collectionName: "users" });

async function open(data: any): Promise<Session> {
  const { body } = await call(`/rest/v1/users?select=*&id=eq.${data.user.id}`, {}, data.access_token);
  if (!body?.[0]) throw new AccountError("Profil akun tidak ditemukan. Cek schema.sql sudah dijalankan.", 404);
  const session: Session = {
    token: data.access_token,
    refresh: data.refresh_token,
    expires: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    record: { ...asUser(body[0]), email: data.user.email || "" },
  };
  write(session);
  return session;
}

const stale = (s: Session) => s.expires - Date.now() < 60_000;
let renewing: Promise<Session | null> | null = null;

function renew(): Promise<Session | null> {
  renewing ??= (async () => {
    const run = async () => {
      const s = read(); // tab lain mungkin sudah memperbarui
      if (!s || !stale(s)) return s;
      try {
        const { body } = await call("/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          body: JSON.stringify({ refresh_token: s.refresh }),
        });
        return await open(body);
      } catch (e) {
        const status = (e as AccountError).status;
        if (status === 400 || status === 401 || status === 403) localStorage.removeItem(STORE);
        throw e;
      }
    };
    return navigator.locks ? navigator.locks.request("vantanime-auth", run) : run();
  })().finally(() => {
    renewing = null;
  });
  return renewing;
}

async function token(): Promise<string | null> {
  const s = read();
  if (!s) return null;
  if (!stale(s)) return s.token;
  try {
    return (await renew())?.token ?? null;
  } catch (e) {
    if (read()) throw e; // gangguan jaringan, jangan diam-diam jadi tamu
    return null;
  }
}

/* ------------------------------ Discord ------------------------------ */

const b64 = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function oauth(provider: string): Promise<{ record: Row; meta: Row }> {
  if (!URL_ || !KEY) throw new AccountError("Supabase belum disetel.", 0, "not_configured");
  // Harus dibuka sebelum `await`, kalau tidak dianggap pop-up liar.
  const popup = window.open("", "_blank", "popup,width=480,height=760");
  if (!crypto.subtle) {
    popup?.close();
    throw new AccountError("Login Discord butuh alamat https.", 0, "insecure");
  }
  const verifier = b64(crypto.getRandomValues(new Uint8Array(48)));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  localStorage.setItem(PKCE, JSON.stringify({ verifier, popup: !!popup, at: Date.now() }));
  const query = new URLSearchParams({
    provider,
    redirect_to: `${location.origin}/?login=${provider}`,
    code_challenge: b64(new Uint8Array(hash)),
    code_challenge_method: "s256",
  });
  const url = `${URL_}/auth/v1/authorize?${query}`;
  if (!popup) {
    location.assign(url);
    return new Promise(() => {}); // halaman ini sedang pindah
  }
  popup.location.href = url;

  return new Promise((resolve, reject) => {
    let settled = false;
    let closedAt = 0;
    const stop = () => {
      clearInterval(timer);
      window.removeEventListener("storage", onStorage);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORE || !e.newValue) return;
      const s = read();
      if (!s) return;
      stop();
      // Jendela Discord kadang terbaca "tertutup" padahal belum selesai.
      if (settled) return location.reload();
      settled = true;
      resolve({ record: s.record, meta: { username: s.record.username } });
    };
    const started = Date.now();
    const timer = setInterval(() => {
      if (popup.closed) closedAt ||= Date.now();
      if (!settled && closedAt && Date.now() - closedAt > 4000) {
        settled = true;
        reject(new AccountError("Login Discord dibatalkan.", 0, "cancelled"));
      }
      if (Date.now() - started > 300_000) stop();
    }, 500);
    window.addEventListener("storage", onStorage);
  });
}

/** Berjalan di halaman yang dituju setelah Discord selesai. */
async function finishOAuth() {
  const query = new URLSearchParams(location.search);
  if (location.hash.includes("access_token=")) {
    // Dari link konfirmasi email. Pengguna tetap masuk lewat form.
    history.replaceState(null, "", location.pathname + location.search);
  }
  if (!query.has("login") || !(query.has("code") || query.has("error"))) return;
  let saved: { verifier: string; popup: boolean; at: number } | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(PKCE) || "null");
  } catch {
    // abaikan
  }
  localStorage.removeItem(PKCE);
  history.replaceState(null, "", location.pathname);
  const code = query.get("code");
  // Tanpa verifier berarti bukan browser ini yang memulai login.
  if (!saved || Date.now() - saved.at > 600_000) return;
  try {
    if (code) {
      const { body } = await call("/auth/v1/token?grant_type=pkce", {
        method: "POST",
        body: JSON.stringify({ auth_code: code, code_verifier: saved.verifier }),
      });
      await open(body);
    }
  } catch (e) {
    console.error("Login Discord gagal:", e);
  }
  if (saved.popup) window.close();
  else if (read()) location.replace("/");
}
if (typeof window !== "undefined") void finishOAuth();

/* ------------------------------ filter ------------------------------ */

type Node =
  | { field: string; value: string }
  | { op: "and" | "or"; items: Node[] };

/** Membaca filter seperti: user='a' && (status='x' || status='y') */
export function parseFilter(input: string): Node | null {
  if (!input.trim()) return null;
  const tokens: string[] = [];
  const re = /\s*(&&|\|\||[()=]|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[\w.-]+)/y;
  while (re.lastIndex < input.trimEnd().length) {
    const m = re.exec(input);
    if (!m) throw new AccountError("Filter tidak dikenali.", 400, "bad_filter");
    tokens.push(m[1]);
  }
  let i = 0;
  const atom = (): Node => {
    if (tokens[i] === "(") {
      i++;
      const inner = either();
      if (tokens[i++] !== ")") throw new AccountError("Filter tidak lengkap.", 400, "bad_filter");
      return inner;
    }
    const [field, eq, raw] = [tokens[i], tokens[i + 1], tokens[i + 2]];
    if (!/^\w+$/.test(field || "") || eq !== "=" || raw === undefined || /^[()=&|]/.test(raw))
      throw new AccountError("Filter tidak dikenali.", 400, "bad_filter");
    i += 3;
    return { field, value: /^["']/.test(raw) ? raw.slice(1, -1).replace(/\\(.)/g, "$1") : raw };
  };
  const chain = (sep: string, op: "and" | "or", next: () => Node) => (): Node => {
    const items = [next()];
    while (tokens[i] === sep) {
      i++;
      items.push(next());
    }
    return items.length > 1 ? { op, items } : items[0];
  };
  const both = chain("&&", "and", atom);
  const either: () => Node = chain("||", "or", both);
  const tree = either();
  if (i < tokens.length) throw new AccountError("Filter tidak dikenali.", 400, "bad_filter");
  return tree;
}

const quote = (v: string) => `"${v.replace(/(["\\])/g, "\\$1")}"`;
const render = (n: Node): string =>
  "op" in n ? `${n.op}(${n.items.map(render).join(",")})` : `${n.field}.eq.${quote(n.value)}`;

/** `id = a || id = b || ...` bisa sangat panjang, jadi dipecah. */
function idList(n: Node | null): string[] | null {
  if (!n || !("op" in n) || n.op !== "or") return null;
  const ids = n.items.map((x) => ("field" in x && x.field === "id" ? x.value : ""));
  return ids.every(Boolean) ? ids : null;
}

/* ------------------------------ tabel ------------------------------ */

async function byIds(table: string, ids: string[], select = "*"): Promise<Row[]> {
  const unique = [...new Set(ids)];
  const out: Row[] = [];
  const t = await token();
  for (let i = 0; i < unique.length; i += 100) {
    const list = unique.slice(i, i + 100).map(quote).join(",");
    const { body } = await call(
      `/rest/v1/${table}?select=${encodeURIComponent(select)}&id=in.${encodeURIComponent(`(${list})`)}`,
      {},
      t,
    );
    out.push(...body);
  }
  return out;
}

async function withExpand(table: string, rows: Row[], expand?: string): Promise<Row[]> {
  const items: Row[] = rows.map((r) => ({ ...(table === "users" ? asUser(r) : r), expand: {} }));
  if (expand === "user" && items.length) {
    const users = new Map((await byIds("users", items.map((r) => r.user))).map((u) => [u.id, asUser(u)]));
    for (const r of items) if (users.has(r.user)) r.expand.user = users.get(r.user);
  }
  if (expand === "watchHistory") {
    const ids = items.flatMap((r) => r.watchHistory || []);
    const seen = new Map((ids.length ? await byIds("watched", ids) : []).map((w) => [w.id, w]));
    for (const r of items)
      r.expand.watchHistory = (r.watchHistory || []).map((id: string) => seen.get(id)).filter(Boolean);
  }
  return items;
}

const FORMATS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

async function uploadAvatar(user: string, file: File, t: string | null) {
  const ext = FORMATS[file.type];
  if (!ext) throw new AccountError("Foto harus JPG, PNG, WebP, atau GIF.", 400);
  if (file.size > 2 * 1024 * 1024) throw new AccountError("Ukuran foto maksimal 2 MB.", 400);
  const path = `avatars/${user}/${Date.now()}.${ext}`;
  await call(`/storage/v1/object/${path}`, { method: "POST", body: file, headers: { "Content-Type": file.type } }, t);
  return `${URL_}/storage/v1/object/public/${path}`;
}

class Collection<T = any> {
  constructor(private table: string) {}

  private async query(opts: Options, from: number, size: number) {
    const params = new URLSearchParams({ select: opts.fields || "*" });
    const tree = opts.filter ? parseFilter(opts.filter) : null;
    if (tree) {
      if ("op" in tree) params.set(tree.op, `(${tree.items.map(render).join(",")})`);
      else params.set("and", `(${render(tree)})`);
    }
    const sort = opts.sort || (opts.fields ? "" : "id");
    if (sort) params.set("order", sort.startsWith("-") ? `${sort.slice(1)}.desc` : `${sort}.asc`);
    params.set("offset", String(from));
    params.set("limit", String(size));
    try {
      const { body, res } = await call(
        `/rest/v1/${this.table}?${params}`,
        { headers: { Prefer: "count=exact" } },
        await token(),
      );
      return { rows: body as Row[], total: Number(res.headers.get("content-range")?.split("/")[1]) || body.length };
    } catch (e) {
      if ((e as AccountError).status === 416) return { rows: [], total: 0 }; // halaman lewat batas
      throw e;
    }
  }

  async getList(page = 1, perPage = 30, opts: Options = {}): Promise<ListResult<T>> {
    if (!TABLES.includes(this.table)) return { page, perPage, totalItems: 0, totalPages: 0, items: [] };
    const { rows, total } = await this.query(opts, (page - 1) * perPage, perPage);
    return {
      page,
      perPage,
      totalItems: total,
      totalPages: Math.ceil(total / perPage),
      items: (await withExpand(this.table, rows, opts.expand)) as T[],
    };
  }

  async getFullList(opts: Options = {}): Promise<T[]> {
    const ids = idList(opts.filter ? parseFilter(opts.filter) : null);
    if (ids) return (await withExpand(this.table, await byIds(this.table, ids, opts.fields), opts.expand)) as T[];
    const out: Row[] = [];
    for (;;) {
      const { rows, total } = await this.query({ ...opts, sort: opts.sort || "id" }, out.length, 500);
      out.push(...rows);
      if (!rows.length || out.length >= total) break;
    }
    return (await withExpand(this.table, out, opts.expand)) as T[];
  }

  async getFirstListItem(filter: string, opts: Options = {}): Promise<T> {
    const { items } = await this.getList(1, 1, { ...opts, filter });
    if (!items[0]) throw new AccountError("Data tidak ditemukan.", 404, "not_found");
    return items[0];
  }

  async getOne(id: string, opts: Options = {}): Promise<T> {
    return this.getFirstListItem(`id = ${JSON.stringify(id)}`, opts);
  }

  async create(data: Row, _opts?: Options): Promise<T> {
    if (this.table === "users") return (await signUp(data)) as T;
    const { body } = await call(
      `/rest/v1/${this.table}`,
      { method: "POST", body: JSON.stringify(data), headers: { Prefer: "return=representation" } },
      await token(),
    );
    return body[0] as T;
  }

  async update(id: string, data: Row, _opts?: Options): Promise<T> {
    const t = await token();
    const { "watchHistory+": added, ...patch } = data;
    if (added) {
      await call("/rest/v1/rpc/add_watch", { method: "POST", body: JSON.stringify({ bookmark_id: id, watched_id: added }) }, t);
      if (!Object.keys(patch).length) return this.getOne(id);
    }
    if (this.table === "users" && typeof File !== "undefined" && patch.avatar instanceof File)
      patch.avatar = await uploadAvatar(id, patch.avatar, t);
    const { body } = await call(
      `/rest/v1/${this.table}?id=eq.${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(patch), headers: { Prefer: "return=representation" } },
      t,
    );
    if (!body?.[0]) throw new AccountError("Data tidak ditemukan atau bukan milik kamu.", 404, "not_found");
    if (this.table !== "users") return body[0] as T;
    const s = read();
    const record = asUser(body[0]);
    if (s && s.record.id === id) write({ ...s, record: { ...record, email: s.record.email } });
    return record as T;
  }

  async authWithPassword(email: string, password: string): Promise<{ record: Row; token: string }> {
    if (!email.includes("@")) throw new AccountError("Masuk pakai email, bukan username.", 400, "need_email");
    const { body } = await call("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const s = await open(body);
    return { record: s.record, token: s.token };
  }

  authWithOAuth2({ provider }: { provider: string }) {
    return oauth(provider);
  }

  async authRefresh(): Promise<{ record: Row; token: string }> {
    let s = read();
    if (!s) throw new AccountError("Sesi sudah habis.", 401, "no_session");
    try {
      if (stale(s)) s = await renew();
      else await call("/auth/v1/user", {}, s.token);
    } catch (e) {
      // Sinyal jelek bukan alasan untuk mengeluarkan pengguna.
      const status = (e as AccountError).status;
      if (status !== 0 && status < 500 && status !== 429) throw e;
    }
    if (!s) throw new AccountError("Sesi sudah habis.", 401, "no_session");
    return { record: s.record, token: s.token };
  }
}

async function signUp(data: Row) {
  const username = String(data.username || "").trim();
  const fail = (field: string, message: string) => new AccountError(message, 400, "invalid", { [field]: { message } });
  if (!/^[A-Za-z0-9_.]{3,24}$/.test(username))
    throw fail("username", "Username 3-24 karakter: huruf, angka, titik, atau garis bawah.");
  if (data.password !== data.passwordConfirm) throw fail("password", "Kedua password tidak sama.");
  const { body: taken } = await call(`/rest/v1/users?select=id&username=eq.${encodeURIComponent(username)}`);
  if (taken.length) throw fail("username", "Username ini sudah dipakai.");
  const { body } = await call(`/auth/v1/signup?redirect_to=${encodeURIComponent(location.origin)}`, {
    method: "POST",
    body: JSON.stringify({ email: String(data.email).trim(), password: data.password, data: { username } }),
  });
  // Tanpa access_token berarti Supabase menunggu konfirmasi email.
  return { ...(body.user || body), username, needsConfirm: !body.access_token };
}

export const pb = {
  authStore: {
    get isValid() {
      return !!read();
    },
    get record(): Row | null {
      return read()?.record ?? null;
    },
    get token() {
      return read()?.token ?? "";
    },
    clear() {
      const s = read();
      localStorage.removeItem(STORE);
      if (s) void call("/auth/v1/logout?scope=local", { method: "POST" }, s.token).catch(() => {});
    },
  },
  collection<T = any>(name: string) {
    return new Collection<T>(name);
  },
};
