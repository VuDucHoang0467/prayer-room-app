import "server-only";
import { createClient } from "@supabase/supabase-js";
import {
  createHmac,
  randomBytes,
  randomInt,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const secret = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const sign = (value: string) =>
  createHmac("sha256", secret)
    .update("prayer:v2:" + value)
    .digest("base64url");
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = () =>
  Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join(
    "",
  );
function equal(a: string, b: string) {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

class Failure extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
function userId(request: Request) {
  const [id, expiry, signature, ...extra] = (
    request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1] || ""
  ).split(".");
  if (
    !id ||
    !signature ||
    extra.length ||
    !equal(sign(id + "." + expiry), signature) ||
    Number(expiry) <= Date.now()
  )
    throw new Failure("Phiên đã hết hạn. Vui lòng đăng nhập lại.", 401);
  return id;
}
const attempts = new Map<string, number[]>();
function limit(key: string, max: number) {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((time) => time > now - 60000);
  if (recent.length >= max)
    throw new Failure("Bạn thao tác quá nhanh. Hãy thử lại sau một phút.", 429);
  if (attempts.size >= 2000) attempts.clear();
  attempts.set(key, [...recent, now]);
}

function passwordDigest(password: string, salt: string) {
  return new Promise<string>((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      { N: 65536, r: 8, p: 2, maxmem: 96 * 1024 * 1024 },
      (error, result) =>
        error ? reject(error) : resolve(result.toString("hex")),
    );
  });
}

function session(user: { id: string; nickname: string }) {
  const value = user.id + "." + (Date.now() + 90 * 86400000);
  return Response.json(
    { nickname: user.nickname, token: value + "." + sign(value) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  try {
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      throw new Failure("Yêu cầu không hợp lệ.");
    const raw = await request.text();
    if (raw.length > 4096) throw new Failure("Nội dung quá dài.");
    const body = JSON.parse(raw);
    function field(name: string, max: number, optional = false) {
      const value = body?.[name];
      if (optional && value == null) return "";
      if (
        typeof value !== "string" ||
        value.includes("\0") ||
        value.length > max ||
        (!optional && !value.trim())
      )
        throw new Failure("Vui lòng kiểm tra nội dung đã nhập.");
      if (name === "password" || name === "passcode") return value;
      if (name === "username") return value.trim();
      return value.trim().normalize("NFC");
    }
    const action = field("action", 16);
    const ip = request.headers.get("x-real-ip") || "local";
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secret, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    if (action === "login" || action === "register") {
      const input = field("username", 40);
      if (!/^[A-Za-z0-9]+$/.test(input))
        throw new Failure("Tên đăng nhập chỉ gồm chữ cái không dấu và chữ số.");
      const username = input.toLowerCase();
      const password = field("password", 128);
      limit("auth:" + ip, 40);
      if (action === "register") {
        const nickname = field("nickname", 40);
        if (Array.from(password).length < 8)
          throw new Failure("Mật khẩu cần ít nhất 8 ký tự.");
        limit("register:" + ip, 12);
        const salt = randomBytes(16).toString("hex");
        const password_hash =
          salt + ":" + (await passwordDigest(password, salt));
        const { data, error } = await db
          .from("users")
          .insert({ username, nickname, password_hash })
          .select("id,nickname")
          .single();
        if (error?.code === "23505")
          throw new Failure(
            "Tên đăng nhập đã được sử dụng. Hãy chọn tên khác.",
            409,
          );
        if (error) throw error;
        return session(data);
      }
      limit("login:" + ip + ":" + username, 8);
      const { data: user } = await db
        .from("users")
        .select("id,nickname,password_hash")
        .eq("username", username)
        .maybeSingle()
        .throwOnError();
      const [salt, expected] = (user?.password_hash ?? "missing:").split(":");
      const actual = await passwordDigest(password, salt);
      if (!user || !equal(actual, expected))
        throw new Failure("Tên đăng nhập hoặc mật khẩu chưa đúng.", 401);
      return session(user);
    }
    const id = userId(request);
    if (action === "list") {
      const { data } = await db
        .from("topic_members")
        .select(
          "topics!inner(room_code,title,description,topic_members(count),prayer_logs(count))",
        )
        .eq("user_id", id)
        .order("joined_at", { ascending: false })
        .throwOnError();
      return Response.json(data.map((row) => row.topics));
    }
    if (action === "create") {
      limit("create:" + ip, 12);
      const p_title = field("title", 90),
        p_description = field("description", 320, true) || null;
      const salt = randomBytes(16).toString("hex");
      const hash = (await derive(field("passcode", 128), salt, 64)) as Buffer;
      for (let i = 0; i < 4; i++) {
        const p_code = code();
        const { error } = await db.rpc("create_room", {
          p_title,
          p_description,
          p_hash: salt + ":" + hash.toString("hex"),
          p_user: id,
          p_code,
        });
        if (!error) return Response.json({ code: p_code });
        if (error.code !== "23505") throw error;
      }
      throw new Failure("Chưa tạo được mã phòng. Vui lòng thử lại.");
    }
    const p_code = field("code", 6).toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(p_code))
      throw new Failure("Mã phòng gồm 6 chữ cái hoặc chữ số.");
    if (action === "join") {
      limit("join:" + ip + ":" + p_code, 12);
      const { data } = await db
        .from("topics")
        .select("id,passcode")
        .eq("room_code", p_code)
        .maybeSingle()
        .throwOnError();
      const [salt, expected] = (data?.passcode ?? "missing:").split(":");
      const hash = (await derive(field("passcode", 128), salt, 64)) as Buffer;
      if (!data || !equal(hash.toString("hex"), expected))
        throw new Failure("Mã phòng hoặc mật khẩu chưa đúng.", 403);
      await db
        .from("topic_members")
        .upsert(
          { topic_id: data.id, user_id: id },
          { onConflict: "topic_id,user_id", ignoreDuplicates: true },
        )
        .throwOnError();
      return Response.json({ code: p_code });
    }
    const params = { p_code, p_user: id };
    if (action === "pray") {
      const { data } = await db
        .rpc("light_candle", {
          ...params,
          p_note: field("note", 240, true) || null,
        })
        .throwOnError();
      if (data === false)
        throw new Failure("Hãy đợi 3 giây giữa hai lần thắp nến.", 429);
      if (data === true) return Response.json({ ok: true });
    } else if (action === "room") {
      const { data } = await db.rpc("room_snapshot", params).throwOnError();
      if (data) return Response.json(data);
    }
    throw new Failure("Bạn chưa tham gia phòng này.", 403);
  } catch (error) {
    if (error instanceof Failure)
      return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError)
      return Response.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
    console.error("Lỗi xử lý yêu cầu", (error as { code?: string })?.code);
    return Response.json(
      { error: "Không thể kết nối lúc này. Vui lòng thử lại." },
      { status: 500 },
    );
  }
}
