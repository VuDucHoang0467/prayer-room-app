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
  ChevronDown,
  LayoutGrid,
  Search,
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
  AtSign,
} from "lucide-react";
import Room from "./room-view";
import { MusicControl } from "./music";
import { Avatar } from "./avatar";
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
function Account({
  nickname,
  change,
}: {
  nickname: string;
  change: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div className="account" ref={ref}>
      <button
        className="account-button"
        aria-expanded={open}
        aria-label={"Tài khoản " + nickname}
        onClick={() => setOpen(!open)}
      >
        <Avatar name={nickname} />
        <span className="profile-name">{nickname}</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="popup profile">
          <strong>{nickname}</strong>
          <Link href="/">
            <LayoutGrid size={17} />
            Chủ đề của tôi
          </Link>
          <button onClick={change}>
            <ArrowLeftRight size={17} />
            Đổi tài khoản
          </button>
        </div>
      )}
    </div>
  );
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
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const username = String(data.get("username")).trim();
    const password = String(data.get("password"));
    const nickname = String(data.get("nickname") ?? "").trim();
    if (!/^[A-Za-z0-9]{1,40}$/.test(username))
      return setError("Tên đăng nhập chỉ gồm chữ cái không dấu và chữ số.");
    if (register && !nickname)
      return setError("Hãy nhập tên hiển thị của bạn.");
    if (!password.trim()) return setError("Vui lòng nhập mật khẩu.");
    if (register && Array.from(password).length < 8)
      return setError("Mật khẩu cần ít nhất 8 ký tự.");
    setBusy(true);
    setError("");
    try {
      remember(
        await api<Session>(register ? "register" : "login", "", {
          username,
          password,
          ...(register ? { nickname } : {}),
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={"welcome" + (register ? " registration" : "")}>
      <div className="welcome-sound">
        <MusicControl />
      </div>
      <div className="scene">
        <Brand />
      </div>
      <div className="entry">
        <form onSubmit={submit} method="post" noValidate>
          <div className="ornament" aria-hidden="true">
            <span />✦<span />
          </div>
          <h1>
            {register
              ? "Tạo tài khoản"
              : invite
                ? "Lời mời cầu nguyện"
                : "Cùng cầu nguyện"}
          </h1>
          <p className="intro">
            {invite
              ? (register ? "Đăng ký" : "Đăng nhập") +
                " để tham gia phòng " +
                invite +
                "."
              : register
                ? "Tên hiển thị là tên mọi người sẽ thấy khi bạn cùng cầu nguyện."
                : "Một khoảng lặng để cùng nhau thắp nến và gửi gắm những lời nguyện."}
          </p>
          <div className="grid gap-4">
            <div>
              <label htmlFor="username">Tên đăng nhập</label>
              <div className="with-icon">
                <AtSign size={19} />
                <input
                  id="username"
                  autoComplete="username"
                  name="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={40}
                  placeholder={
                    register ? "Ví dụ, minhchau23" : "Nhập tên đăng nhập"
                  }
                  required
                  aria-describedby={register ? "username-help" : undefined}
                />
              </div>
              {register && (
                <p className="field-help" id="username-help">
                  Chỉ dùng chữ cái A–Z và số 0–9, viết liền không dấu.
                </p>
              )}
            </div>
            {register && (
              <div>
                <label htmlFor="nickname">Tên hiển thị</label>
                <div className="with-icon">
                  <UserRound size={19} />
                  <input
                    id="nickname"
                    name="nickname"
                    autoComplete="nickname"
                    maxLength={40}
                    placeholder="Ví dụ, Minh Châu"
                    required
                  />
                </div>
              </div>
            )}
            <div>
              <label htmlFor="password">Mật khẩu</label>
              <div className="with-icon">
                <LockKeyhole size={19} />
                <input
                  key={register ? "new" : "current"}
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete={register ? "new-password" : "current-password"}
                  name="password"
                  maxLength={128}
                  placeholder={register ? "Ít nhất 8 ký tự" : "Nhập mật khẩu"}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {show ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>
          </div>
          <Alert message={error} />
          <button className="gold w-full" disabled={busy}>
            {busy ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <>
                {register ? "Tạo tài khoản" : "Đăng nhập"}{" "}
                <ArrowRight size={20} />
              </>
            )}
          </button>
          <p className="hint">
            {register ? "Đã có tài khoản?" : "Chưa có tài khoản?"}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setShow(false);
                setError("");
                setRegister(!register);
              }}
            >
              {register ? "Đăng nhập" : "Đăng ký"}
            </button>
          </p>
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
function Dashboard({ token, invite, nickname }: Session & { invite?: string }) {
  const router = useRouter();
  const [topics, setTopics] = useState<Topic[]>();
  const [query, setQuery] = useState("");
  const visible = topics?.filter((t) =>
    (t.title + " " + t.room_code)
      .toLocaleLowerCase("vi")
      .includes(query.trim().toLocaleLowerCase("vi")),
  );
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
    <main className="container-main dashboard">
      <section className="banner landscape">
        <div className="glints" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div>
          <p className="eyebrow">Bình an đến bạn</p>
          <h1>{nickname}</h1>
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
      <div className="topics-head">
        <h2>
          Chủ đề của tôi{" "}
          {topics && <span className="count">{topics.length}</span>}
        </h2>
        {topics && topics.length > 3 && (
          <div className="with-icon">
            <Search size={18} />
            <input
              type="search"
              aria-label="Tìm chủ đề"
              placeholder="Tìm tên hoặc mã phòng"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}
      </div>
      {topics?.length !== 0 && visible?.length === 0 && (
        <p>Không tìm thấy chủ đề phù hợp.</p>
      )}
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
          {visible?.map((t) => (
            <Link
              className="panel card"
              href={"/room/" + t.room_code}
              key={t.room_code}
            >
              <div className="flex justify-between items-start gap-4">
                <div>
                  <span className="topic-code">Mã phòng · {t.room_code}</span>
                  <h3>{t.title}</h3>
                </div>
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
    <div className="shell" key={session.token}>
      <header className="appbar">
        <nav>
          <Brand />
          {room && (
            <Link className="back-link" href="/">
              <LayoutGrid size={17} />
              Chủ đề của tôi
            </Link>
          )}
          <div className="nav-tools">
            <MusicControl />
            <Account
              nickname={session.nickname}
              change={() => {
                remember(null);
                if (room) router.replace("/");
              }}
            />
          </div>
        </nav>
      </header>
      {room ? (
        <Room key={room} code={room} token={session.token} />
      ) : (
        <Dashboard {...session} invite={invite} />
      )}
    </div>
  );
}
