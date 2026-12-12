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
  BookOpen,
  Flower2,
  ArrowLeftRight,
  ChevronDown,
  LayoutGrid,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  UserRound,
  AtSign,
} from "lucide-react";
import { Brand } from "./brand";
import Room from "./room-view";
import { Dashboard } from "./topics";
import { Sky, useLanternScene } from "./lantern";
import { MotionSwitch, useMotion } from "./sky/motion";
import { SkyMode } from "./sky/mode";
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
        onClick={() => setOpen(!open)}
      >
        <span className="sr-only">Tài khoản </span>
        <Avatar name={nickname} />
        <span className="profile-name">{nickname}</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="popup profile">
          <strong>{nickname}</strong>
          <Link href="/chu-de">
            <LayoutGrid size={17} />
            Chủ đề của tôi
          </Link>
          <Link href="/">
            <BookOpen size={17} />
            Câu chuyện
          </Link>
          <Link href="/#goc-binh-an">
            <Flower2 size={17} />
            Góc bình an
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
function Welcome({ invite }: { invite?: string }) {
  const scope = useLanternScene();
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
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
    <main
      ref={scope}
      className={"foyer welcome" + (register ? " registration" : "")}
    >
      <Sky preview />
      <div className="entry scene-enter">
        <form onSubmit={submit} method="post" noValidate>
          <h1>
            {register ? (
              "Tạo tài khoản"
            ) : invite ? (
              "Lời mời cầu nguyện"
            ) : (
              <>
                Cùng <em>cầu nguyện</em>
              </>
            )}
          </h1>
          <p className="intro">
            {invite
              ? (register ? "Đăng ký" : "Đăng nhập") +
                " để tham gia phòng " +
                invite +
                "."
              : register
                ? "Mọi người trong phòng sẽ thấy tên hiển thị của bạn."
                : "Đăng nhập để cùng thắp nến và gửi lời nguyện."}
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
              <div className="new-field">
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
              <LoaderCircle className="animate-spin" aria-label="Đang xử lý" />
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
export default function Prayer({
  invite,
  room,
}: {
  invite?: string;
  room?: string;
}) {
  const raw = useSyncExternalStore(subscribe, current, () => undefined);
  const motion = useMotion();
  const router = useRouter();
  let session: Session | null = null;
  try {
    if (raw) session = JSON.parse(raw);
  } catch {}
  if (!session?.token) session = null;
  return (
    <div className="shell" data-motion={motion ? "full" : "reduced"}>
      <header className="appbar">
        <nav>
          <Brand />
          {session && room && (
            <Link className="back-link" href="/chu-de">
              <LayoutGrid size={17} />
              Chủ đề của tôi
            </Link>
          )}
          <Link className="story-link" href="/">
            <BookOpen size={17} />
            Câu chuyện
          </Link>
          <Link className="story-link garden-link" href="/#goc-binh-an">
            <Flower2 size={17} />
            Góc bình an
          </Link>
          <div className="nav-tools">
            <SkyMode />
            <MusicControl />
            {session && (
              <Account
                key={session.token}
                nickname={session.nickname}
                change={() => {
                  remember(null);
                  if (room) router.replace("/chu-de");
                }}
              />
            )}
          </div>
        </nav>
        <MotionSwitch inRoom={!!session && !!room} />
      </header>
      {raw === undefined ? (
        <main className="foyer opening" aria-busy="true">
          <span className="sr-only">Đang mở Hiệp Nguyện…</span>
        </main>
      ) : !session ? (
        <Welcome invite={invite} />
      ) : room ? (
        <Room key={session.token + room} code={room} token={session.token} />
      ) : (
        <Dashboard key={session.token} {...session} invite={invite} />
      )}
    </div>
  );
}
