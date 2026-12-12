"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  LayoutGrid,
  LoaderCircle,
  Plus,
  Search,
  UsersRound,
  X,
} from "lucide-react";
import { Sky, useLanternScene } from "./lantern";
import { Invite } from "./invite";
import { Alert, api, lastRoom, type Session } from "./shared";

type Topic = {
  title: string;
  description: string | null;
  room_code: string;
  topic_members: { count: number }[];
  prayer_logs: { count: number }[];
};
type Mode = "create" | "join";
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
    const opener = document.activeElement;
    el.showModal();
    el.querySelector<HTMLInputElement>("input:not([readonly])")?.focus({
      preventScroll: true,
    });
    return () => {
      el.close();
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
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
    <dialog
      className="room-dialog"
      ref={dialog}
      onCancel={close}
      aria-labelledby="dialog-title"
    >
      <form onSubmit={submit} method="post" className="grid gap-5">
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
            <X size={20} />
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
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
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
            <LoaderCircle className="animate-spin" aria-label="Đang xử lý" />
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

function TopicStats({ topic }: { topic: Topic }) {
  return (
    <div className="topic-stats">
      <span>
        <UsersRound />
        {topic.topic_members[0].count.toLocaleString("vi-VN")} thành viên
      </span>
      <span>
        <Flame />
        {topic.prayer_logs[0].count.toLocaleString("vi-VN")} lượt cầu nguyện
      </span>
    </div>
  );
}

function TopicList({ topics }: { topics: Topic[] }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLocaleLowerCase("vi");
  const visible = topics.filter((t) =>
    (t.title + " " + t.room_code).toLocaleLowerCase("vi").includes(term),
  );
  return (
    <section
      className="topic-index"
      id="topics"
      aria-labelledby="topic-heading"
    >
      <div className="topics-head">
        <h2 id="topic-heading">
          Tất cả chủ đề <span className="count">{topics.length}</span>
        </h2>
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
      </div>
      {visible.length === 0 && (
        <p role="status">Không tìm thấy chủ đề phù hợp.</p>
      )}
      <ul>
        {visible.map((t) => (
          <li key={t.room_code}>
            <Link href={"/room/" + t.room_code}>
              <div className="topic-summary">
                <span className="topic-code">Mã phòng · {t.room_code}</span>
                <h3>{t.title}</h3>
                {t.description && (
                  <p className="line-clamp-2">{t.description}</p>
                )}
              </div>
              <TopicStats topic={t} />
              <ArrowUpRight className="row-arrow" size={23} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Dashboard({
  token,
  invite,
  nickname,
}: Session & { invite?: string }) {
  const router = useRouter();
  const scope = useLanternScene();
  const [topics, setTopics] = useState<Topic[]>();
  const [selection, setSelection] = useState(() => lastRoom(token));
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [mode, setMode] = useState<Mode | null>(null);
  const index = Math.max(
    0,
    topics?.findIndex((t) => t.room_code === selection) ?? 0,
  );
  const active = topics?.[index];
  const multiple = topics && topics.length > 1;
  const alreadyJoined = invite && topics?.some((t) => t.room_code === invite);
  const dialogMode = invite
    ? (topics || error) && !alreadyJoined
      ? "join"
      : null
    : mode;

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
  }, [token, invite, router, attempt]);

  function step(by: number) {
    if (!multiple) return;
    setSelection(
      topics[(index + by + topics.length) % topics.length].room_code,
    );
  }

  const actions = (
    <div className="topic-actions">
      <button
        className={active ? "outline" : "gold"}
        onClick={() => setMode("create")}
        aria-haspopup="dialog"
      >
        <Plus size={19} />
        Tạo chủ đề
      </button>
      <button
        className="outline"
        onClick={() => setMode("join")}
        aria-haspopup="dialog"
      >
        <KeyRound size={18} />
        Tham gia
      </button>
    </div>
  );

  return (
    <main>
      <section
        ref={scope}
        className="foyer dashboard"
        aria-label="Chủ đề của tôi"
      >
        {active ? (
          <Sky
            action="open"
            code={active.room_code}
            total={active.prayer_logs[0].count}
          />
        ) : (
          <Sky preview={!!topics} />
        )}
        <div
          className="feature scene-enter"
          aria-live="polite"
          aria-atomic="true"
        >
          {active ? (
            <div className="feature-copy" key={active.room_code}>
              <Invite code={active.room_code} />
              <h1 data-long={active.title.length > 38}>{active.title}</h1>
              {active.description && (
                <p className="description line-clamp-3">{active.description}</p>
              )}
              <TopicStats topic={active} />
              <Link
                className="gold enter-room"
                href={"/room/" + active.room_code}
              >
                Vào phòng <ArrowRight size={21} />
              </Link>
            </div>
          ) : topics ? (
            <div className="first-visit">
              <h1>
                Bình an đến bạn, <em>{nickname}</em>
              </h1>
              <p className="description">
                Tạo chủ đề cầu nguyện đầu tiên hoặc tham gia bằng mã phòng được
                mời.
              </p>
              {actions}
            </div>
          ) : (
            !error && (
              <div className="waiting">
                <LoaderCircle className="animate-spin" size={21} />
                Đang mở chủ đề…
              </div>
            )
          )}
          {error && (
            <div className="load-error">
              <Alert message={error} />
              <button
                className="outline"
                onClick={() => {
                  setError("");
                  setAttempt((n) => n + 1);
                }}
              >
                Thử lại
              </button>
            </div>
          )}
        </div>

        {active && (
          <div className="topic-bar">
            <div className="topic-nav">
              {multiple ? (
                <>
                  <a href="#topics" className="topic-jump">
                    <LayoutGrid size={18} />
                    Chủ đề của tôi <ArrowDown size={15} />
                  </a>
                  <div className="switcher">
                    <button aria-label="Chủ đề trước" onClick={() => step(-1)}>
                      <ArrowLeft size={18} />
                    </button>
                    <span>
                      {index + 1} <span>/</span> {topics.length}
                    </span>
                    <button
                      aria-label="Chủ đề tiếp theo"
                      onClick={() => step(1)}
                    >
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </>
              ) : (
                <span className="topic-caption">
                  <LayoutGrid size={18} />
                  Chủ đề của tôi <span className="count">1</span>
                </span>
              )}
            </div>
            {actions}
          </div>
        )}
      </section>
      {multiple && <TopicList topics={topics} />}
      {dialogMode && (
        <TopicDialog
          token={token}
          mode={dialogMode}
          invite={invite}
          close={() => {
            setMode(null);
            if (invite) router.replace("/chu-de");
          }}
        />
      )}
    </main>
  );
}
