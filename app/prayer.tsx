"use client";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowLeftRight,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Plus,
  UserRound,
  UsersRound,
  X,
  CircleHelp,
} from "lucide-react";
import Room from "./room-view";
import { api, remember, sessionKey, Alert, type Session } from "./shared";

function subscribe(changed: () => void) {
  window.addEventListener("storage", changed);
  return () => window.removeEventListener("storage", changed);
}
function current() {
  try {
    return localStorage.getItem(sessionKey);
  } catch {
    return null;
  }
}
function Brand() {
  return (
    <Link href="/" className="brand">
      <svg viewBox="0 0 42 48" aria-hidden="true">
        <path
          d="M20 2C23 12 7 16 10 27Q12 33 19 34C12 27 23 22 22 15Q31 26 23 34Q36 31 31 18Q28 11 20 2"
          fill="currentColor"
        />
        <path
          d="M2 29q19 19 38 0M10 40q11 6 22 0"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      Hiệp Nguyện
    </Link>
  );
}
type Topic = {
  title: string;
  description: string | null;
  room_code: string;
  topic_members: { count: number }[];
  prayer_logs: { count: number }[];
};
type Mode = "create" | "join";
function Welcome({ invite }: { invite?: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = String(
      new FormData(event.currentTarget).get("username"),
    ).trim();
    if (!username) return setError("Vui lòng nhập tên của bạn.");
    setBusy(true);
    setError("");
    try {
      remember(await api<Session>("login", "", { username }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="welcome">
      <div className="scene">
        <Brand />
      </div>
      <div className="entry">
        <form onSubmit={login}>
          <div className="ornament" aria-hidden="true">
            <span />✦<span />
          </div>
          <h1>{invite ? "Lời mời cầu nguyện" : "Cùng cầu nguyện"}</h1>
          <p className="intro">
            {invite
              ? "Nhập tên của bạn để tiếp tục vào phòng " + invite + "."
              : "Một khoảng lặng để cùng nhau thắp nến và gửi gắm những lời nguyện."}
          </p>
          <label>
            Tên của bạn
            <div className="with-icon">
              <UserRound size={20} />
              <input
                autoComplete="username"
                name="username"
                maxLength={40}
                placeholder="Nhập tên của bạn"
                required
              />
            </div>
          </label>
          <Alert message={error} />
          <button className="gold w-full" disabled={busy}>
            {busy ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <>
                Tiếp tục <ArrowRight size={20} />
              </>
            )}
          </button>
          <p className="hint">
            <LockKeyhole size={15} />
            Không cần email hay mật khẩu
          </p>
          <details>
            <summary>
              <CircleHelp size={16} />
              Tên của tôi được dùng thế nào?
            </summary>
            <p>
              Tên mới sẽ tạo tài khoản. Nhập lại cùng tên để mở các phòng đã
              tham gia. Ai biết tên này cũng có thể đăng nhập, nên hãy chọn một
              tên riêng khó đoán.
            </p>
          </details>
        </form>
      </div>
    </main>
  );
}
function TopicDialog({
  mode,
  invite,
  close,
  token,
}: {
  mode: Mode;
  invite?: string;
  close: () => void;
  token: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const creating = mode === "create";
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const { code } = await api<{ code: string }>(mode, token, fields);
      router.replace("/room/" + code);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <dialog ref={dialog} onCancel={close} aria-labelledby="dialog-title">
      <form onSubmit={submit} className="grid gap-5">
        <div className="flex items-center justify-between">
          <h2 id="dialog-title">
            {creating ? "Tạo chủ đề" : "Tham gia chủ đề"}
          </h2>
          <button
            aria-label="Đóng"
            type="button"
            onClick={close}
            className="small"
          >
            <X />
          </button>
        </div>
        {creating ? (
          <>
            <label>
              Tên chủ đề
              <input
                name="title"
                maxLength={90}
                placeholder="Ví dụ, bình an cho gia đình"
                required
              />
            </label>
            <label>
              Mô tả ngắn <span>(tuỳ chọn)</span>
              <textarea
                name="description"
                rows={3}
                maxLength={320}
                placeholder="Điều bạn muốn cùng mọi người cầu nguyện…"
              />
            </label>
          </>
        ) : (
          <label>
            Mã phòng
            <input
              className="uppercase tracking-widest"
              name="code"
              defaultValue={invite}
              readOnly={!!invite}
              maxLength={6}
              minLength={6}
              required
              placeholder="PRAY89"
            />
          </label>
        )}
        <label>
          Mật khẩu phòng
          <div className="with-icon">
            <KeyRound size={18} />
            <input
              name="passcode"
              type={show ? "text" : "password"}
              maxLength={128}
              placeholder={creating ? "Đặt mật khẩu" : "Nhập mật khẩu"}
              autoComplete={creating ? "new-password" : "current-password"}
              required
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </label>
        <Alert message={error} />
        <button className="gold" disabled={busy}>
          {busy ? (
            <LoaderCircle className="animate-spin" />
          ) : creating ? (
            "Tạo chủ đề"
          ) : (
            "Vào phòng"
          )}
        </button>
      </form>
    </dialog>
  );
}
function Dashboard({ token, invite, username }: Session & { invite?: string }) {
  const router = useRouter();
  const [topics, setTopics] = useState<Topic[]>();
  const [error, setError] = useState("");
  const [mode, setMode] = useState<Mode | null>(invite ? "join" : null);
  useEffect(() => {
    let active = true;
    const load = () =>
      api<Topic[]>("list", token)
        .then((data) => {
          if (!active) return;
          setTopics(data);
          setError("");
          if (invite && data.some((t) => t.room_code === invite))
            router.replace("/room/" + invite);
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    load();
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.removeEventListener("focus", load);
    };
  }, [invite, router, token]);
  return (
    <main className="container-main">
      <section className="banner">
        <div>
          <p className="eyebrow">Bình an đến bạn</p>
          <h1>{username}</h1>
          <div className="actions">
            <button className="gold" onClick={() => setMode("create")}>
              <Plus size={19} />
              Tạo chủ đề
            </button>
            <button className="outline" onClick={() => setMode("join")}>
              <KeyRound size={18} />
              Tham gia
            </button>
          </div>
        </div>
      </section>
      <h2 className="mt-9 mb-5">Chủ đề của bạn</h2>
      <Alert message={error} />
      {!topics && !error ? (
        <LoaderCircle className="animate-spin mx-auto" />
      ) : topics?.length === 0 ? (
        <section className="panel empty">
          <Flame />
          <h3>Bạn chưa tham gia chủ đề nào</h3>
          <p>Tạo chủ đề đầu tiên hoặc tham gia bằng mã phòng được mời.</p>
        </section>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {topics?.map((t) => (
            <Link
              className="panel card"
              href={"/room/" + t.room_code}
              key={t.room_code}
            >
              <div className="flex justify-between items-start gap-4">
                <h3>{t.title}</h3>
                <ChevronRight className="text-amber-400 shrink-0" />
              </div>
              {t.description && (
                <p className="line-clamp-2 mt-2">{t.description}</p>
              )}
              <div className="stats">
                <UsersRound />
                {t.topic_members[0].count} thành viên <Flame />
                {t.prayer_logs[0].count} lượt
              </div>
            </Link>
          ))}
        </div>
      )}
      {mode && (
        <TopicDialog
          token={token}
          mode={mode}
          invite={invite}
          close={() => {
            setMode(null);
            if (invite) router.replace("/");
          }}
        />
      )}
    </main>
  );
}
export default function Prayer({
  invite,
  room,
}: {
  invite?: string;
  room?: string;
}) {
  const raw = useSyncExternalStore(subscribe, current, () => null);
  const router = useRouter();
  let session: Session | null = null;
  try {
    if (raw) session = JSON.parse(raw);
  } catch {}
  if (!session?.token) return <Welcome invite={invite} />;
  return (
    <div key={session.token}>
      <header>
        <Brand />
        <button
          className="small"
          onClick={() => {
            remember(null);
            if (room) router.replace("/");
          }}
        >
          <ArrowLeftRight size={16} />
          Đổi tài khoản
        </button>
      </header>
      {room ? (
        <Room key={room} code={room} token={session.token} />
      ) : (
        <Dashboard {...session} invite={invite} />
      )}
    </div>
  );
}
